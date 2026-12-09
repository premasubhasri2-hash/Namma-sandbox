// A small key for the twin map. Pointer events pass through to the map.
const ROWS = [
  ['Closed road', <span key="a" className="h-1.5 w-6 rounded-full bg-stop" />],
  ['Recommended reroute', <span key="b" className="h-1.5 w-6 rounded-full bg-primary" />],
  ['Slowed road', <span key="c" className="h-1.5 w-6 rounded-full bg-slow" />],
  ['Delivery van', <span key="d" className="h-4 w-2 rounded-[3px] border border-white bg-primary shadow-sm" />],
  ['Background traffic', <span key="e" className="size-2.5 rounded-full border-[1.5px] border-[#5B6B79] bg-white" />],
]

export default function MapLegend() {
  return (
    <ul className="pointer-events-none absolute left-4 top-4 space-y-1.5 rounded-md border bg-card/95 px-3 py-2.5 text-xs">
      {ROWS.map(([label, mark]) => (
        <li key={label} className="flex items-center gap-2.5">
          <span className="flex w-6 justify-center">{mark}</span>
          {label}
        </li>
      ))}
    </ul>
  )
}