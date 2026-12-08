import { useState } from 'react'
import { Link } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'motion/react'
import { Camera, ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import PageHeader from '@/components/PageHeader'
import StatusPill from '@/components/StatusPill'
import { api } from '@/lib/api'
import { CATEGORIES, FIELD, STATUSES, categoryOf, formatWhen } from '@/lib/events'

const PAGE_SIZE = 9

function EventCard({ event }) {
  const category = categoryOf(event.category)
  const Icon = category.icon
  const photo = event.photos?.[0]
  return (
    <motion.li variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } }}>
      <Link to={`/events/${event._id}`} className="group block overflow-hidden rounded-md border bg-card transition-colors hover:border-primary">
        <div className="relative aspect-[16/10] overflow-hidden" style={{ background: category.tint }}>
          {photo ? (
            <img src={photo.url} alt="" className="size-full object-cover transition-transform duration-500 group-hover:scale-105" />
          ) : (
            <div className="grid size-full place-items-center">
              <Icon className="size-14 text-foreground/25" strokeWidth={1.5} />
            </div>
          )}
          <span className="absolute left-3 top-3">
            <StatusPill status={event.verificationStatus} />
          </span>
          {event.photos?.length > 1 && (
            <span className="absolute bottom-3 right-3 flex items-center gap-1 rounded-full bg-foreground/75 px-2 py-0.5 text-xs text-white">
              <Camera className="size-3.5" />
              {event.photos.length}
            </span>
          )}
        </div>
        <div className="space-y-1 p-4">
          <p className="truncate text-base font-semibold">{event.title}</p>
          <p className="text-sm text-muted-foreground">
            {category.label}, {event.severity} severity
          </p>
          <p className="text-sm text-muted-foreground">{formatWhen(event.createdAt)}</p>
        </div>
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
    <>
      <PageHeader
        title="Reported events"
        subtitle="Disruptions people have reported. Operators verify them before they are trusted."
        actions={
          <Button asChild className="h-11">
            <Link to="/events/new">
              <Plus /> Report an event
            </Link>
          </Button>
        }
      />
      <main className="mx-auto w-full max-w-6xl space-y-6 px-6 py-8">
        <div className="flex flex-wrap gap-3">
          <label className="flex items-center gap-2 text-sm">
            Status
            <select className={`${FIELD} w-40 bg-card`} value={status} onChange={change(setStatus)}>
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
            <select className={`${FIELD} w-48 bg-card`} value={category} onChange={change(setCategory)}>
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
            className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
            initial="hidden"
            animate="show"
            variants={{ show: { transition: { staggerChildren: 0.05 } } }}
          >
            {events.map((event) => (
              <EventCard key={event._id} event={event} />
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
    </>
  )
}