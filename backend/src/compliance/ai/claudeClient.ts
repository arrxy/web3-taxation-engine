import axios from "axios";

export async function fetchClaudeComplianceInsights(prompt: string) {
  // Fallback
  if (!process.env.CLAUDE_API_KEY) {
    return (
      "Claude AI insights are currently unavailable. " +
      "Based on your transaction summary, you appear to have taxable crypto events " +
      "during the selected financial year. Please ensure proper record keeping " +
      "and consult a tax professional before filing."
    );
  }

  try {
    const response = await axios.post(
      "https://api.anthropic.com/v1/messages",
      {
        model: "claude-3-haiku-20240307",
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
          "x-api-key": process.env.CLAUDE_API_KEY,
          "anthropic-version": "2023-06-01",
          "content-type": "application/json"
        }
      }
    );

    return response.data.content[0].text;
  } catch (err) {
    console.error("Claude API error:", err);

    return (
      "We were unable to generate AI-based compliance insights at this time. " +
      "Your transaction activity indicates potential taxable events. " +
      "Please review your sell and swap transactions for reporting purposes."
    );
  }
}