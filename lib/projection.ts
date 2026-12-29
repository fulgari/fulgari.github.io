// Home CFO public sandbox. Cash flows and balances use integer fen.
// Input limits keep all intermediate products within Number.MAX_SAFE_INTEGER.
export const sample = {
  cash: 90000,
  invested: 300000,
  monthly: 5000,
  expenses: 10000,
  months: 6,
  earmarked: 0,
  returnTenths: 30,
  years: 10,
  goal: 1000000,
  shock: 0,
};
export type Plan = typeof sample;
function round(value: number) {
  return Math.sign(value) * Math.round(Math.abs(value));
}
export function project(p: Plan) {
  const reserve = 100 * (p.expenses * p.months + p.earmarked);
  const gap = Math.max(0, reserve - p.cash * 100);
  const liquid = Math.max(0, p.cash * 100 - reserve);
  const loss = p.invested * p.shock;
  const start = p.invested * 100 - loss + liquid;
  const goal = p.goal * 100;
  function path(payment: number, rate: number) {
    let value = start,
      due = gap;
    const points = [start];
    for (let k = 1; k <= p.years * 12; k++) {
      const restore = Math.min(payment, due);
      due -= restore;
      value += round((value * rate) / 12000) + payment - restore;
      if (k % 12 === 0) points.push(value);
    }
    return { end: value, points, due };
  }
  const plan = path(p.monthly * 100, p.returnTenths);
  const flat = path(p.monthly * 100, 0);
  function enough(payment: number) {
    const r = path(payment, p.returnTenths);
    return !r.due && r.end >= goal;
  }
  // Find the smallest whole-fen monthly contribution. Double the upper bound only as needed.
  let lo = 0,
    hi = 100;
  while (!enough(hi)) hi *= 2;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (enough(mid)) hi = mid;
    else lo = mid + 1;
  }
  return {
    plan,
    flat,
    goal,
    start,
    loss,
    liquid,
    reserve,
    gap,
    required: lo,
    delta: plan.end - goal,
  };
}
