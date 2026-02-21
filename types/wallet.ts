export type RawToken = {
  chainId: string
  valueUSD: number
}

export type RawTransaction = {
  timestamp: number
  txType: "buy" | "sell" | "swap"
  chain: string
}

export type WalletPayload = {
  accountDetails: {
    tokens: RawToken[]
  }
  transactions: RawTransaction[]
}