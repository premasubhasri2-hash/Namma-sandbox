import test from "node:test";
import assert from "node:assert/strict";
import { summarizeSimulations, toSummary } from "./insightsService.js";

const NOW = new Date("2026-12-02T10:00:00Z");
const sim = (over) => ({
  _id: "a1",
  title: "t",
  createdAt: "2026-12-02T08:00:00Z",
  recommendedStrategy: "reroute",
  affectedDeliveryIds: ["D1"],
  baselineMetrics: { totalDelayMinutes: 0 },
  rerouteMetrics: { totalDelayMinutes: 1 },
  waitMetrics: { totalDelayMinutes: 314 },
  scenarioParameters: { blockedRoadIds: ["R2"], penaltyMinutes: {}, durationMinutes: 120 },
  ...over,
});

test("counts strategies, days and averages from stored runs", () => {
  const s = summarizeSimulations(
    [
      sim({}),
      sim({ createdAt: "2026-12-01T08:00:00Z", rerouteMetrics: { totalDelayMinutes: 11 }, waitMetrics: { totalDelayMinutes: 111 } }),
      sim({ recommendedStrategy: "no_action_needed", affectedDeliveryIds: [] }),
    ],
    NOW,
  );
  assert.equal(s.total, 3);
  assert.deepEqual(s.byStrategy.map((x) => x.count), [2, 0, 1]);
  assert.equal(s.perDay.length, 14);
  assert.equal(s.perDay.at(-1).count, 2);
  assert.equal(s.perDay.at(-2).count, 1);
  assert.equal(s.affectedRuns, 2);
  assert.equal(s.reroutesRecommended, 2);
  assert.equal(s.averageDelayAvoidedMinutes, 206.5); // (313 + 100) / 2
});

test("empty history gives zeros, not errors", () => {
  const s = summarizeSimulations([], NOW);
  assert.equal(s.total, 0);
  assert.equal(s.averageDelayAvoidedMinutes, 0);
});

test("toSummary reads the scenario and delays", () => {
  const row = toSummary(sim({}));
  assert.deepEqual(row.blockedRoadIds, ["R2"]);
  assert.equal(row.durationMinutes, 120);
  assert.equal(row.delays.wait, 314);
});