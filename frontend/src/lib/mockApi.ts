const SPONSOR_FAIL_RATE = 0.15;
const NON_SPONSOR_FAIL_RATE = 0.05;
const MIN_LATENCY_MS = 300;
const MAX_LATENCY_MS = 1200;

function randomBetween(min: number, max: number): number {
  return Math.random() * (max - min) + min;
}

function shouldFail(isSponsor: boolean): boolean {
  return Math.random() < (isSponsor ? SPONSOR_FAIL_RATE : NON_SPONSOR_FAIL_RATE);
}

export function delay(ms?: number): Promise<void> {
  const t = ms ?? randomBetween(MIN_LATENCY_MS, MAX_LATENCY_MS);
  return new Promise((r) => setTimeout(r, t));
}

export function maybeFail(isSponsor: boolean, message = "Service temporarily unavailable"): void {
  if (shouldFail(isSponsor)) throw new Error(message);
}

export function wrapSponsor<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  return fn().catch(() => fallback);
}
