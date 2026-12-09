import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { useMutation, useQuery } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import AgentPipeline from '@/components/AgentPipeline'
import MapLegend from '@/components/MapLegend'
import RainOverlay from '@/components/RainOverlay'
import ResultPanel from '@/components/ResultPanel'
import TwinMap from '@/components/TwinMap'
import { api } from '@/lib/api'
import { buildOverlay } from '@/lib/overlay'

const SUGGESTIONS = [
  'Northern Cross is blocked by waterlogging for 120 minutes',
  'Central Connector is blocked for 90 minutes',
  'East Rise is slowed by 20 extra minutes per trip for 3 hours',
]

const NO_OVERLAY = { closed: [], slow: [], reroute: [] }

// The path each van drives: depot, then every road of its stops in order.
// After a simulation, vans follow the reroute plan; before, the normal plan.
function vanRoutesFor(twin, simulation) {
  if (!twin) return []
  const assignments = simulation?.result?.reroute?.assignments ?? twin.baselinePlan.assignments
  const position = new Map(twin.network.nodes.map((n) => [n.id, [n.lng, n.lat]]))
  return assignments
    .map((assignment) => {
      const nodeIds = [twin.depotNodeId]
      for (const stop of assignment.stops) nodeIds.push(...stop.routeNodes.slice(1))
      return { vehicleId: assignment.vehicleId, coords: nodeIds.map((id) => position.get(id)) }
    })
    .filter((route) => route.coords.length > 1)
}

// Asks the orchestrator to plan, simulate, analyse and explain, then loads the
// saved simulation so the map can colour the roads involved.
async function runScenario(text) {
  const orchestration = (await api.post('/ai/orchestrate', { text })).data
  let simulation = null
  if (orchestration.simulation?.id) {
    simulation = (await api.get(`/simulations/${orchestration.simulation.id}`)).data
  }
  return { orchestration, simulation }
}

export default function TwinPage() {
  const [params] = useSearchParams()
  const [text, setText] = useState(params.get('q') ?? 'What if Northern Cross is blocked for 2 hours?')

  const twinQuery = useQuery({ queryKey: ['twin'], queryFn: async () => (await api.get('/twin/state')).data })
  const run = useMutation({ mutationFn: runScenario, onError: (error) => toast.error(error.message) })

  const overlay = useMemo(() => (run.data ? buildOverlay(run.data.simulation) : NO_OVERLAY), [run.data])
  const result = run.data?.orchestration
  const twin = twinQuery.data
  const raining = Boolean(result?.completed && /water|flood|rain/i.test(result.input ?? ''))
  const vanRoutes = useMemo(() => vanRoutesFor(twin, run.data?.simulation), [twin, run.data])

  return (
    <div className="flex grow flex-wrap">
      <main className="relative min-w-0 flex-[2.2_1_640px]">
        <TwinMap twin={twin} overlay={overlay} vanRoutes={vanRoutes} className="h-[calc(100vh-4.5rem)] min-h-[520px] w-full" />
        <RainOverlay active={raining} />
        <MapLegend />
        {twinQuery.isError && (
          <p className="absolute left-1/2 top-4 -translate-x-1/2 rounded-md bg-card px-3 py-2 text-sm text-destructive shadow">
            Could not load the network: {twinQuery.error.message}
          </p>
        )}
        <p className="pointer-events-none absolute bottom-7 left-4 rounded bg-card/90 px-2 py-1 text-xs text-muted-foreground">
          {twin?.dataLabel ?? 'Loading the network...'}
        </p>
      </main>

      <aside className="flex min-w-0 max-w-[480px] flex-[1_1_380px] flex-col gap-6 border-l bg-card p-7">
        <div className="space-y-2.5">
          <Label htmlFor="ask" className="font-heading text-xl font-bold tracking-tight">
            Ask the twin
          </Label>
          <Textarea id="ask" rows={3} value={text} onChange={(e) => setText(e.target.value)} className="text-base" />
          <Button className="h-12 w-full text-base" disabled={run.isPending || text.trim().length < 5} onClick={() => run.mutate(text.trim())}>
            {run.isPending ? 'Running the agents...' : 'Run simulation'}
          </Button>
        </div>

        {!result && !run.isPending && (
          <div className="space-y-6 border-t pt-5">
            <div className="space-y-2.5">
              <p className="text-sm font-semibold">Try one of these</p>
              <div className="flex flex-col gap-2">
                {SUGGESTIONS.map((line) => (
                  <button
                    key={line}
                    type="button"
                    onClick={() => setText(line)}
                    className="rounded-md border px-3 py-2 text-left text-sm hover:border-primary hover:bg-muted/50"
                  >
                    {line}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-3">
              <p className="text-sm font-semibold">What happens when you run it</p>
              <AgentPipeline />
            </div>
          </div>
        )}

        {run.isPending && (
          <div className="space-y-3 border-t pt-5">
            <p className="text-sm font-semibold">Working through the agents in order</p>
            <AgentPipeline running />
          </div>
        )}

        {result && result.completed && <ResultPanel result={result} />}

        {result && !result.completed && (
          <p className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm">{result.stoppedBecause}</p>
        )}
      </aside>
    </div>
  )
}