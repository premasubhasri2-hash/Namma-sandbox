export const STRATEGY = {
  reroute: { label: 'Reroute', color: '#7A2E8E', style: 'bg-primary text-primary-foreground' },
  wait: { label: 'Wait', color: '#D93A2B', style: 'bg-stop text-white' },
  no_action_needed: { label: 'No action needed', color: '#1E8A52', style: 'bg-go text-white' },
}

export const strategyOf = (value) => STRATEGY[value] ?? STRATEGY.no_action_needed

// "Northern Cross closed for 120 min", using road names from the twin when known.
export function describeScenario(row, roadNames) {
  const name = (id) => roadNames?.get(id) ?? id
  const parts = []
  if (row.blockedRoadIds?.length) parts.push(`${row.blockedRoadIds.map(name).join(', ')} closed`)
  if (row.slowedRoadIds?.length) parts.push(`${row.slowedRoadIds.map(name).join(', ')} slowed`)
  const what = parts.length ? parts.join(', ') : 'No road affected'
  return row.durationMinutes ? `${what} for ${row.durationMinutes} min` : what
}
