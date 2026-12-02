import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'motion/react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import StrategyPill from '@/components/StrategyPill'
import { api } from '@/lib/api'
import { formatWhen } from '@/lib/events'
import { describeScenario } from '@/lib/simulations'

const PAGE_SIZE = 10

export default function SimulationsPage() {
  const [page, setPage] = useState(1)

  const query = useQuery({
    queryKey: ['simulations', page],
    queryFn: () => api.get(`/insights/simulations?page=${page}&limit=${PAGE_SIZE}`),
    placeholderData: (previous) => previous,
  })
  const twinQuery = useQuery({ queryKey: ['twin'], queryFn: async () => (await api.get('/twin/state')).data })
  const roadNames = useMemo(() => new Map((twinQuery.data?.network.roads ?? []).map((r) => [r.id, r.name])), [twinQuery.data])

  const rows = query.data?.data ?? []
  const total = query.data?.meta?.total ?? 0
  const pages = Math.max(Math.ceil(total / PAGE_SIZE), 1)

  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 px-6 py-8">
      <div>
        <h1 className="font-heading text-3xl font-bold tracking-tight">Simulation history</h1>
        <p className="mt-1 text-muted-foreground">Every what-if run, with what the engine recommended and how late each plan would be.</p>
      </div>

      {query.isError && <p className="text-destructive">Could not load history: {query.error.message}</p>}
      {query.isPending && <p className="text-muted-foreground">Loading history...</p>}

      {query.isSuccess && rows.length === 0 && (
        <div className="border-t py-12 text-center">
          <p className="font-semibold">No simulations yet.</p>
          <p className="mt-1 text-muted-foreground">
            Run a scenario on the{' '}
            <Link to="/" className="text-primary underline">
              Twin page
            </Link>{' '}
            and it will appear here.
          </p>
        </div>
      )}

      {rows.length > 0 && (
        <motion.ul
          key={page}
          className="divide-y border-y"
          initial="hidden"
          animate="show"
          variants={{ show: { transition: { staggerChildren: 0.04 } } }}
        >
          {rows.map((row) => (
            <motion.li key={row.id} variants={{ hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0 } }}>
              <Link to={`/simulations/${row.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-4 hover:bg-muted/50 sm:px-2">
                <span className="min-w-0 grow space-y-1">
                  <span className="block font-semibold">{describeScenario(row, roadNames)}</span>
                  <span className="block text-sm text-muted-foreground">
                    {formatWhen(row.createdAt)}, {row.affectedCount} {row.affectedCount === 1 ? 'delivery' : 'deliveries'} affected
                  </span>
                </span>
                <span className="text-sm tabular-nums text-muted-foreground">
                  Reroute {row.delays.reroute} min, wait {row.delays.wait} min late
                </span>
                <StrategyPill strategy={row.recommendedStrategy} />
              </Link>
            </motion.li>
          ))}
        </motion.ul>
      )}

      {total > PAGE_SIZE && (
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            Page {page} of {pages}, {total} runs
          </span>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              <ChevronLeft /> Previous
            </Button>
            <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>
              Next <ChevronRight />
            </Button>
          </div>
        </div>
      )}
    </main>
  )
}