export function buildClaudeCompliancePrompt(
  financialYear: string,
  summary: any
) {
  return `
You are a crypto tax compliance analysis engine.

Analyze the user's crypto activity for Financial Year ${financialYear}.

Interpret the data strictly from a regulatory perspective.
Focus on taxable events, reporting obligations, and compliance exposure.
Be specific to the assets held by the user

Return ONLY valid JSON with the following structure:

{
  "complianceOverview": string[],
  "taxableEventsDetected": string[],
  "complianceRiskFlags": string[],
  "requiredActions": string[]
}

Tax rules to apply:
- Sell transactions are taxable events.
- Crypto-to-crypto swaps are taxable events.
- High sell frequency may increase reporting scrutiny.
- Any non-zero sell or swap count means taxable activity occurred.

Activity Data:
${JSON.stringify(summary, null, 2)}
`;
}

// Rules:
// - No paragraphs
// - Give small explanations
// - No advisory tone
// - Neutral, regulatory language only
// - Base reasoning ONLY on provided numbers