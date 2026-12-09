import { motion } from 'motion/react'
import AgentPipeline from '@/components/AgentPipeline'
import CountUp from '@/components/CountUp'

const RISK_STYLE = {
  critical: 'bg-stop text-white',
  high: 'bg-slow text-ink',
  medium: 'bg-accent text-accent-foreground',
  none: 'bg-go text-white',
}

const STRATEGY_LABEL = { reroute: 'Reroute', wait: 'Wait', no_action_needed: 'No action needed' }

function DelayBars({ simulation }) {
  const rows = [
    ['Normal', simulation.baselineMetrics.totalDelayMinutes, 'bg-go'],
    ['Reroute', simulation.rerouteMetrics.totalDelayMinutes, 'bg-metro'],
    ['Wait', simulation.waitMetrics.totalDelayMinutes, 'bg-stop'],
  ]
  const max = Math.max(...rows.map(([, value]) => value), 1)

  return (
    <div className="space-y-3.5">
      <p className="text-[15px] font-semibold">Total lateness across all deliveries</p>
      <div className="grid grid-cols-[72px_1fr_64px] items-center gap-x-3 gap-y-3 text-[15px]">
        {rows.map(([label, value, color]) => (
          <div key={label} className="contents">
            <span>{label}</span>
            <div className="h-3.5">
              <motion.div
                className={`h-full rounded-full ${color}`}
                initial={{ width: 0 }}
                animate={{ width: `${Math.max((value / max) * 100, 2)}%` }}
                transition={{ duration: 0.9, ease: [0.4, 0, 0.2, 1] }}
              />
            </div>
            <span className="text-right tabular-nums">
              <CountUp value={value} /> min
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

function ImpactList({ impact }) {
  if (impact.affectedDeliveries.length === 0) {
    return <p className="text-sm text-muted-foreground">No planned delivery uses the disrupted road.</p>
  }
  return (
    <ul className="space-y-2.5">
      {impact.affectedDeliveries.map((d) => {
        const chosen = d.reroute
        const outcome = !chosen.servedByReroute
          ? 'cannot be served by the reroute'
          : chosen.late
            ? `arrives at ${chosen.arrivalMinutes} min, ${chosen.delayMinutes} min late`
            : `arrives at ${chosen.arrivalMinutes} min, on time`
        return (
          <li key={d.deliveryId} className="flex gap-3 text-[15px] leading-snug">
            <span className={`mt-1.5 size-3.5 shrink-0 rounded-full ${chosen.servedByReroute && !chosen.late ? 'bg-go' : 'bg-slow'}`} />
            <span>
              <b>{d.deliveryId}</b> to {d.destination} ({d.priority} priority) {outcome}. Waiting instead would make it{' '}
              {d.wait.delayMinutes} min late.
            </span>
          </li>
        )
      })}
    </ul>
  )
}

export default function ResultPanel({ result }) {
  const { simulation, impact, recommendation } = result
  const explanation = recommendation.explanation
  const extra = recommendation.facts.rerouteVsBaseline

  return (
    <motion.div
      className="space-y-6 border-t pt-5"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
    >
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm text-muted-foreground">Recommendation</p>
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${RISK_STYLE[impact.riskLevel]}`}>
            Risk: {impact.riskLevel}
          </span>
        </div>
        <p className="font-heading text-3xl font-bold tracking-tight text-primary">
          {STRATEGY_LABEL[simulation.recommendedStrategy]}
        </p>
        <p className="font-medium">{explanation.headline}</p>
        <p className="leading-relaxed">{explanation.whyThisPlan}</p>
      </div>

      <DelayBars simulation={simulation} />

      {simulation.recommendedStrategy === 'reroute' && (
        <dl className="space-y-2.5 border-t pt-5 text-[15px]">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Extra distance</dt>
            <dd className="font-semibold tabular-nums">
              <CountUp value={extra.extraKm} decimals={1} /> km
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Extra vehicle time</dt>
            <dd className="font-semibold tabular-nums">
              <CountUp value={extra.extraVehicleMinutes} /> min
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Extra cost</dt>
            <dd className="font-semibold tabular-nums">
              <CountUp value={extra.extraCost} />
            </dd>
          </div>
        </dl>
      )}

      <div className="space-y-3 border-t pt-5">
        <p className="text-[15px] font-semibold">What this affects</p>
        <p className="text-[15px] leading-relaxed text-muted-foreground">{explanation.whatHappened}</p>
        <ImpactList impact={impact} />
      </div>

      {explanation.tradeOffs?.length > 0 && (
        <div className="space-y-2 border-t pt-5">
          <p className="text-[15px] font-semibold">Trade-offs</p>
          <ul className="list-disc space-y-1.5 pl-5 text-[15px] leading-relaxed">
            {explanation.tradeOffs.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      )}

      {result.needsReview && (
        <p className="rounded-md border border-slow bg-slow/10 px-3 py-2 text-sm">
          Please check how your request was understood: {result.plan.interpretation}
          {result.plan.warnings.length > 0 && ` ${result.plan.warnings.join(' ')}`}
        </p>
      )}

      <details className="border-t pt-4 text-sm">
        <summary className="cursor-pointer font-medium">How the agents ran</summary>
        <div className="mt-3">
          <AgentPipeline steps={result.steps} />
        </div>
      </details>

      <details className="border-t pt-4 text-sm text-muted-foreground">
        <summary className="cursor-pointer font-medium text-foreground">Assumptions and checks</summary>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          {explanation.assumptions.map((line) => (
            <li key={line}>{line}</li>
          ))}
          <li>
            Explanation written by {recommendation.source === 'gemini' ? 'Gemini' : 'a fixed template'}. Every number in it was
            checked against the simulation engine ({recommendation.critic.attempts} attempt
            {recommendation.critic.attempts === 1 ? '' : 's'}).
          </li>
        </ul>
      </details>
    </motion.div>
  )
}