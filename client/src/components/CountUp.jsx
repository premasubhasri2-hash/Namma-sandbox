import { useEffect, useState } from 'react'
import { animate, useReducedMotion } from 'motion/react'

// Counts a number up from zero. Shows the final value straight away when the
// person has asked their device to reduce motion.
export default function CountUp({ value, decimals = 0, suffix = '' }) {
  const reduceMotion = useReducedMotion()
  const [shown, setShown] = useState(reduceMotion ? value : 0)

  useEffect(() => {
    if (reduceMotion) return undefined
    const controls = animate(0, value, { duration: 1.1, ease: 'easeOut', onUpdate: setShown })
    return () => controls.stop()
  }, [value, reduceMotion])

  return (
    <>
      {(reduceMotion ? value : shown).toFixed(decimals)}
      {suffix}
    </>
  )
}
