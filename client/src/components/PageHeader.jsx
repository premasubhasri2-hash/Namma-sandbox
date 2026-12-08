import { motion, useReducedMotion } from 'motion/react'
import Skyline from '@/components/Skyline'

// The top band of a page: title on the left, the Bengaluru skyline behind on
// the right, and a purple route line that draws itself along the bottom edge.
export default function PageHeader({ title, subtitle, actions }) {
  const reduceMotion = useReducedMotion()
  return (
    <header className="relative overflow-hidden border-b bg-card">
      <Skyline className="pointer-events-none absolute bottom-0 right-0 h-32 w-[min(820px,100%)] opacity-90" />
      <div className="relative mx-auto flex w-full max-w-6xl flex-wrap items-end justify-between gap-4 px-6 pb-8 pt-9">
        <div className="max-w-xl space-y-1.5">
          <h1 className="font-heading text-4xl font-bold tracking-tight">{title}</h1>
          {subtitle && <p className="text-[17px] leading-snug text-muted-foreground">{subtitle}</p>}
        </div>
        {actions}
      </div>
      <motion.span
        aria-hidden="true"
        className="absolute bottom-0 left-0 h-[3px] bg-primary"
        initial={reduceMotion ? false : { width: 0 }}
        animate={{ width: '100%' }}
        transition={{ duration: 1.1, ease: [0.4, 0, 0.2, 1] }}
      />
    </header>
  )
}