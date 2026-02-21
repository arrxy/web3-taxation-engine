export async function fetchTrueMarkets(tokens: string[]) {
  const res = await fetch(
    `https://api.truemarkets.ai/crypto/snapshot?symbols=${tokens.join(",")}`,
    {
      headers: {
        Authorization: `Bearer ${process.env.TRUEMARKETS_API_KEY}`
      }
    }
  )

  if (!res.ok) {
    throw new Error(`TrueMarkets error: ${res.status}`)
  }

  return res.json()
}