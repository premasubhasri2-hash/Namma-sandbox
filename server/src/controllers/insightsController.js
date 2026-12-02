import * as insights from "../services/insights/insightsService.js";

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export const summary = wrap(async (req, res) => {
  res.json({ data: await insights.getInsightsSummary() });
});

export const simulations = wrap(async (req, res) => {
  res.json(await insights.listSimulationSummaries(req.query));
});