import { Check, X } from 'lucide-react'

// The four agents in the fixed order the server runs them.
export const AGENT_STEPS = [
  { name: 'scenario-planner', label: 'Scenario planner', what: 'Reads your sentence and checks every road against the real network' },
  { name: 'simulation', label: 'Simulation engine', what: 'Compares the normal plan, a reroute and waiting' },
  { name: 'impact-analysis', label: 'Impact analysis', what: 'Finds the affected deliveries and sets the risk level' },
  { name: 'recommendation', label: 'Recommendation', what: 'Writes the explanation, then checks every number in it' },
]

// Before a run: what will happen. During: the same list, pulsing. After: what
// actually happened, with real timings and whether Gemini or the fallback ran.
export default function AgentPipeline({ steps, running = false }) {
  const done = new Map((steps ?? []).map((s) => [s.name, s]))

  return (
    <ol className="space-y-3">
      {AGENT_STEPS.map((agent, index) => {
        const result = done.get(agent.name)
        return (
          <li key={agent.name} className="flex gap-3">
            <span
              className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold ${
                result?.status === 'ok'
                  ? 'bg-go text-white'
                  : result?.status === 'failed'
                    ? 'bg-stop text-white'
                    : `border text-muted-foreground ${running ? 'animate-pulse' : ''}`
              }`}
            >
              {result?.status === 'ok' ? <Check className="size-3.5" /> : result?.status === 'failed' ? <X className="size-3.5" /> : index + 1}
            </span>
            <div className="min-w-0 text-[15px] leading-snug">
              <p className="font-semibold">
                {agent.label}
                {result && (
                  <span className="ml-2 font-normal text-muted-foreground tabular-nums">
                    {result.ms} ms{result.source ? `, ${result.source === 'gemini' ? 'Gemini' : 'rule-based fallback'}` : ''}
                  </span>
                )}
              </p>
              <p className="text-sm text-muted-foreground">{result?.error ?? agent.what}</p>
            </div>
          </li>
        )
      })}
    </ol>
  )
}