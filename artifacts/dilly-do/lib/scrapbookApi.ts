import {
  addScrapbookPhoto,
  createScrapbookEntry,
  deleteScrapbookEntry,
  deleteScrapbookPhoto,
  getScrapbookPhoto,
  listScrapbookEntries,
  reorderScrapbookPhotos,
  setBaseUrl,
  updateScrapbookEntry,
  type ScrapbookEntryInput,
  type ScrapbookEntryUpdate,
  type ScrapbookPhotoInput,
} from '@workspace/api-client-react';

async function requestOptions(getToken: () => Promise<string | null>) {
  const domain = process.env.EXPO_PUBLIC_DOMAIN;
  if (!domain) throw new Error('Scrapbook sync is unavailable: the API domain is not configured.');
  setBaseUrl(`https://${domain}`);
  const token = await getToken();
  if (!token) throw new Error('Your account session has expired. Sign in again to access your private scrapbook.');
  return { headers: { Authorization: `Bearer ${token}` } };
}

export async function fetchScrapbook(getToken: () => Promise<string | null>) {
  return listScrapbookEntries(await requestOptions(getToken));
}

export async function createScrapbook(
  getToken: () => Promise<string | null>,
  input: ScrapbookEntryInput,
) {
  return createScrapbookEntry(input, await requestOptions(getToken));
}

export async function updateScrapbook(
  getToken: () => Promise<string | null>,
  id: string,
  input: ScrapbookEntryUpdate,
) {
  return updateScrapbookEntry(id, input, await requestOptions(getToken));
}

export async function removeScrapbook(
  getToken: () => Promise<string | null>,
  id: string,
) {
  return deleteScrapbookEntry(id, await requestOptions(getToken));
}

export async function addPhoto(
  getToken: () => Promise<string | null>,
  id: string,
  input: ScrapbookPhotoInput,
) {
  return addScrapbookPhoto(id, input, await requestOptions(getToken));
}

export async function fetchPhoto(
  getToken: () => Promise<string | null>,
  id: string,
  photoId: string,
) {
  return getScrapbookPhoto(id, photoId, await requestOptions(getToken));
}

export async function removePhoto(
  getToken: () => Promise<string | null>,
  id: string,
  photoId: string,
) {
  return deleteScrapbookPhoto(id, photoId, await requestOptions(getToken));
}

export async function reorderPhotos(
  getToken: () => Promise<string | null>,
  id: string,
  photoIds: string[],
) {
  return reorderScrapbookPhotos(id, { photoIds }, await requestOptions(getToken));
}