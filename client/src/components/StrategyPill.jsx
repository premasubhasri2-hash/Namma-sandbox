import { strategyOf } from '@/lib/simulations'

export default function StrategyPill({ strategy }) {
  const s = strategyOf(strategy)
  return <span className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${s.style}`}>{s.label}</span>
}