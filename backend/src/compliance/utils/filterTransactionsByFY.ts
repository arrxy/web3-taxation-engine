export function filterTransactionsByFY(
  transactions: any[],
  fyStartYear: number
) {
  const start = new Date(`${fyStartYear}-04-01T00:00:00Z`).getTime();
  const end = new Date(`${fyStartYear + 1}-03-31T23:59:59Z`).getTime();

  return transactions.filter(tx => {
    return tx.timestamp >= start && tx.timestamp <= end;
  });
}