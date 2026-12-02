import { Link, useParams } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { ArrowLeft, Camera, Play } from 'lucide-react'
import { Button } from '@/components/ui/button'
import LocationPicker from '@/components/LocationPicker'
import StatusPill from '@/components/StatusPill'
import { useAuth } from '@/auth/AuthContext'
import { api } from '@/lib/api'
import { STATUSES, categoryOf, formatWhen, scenarioTextFor } from '@/lib/events'

export default function EventDetailPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const canReview = user.role === 'operator' || user.role === 'admin'

  const query = useQuery({ queryKey: ['event', id], queryFn: async () => (await api.get(`/events/${id}`)).data })

  const nearestQuery = useQuery({
    queryKey: ['event-nearest', id],
    queryFn: async () => (await api.get(`/events/${id}/nearest-roads`)).data,
  })

  const setStatus = useMutation({
    mutationFn: (verificationStatus) => api.patch(`/events/${id}/status`, { verificationStatus }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['event', id] })
      queryClient.invalidateQueries({ queryKey: ['events'] })
      toast.success('Status updated')
    },
    onError: (error) => toast.error(error.message),
  })

  const addPhoto = useMutation({
    mutationFn: (file) => {
      const form = new FormData()
      form.append('photo', file)
      return api.upload(`/events/${id}/photo`, form)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['event', id] })
      queryClient.invalidateQueries({ queryKey: ['events'] })
      toast.success('Photo added')
    },
    onError: (error) => toast.error(error.message),
  })

  if (query.isPending) return <p className="p-8 text-muted-foreground">Loading event...</p>
  if (query.isError) {
    return (
      <main className="mx-auto w-full max-w-3xl space-y-3 px-6 py-8">
        <p className="text-destructive">Could not load this event: {query.error.message}</p>
        <Link to="/events" className="text-primary underline">
          Back to events
        </Link>
      </main>
    )
  }

  const event = query.data
  const category = categoryOf(event.category)
  const [lng, lat] = event.location.coordinates
  const photos = event.photos ?? []

  return (
    <main className="mx-auto w-full max-w-5xl space-y-8 px-6 py-8">
      <Link to="/events" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> All events
      </Link>

      <div className="grid gap-10 md:grid-cols-[1.2fr_1fr]">
        <div className="space-y-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill status={event.verificationStatus} />
              <span className="text-sm text-muted-foreground">
                {category.label}, {event.severity} severity
              </span>
            </div>
            <h1 className="font-heading text-3xl font-bold tracking-tight">{event.title}</h1>
            <p className="text-sm text-muted-foreground">
              Reported {formatWhen(event.createdAt)}
              {event.estimatedDurationMinutes ? `, expected to last ${event.estimatedDurationMinutes} minutes` : ''}
            </p>
          </div>

          <p className="whitespace-pre-line leading-relaxed">{event.description}</p>

          <div className="space-y-3 border-t pt-5">
            <p className="font-semibold">Photos</p>
            {photos.length === 0 && <p className="text-sm text-muted-foreground">No photos yet.</p>}
            <div className="flex flex-wrap gap-3">
              {photos.map((photo) => (
                <a key={photo.key} href={photo.url} target="_blank" rel="noreferrer">
                  <img src={photo.url} alt={`Photo of ${event.title}`} className="h-40 rounded-md border object-cover" />
                </a>
              ))}
            </div>
            {photos.length < 3 && (
              <div>
                <label
                  htmlFor="add-photo"
                  className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-md border px-4 text-sm font-medium hover:bg-muted/50"
                >
                  <Camera className="size-4" />
                  {addPhoto.isPending ? 'Uploading...' : 'Add a photo'}
                </label>
                <input
                  id="add-photo"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  disabled={addPhoto.isPending}
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    e.target.value = ''
                    if (file) addPhoto.mutate(file)
                  }}
                />
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="space-y-2">
            <LocationPicker value={{ lat, lng }} readOnly className="h-64 w-full overflow-hidden rounded-md border" />
            <p className="text-sm text-muted-foreground">
              {lat.toFixed(5)}, {lng.toFixed(5)}
            </p>
          </div>

          <div className="space-y-2">
            {nearestQuery.data?.withinNetwork ? (
              <>
                <Button asChild variant="outline" className="h-11 w-full">
                  <Link to={`/?q=${encodeURIComponent(scenarioTextFor(event, nearestQuery.data.nearest[0].name))}`}>
                    <Play /> Test this in the twin
                  </Link>
                </Button>
                <p className="text-sm text-muted-foreground">
                  Closest demo road to this pin: {nearestQuery.data.nearest[0].name}, {Math.round(nearestQuery.data.nearest[0].distanceMeters)} m away. The twin
                  uses demo roads, not real streets.
                </p>
              </>
            ) : (
              nearestQuery.isSuccess && (
                <p className="text-sm text-muted-foreground">
                  This pin is far from the demo network, so it cannot be tested in the twin. Pins near Koramangala can.
                </p>
              )
            )}
          </div>

          {canReview ? (
            <div className="space-y-3 border-t pt-5">
              <p className="font-semibold">Review this report</p>
              <div className="flex flex-wrap gap-2">
                {STATUSES.map((s) => (
                  <Button
                    key={s.value}
                    size="sm"
                    variant={event.verificationStatus === s.value ? 'default' : 'outline'}
                    disabled={setStatus.isPending || event.verificationStatus === s.value}
                    onClick={() => setStatus.mutate(s.value)}
                  >
                    {s.label}
                  </Button>
                ))}
              </div>
              <p className="text-sm text-muted-foreground">Only operators and admins can change the status.</p>
            </div>
          ) : (
            <p className="border-t pt-5 text-sm text-muted-foreground">An operator will check this report and mark it verified or disputed.</p>
          )}
        </div>
      </div>
    </main>
  )
}
