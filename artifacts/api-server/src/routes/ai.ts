import { Router, type Request, type Response } from "express";
import { CreateAiIdeasBody, CreateAiIdeasResponse } from "@workspace/api-zod";

const router = Router();

type AiPlanRequest = { text?: unknown };
type AiIdeasRequest = { mode?: unknown; preferences?: unknown; exclude?: unknown };

const baseUrl = process.env.AI_INTEGRATIONS_OPENAI_BASE_URL;
const apiKey = process.env.AI_INTEGRATIONS_OPENAI_API_KEY;
const ideaUsage = new Map<string, number[]>();

async function complete(messages: Array<{ role: "system" | "user"; content: string }>, json = false, maxCompletionTokens = 2500) {
  if (!baseUrl || !apiKey) throw new Error("AI_NOT_CONFIGURED");
  const upstream = await fetch(`${baseUrl.replace(/\/$/, "")}/chat/completions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "gpt-5.4-mini",
      messages,
      max_completion_tokens: maxCompletionTokens,
      ...(json ? { response_format: { type: "json_object" } } : {}),
    }),
  });
  if (!upstream.ok) throw new Error(`AI_UPSTREAM_${upstream.status}`);
  const payload = await upstream.json() as { choices?: Array<{ message?: { content?: string } }> };
  const content = payload.choices?.[0]?.message?.content?.trim();
  if (!content) throw new Error("AI_EMPTY");
  return content;
}

router.post("/ai/plan", async (req: Request<object, object, AiPlanRequest>, res: Response) => {
  const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";

  if (!text) {
    res.status(400).json({ message: "Tell Dilly Do what you would like help planning." });
    return;
  }

  if (!baseUrl || !apiKey) {
    res.status(503).json({ message: "Optional AI guidance is not configured for this app yet. Your local planner still works offline." });
    return;
  }

  try {
    const plan = await complete([
      { role: "system", content: "You are a calm lifestyle planner. Return 3 to 6 short, actionable tasks as a plain newline-separated list. Never include headings, markdown, or commentary." },
      { role: "user", content: text },
    ]);

    res.json({ plan, provider: "openai" });
  } catch (error) {
    req.log.error({ err: error }, "AI provider request errored");
    res.status(502).json({ message: "AI guidance is temporarily unavailable. Try the local planner instead." });
  }
});

router.post("/ai/ideas", async (req: Request<object, object, AiIdeasRequest>, res: Response) => {
  const request = CreateAiIdeasBody.safeParse(req.body);
  if (!request.success) {
    res.status(400).json({ message: "Choose hobbies or activities and send valid recommendation preferences." });
    return;
  }
  const { mode, preferences, exclude } = request.data;
  const clientKey = req.ip || req.socket.remoteAddress || "unknown";
  const now = Date.now();
  const recent = (ideaUsage.get(clientKey) ?? []).filter(timestamp => now - timestamp < 60 * 60 * 1000);
  if (recent.length >= 10 || (recent[recent.length - 1] && now - recent[recent.length - 1] < 10_000)) {
    res.status(429).json({ message: "Please enjoy your new ideas for a moment before generating more." });
    return;
  }
  if (!baseUrl || !apiKey) {
    res.status(503).json({ message: "Fresh AI ideas are unavailable right now. The full local catalog still works offline." });
    return;
  }
  try {
    ideaUsage.set(clientKey, [...recent, now]);
    const raw = await complete([
      { role: "system", content: `Create exactly 6 safe, specific, beginner-friendly ${mode}. Avoid dangerous stunts, eating-speed challenges, expensive equipment, medical claims, and duplicates. Return JSON only: {\"ideas\":[{\"name\":\"...\",\"description\":\"...\",\"category\":\"Creative|Music|Nature & Outdoors|Food|Learning|Active|Relaxing|Social\",\"time\":\"15–30 min\",\"difficulty\":\"Beginner\",\"cost\":\"Free\",\"indoor\":true,\"group\":false,\"tags\":[\"calm\",\"creative\"],\"materials\":[\"...\"],\"instructions\":[\"...\",\"...\",\"...\"]}]}. Keep every title actionable and every description under 140 characters.` },
      { role: "user", content: `Preferences: ${preferences || "surprise me with a varied, warm mix"}. Do not repeat: ${exclude.join(", ") || "none"}.` },
    ], true);
    const validated = CreateAiIdeasResponse.safeParse({ ...JSON.parse(raw), provider: "openai" });
    if (!validated.success || validated.data.ideas.length !== 6 || validated.data.ideas.some(idea =>
      !idea.name.trim() || !idea.description.trim() || !idea.category.trim() || !idea.time.trim() || !idea.cost.trim()
      || idea.tags.length === 0 || idea.materials.length === 0 || idea.instructions.length < 3
    )) throw new Error("AI_INVALID_IDEAS");
    res.json(validated.data);
  } catch (error) {
    req.log.warn({ err: error }, "AI idea generation failed");
    res.status(502).json({ message: "Fresh AI ideas could not be generated right now. Your local catalog is still available." });
  }
});

export default router;