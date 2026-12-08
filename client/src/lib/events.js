import { Ban, CarFront, Droplets, Info, TrafficCone, Users } from 'lucide-react'

export const CATEGORIES = [
  { value: 'waterlogging', tint: '#DCEBF5', label: 'Waterlogging', icon: Droplets },
  { value: 'road_closure', tint: '#F6DAD6', label: 'Road closure', icon: Ban },
  { value: 'construction', tint: '#FBEBCB', label: 'Construction', icon: TrafficCone },
  { value: 'public_gathering', tint: '#E8DCEE', label: 'Public gathering', icon: Users },
  { value: 'accident', tint: '#F6DAD6', label: 'Accident', icon: CarFront },
  { value: 'other', tint: '#E4E9ED', label: 'Other', icon: Info },
]

export const SEVERITIES = ['low', 'medium', 'high', 'critical']

export const STATUSES = [
  { value: 'pending', label: 'Pending', style: 'bg-slow/20 text-foreground' },
  { value: 'verified', label: 'Verified', style: 'bg-go text-white' },
  { value: 'disputed', label: 'Disputed', style: 'bg-stop text-white' },
  { value: 'resolved', label: 'Resolved', style: 'bg-muted text-muted-foreground' },
]

export const categoryOf = (value) => CATEGORIES.find((c) => c.value === value) ?? CATEGORIES[5]
export const statusOf = (value) => STATUSES.find((s) => s.value === value) ?? STATUSES[0]

// Same rough Bengaluru box the server enforces.
export const REGION = { minLat: 12.7, maxLat: 13.25, minLng: 77.35, maxLng: 77.85 }
export const inRegion = ({ lat, lng }) =>
  lat >= REGION.minLat && lat <= REGION.maxLat && lng >= REGION.minLng && lng <= REGION.maxLng

export const formatWhen = (iso) =>
  new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })

// Categories that stop traffic on a road. The others only slow it down.
const BLOCKING = ['waterlogging', 'road_closure', 'construction', 'accident']

// The text sent to the twin for a reported event. It says plainly whether the
// road is blocked or slowed, because the planner only acts on a stated effect.
export function scenarioTextFor(event, roadName) {
  const what = categoryOf(event.category).label.toLowerCase()
  const duration = event.estimatedDurationMinutes ? ` for ${event.estimatedDurationMinutes} minutes` : ''
  if (BLOCKING.includes(event.category)) return `${roadName} is blocked by ${what}${duration}`
  return `${roadName} is slowed by ${what}, 15 extra minutes per trip${duration}`
}

export const FIELD =
  'h-11 w-full rounded-md border border-input bg-background px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring'