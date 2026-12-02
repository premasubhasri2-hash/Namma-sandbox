import { useState } from 'react'
import { Link } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'motion/react'
import { Camera, ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import StatusPill from '@/components/StatusPill'
import { api } from '@/lib/api'
import { CATEGORIES, FIELD, STATUSES, categoryOf, formatWhen } from '@/lib/events'

const PAGE_SIZE = 10

function EventRow({ event }) {
  const category = categoryOf(event.category)
  const Icon = category.icon
  const photo = event.photos?.[0]
  return (
    <motion.li variants={{ hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0 } }}>
      <Link to={`/events/${event._id}`} className="flex items-center gap-4 py-4 hover:bg-muted/50 sm:px-2">
        {photo ? (
          <img src={photo.url} alt="" className="size-16 shrink-0 rounded-md border object-cover" />
        ) : (
          <span className="grid size-16 shrink-0 place-items-center rounded-md border bg-muted text-muted-foreground">
            <Icon className="size-6" />
          </span>
        )}
        <span className="min-w-0 grow space-y-1">
          <span className="block truncate text-base font-semibold">{event.title}</span>
          <span className="block text-sm text-muted-foreground">
            {category.label}, {event.severity} severity, {formatWhen(event.createdAt)}
          </span>
        </span>
        {event.photos?.length > 0 && (
          <span className="hidden items-center gap-1 text-sm text-muted-foreground sm:flex">
            <Camera className="size-4" />
            {event.photos.length}
          </span>
        )}
        <StatusPill status={event.verificationStatus} />
      </Link>
    </motion.li>
  )
}

export default function EventsPage() {
  const [status, setStatus] = useState('')
  const [category, setCategory] = useState('')
  const [page, setPage] = useState(1)

  const query = useQuery({
    queryKey: ['events', status, category, page],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) })
      if (status) params.set('status', status)
      if (category) params.set('category', category)
      return api.get(`/events?${params}`)
    },
    placeholderData: (previous) => previous,
  })

  const events = query.data?.data ?? []
  const total = query.data?.meta?.total ?? 0
  const pages = Math.max(Math.ceil(total / PAGE_SIZE), 1)

  const change = (setter) => (e) => {
    setter(e.target.value)
    setPage(1)
  }

  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 px-6 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-bold tracking-tight">Reported events</h1>
          <p className="mt-1 text-muted-foreground">Disruptions people have reported. Operators verify them before they are trusted.</p>
        </div>
        <Button asChild className="h-11">
          <Link to="/events/new">
            <Plus /> Report an event
          </Link>
        </Button>
      </div>

      <div className="flex flex-wrap gap-3">
        <label className="flex items-center gap-2 text-sm">
          Status
          <select className={`${FIELD} w-40`} value={status} onChange={change(setStatus)}>
            <option value="">All</option>
            {STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm">
          Category
          <select className={`${FIELD} w-48`} value={category} onChange={change(setCategory)}>
            <option value="">All</option>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {query.isError && <p className="text-destructive">Could not load events: {query.error.message}</p>}
      {query.isPending && <p className="text-muted-foreground">Loading events...</p>}

      {query.isSuccess && events.length === 0 && (
        <div className="border-t py-12 text-center">
          <p className="font-semibold">No events match these filters.</p>
          <p className="mt-1 text-muted-foreground">Clear a filter, or report the first one.</p>
        </div>
      )}

      {events.length > 0 && (
        <motion.ul
          key={`${status}-${category}-${page}`}
          className="divide-y border-y"
          initial="hidden"
          animate="show"
          variants={{ show: { transition: { staggerChildren: 0.04 } } }}
        >
          {events.map((event) => (
            <EventRow key={event._id} event={event} />
          ))}
        </motion.ul>
      )}

      {total > PAGE_SIZE && (
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            Page {page} of {pages}, {total} events
          </span>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              <ChevronLeft /> Previous
            </Button>
            <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>
              Next <ChevronRight />
            </Button>
          </div>
        </div>
      )}
    </main>
  )
}
