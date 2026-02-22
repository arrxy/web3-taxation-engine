export function filterSelectedTokens(
  tokens: any[],
  selectedAddresses: string[]
) {
  if (!Array.isArray(selectedAddresses)) return [];

  const set = new Set(
    selectedAddresses.map(a => a.toLowerCase())
  );

  return tokens.filter(t =>
    set.has(t.address.toLowerCase())
  );
}