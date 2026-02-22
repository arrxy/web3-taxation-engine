import axios from "axios";

const NEMOTRON_BASE_URL = "https://integrate.api.nvidia.com/v1";
const NEMOTRON_MODEL = "nvidia/nvidia-nemotron-nano-9b-v2";

export async function fetchAIInsights(summary: any) {
  const apiKey = process.env.NEMOTRON_API_KEY;
  if (!apiKey) {
    throw new Error("NEMOTRON_API_KEY missing");
  }

  const prompt = buildPrompt(summary);

  const res = await axios.post(
    `${NEMOTRON_BASE_URL}/chat/completions`,
    {
      model: NEMOTRON_MODEL,
      messages: [
        {
          role: "system",
          content: "You are an AI portfolio intelligence assistant. Respond only with valid JSON."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      temperature: 0.2,
      max_tokens: 1000
    },
    {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      timeout: 15000
    }
  );

  return parseNemotronResponse(res.data);
}

function buildPrompt(summary: any) {
  return `
Analyze the following crypto portfolio and scenario result.

Return JSON ONLY with this format:
{
  "risk_summary": string,
  "behavioral_insights": string,
  "exposure_analysis": string,
  "actionable_insights": string[]
}

Rules:
- No financial advice
- No token recommendations
- Clear, concise language

Input:
${JSON.stringify(summary, null, 2)}
`;
}

function parseNemotronResponse(data: any) {
  const msg = data?.choices?.[0]?.message;
  const text = msg?.content || msg?.reasoning_content || "";

  try {
    return JSON.parse(text);
  } catch {
    return { raw: text };
  }
}