import { NextRequest, NextResponse } from "next/server";

const rateLimit = new Map<string, { count: number; resetAt: number }>();
const WINDOW_MS = 60_000;
const MAX_REQUESTS = 10;

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimit.get(ip);

  if (!entry || now > entry.resetAt) {
    rateLimit.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }

  if (entry.count >= MAX_REQUESTS) return true;
  entry.count += 1;
  return false;
}

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    if (isRateLimited(ip)) {
      return NextResponse.json(
        { error: "Too many requests. Please wait a minute and try again." },
        { status: 429 }
      );
    }

    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "Server missing GROQ_API_KEY in environment variables." },
        { status: 500 }
      );
    }

    const body = await req.json();
    const topic = typeof body.topic === "string" ? body.topic.trim() : "";
    const format =
      typeof body.format === "string" ? body.format.trim() : "Original Song / Music Video";

    if (!topic || topic.length < 3) {
      return NextResponse.json(
        { error: "Please enter a short description of your song or film concept." },
        { status: 400 }
      );
    }

    const model = process.env.GROQ_MODEL || "llama-3.3-70b-versatile";

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.8,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content: `You are a YouTube growth strategist and creative producer for an AI film and music studio.
Always respond with valid JSON matching this exact structure:
{
  "titles": [
    { "angle": "Curiosity Hook", "text": "..." },
    { "angle": "Atmospheric / Cinematic", "text": "..." },
    { "angle": "Search & Discovery", "text": "..." },
    { "angle": "Emotional / Story-Driven", "text": "..." },
    { "angle": "Short & Punchy", "text": "..." }
  ],
  "description": "Ready-to-paste YouTube description with a 2-line hook, Credits & Timestamps placeholders, and CTA.",
  "hashtags": ["#tag1", "#tag2"],
  "tags": ["search tag 1", "search tag 2"]
}
Rules:
- Provide exactly 5 titles; keep at least 3 under 60 characters for mobile display.
- Provide 10 hashtags (each starting with #).
- Provide 12 comma-ready YouTube Studio tags (no #).`,
          },
          {
            role: "user",
            content: `Generate a complete YouTube release metadata kit.\nFormat: ${format}\nConcept / Vibe / Details: ${topic}`,
          },
        ],
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error("Groq API error:", errText);
      return NextResponse.json(
        { error: "Failed to generate ideas from AI provider. Please try again." },
        { status: 502 }
      );
    }

    const data = await response.json();
    const rawText = data?.choices?.[0]?.message?.content;

    if (!rawText) {
      return NextResponse.json(
        { error: "Empty response received from AI model." },
        { status: 502 }
      );
    }

    const parsed = JSON.parse(rawText);

    if (
      !Array.isArray(parsed.titles) ||
      typeof parsed.description !== "string" ||
      !Array.isArray(parsed.hashtags) ||
      !Array.isArray(parsed.tags)
    ) {
      return NextResponse.json(
        { error: "AI returned an unexpected format. Please try again." },
        { status: 502 }
      );
    }

    return NextResponse.json(parsed);
  } catch (err) {
    console.error("Route error:", err);
    return NextResponse.json(
      { error: "Something went wrong while generating your release kit." },
      { status: 500 }
    );
  }
}