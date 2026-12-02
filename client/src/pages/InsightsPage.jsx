import { useQuery } from '@tanstack/react-query'
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import CountUp from '@/components/CountUp'
import { api } from '@/lib/api'
import { categoryOf, statusOf } from '@/lib/events'
import { STRATEGY } from '@/lib/simulations'

const AXIS = { fill: 'var(--muted-foreground)', fontSize: 13 }
const GRID = 'var(--border)'
const NEUTRAL = '#5B6B79'

function Stat({ value, decimals = 0, suffix = '', label }) {
  return (
    <div className="space-y-1">
      <p className="font-heading text-4xl font-bold tracking-tight tabular-nums">
        <CountUp value={value} decimals={decimals} suffix={suffix} />
      </p>
      <p className="text-sm text-muted-foreground">{label}</p>
    </div>
  )
}

function ChartBlock({ title, note, description, empty, children }) {
  return (
    <section className="space-y-3">
      <div>
        <h2 className="font-semibold">{title}</h2>
        {note && <p className="text-sm text-muted-foreground">{note}</p>}
      </div>
      {empty ? (
        <p className="border-y py-10 text-center text-sm text-muted-foreground">{empty}</p>
      ) : (
        <div role="img" aria-label={description} className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            {children}
          </ResponsiveContainer>
        </div>
      )}
    </section>
  )
}

const tooltipStyle = { border: '1px solid var(--border)', borderRadius: 6, background: 'var(--card)', fontSize: 14 }

