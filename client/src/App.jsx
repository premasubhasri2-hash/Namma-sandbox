import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

// Temporary page: checks the theme, the shadcn components and the backend link.
export default function App() {
  const [backend, setBackend] = useState('checking...')

  useEffect(() => {
    fetch('/api/v1/twin/overview')
      .then((res) => setBackend(res.ok ? `connected (HTTP ${res.status})` : `error (HTTP ${res.status})`))
      .catch(() => setBackend('not reachable, is the server running?'))
  }, [])

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-xl border bg-card p-8 space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Namma Sandbox</h1>
          <p className="mt-1 font-kannada text-muted-foreground">ನಮ್ಮ ಬೆಂಗಳೂರು</p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" placeholder="you@example.com" />
        </div>

        <div className="flex gap-3">
          <Button>Sign in</Button>
          <Button variant="outline">Create account</Button>
          <Button variant="destructive">Delete</Button>
        </div>

        <div className="flex gap-3 text-sm">
          <span className="rounded-full bg-go px-3 py-1 text-white">On time</span>
          <span className="rounded-full bg-slow px-3 py-1 text-ink">Late</span>
          <span className="rounded-full bg-stop px-3 py-1 text-white">Closed</span>
        </div>

        <p className="text-sm text-muted-foreground">
          Backend: <span className="font-semibold text-foreground">{backend}</span>
        </p>
      </div>
    </main>
  )
}