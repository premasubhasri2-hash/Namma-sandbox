import { useMemo } from 'react'
import { Link, useParams } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Play } from 'lucide-react'
import { Button } from '@/components/ui/button'
import StrategyPill from '@/components/StrategyPill'
import TwinMap from '@/components/TwinMap'
import { api } from '@/lib/api'
import { formatWhen } from '@/lib/events'
import { buildOverlay } from '@/lib/overlay'

const show = (value, suffix = '') => (value === undefined || value === null ? '-' : `${value}${suffix}`)

const ROWS = [
  ['Deliveries served', 'deliveriesServed', ''],
  ['Late deliveries', 'lateCount', ''],
  ['Total lateness', 'totalDelayMinutes', ' min'],
  ['Distance', 'totalKm', ' km'],
  ['Vehicle time', 'totalVehicleMinutes', ' min'],
  ['Estimated cost', 'estimatedCost', ''],
]

export default function SimulationDetailPage() {
  const { id } = useParams()
  const simQuery = useQuery({ queryKey: ['simulation', id], queryFn: async () => (await api.get(`/simulations/${id}`)).data })
  const twinQuery = useQuery({ queryKey: ['twin'], queryFn: async () => (await api.get('/twin/state')).data })

  const sim = simQuery.data
  const twin = twinQuery.data
  const overlay = useMemo(() => (sim ? buildOverlay(sim) : { closed: [], slow: [], reroute: [] }), [sim])
  const roadNames = useMemo(() => new Map((twin?.network.roads ?? []).map((r) => [r.id, r.name])), [twin])

  if (simQuery.isPending) return <p className="p-8 text-muted-foreground">Loading simulation...</p>
  if (simQuery.isError) {
    return (
      <main className="mx-auto w-full max-w-3xl space-y-3 px-6 py-8">
        <p className="text-destructive">Could not load this simulation: {simQuery.error.message}</p>
        <Link to="/simulations" className="text-primary underline">
          Back to history
        </Link>
      </main>
    )
  }

  const params = sim.scenarioParameters ?? {}
  const blocked = params.blockedRoadIds ?? []
  const name = (roadId) => roadNames.get(roadId) ?? roadId
  const plans = [
    ['Normal', sim.baselineMetrics],
    ['Reroute', sim.rerouteMetrics],
    ['Wait', sim.waitMetrics],
  ]
  const assumptions = sim.result?.assumptions ?? []
  const rerun = blocked.length
    ? `${blocked.map(name).join(' and ')} is blocked${params.durationMinutes ? ` for ${params.durationMinutes} minutes` : ''}`
    : null

  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 px-6 py-8">
      <Link to="/simulations" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> All simulations
      </Link>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <StrategyPill strategy={sim.recommendedStrategy} />
          <span className="text-sm text-muted-foreground">{formatWhen(sim.createdAt)}</span>
        </div>
        <h1 className="font-heading text-3xl font-bold tracking-tight">{sim.title}</h1>
        <p className="text-muted-foreground">
          {blocked.length > 0 && `${blocked.map(name).join(', ')} closed`}
          {Object.keys(params.penaltyMinutes ?? {}).length > 0 &&
            `${blocked.length > 0 ? ', ' : ''}${Object.keys(params.penaltyMinutes).map(name).join(', ')} slowed`}
          {params.durationMinutes ? ` for ${params.durationMinutes} minutes` : ''}
          {sim.affectedDeliveryIds.length > 0
            ? `. Affects ${sim.affectedDeliveryIds.join(', ')}.`
            : '. No planned delivery uses the affected roads.'}
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <TwinMap twin={twin} overlay={overlay} className="h-[460px] w-full overflow-hidden rounded-md border" />

        <div className="space-y-6">
          <div className="overflow-x-auto">
            <table className="w-full text-[15px]">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="py-2 pr-3 font-medium" />
                  {plans.map(([label]) => (
                    <th key={label} className="px-2 py-2 text-right font-semibold text-foreground">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ROWS.map(([label, key, suffix]) => (
                  <tr key={key} className="border-b">
                    <td className="py-2.5 pr-3 text-muted-foreground">{label}</td>
                    {plans.map(([plan, metrics]) => (
                      <td key={plan} className="px-2 py-2.5 text-right tabular-nums">
                        {show(metrics?.[key], suffix)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {rerun && (
            <Button asChild variant="outline" className="h-11 w-full">
              <Link to={`/?q=${encodeURIComponent(rerun)}`}>
                <Play /> Run this again in the twin
              </Link>
            </Button>
          )}

          {assumptions.length > 0 && (
            <details className="text-sm text-muted-foreground">
              <summary className="cursor-pointer font-medium text-foreground">Assumptions</summary>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                {assumptions.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </details>
          )}
        </div>
      </div>
    </main>
  )
}