import { Router, type Request, type Response } from "express";

const router = Router();

type AiPlanRequest = { text?: unknown };

router.post("/ai/plan", async (req: Request<object, object, AiPlanRequest>, res: Response) => {
  const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";

  if (!text) {
    res.status(400).json({ message: "Tell Dilly Do what you would like help planning." });
    return;
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    res.status(503).json({ message: "Optional AI guidance is not configured for this app yet. Your local planner still works offline." });
    return;
  }

  try {
    const upstream = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "gpt-4.1-mini",
        messages: [
          { role: "system", content: "You are a calm lifestyle planner. Return 3 to 6 short, actionable tasks as a plain newline-separated list. Never include headings, markdown, or commentary." },
          { role: "user", content: text },
        ],
        temperature: 0.6,
      }),
    });

    if (!upstream.ok) {
      req.log.warn({ status: upstream.status }, "AI provider request failed");
      res.status(502).json({ message: "AI guidance is temporarily unavailable. Try the local planner instead." });
      return;
    }

    const payload = await upstream.json() as { choices?: Array<{ message?: { content?: string } }> };
    const plan = payload.choices?.[0]?.message?.content?.trim();
    if (!plan) {
      res.status(502).json({ message: "AI guidance returned an empty plan. Try the local planner instead." });
      return;
    }

    res.json({ plan, provider: "openai" });
  } catch (error) {
    req.log.error({ err: error }, "AI provider request errored");
    res.status(502).json({ message: "AI guidance is temporarily unavailable. Try the local planner instead." });
  }
});

export default router;