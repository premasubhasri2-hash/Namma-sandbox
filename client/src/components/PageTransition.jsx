import { useLocation } from 'react-router'
import { motion, useReducedMotion } from 'motion/react'

// A short fade and rise whenever the person moves to another page.
export default function PageTransition({ children }) {
  const { pathname } = useLocation()
  const reduceMotion = useReducedMotion()
  return (
    <motion.div
      key={pathname}
      className="flex grow flex-col"
      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  )
}