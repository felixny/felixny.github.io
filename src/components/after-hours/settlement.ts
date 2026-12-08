const expense = 38849;
const credit = 4000;

export const initialLedger = { count: 3, applyCredit: false };
export type LedgerInput = typeof initialLedger;
export const housemates = ["You", "Alex", "Sam", "Jamie"];

const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export function formatCents(cents: number) {
  return dollars.format(cents / 100);
}

export function settleSample({ count, applyCredit }: LedgerInput) {
  const total = expense - (applyCredit ? credit : 0);
  const share = Math.floor(total / count);
  const remainder = total % count;
  return { total, shares: housemates.slice(0, count).map((name, index) => ({ name, amount: share + (index < remainder ? 1 : 0) })) };
}
