import { statusOf } from '@/lib/events'

export default function StatusPill({ status }) {
  const s = statusOf(status)
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${s.style}`}>{s.label}</span>
}
