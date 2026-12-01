// A soft Bengaluru skyline for the background: office towers, a domed
// government-style building, a metro viaduct and rain trees. Decoration only.

const TOWERS = [
  [20, 70, 34], [62, 110, 30], [100, 84, 40], [150, 130, 34], [196, 96, 28],
  [800, 100, 36], [846, 140, 32], [890, 86, 42], [942, 118, 30], [982, 78, 38], [1030, 104, 34], [1076, 64, 40],
]
const TREES = [250, 312, 368, 690, 740, 1130, 1170]

export default function Skyline({ className }) {
  return (
    <svg viewBox="0 0 1200 180" preserveAspectRatio="xMidYMax slice" className={className} aria-hidden="true">
      <g fill="#DCE3E8">
        {TOWERS.map(([x, h, w]) => (
          <rect key={x} x={x} y={180 - h} width={w} height={h} />
        ))}
        {/* domed building in the middle */}
        <rect x="430" y="118" width="230" height="62" />
        <rect x="470" y="98" width="150" height="24" />
        <path d="M515 98 a30 30 0 0 1 60 0 Z" />
        <rect x="543" y="52" width="4" height="16" />
        <path d="M468 98 a12 12 0 0 1 24 0 Z" />
        <path d="M598 98 a12 12 0 0 1 24 0 Z" />
      </g>
      <g fill="#D3DCCF">
        {TREES.map((x) => (
          <g key={x}>
            <circle cx={x} cy="140" r="26" />
            <circle cx={x - 18} cy="152" r="18" />
            <circle cx={x + 18} cy="152" r="18" />
            <rect x={x - 3} y="150" width="6" height="30" fill="#CBD3C7" />
          </g>
        ))}
      </g>
      {/* metro viaduct */}
      <g fill="#E3D3EA">
        <rect x="0" y="118" width="1200" height="8" />
        {[120, 300, 480, 660, 840, 1020].map((x) => (
          <rect key={x} x={x} y="126" width="10" height="54" />
        ))}
      </g>
      <rect x="0" y="176" width="1200" height="4" fill="#D5DCE2" />
    </svg>
  )
}