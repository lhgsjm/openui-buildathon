export type QuotaItem = {
  name: string;
  kind: "trial" | "credits" | "reset" | "renewal";
  allowance: string;
  usedPercent: number;
  dueInDays: number;
  action: string;
};

const DEMO: QuotaItem[] = [
  { name: "Design tool trial", kind: "trial", allowance: "14-day trial", usedPercent: 86, dueInDays: 2, action: "Export prototypes, then cancel or upgrade" },
  { name: "AI API credits", kind: "credits", allowance: "3,000 free calls / month", usedPercent: 72, dueInDays: 5, action: "Spend on the demo build before reset" },
  { name: "Cloud free tier", kind: "reset", allowance: "$100 starting credit", usedPercent: 18, dueInDays: 21, action: "Check budget alert and idle resources" },
  { name: "Video generation credits", kind: "credits", allowance: "930 credits", usedPercent: 64, dueInDays: 1, action: "Generate the contest demo today" },
  { name: "Hosting allowance", kind: "renewal", allowance: "100 GB / month", usedPercent: 41, dueInDays: 29, action: "No action this week" },
];

export function urgency(days: number): "red" | "yellow" | "green" {
  if (days <= 7) return "red";
  if (days <= 30) return "yellow";
  return "green";
}

export function quotaRadar(horizonDays = 30, now = new Date()) {
  const items = DEMO.filter((i) => i.dueInDays <= horizonDays)
    .sort((a, b) => a.dueInDays - b.dueInDays)
    .map((i) => ({
      ...i,
      urgency: urgency(i.dueInDays),
      dueDate: new Date(now.getTime() + i.dueInDays * 86400000).toISOString().slice(0, 10),
      remainingPercent: 100 - i.usedPercent,
    }));
  return {
    generatedAt: now.toISOString(),
    horizonDays,
    summary: {
      total: items.length,
      dueThisWeek: items.filter((i) => i.dueInDays <= 7).length,
      atRiskCredits: items.filter((i) => i.kind === "credits" && i.dueInDays <= 7).length,
    },
    items,
    note: "Demo workspace with relative dates; connect your own services to replace it.",
  };
}
