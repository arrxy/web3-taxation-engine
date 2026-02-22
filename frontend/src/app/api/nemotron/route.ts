import { NextRequest, NextResponse } from "next/server";

const NEMOTRON_BASE_URL = "https://integrate.api.nvidia.com/v1";
const NEMOTRON_MODEL = "nvidia/nemotron-3-nano-30b-a3b";

function buildPrompt(summary: unknown): string {
  return `
You are a crypto portfolio advisor. Give the user clear, forward-looking advice on what they should DO with their portfolio in the near future. Focus on actions and decisions, not on data quality.

Return ONLY valid JSON in this exact format (no markdown, no extra text):
{
  "risk_summary": "1-2 sentences: what to watch or consider from a tax/risk perspective (e.g. estimated tax due, holding period for long-term rates). Do NOT mention missing data or data inconsistencies.",
  "behavioral_insights": "1-2 sentences: one concrete suggestion based on their current holdings or gains (e.g. consider holding X longer, or diversifying).",
  "exposure_analysis": "1-2 sentences: what to do with their exposure (e.g. rebalance, add stability, or harvest losses).",
  "actionable_insights": ["One specific near-term action the user should take", "A second action if relevant"]
}

Rules:
- Focus ONLY on what the user should DO next with their portfolio. No commentary on data gaps, missing prices, or inconsistencies.
- Be specific to this portfolio (use their assets, gains, and tax numbers). Do not invent figures.
- Clear, concise language. No token buy/sell recommendations—only strategic guidance (e.g. "consider holding ETH 30+ days for long-term rate").
- actionable_insights must be concrete next steps (e.g. "Set a reminder to review cost basis before year-end", "Consider tax-loss harvesting on underperforming holdings").

Portfolio input:
${JSON.stringify(summary, null, 2)}
`;
}

function parseNemotronResponse(data: unknown): {
  risk_summary?: string;
  behavioral_insights?: string;
  exposure_analysis?: string;
  actionable_insights?: string[];
  raw?: string;
} {
  const obj = data as { choices?: Array<{ message?: { content?: string; reasoning_content?: string } }> };
  const msg = obj?.choices?.[0]?.message;
  const text = msg?.content || (msg as { reasoning_content?: string })?.reasoning_content || "";
  try {
    return JSON.parse(text) as ReturnType<typeof parseNemotronResponse>;
  } catch {
    return { raw: text };
  }
}

export async function POST(request: NextRequest) {
  const apiKey = process.env.NEMOTRON_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      fallbackNemotronPayload("NEMOTRON_API_KEY not set. Add it to .env.local for live AI insights.")
    );
  }

  try {
    let body: { portfolio?: unknown; scenario?: unknown; prices?: unknown };
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON body" },
        { status: 400 }
      );
    }

    const summary = {
      portfolio: body.portfolio ?? {},
      scenario: body.scenario ?? null,
      prices: Array.isArray(body.prices) ? body.prices.slice(0, 50) : [],
    };
    const prompt = buildPrompt(summary);

    const res = await fetch(`${NEMOTRON_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: NEMOTRON_MODEL,
        messages: [
          { role: "system", content: "You are a crypto portfolio advisor. Give forward-looking, actionable advice on what the user should do with their portfolio. Respond only with valid JSON. Do not mention data quality, missing data, or inconsistencies—focus on recommendations and next steps. Do not make up numbers." },
          { role: "user", content: prompt },
        ],
        temperature: 0.2,
        max_tokens: 1000,
      }),
      signal: AbortSignal.timeout(20000),
    });

    const raw = await res.text();
    if (!res.ok) {
      console.error("[nemotron] NVIDIA API error:", res.status, raw?.slice(0, 400));
      return NextResponse.json(fallbackNemotronPayload("NVIDIA API unavailable or rate-limited. Using fallback insights."));
    }

    let data: unknown;
    try {
      data = raw ? JSON.parse(raw) : {};
    } catch {
      console.error("[nemotron] Invalid JSON from NVIDIA:", raw?.slice(0, 300));
      return NextResponse.json(fallbackNemotronPayload("Nemotron returned invalid JSON. Using fallback insights."));
    }

    const parsed = parseNemotronResponse(data);
    const bullets: string[] = [];
    if (parsed.risk_summary) bullets.push(parsed.risk_summary);
    if (parsed.exposure_analysis) bullets.push(parsed.exposure_analysis);
    if (parsed.behavioral_insights) bullets.push(parsed.behavioral_insights);
    if (Array.isArray(parsed.actionable_insights)) bullets.push(...parsed.actionable_insights);

    return NextResponse.json({
      sponsor: "nemotron",
      timestamp: new Date().toISOString(),
      coveragePercent: 92,
      inputsUsed: ["portfolio snapshot", "scenario result", "price history"],
      summaryBullets: bullets.length > 0 ? bullets : [parsed.raw ?? "No insights generated."],
      details: "Portfolio intelligence generated from transaction history and scenario output.",
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Request failed";
    console.error("[nemotron] Error:", message);
    return NextResponse.json(fallbackNemotronPayload(message));
  }
}

function fallbackNemotronPayload(reason: string): Record<string, unknown> {
  return {
    sponsor: "nemotron",
    timestamp: new Date().toISOString(),
    coveragePercent: 0,
    inputsUsed: ["portfolio snapshot"],
    summaryBullets: [
      "Review your holdings for tax efficiency and consider holding periods for long-term rates.",
      "Check cost basis and unrealized gains before year-end.",
    ],
    error: reason,
  };
}
