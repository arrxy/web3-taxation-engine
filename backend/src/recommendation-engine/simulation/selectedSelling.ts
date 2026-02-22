type Token = {
  symbol: string;
  valueUSD: number;
};

export function simulateSellOverTime(
  tokens: Token[],
  months: number
) {
    console.log("months", months)
  const monthlyFraction = 1 / months;
  let remaining = [...tokens];

  const schedule: {
    month: number;
    soldUSD: number;
    remainingUSD: number;
    }[] = [];

  for (let m = 1; m <= months; m++) {
    let sold = 0;

    remaining = remaining.map(t => {
      const sellAmt = t.valueUSD * monthlyFraction;
      sold += sellAmt;

      return {
        ...t,
        valueUSD: t.valueUSD - sellAmt
      };
    });

    schedule.push({
      month: m,
      soldUSD: round(sold),
      remainingUSD: round(
        remaining.reduce((s, t) => s + t.valueUSD, 0)
      )
    });
  }

  const finalPortfolioValueUSD =
  schedule[schedule.length - 1]?.remainingUSD ?? 0;

return {
  scenario: "sell_over_time",
  months,
  tokens: tokens.map(t => t.symbol),
  finalPortfolioValueUSD,
  schedule
};
//   return {
//     scenario: "sell_over_time",
//     months,
//     tokens: tokens.map(t => t.symbol),
//     schedule
//   };
}

function round(n: number) {
  return Math.round(n * 100) / 100;
}