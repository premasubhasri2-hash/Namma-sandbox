import { useId, useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/auth/AuthContext'
import NetworkMap from '@/components/NetworkMap'
import Skyline from '@/components/Skyline'

const LEGEND = [
  ['bg-stop', 'Closed road'],
  ['bg-metro', 'Recommended reroute'],
  ['bg-road', 'Open road'],
]

export default function SignInPage({ mode }) {
  const isRegister = mode === 'register'
  const { user, loading, login, register } = useAuth()
  const location = useLocation()
  const ids = { name: useId(), email: useId(), password: useId() }
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [busy, setBusy] = useState(false)

  if (loading) return null
  if (user) return <Navigate to={location.state?.from ?? '/'} replace />

  const update = (field) => (event) => setForm((f) => ({ ...f, [field]: event.target.value }))

  async function onSubmit(event) {
    event.preventDefault()
    setBusy(true)
    try {
      if (isRegister) await register(form.name, form.email, form.password)
      else await login(form.email, form.password)
    } catch (error) {
      toast.error(error.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-wrap bg-background">
      <section className="relative flex min-w-0 flex-[1.5_1_600px] flex-col gap-7 overflow-hidden p-8 lg:px-14 lg:py-10">
        <Skyline className="pointer-events-none absolute inset-x-0 bottom-0 h-48 w-full" />

        <div className="relative flex items-center gap-3.5">
          <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
            <path d="M5 25 L17 9 L29 25" fill="none" stroke="#7A2E8E" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="17" cy="9" r="5" fill="#fff" stroke="#101C26" strokeWidth="3" />
          </svg>
          <span className="font-heading text-2xl font-bold tracking-tight">Namma Sandbox</span>
          <span className="border-l pl-3.5 font-kannada text-[15px] text-muted-foreground">ನಮ್ಮ ಬೆಂಗಳೂರು</span>
        </div>

        <div className="relative flex max-w-[560px] flex-col gap-3.5">
          <h1 className="font-heading text-5xl font-bold leading-[1.02] tracking-[-0.035em]">
            Test a road closure before it happens.
          </h1>
          <p className="text-lg leading-relaxed text-muted-foreground">
            Namma Sandbox runs what-if scenarios on a delivery network, compares rerouting against waiting, and shows the
            numbers behind every recommendation.
          </p>
        </div>

        <div className="relative flex grow flex-col gap-3 border-t pt-5">
          <NetworkMap className="block max-h-[540px] w-full" />
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
            {LEGEND.map(([color, label]) => (
              <span key={label} className="flex items-center gap-2">
                <span className={`h-1.5 w-6 rounded-full ${color}`} />
                {label}
              </span>
            ))}
            <span>Synthetic demo network, not live traffic data.</span>
          </div>
        </div>
      </section>

      <section className="flex min-w-0 flex-[1_1_420px] flex-col justify-center gap-7 border-l bg-card p-8 lg:px-14">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">{isRegister ? 'Create an account' : 'Sign in'}</h2>
          <p className="mt-2 text-muted-foreground">
            {isRegister ? 'Register to run simulations and report road events.' : 'Use the account you registered with.'}
          </p>
        </div>

        <form onSubmit={onSubmit} className="flex max-w-[400px] flex-col gap-5">
          {isRegister && (
            <div className="space-y-2">
              <Label htmlFor={ids.name}>Name</Label>
              <Input id={ids.name} autoComplete="name" required minLength={2} value={form.name} onChange={update('name')} className="h-12" />
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor={ids.email}>Email</Label>
            <Input id={ids.email} type="email" autoComplete="email" required value={form.email} onChange={update('email')} className="h-12" />
          </div>
          <div className="space-y-2">
            <Label htmlFor={ids.password}>Password</Label>
            <Input
              id={ids.password}
              type="password"
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              required
              minLength={isRegister ? 8 : 1}
              value={form.password}
              onChange={update('password')}
              className="h-12"
            />
            {isRegister && <p className="text-sm text-muted-foreground">At least 8 characters.</p>}
          </div>
          <Button type="submit" size="lg" disabled={busy} className="h-12 text-base">
            {busy ? 'Please wait...' : isRegister ? 'Create account' : 'Sign in'}
          </Button>
        </form>

        <p className="text-muted-foreground">
          {isRegister ? 'Already have an account? ' : 'New here? '}
          <Link to={isRegister ? '/login' : '/register'} className="font-semibold text-primary underline-offset-4 hover:underline">
            {isRegister ? 'Sign in' : 'Create an account'}
          </Link>
        </p>
      </section>
    </div>
  )
}
