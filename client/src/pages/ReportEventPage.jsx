import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { Camera, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import LocationPicker from '@/components/LocationPicker'
import { api } from '@/lib/api'
import { CATEGORIES, FIELD, SEVERITIES, inRegion } from '@/lib/events'

const MAX_PHOTOS = 3
const MAX_BYTES = 5 * 1024 * 1024
const TYPES = ['image/jpeg', 'image/png', 'image/webp']

const schema = z.object({
  title: z.string().trim().min(3, 'Give it a title of at least 3 characters').max(120, 'Keep the title under 120 characters'),
  description: z
    .string()
    .trim()
    .min(10, 'Describe what is happening in at least 10 characters')
    .max(2000, 'Keep the description under 2000 characters'),
  category: z.string().min(1, 'Choose a category'),
  severity: z.string().min(1),
  duration: z
    .string()
    .refine((v) => v === '' || (/^\d+$/.test(v) && Number(v) >= 1 && Number(v) <= 10080), 'Enter whole minutes, from 1 to 10080'),
  location: z
    .object({ lat: z.number(), lng: z.number() })
    .nullable()
    .refine((v) => v !== null, 'Click the map to mark where it is')
    .refine((v) => v === null || inRegion(v), 'That spot is outside Bengaluru. Choose a place inside the city'),
})

async function submitEvent({ values, photos }) {
  const body = {
    title: values.title,
    description: values.description,
    category: values.category,
    severity: values.severity,
    location: values.location,
  }
  if (values.duration !== '') body.estimatedDurationMinutes = Number(values.duration)

  const event = (await api.post('/events', body)).data
  const failed = []
  for (const file of photos) {
    const form = new FormData()
    form.append('photo', file)
    try {
      await api.upload(`/events/${event._id}/photo`, form)
    } catch (error) {
      failed.push(`${file.name}: ${error.message}`)
    }
  }
  return { event, failed }
}

export default function ReportEventPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [photos, setPhotos] = useState([])
  const [photoError, setPhotoError] = useState('')

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { title: '', description: '', category: 'waterlogging', severity: 'medium', duration: '', location: null },
  })
  const location = watch('location')

  const previews = useMemo(() => photos.map((file) => URL.createObjectURL(file)), [photos])
  useEffect(() => () => previews.forEach((url) => URL.revokeObjectURL(url)), [previews])

  const mutation = useMutation({
    mutationFn: submitEvent,
    onSuccess: ({ event, failed }) => {
      queryClient.invalidateQueries({ queryKey: ['events'] })
      if (failed.length > 0) toast.warning(`Event reported, but some photos failed. ${failed.join(' ')}`)
      else toast.success('Event reported. An operator will review it.')
      navigate(`/events/${event._id}`)
    },
    onError: (error) => toast.error(error.message),
  })

  function addFiles(e) {
    const picked = Array.from(e.target.files ?? [])
    e.target.value = ''
    setPhotoError('')
    const next = [...photos]
    for (const file of picked) {
      if (!TYPES.includes(file.type)) {
        setPhotoError('Only JPEG, PNG or WebP photos are allowed.')
        continue
      }
      if (file.size > MAX_BYTES) {
        setPhotoError(`${file.name} is larger than 5 MB.`)
        continue
      }
      if (next.length >= MAX_PHOTOS) {
        setPhotoError(`You can add up to ${MAX_PHOTOS} photos.`)
        break
      }
      next.push(file)
    }
    setPhotos(next)
  }

  const error = (message) => message && <p className="text-sm text-destructive">{message}</p>

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-8">
      <h1 className="font-heading text-3xl font-bold tracking-tight">Report an event</h1>
      <p className="mt-1 text-muted-foreground">Tell the operators about a disruption on the road. They check it before it affects any plan.</p>

      <form
        className="mt-8 grid gap-10 md:grid-cols-2"
        onSubmit={handleSubmit((values) => mutation.mutate({ values, photos }))}
        noValidate
      >
        <div className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <input id="title" className={FIELD} placeholder="Water on Northern Cross Road" {...register('title')} />
            {error(errors.title?.message)}
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">What is happening?</Label>
            <Textarea id="description" rows={4} className="text-base" {...register('description')} />
            {error(errors.description?.message)}
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="category">Category</Label>
              <select id="category" className={FIELD} {...register('category')}>
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
              {error(errors.category?.message)}
            </div>
            <div className="space-y-2">
              <Label htmlFor="severity">Severity</Label>
              <select id="severity" className={FIELD} {...register('severity')}>
                {SEVERITIES.map((s) => (
                  <option key={s} value={s}>
                    {s.charAt(0).toUpperCase() + s.slice(1)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="duration">How long will it last? (minutes, optional)</Label>
            <input id="duration" inputMode="numeric" className={FIELD} placeholder="120" {...register('duration')} />
            {error(errors.duration?.message)}
          </div>

          <div className="space-y-2">
            <Label htmlFor="photos">Photos (optional, up to {MAX_PHOTOS})</Label>
            <div className="flex flex-wrap items-center gap-3">
              {photos.map((file, index) => (
                <div key={`${file.name}-${index}`} className="relative">
                  <img src={previews[index]} alt={`Selected photo ${index + 1}`} className="size-20 rounded-md border object-cover" />
                  <button
                    type="button"
                    aria-label={`Remove ${file.name}`}
                    onClick={() => setPhotos(photos.filter((_, i) => i !== index))}
                    className="absolute -right-2 -top-2 grid size-6 place-items-center rounded-full border bg-card"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
              ))}
              {photos.length < MAX_PHOTOS && (
                <label
                  htmlFor="photos"
                  className="flex size-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-md border border-dashed text-xs text-muted-foreground hover:bg-muted/50"
                >
                  <Camera className="size-5" />
                  Add
                </label>
              )}
              <input id="photos" type="file" accept={TYPES.join(',')} multiple className="sr-only" onChange={addFiles} />
            </div>
            {error(photoError)}
          </div>
        </div>

        <div className="space-y-3">
          <p className="text-sm font-medium">Where is it?</p>
          <LocationPicker
            value={location}
            onChange={(point) => setValue('location', point, { shouldValidate: true })}
            className="h-[380px] w-full overflow-hidden rounded-md border"
          />
          <p className="text-sm text-muted-foreground">
            {location ? `Pin at ${location.lat.toFixed(5)}, ${location.lng.toFixed(5)}` : 'Click the map to drop a pin.'}
          </p>
          {error(errors.location?.message)}

          <Button type="submit" className="mt-4 h-12 w-full text-base" disabled={mutation.isPending}>
            {mutation.isPending ? 'Sending report...' : 'Send report'}
          </Button>
        </div>
      </form>
    </main>
  )
}
