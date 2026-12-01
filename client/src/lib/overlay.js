// Turns a saved simulation into "which roads to colour on the map":
//   closed  : roads the scenario blocks (red)
//   slow    : roads with a travel-time penalty (amber)
//   reroute : roads used by the reroute plan for the affected deliveries (purple)
export function buildOverlay(simulation) {
  if (!simulation?.result) return { closed: [], slow: [], reroute: [] }

  const { scenario, affectedDeliveryIds, reroute } = simulation.result
  const affected = new Set(affectedDeliveryIds)
  const rerouteRoads = new Set()

  for (const assignment of reroute.assignments) {
    for (const stop of assignment.stops) {
      if (affected.has(stop.deliveryId)) stop.routeRoadIds.forEach((id) => rerouteRoads.add(id))
    }
  }

  return {
    closed: scenario.blockedRoadIds ?? [],
    slow: Object.keys(scenario.penaltyMinutes ?? {}),
    reroute: [...rerouteRoads],
  }
}
