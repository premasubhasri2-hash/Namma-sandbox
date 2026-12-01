import { Button } from '@/components/ui/button'
import { useAuth } from '@/auth/AuthContext'

// Temporary home page. The real twin workspace replaces this in the next batch.
export default function HomePage() {
  const { user, logout } = useAuth()

  return (
    <main className="grid min-h-screen place-items-center p-6">
      <div className="w-full max-w-md space-y-5 rounded-xl border bg-card p-8">
        <h1 className="text-3xl font-bold tracking-tight">Welcome, {user.name}</h1>
        <p className="text-muted-foreground">
          You are signed in as {user.email} with the role <b className="text-foreground">{user.role}</b>.
          The twin workspace arrives in the next batch.
        </p>
        <Button variant="outline" onClick={logout}>
          Sign out
        </Button>
      </div>
    </main>
  )
}
