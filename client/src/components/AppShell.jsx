import { NavLink, Outlet } from 'react-router'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/auth/AuthContext'
import PageTransition from '@/components/PageTransition'

const NAV = [
  { to: '/', label: 'Twin', end: true },
  { to: '/events', label: 'Events', end: false },
  { to: '/simulations', label: 'History', end: false },
  { to: '/insights', label: 'Insights', end: false },
]

// The frame around every signed-in page: top bar with navigation and the user.
export default function AppShell() {
  const { user, logout } = useAuth()

  return (
    <div className="flex min-h-screen flex-col bg-[radial-gradient(circle,#DDE3E8_1px,transparent_1.3px)] [background-size:24px_24px]">
      <header className="flex min-h-16 flex-wrap items-center gap-x-8 gap-y-2 border-b bg-card px-6">
        <div className="flex items-center gap-2.5">
          <svg width="28" height="28" viewBox="0 0 34 34" aria-hidden="true">
            <path d="M5 25 L17 9 L29 25" fill="none" stroke="#7A2E8E" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="17" cy="9" r="5" fill="#fff" stroke="#101C26" strokeWidth="3" />
          </svg>
          <span className="font-heading text-xl font-bold tracking-tight">Namma Sandbox</span>
        </div>

        <nav className="flex grow gap-1">
          {NAV.map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `border-b-[3px] px-3.5 py-5 text-[15px] ${
                  isActive ? 'border-primary font-semibold text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'
                }`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <span className="grid size-8 place-items-center rounded-full bg-primary font-semibold text-primary-foreground">
            {user.name.charAt(0).toUpperCase()}
          </span>
          <span>
            {user.name}, {user.role}
          </span>
          <Button variant="outline" size="sm" onClick={logout}>
            Sign out
          </Button>
        </div>
      </header>

      <PageTransition>
        <Outlet />
      </PageTransition>

      <footer className="border-t bg-card">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-2 px-6 py-5 text-sm text-muted-foreground">
          <p>
            <span className="font-semibold text-foreground">Namma Sandbox</span>, an agentic digital twin for urban logistics.
          </p>
          <p>Synthetic demo data, not live traffic or road data. Map data from OpenStreetMap contributors.</p>
        </div>
      </footer>
    </div>
  )
}