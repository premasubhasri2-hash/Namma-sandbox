import { useId } from 'react'
import { motion, useReducedMotion } from 'motion/react'

// The demo road network drawn like a transit map. Road R2 is closed, the
// reroute for delivery D1 draws itself, and two vans drive along the roads.
// This is an illustration of the synthetic network, not live data.

const OPEN_ROADS = [
  'M209 233 L385 170', 'M209 233 L80 347', 'M80 347 L464 270', 'M385 170 L464 270',
  'M585 90 L746 200', 'M464 270 L746 200', 'M464 270 L562 400', 'M746 200 L820 347',
  'M562 400 L820 347', 'M80 347 L260 470', 'M260 470 L562 400',
]
const CLOSED_ROAD = 'M385 170 L585 90'
const REROUTE = 'M209 233 L385 170 L464 270 L746 200 L585 90'
const SECOND_ROUTE = 'M209 233 L80 347 L260 470 L562 400 L820 347'

const STATIONS = [[385, 170], [464, 270], [746, 200], [80, 347], [562, 400], [820, 347], [260, 470]]
const LABELS = [
  [170, 272, 'Depot'], [604, 84, 'D1'], [760, 190, 'D2'], [478, 296, 'D3'],
  [836, 342, 'D4'], [576, 428, 'D5'], [274, 498, 'D6'],
]

// A small van. It appears when its animation starts, then loops along a path.
function Van({ pathId, seconds, startAt, color }) {
  return (
    <g visibility="hidden">
      <set attributeName="visibility" to="visible" begin={`${startAt}s`} fill="freeze" />
      <animateMotion dur={`${seconds}s`} begin={`${startAt}s`} repeatCount="indefinite" rotate="auto">
        <mpath href={`#${pathId}`} />
      </animateMotion>
      <rect x="-14" y="-8" width="28" height="16" rx="4.5" fill={color} stroke="#fff" strokeWidth="3" />
      <rect x="5" y="-5.5" width="6.5" height="11" rx="1.6" fill="#fff" opacity="0.9" />
    </g>
  )
}

export default function NetworkMap({ className }) {
  const reduceMotion = useReducedMotion()
  const rerouteId = useId()
  const secondId = useId()

  return (
    <svg
      viewBox="0 0 900 540"
      className={className}
      role="img"
      aria-label="Network map: road R2 is closed and the route to delivery D1 is redrawn through three other roads"
    >
      <g fill="none" stroke="#C3CCD4" strokeWidth="9" strokeLinecap="round">
        {OPEN_ROADS.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>

      <path d={CLOSED_ROAD} fill="none" stroke="#D93A2B" strokeWidth="9" strokeLinecap="round" />
      <path d={CLOSED_ROAD} fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="2 12" strokeLinecap="round" />

      <motion.path
        id={rerouteId}
        d={REROUTE}
        fill="none"
        stroke="#7A2E8E"
        strokeWidth="9"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={reduceMotion ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 2.6, delay: 0.6, ease: [0.4, 0, 0.2, 1] }}
      />
      <path id={secondId} d={SECOND_ROUTE} fill="none" stroke="none" />

      <motion.g
        style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
        initial={reduceMotion ? false : { scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 380, damping: 14, delay: 0.1 }}
      >
        <circle cx="485" cy="130" r="17" fill="#D93A2B" />
        <path d="M478 123 L492 137 M492 123 L478 137" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
      </motion.g>

      <g fill="#fff" stroke="#101C26" strokeWidth="3.5">
        {STATIONS.map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="8" />
        ))}
        <circle cx="585" cy="90" r="11" fill="#E8A317" />
      </g>
      <rect x="195" y="219" width="28" height="28" rx="6" fill="#7A2E8E" stroke="#101C26" strokeWidth="3.5" />

      {!reduceMotion && (
        <>
          <Van pathId={rerouteId} seconds={7} startAt={3.2} color="#7A2E8E" />
          <Van pathId={secondId} seconds={14} startAt={0.5} color="#1E8A52" />
        </>
      )}

      <g fontSize="14" fontWeight="600" fill="#101C26" stroke="#EDF0F2" strokeWidth="4" paintOrder="stroke">
        {LABELS.map(([x, y, text]) => (
          <text key={text} x={x} y={y}>
            {text}
          </text>
        ))}
        <text x="500" y="176" fill="#B02A1E">
          R2 closed
        </text>
      </g>
    </svg>
  )
}
