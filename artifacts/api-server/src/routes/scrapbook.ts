import { randomUUID } from "node:crypto";
import { getAuth } from "@clerk/express";
import {
  AddScrapbookPhotoBody,
  AddScrapbookPhotoResponse,
  CreateScrapbookEntryBody,
  CreateScrapbookEntryResponse,
  DeleteScrapbookEntryResponse,
  DeleteScrapbookPhotoResponse,
  GetScrapbookPhotoResponse,
  ListScrapbookEntriesResponse,
  ReorderScrapbookPhotosBody,
  ReorderScrapbookPhotosResponse,
  UpdateScrapbookEntryBody,
  UpdateScrapbookEntryResponse,
} from "@workspace/api-zod";
import { Router, type Request, type Response } from "express";
import { pool } from "@workspace/db";

const router = Router();
const MAX_PHOTO_BYTES = 3 * 1024 * 1024;
const MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
const ENTRY_FIELDS: Record<string, string> = {
  activityId: "activity_id",
  title: "title",
  category: "category",
  triedOn: "tried_on",
  notes: "notes",
  rating: "rating",
  location: "location",
  tags: "tags",
  learned: "learned",
  tryAgain: "try_again",
};

type EntryRow = {
  id: string;
  activity_id: string | null;
  title: string;
  category: string;
  tried_on: string | Date;
  notes: string;
  rating: number | null;
  location: string;
  tags: string[];
  learned: string;
  try_again: boolean | null;
  created_at: string | Date;
  updated_at: string | Date;
};

type PhotoMetadataRow = {
  id: string;
  entry_id: string;
  mime_type: string;
  caption: string | null;
  sort_order: number;
  created_at: string | Date;
};

type PhotoDataRow = {
  mime_type: string;
  image_data: Buffer;
};

function requireAuth(req: Request, res: Response, next: (error?: unknown) => void): void {
  const userId = getAuth(req).userId;
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  res.locals.scrapbookUserId = userId;
  next();
}

router.use("/scrapbook", requireAuth);

