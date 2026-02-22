export function filterTransactionsByFY(
  transactions: any[],
  fyStartYear: number
) {
  const start = new Date(`${fyStartYear}-04-01T00:00:00Z`).getTime();
  const end = new Date(`${fyStartYear + 1}-03-31T23:59:59Z`).getTime();

  return (transactions ?? []).filter((tx) => {
    const rawTs = Number(tx?.timestamp ?? 0);
    const ts = rawTs < 1e12 ? rawTs * 1000 : rawTs;
    return ts >= start && ts <= end;
  });
}

/** FY is April–March. Returns up to maxYears FY start years (current, current-1, ...) that have activity; always includes current year so at least one option exists. */
export function getAvailableFinancialYears(transactions: any[], maxYears = 3): number[] {
  const currentYear = new Date().getUTCFullYear();
  const candidates = Array.from({ length: maxYears }, (_, i) => currentYear - i);
  const withActivity = candidates.filter((fyStartYear) => filterTransactionsByFY(transactions ?? [], fyStartYear).length > 0);
  return withActivity.length > 0 ? withActivity : [currentYear];
}
