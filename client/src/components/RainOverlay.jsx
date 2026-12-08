import { useEffect, useRef } from 'react'

const DROPS = 240

// Falling rain drawn on a canvas over the map. It only runs while `active` is
// true, fades in and out, and is off when the device asks for reduced motion.
export default function RainOverlay({ active }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined
    const context = canvas.getContext('2d')
    const clear = () => context.clearRect(0, 0, canvas.width, canvas.height)
    if (!active || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      clear()
      return undefined
    }

    let width = 0
    let height = 0
    const resize = () => {
      const ratio = window.devicePixelRatio || 1
      width = canvas.clientWidth
      height = canvas.clientHeight
      canvas.width = width * ratio
      canvas.height = height * ratio
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)

    const drops = Array.from({ length: DROPS }, () => ({
      x: Math.random() * 1.2,
      y: Math.random(),
      length: 10 + Math.random() * 16,
      speed: 0.35 + Math.random() * 0.45,
      alpha: 0.22 + Math.random() * 0.3,
    }))

    let last = performance.now()
    let frame
    const tick = (now) => {
      const seconds = Math.min((now - last) / 1000, 0.05)
      last = now
      context.clearRect(0, 0, width, height)
      context.lineWidth = 1.3
      context.lineCap = 'round'
      for (const drop of drops) {
        drop.y += drop.speed * seconds
        drop.x -= drop.speed * seconds * 0.22
        if (drop.y > 1.05) {
          drop.y = -0.05
          drop.x = Math.random() * 1.2
        }
        const x = drop.x * width
        const y = drop.y * height
        context.strokeStyle = `rgba(52, 84, 112, ${drop.alpha})`
        context.beginPath()
        context.moveTo(x, y)
        context.lineTo(x - drop.length * 0.22, y + drop.length)
        context.stroke()
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      clear()
    }
  }, [active])

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 bg-[#2A4157]/10 transition-opacity duration-700 ${active ? 'opacity-100' : 'opacity-0'}`}
    >
      <canvas ref={canvasRef} className="size-full" />
    </div>
  )
}