export default function InsightsPage() {
  const query = useQuery({ queryKey: ['insights'], queryFn: async () => (await api.get('/insights/summary')).data })

  if (query.isPending) return <p className="p-8 text-muted-foreground">Loading insights...</p>
  if (query.isError) return <p className="p-8 text-destructive">Could not load insights: {query.error.message}</p>

  const { simulations: sims, events } = query.data
  const strategyData = sims.byStrategy.map((r) => ({ name: STRATEGY[r.strategy].label, count: r.count, color: STRATEGY[r.strategy].color }))
  const planData = [
    { name: 'Normal', minutes: sims.averageDelayByPlan.baseline, color: STRATEGY.no_action_needed.color },
    { name: 'Reroute', minutes: sims.averageDelayByPlan.reroute, color: STRATEGY.reroute.color },
    { name: 'Wait', minutes: sims.averageDelayByPlan.wait, color: STRATEGY.wait.color },
  ]
  const dayData = sims.perDay.map((d) => ({ ...d, label: d.date.slice(5) }))
  const categoryData = events.byCategory.map((r) => ({ name: categoryOf(r.category).label, count: r.count }))

  return (
    <main className="mx-auto w-full max-w-5xl space-y-10 px-6 py-8">
      <div>
        <h1 className="font-heading text-3xl font-bold tracking-tight">Insights</h1>
        <p className="mt-1 text-muted-foreground">What the twin has been asked, and what it found. All figures come from stored simulation results.</p>
      </div>

      <div className="grid gap-8 border-y py-6 sm:grid-cols-3">
        <Stat value={sims.total} label="simulations run" />
        <Stat value={events.total} label="events reported" />
        <Stat
          value={sims.averageDelayAvoidedMinutes}
          decimals={1}
          suffix=" min"
          label={
            sims.reroutesRecommended > 0
              ? `less lateness per reroute than waiting, over ${sims.reroutesRecommended} reroute ${sims.reroutesRecommended === 1 ? 'run' : 'runs'}`
              : 'lateness avoided (no reroute recommended yet)'
          }
        />
      </div>

      <div className="grid gap-10 md:grid-cols-2">
        <ChartBlock
          title="What the engine recommended"
          description={`Recommendations: ${strategyData.map((d) => `${d.name} ${d.count}`).join(', ')}`}
          empty={sims.total === 0 ? 'Run a simulation to see recommendations.' : null}
        >
          <BarChart data={strategyData} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
            <CartesianGrid vertical={false} stroke={GRID} />
            <XAxis dataKey="name" tick={AXIS} tickLine={false} axisLine={false} />
            <YAxis allowDecimals={false} tick={AXIS} tickLine={false} axisLine={false} />
            <Tooltip cursor={{ fill: 'var(--muted)' }} contentStyle={tooltipStyle} formatter={(v) => [v, 'Runs']} />
            <Bar dataKey="count" radius={[3, 3, 0, 0]}>
              {strategyData.map((d) => (
                <Cell key={d.name} fill={d.color} />
              ))}
            </Bar>
          </BarChart>
        </ChartBlock>

        <ChartBlock
          title="Average lateness by plan"
          note="Minutes, over runs where at least one delivery was affected"
          description={`Average lateness: ${planData.map((d) => `${d.name} ${d.minutes} minutes`).join(', ')}`}
          empty={sims.affectedRuns === 0 ? 'No run has affected a delivery yet.' : null}
        >
          <BarChart data={planData} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
            <CartesianGrid vertical={false} stroke={GRID} />
            <XAxis dataKey="name" tick={AXIS} tickLine={false} axisLine={false} />
            <YAxis tick={AXIS} tickLine={false} axisLine={false} />
            <Tooltip cursor={{ fill: 'var(--muted)' }} contentStyle={tooltipStyle} formatter={(v) => [`${v} min`, 'Average lateness']} />
            <Bar dataKey="minutes" radius={[3, 3, 0, 0]}>
              {planData.map((d) => (
                <Cell key={d.name} fill={d.color} />
              ))}
            </Bar>
          </BarChart>
        </ChartBlock>

        <ChartBlock
          title="Simulations per day"
          note="Last 14 days"
          description={`Simulations per day over the last 14 days, ${sims.total} in total`}
          empty={sims.total === 0 ? 'No runs yet.' : null}
        >
          <BarChart data={dayData} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
            <CartesianGrid vertical={false} stroke={GRID} />
            <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={false} interval={1} />
            <YAxis allowDecimals={false} tick={AXIS} tickLine={false} axisLine={false} />
            <Tooltip cursor={{ fill: 'var(--muted)' }} contentStyle={tooltipStyle} formatter={(v) => [v, 'Runs']} labelFormatter={(l) => `Day ${l}`} />
            <Bar dataKey="count" fill={STRATEGY.reroute.color} radius={[3, 3, 0, 0]} />
          </BarChart>
        </ChartBlock>

        <ChartBlock
          title="Reported events by category"
          description={`Events by category: ${categoryData.map((d) => `${d.name} ${d.count}`).join(', ')}`}
          empty={events.total === 0 ? 'No events reported yet.' : null}
        >
          <BarChart data={categoryData} layout="vertical" margin={{ top: 8, right: 16, bottom: 0, left: 24 }}>
            <CartesianGrid horizontal={false} stroke={GRID} />
            <XAxis type="number" allowDecimals={false} tick={AXIS} tickLine={false} axisLine={false} />
            <YAxis type="category" dataKey="name" width={120} tick={AXIS} tickLine={false} axisLine={false} />
            <Tooltip cursor={{ fill: 'var(--muted)' }} contentStyle={tooltipStyle} formatter={(v) => [v, 'Events']} />
            <Bar dataKey="count" fill={NEUTRAL} radius={[0, 3, 3, 0]} />
          </BarChart>
        </ChartBlock>
      </div>

      {events.byStatus.length > 0 && (
        <p className="border-t pt-5 text-sm text-muted-foreground">
          Review status of reported events:{' '}
          {events.byStatus.map((r, i) => (
            <span key={r.status}>
              {i > 0 && ', '}
              <b className="text-foreground">{r.count}</b> {statusOf(r.status).label.toLowerCase()}
            </span>
          ))}
          .
        </p>
      )}
    </main>
  )
}