function userIdFrom(res: Response): string {
  return res.locals.scrapbookUserId as string;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasOnlyKeys(value: Record<string, unknown>, allowed: string[]): boolean {
  return Object.keys(value).every((key) => allowed.includes(key));
}

function validDateOnly(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function dateOnly(value: string | Date): string {
  return value instanceof Date ? value.toISOString().slice(0, 10) : String(value).slice(0, 10);
}

function timestamp(value: string | Date): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function entryPayload(row: EntryRow, photos: PhotoMetadataRow[]) {
  const result = {
    id: row.id,
    activityId: row.activity_id,
    title: row.title,
    category: row.category,
    triedOn: dateOnly(row.tried_on),
    notes: row.notes,
    rating: row.rating,
    location: row.location,
    tags: row.tags,
    learned: row.learned,
    tryAgain: row.try_again,
    createdAt: timestamp(row.created_at),
    updatedAt: timestamp(row.updated_at),
    photos: photos.map((photo) => ({
      id: photo.id,
      mimeType: photo.mime_type,
      caption: photo.caption,
      sortOrder: photo.sort_order,
      createdAt: timestamp(photo.created_at),
    })),
  };
  return result;
}

async function loadEntry(ownerId: string, entryId: string) {
  const entryResult = await pool.query<EntryRow>(
    `SELECT id, activity_id, title, category, tried_on, notes, rating, location,
            tags, learned, try_again, created_at, updated_at
     FROM scrapbook_entries
     WHERE id = $1 AND owner_id = $2`,
    [entryId, ownerId],
  );
  const entry = entryResult.rows[0];
  if (!entry) return null;

  const photoResult = await pool.query<PhotoMetadataRow>(
    `SELECT id, entry_id, mime_type, caption, sort_order, created_at
     FROM scrapbook_photos
     WHERE entry_id = $1 AND owner_id = $2
     ORDER BY sort_order ASC, created_at ASC`,
    [entryId, ownerId],
  );
  return entryPayload(entry, photoResult.rows);
}

function invalidRequest(res: Response, message = "Invalid scrapbook request."): void {
  res.status(400).json({ error: message });
}

router.get("/scrapbook", async (_req, res): Promise<void> => {
  const ownerId = userIdFrom(res);
  const entriesResult = await pool.query<EntryRow>(
    `SELECT id, activity_id, title, category, tried_on, notes, rating, location,
            tags, learned, try_again, created_at, updated_at
     FROM scrapbook_entries
     WHERE owner_id = $1
     ORDER BY tried_on DESC, created_at DESC`,
    [ownerId],
  );
  const entries = entriesResult.rows;
  const photos = entries.length
    ? (await pool.query<PhotoMetadataRow>(
      `SELECT id, entry_id, mime_type, caption, sort_order, created_at
       FROM scrapbook_photos
       WHERE entry_id = ANY($1::text[]) AND owner_id = $2
       ORDER BY sort_order ASC, created_at ASC`,
      [entries.map((entry) => entry.id), ownerId],
    )).rows
    : [];
  const byEntry = new Map<string, PhotoMetadataRow[]>();
  for (const photo of photos) {
    const items = byEntry.get(photo.entry_id) ?? [];
    items.push(photo);
    byEntry.set(photo.entry_id, items);
  }
  const payload = entries.map((entry) => entryPayload(entry, byEntry.get(entry.id) ?? []));
  const validated = ListScrapbookEntriesResponse.safeParse(payload);
  if (!validated.success) throw new Error("Scrapbook response failed contract validation.");
  res.json(payload);
});

router.post("/scrapbook", async (req, res): Promise<void> => {
  if (!isObject(req.body) || !hasOnlyKeys(req.body, Object.keys(ENTRY_FIELDS))) {
    invalidRequest(res);
    return;
  }
  const parsed = CreateScrapbookEntryBody.safeParse(req.body);
  if (!parsed.success || !validDateOnly(req.body.triedOn)) {
    invalidRequest(res);
    return;
  }
  const ownerId = userIdFrom(res);
  const data = parsed.data;
  const entryId = randomUUID();
  await pool.query(
    `INSERT INTO scrapbook_entries
      (id, owner_id, activity_id, title, category, tried_on, notes, rating,
       location, tags, learned, try_again, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW(), NOW())`,
    [
      entryId, ownerId, data.activityId ?? null, data.title, data.category,
      req.body.triedOn, data.notes, data.rating ?? null, data.location,
      data.tags, data.learned, data.tryAgain ?? null,
    ],
  );
  const payload = await loadEntry(ownerId, entryId);
  if (!payload) throw new Error("Created scrapbook entry could not be loaded.");
  const validated = CreateScrapbookEntryResponse.safeParse(payload);
  if (!validated.success) throw new Error("Scrapbook response failed contract validation.");
  res.status(201).json(payload);
});

router.put("/scrapbook/:id", async (req, res): Promise<void> => {
  if (!isObject(req.body) || !hasOnlyKeys(req.body, Object.keys(ENTRY_FIELDS))) {
    invalidRequest(res);
    return;
  }
  const parsed = UpdateScrapbookEntryBody.safeParse(req.body);
  if (
    !parsed.success ||
    Object.keys(req.body).length === 0 ||
    ("triedOn" in req.body && !validDateOnly(req.body.triedOn))
  ) {
    invalidRequest(res);
    return;
  }
  const ownerId = userIdFrom(res);
  const entryId = req.params.id;
  const columns: string[] = [];
  const values: unknown[] = [];
  for (const [key, value] of Object.entries(parsed.data)) {
    if (!(key in ENTRY_FIELDS)) continue;
    columns.push(`${ENTRY_FIELDS[key]} = $${values.length + 1}`);
    values.push(key === "triedOn" ? req.body.triedOn : value);
  }
  if (columns.length === 0) {
    invalidRequest(res);
    return;
  }
  values.push(entryId, ownerId);
  const updated = await pool.query(
    `UPDATE scrapbook_entries
     SET ${columns.join(", ")}, updated_at = NOW()
     WHERE id = $${values.length - 1} AND owner_id = $${values.length}
     RETURNING id`,
    values,
  );
  if (updated.rowCount === 0) {
    res.status(404).json({ error: "Scrapbook entry not found." });
    return;
  }
  const payload = await loadEntry(ownerId, entryId);
  if (!payload) throw new Error("Updated scrapbook entry could not be loaded.");
  const validated = UpdateScrapbookEntryResponse.safeParse(payload);
  if (!validated.success) throw new Error("Scrapbook response failed contract validation.");
  res.json(payload);
});

router.delete("/scrapbook/:id", async (req, res): Promise<void> => {
  const ownerId = userIdFrom(res);
  const entryId = req.params.id;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(
      "DELETE FROM scrapbook_photos WHERE entry_id = $1 AND owner_id = $2",
      [entryId, ownerId],
    );
    const deleted = await client.query(
      "DELETE FROM scrapbook_entries WHERE id = $1 AND owner_id = $2 RETURNING id",
      [entryId, ownerId],
    );
    if (deleted.rowCount === 0) {
      await client.query("ROLLBACK");
      res.status(404).json({ error: "Scrapbook entry not found." });
      return;
    }
    await client.query("COMMIT");
    const response = { success: true as const };
    DeleteScrapbookEntryResponse.parse(response);
    res.json(response);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
});

function decodePhoto(base64: string, mimeType: string): Buffer | null {
  if (base64.length > Math.ceil(MAX_PHOTO_BYTES / 3) * 4) return null;
  if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(base64)) return null;
  const bytes = Buffer.from(base64, "base64");
  if (bytes.length === 0 || bytes.length > MAX_PHOTO_BYTES || bytes.toString("base64") !== base64) return null;
  const matchesMime = mimeType === "image/jpeg"
    ? bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
    : mimeType === "image/png"
      ? bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
      : mimeType === "image/webp"
        ? bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP"
        : false;
  return matchesMime ? bytes : null;
}

router.post("/scrapbook/:id/photos", async (req, res): Promise<void> => {
  const params = typeof req.params.id === "string" && req.params.id.length > 0;
  if (!params || !isObject(req.body) || !hasOnlyKeys(req.body, ["base64", "mimeType", "caption"])) {
    invalidRequest(res);
    return;
  }
  const parsed = AddScrapbookPhotoBody.safeParse(req.body);
  if (!parsed.success || !MIME_TYPES.includes(parsed.data.mimeType as (typeof MIME_TYPES)[number])) {
    invalidRequest(res);
    return;
  }
  const imageData = decodePhoto(parsed.data.base64, parsed.data.mimeType);
  if (!imageData) {
    invalidRequest(res, "Photo must be a valid JPEG, PNG, or WebP image no larger than 3 MB.");
    return;
  }
  const ownerId = userIdFrom(res);
  const entryId = req.params.id;
  const entry = await pool.query(
    "SELECT id FROM scrapbook_entries WHERE id = $1 AND owner_id = $2",
    [entryId, ownerId],
  );
  if (entry.rowCount === 0) {
    res.status(404).json({ error: "Scrapbook entry not found." });
    return;
  }
  const sortResult = await pool.query<{ next_order: number }>(
    `SELECT COALESCE(MAX(sort_order), -1) + 1 AS next_order
     FROM scrapbook_photos
     WHERE entry_id = $1 AND owner_id = $2`,
    [entryId, ownerId],
  );
  const photoId = randomUUID();
  const inserted = await pool.query<PhotoMetadataRow>(
    `INSERT INTO scrapbook_photos
      (id, entry_id, owner_id, mime_type, image_data, caption, sort_order, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
     RETURNING id, entry_id, mime_type, caption, sort_order, created_at`,
    [
      photoId, entryId, ownerId, parsed.data.mimeType, imageData,
      parsed.data.caption ?? null, sortResult.rows[0]?.next_order ?? 0,
    ],
  );
  const row = inserted.rows[0];
  const payload = {
    id: row.id,
    mimeType: row.mime_type,
    caption: row.caption,
    sortOrder: row.sort_order,
    createdAt: timestamp(row.created_at),
  };
  const validated = AddScrapbookPhotoResponse.safeParse(payload);
  if (!validated.success) throw new Error("Scrapbook photo response failed contract validation.");
  res.status(201).json(payload);
});

router.get("/scrapbook/:id/photos/:photoId", async (req, res): Promise<void> => {
  if (typeof req.params.id !== "string" || typeof req.params.photoId !== "string") {
    invalidRequest(res);
    return;
  }
  const ownerId = userIdFrom(res);
  const photo = await pool.query<PhotoDataRow>(
    `SELECT p.mime_type, p.image_data
     FROM scrapbook_photos p
     INNER JOIN scrapbook_entries e ON e.id = p.entry_id AND e.owner_id = p.owner_id
     WHERE p.id = $1 AND p.entry_id = $2 AND p.owner_id = $3 AND e.owner_id = $3`,
    [req.params.photoId, req.params.id, ownerId],
  );
  const row = photo.rows[0];
  if (!row) {
    res.status(404).json({ error: "Scrapbook photo not found." });
    return;
  }
  const payload = { base64: row.image_data.toString("base64"), mimeType: row.mime_type };
  const validated = GetScrapbookPhotoResponse.safeParse(payload);
  if (!validated.success) throw new Error("Scrapbook photo response failed contract validation.");
  res.json(payload);
});

router.delete("/scrapbook/:id/photos/:photoId", async (req, res): Promise<void> => {
  if (typeof req.params.id !== "string" || typeof req.params.photoId !== "string") {
    invalidRequest(res);
    return;
  }
  const deleted = await pool.query(
    `DELETE FROM scrapbook_photos
     WHERE id = $1 AND entry_id = $2 AND owner_id = $3
     RETURNING id`,
    [req.params.photoId, req.params.id, userIdFrom(res)],
  );
  if (deleted.rowCount === 0) {
    res.status(404).json({ error: "Scrapbook photo not found." });
    return;
  }
  const response = { success: true as const };
  DeleteScrapbookPhotoResponse.parse(response);
  res.json(response);
});

router.put("/scrapbook/:id/photos/order", async (req, res): Promise<void> => {
  if (
    typeof req.params.id !== "string" ||
    !isObject(req.body) ||
    !hasOnlyKeys(req.body, ["photoIds"])
  ) {
    invalidRequest(res);
    return;
  }
  const parsed = ReorderScrapbookPhotosBody.safeParse(req.body);
  if (!parsed.success || new Set(parsed.data.photoIds).size !== parsed.data.photoIds.length) {
    invalidRequest(res);
    return;
  }
  const ownerId = userIdFrom(res);
  const entryId = req.params.id;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const entry = await client.query(
      "SELECT id FROM scrapbook_entries WHERE id = $1 AND owner_id = $2",
      [entryId, ownerId],
    );
    if (entry.rowCount === 0) {
      await client.query("ROLLBACK");
      res.status(404).json({ error: "Scrapbook entry not found." });
      return;
    }
    const currentPhotos = await client.query<{ id: string }>(
      "SELECT id FROM scrapbook_photos WHERE entry_id = $1 AND owner_id = $2",
      [entryId, ownerId],
    );
    const currentIds = new Set(currentPhotos.rows.map((photo) => photo.id));
    if (
      currentIds.size !== parsed.data.photoIds.length ||
      parsed.data.photoIds.some((photoId) => !currentIds.has(photoId))
    ) {
      await client.query("ROLLBACK");
      res.status(404).json({ error: "Photo list does not match this entry." });
      return;
    }
    for (const [sortOrder, photoId] of parsed.data.photoIds.entries()) {
      await client.query(
        `UPDATE scrapbook_photos SET sort_order = $1
         WHERE id = $2 AND entry_id = $3 AND owner_id = $4`,
        [sortOrder, photoId, entryId, ownerId],
      );
    }
    await client.query("COMMIT");
    const response = { success: true as const };
    ReorderScrapbookPhotosResponse.parse(response);
    res.json(response);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
});

export default router;