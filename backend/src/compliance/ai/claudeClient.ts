import axios from "axios";

export async function fetchClaudeComplianceInsights(prompt: string) {
  const apiKey = (process.env.CLAUDE_API_KEY ?? process.env.ANTHROPIC_API_KEY ?? "").trim();
  const preferredModel = (process.env.CLAUDE_MODEL ?? "claude-3-5-haiku-latest").trim();
  const models = Array.from(
    new Set(
      [preferredModel, "claude-3-5-haiku-latest", "claude-3-5-sonnet-latest"].filter(Boolean)
    )
  );

  // Fallback
  if (!apiKey) {
    console.warn("[compliance] Missing Claude API key. Set CLAUDE_API_KEY or ANTHROPIC_API_KEY in backend env.");
    throw new Error("Missing Claude API key");
  }

  let lastError: unknown = null;
  for (const model of models) {
    try {
      const response = await axios.post(
        "https://api.anthropic.com/v1/messages",
        {
          model,
          max_tokens: 1000,
          messages: [
            {
              role: "user",
              content: prompt
            }
          ]
        },
        {
          headers: {
            "x-api-key": apiKey,
            "anthropic-version": "2023-06-01",
            "content-type": "application/json"
          }
        }
      );

      const content = response?.data?.content;
      if (Array.isArray(content) && content.length > 0) {
        const textPart = content.find((p: any) => p?.type === "text" && typeof p?.text === "string");
        if (textPart?.text) return textPart.text;
        if (typeof content[0]?.text === "string") return content[0].text;
      }
      lastError = new Error(`Claude response parse failed for model ${model}`);
    } catch (err) {
      lastError = err;
      const axiosMessage = axios.isAxiosError(err)
        ? `${err.response?.status ?? "unknown"} ${JSON.stringify(err.response?.data ?? err.message)}`
        : String(err);
      console.error(`[compliance] Claude API error for model ${model}:`, axiosMessage);
    }
  }
  throw lastError instanceof Error ? lastError : new Error("Claude compliance insights unavailable");
}
