// Fictional US cents per active hour. Each step doubles CPU and RAM.
export const rates = {
  Compute: [4, 8, 16, 32],
  Database: [7, 14, 28, 56],
  Cache: [3, 6, 12, 24],
};
export const sizes = ["Small", "Medium", "Large", "XL"];
export const cost = (r) => rates[r.type][r.size] * r.hours;
export const total = (rows) => rows.reduce((sum, r) => sum + cost(r), 0);
export const idle = (r) => r.hours > 0 && Math.max(r.cpu, r.memory) < 10;

export function recommendation(r) {
  if (!r.hours) return null;
  if (idle(r))
    return {
      action: "Pause",
      reason: "CPU and memory below 10%",
      next: { ...r, hours: 0 },
      saving: cost(r),
    };
  const peak = Math.max(r.cpu, r.memory);
  if (r.size > 0 && peak * 2 <= 75) {
    const next = {
      ...r,
      size: r.size - 1,
      cpu: r.cpu * 2,
      memory: r.memory * 2,
    };
    return {
      action: "Downsize",
      reason:
        sizes[r.size] +
        " → " +
        sizes[next.size] +
        " · " +
        peak * 2 +
        "% projected peak",
      next,
      saving: cost(r) - cost(next),
    };
  }
  return null;
}
export function analyze(rows) {
  const tips = rows
    .flatMap((row) => {
      const tip = recommendation(row);
      return tip ? [tip] : [];
    })
    .sort((a, b) => b.saving - a.saving);
  return {
    tips,
    bill: total(rows),
    savings: tips.reduce((sum, t) => sum + t.saving, 0),
    idleCount: rows.filter(idle).length,
  };
}
export function sample() {
  const rows = [
    ["checkout-api", "Compute", 3, 730, 61, 47],
    ["orders-primary", "Database", 3, 730, 54, 72],
    ["staging-worker", "Compute", 2, 730, 3, 6],
    ["session-cache", "Cache", 2, 730, 18, 32],
    ["analytics-replica", "Database", 2, 620, 22, 31],
    ["web-frontend", "Compute", 2, 730, 42, 26],
    ["build-runner", "Compute", 1, 320, 6, 4],
    ["search-cache", "Cache", 1, 730, 20, 65],
  ];
  return {
    budget: 1100,
    rows: rows.map(([name, type, size, hours, cpu, memory], i) => ({
      id: "demo-" + i,
      name,
      type,
      size,
      hours,
      cpu,
      memory,
    })),
  };
}

// Each independent resource contributes at most one change per pass.
// No k changes can save more than the k largest savings combined.
export function budgetPlan(rows, budget) {
  const { bill, tips } = analyze(rows);
  const selected = new Map();
  let remaining = bill - budget * 100;
  for (const tip of tips) {
    if (remaining <= 0) break;
    selected.set(tip.next.id, tip.next);
    remaining -= tip.saving;
  }
  return {
    shortfall: Math.max(0, remaining),
    count: selected.size,
    proposed: rows.map((r) => selected.get(r.id) || r),
  };
}
