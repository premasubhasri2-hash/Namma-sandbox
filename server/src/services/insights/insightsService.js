// Read-only summaries for the History and Insights pages. Everything here is
// counting and averaging stored simulation results. No AI and no new numbers.

import { Simulation } from "../../models/Simulation.js";
import { Event } from "../../models/Event.js";

const STRATEGIES = ["reroute", "wait", "no_action_needed"];
const DAYS_SHOWN = 14;

const num = (value) => (Number.isFinite(value) ? value : 0);
const round1 = (value) => Math.round(value * 10) / 10;
const mean = (values) => (values.length === 0 ? 0 : round1(values.reduce((a, b) => a + b, 0) / values.length));

// One row of the history list, from a stored simulation.
export function toSummary(sim) {
  const params = sim.scenarioParameters ?? {};
  return {
    id: String(sim._id),
    title: sim.title,
    createdAt: sim.createdAt,
    recommendedStrategy: sim.recommendedStrategy,
    affectedCount: (sim.affectedDeliveryIds ?? []).length,
    blockedRoadIds: params.blockedRoadIds ?? [],
    slowedRoadIds: Object.keys(params.penaltyMinutes ?? {}),
    durationMinutes: params.durationMinutes ?? null,
    delays: {
      baseline: num(sim.baselineMetrics?.totalDelayMinutes),
      reroute: num(sim.rerouteMetrics?.totalDelayMinutes),
      wait: num(sim.waitMetrics?.totalDelayMinutes),
    },
  };
}

// Pure function: turns stored simulations into the numbers the charts show.
// `now` is a parameter so tests can fix the date.
export function summarizeSimulations(sims, now = new Date()) {
  const byStrategy = STRATEGIES.map((strategy) => ({
    strategy,
    count: sims.filter((s) => s.recommendedStrategy === strategy).length,
  }));

  // Last 14 days, oldest first, including days with no runs.
  const perDay = [];
  for (let i = DAYS_SHOWN - 1; i >= 0; i--) {
    const day = new Date(now.getTime() - i * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    perDay.push({ date: day, count: 0 });
  }
  for (const sim of sims) {
    const day = new Date(sim.createdAt).toISOString().slice(0, 10);
    const slot = perDay.find((d) => d.date === day);
    if (slot) slot.count += 1;
  }

  // Only runs where some delivery was affected tell us anything about the plans.
  const affected = sims.filter((s) => (s.affectedDeliveryIds ?? []).length > 0);
  const delay = (key) => affected.map((s) => num(s[key]?.totalDelayMinutes));
  const avoided = affected
    .filter((s) => s.recommendedStrategy === "reroute")
    .map((s) => num(s.waitMetrics?.totalDelayMinutes) - num(s.rerouteMetrics?.totalDelayMinutes));

  return {
    total: sims.length,
    affectedRuns: affected.length,
    byStrategy,
    perDay,
    averageDelayByPlan: {
      baseline: mean(delay("baselineMetrics")),
      reroute: mean(delay("rerouteMetrics")),
      wait: mean(delay("waitMetrics")),
    },
    reroutesRecommended: avoided.length,
    averageDelayAvoidedMinutes: mean(avoided),
  };
}

export async function getInsightsSummary() {
  const [sims, byCategory, byStatus, eventTotal] = await Promise.all([
    Simulation.find({}, "recommendedStrategy affectedDeliveryIds baselineMetrics rerouteMetrics waitMetrics createdAt")
      .sort({ createdAt: -1 })
      .limit(500)
      .lean(),
    Event.aggregate([{ $group: { _id: "$category", count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
    Event.aggregate([{ $group: { _id: "$verificationStatus", count: { $sum: 1 } } }]),
    Event.countDocuments(),
  ]);

  return {
    simulations: summarizeSimulations(sims),
    events: {
      total: eventTotal,
      byCategory: byCategory.map((r) => ({ category: r._id, count: r.count })),
      byStatus: byStatus.map((r) => ({ status: r._id, count: r.count })),
    },
  };
}

export async function listSimulationSummaries({ page, limit }) {
  const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), 50);
  const safePage = Math.max(Number(page) || 1, 1);
  const [rows, total] = await Promise.all([
    Simulation.find({}, "title createdAt recommendedStrategy affectedDeliveryIds scenarioParameters baselineMetrics rerouteMetrics waitMetrics")
      .sort({ createdAt: -1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit)
      .lean(),
    Simulation.countDocuments(),
  ]);
  return { data: rows.map(toSummary), meta: { total, page: safePage, limit: safeLimit } };
}