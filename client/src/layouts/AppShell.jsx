import { useEffect, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  MessageSquareText,
  PackageOpen,
  PanelLeftClose,
  LogOut,
  Menu,
  X,
} from 'lucide-react'
import { useAuth } from '../context/useAuth'

const navigation = [
  { label: 'Overview', to: '/dashboard', icon: LayoutDashboard, exact: true },
  { label: 'Targets', to: '/dashboard/targets', icon: PackageOpen },
  { label: 'Feedback', to: '/dashboard/feedback', icon: MessageSquareText },
]

function NavigationItems({ onNavigate }) {
  return (
    <nav className="space-y-1" aria-label="Primary navigation">
      {navigation.map(({ label, to, icon: Icon, exact }) => (
        <NavLink
          key={to}
          to={to}
          end={exact}
          onClick={onNavigate}
          className={({ isActive }) =>
            `focus-ring flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors ${
              isActive
                ? 'bg-accent-50 text-accent-700'
                : 'text-slate-600 hover:bg-slate-100 hover:text-ink'
            }`
          }
        >
          <Icon className="h-4 w-4" />
          {label}
        </NavLink>
      ))}
    </nav>
  )
}

export default function AppShell() {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    setDrawerOpen(false)
    logout()
    navigate('/login', { replace: true })
  }

  useEffect(() => {
    if (!drawerOpen) return undefined
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setDrawerOpen(false)
    }
    document.addEventListener('keydown', closeOnEscape)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', closeOnEscape)
      document.body.style.overflow = ''
    }
  }, [drawerOpen])

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <aside
        className={`fixed inset-y-0 left-0 z-30 hidden border-r border-line bg-white transition-[width] duration-150 lg:block ${
          sidebarCollapsed ? 'w-[72px]' : 'w-60'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-line px-4">
          <div className="flex min-w-0 items-center gap-2">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-accent-600 text-white">
              <MessageSquareText className="h-4 w-4" />
            </span>
            {!sidebarCollapsed && <span className="truncate text-sm font-bold">FeedbackLens</span>}
          </div>
          <button
            type="button"
            className="focus-ring hidden h-8 w-8 place-items-center rounded-md text-muted hover:bg-slate-100 xl:grid"
            onClick={() => setSidebarCollapsed((value) => !value)}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        </div>
        <div className="p-3">
          {sidebarCollapsed ? (
            <nav className="space-y-1" aria-label="Compact primary navigation">
              {navigation.map(({ label, to, icon: Icon, exact }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={exact}
                  title={label}
                  className={({ isActive }) =>
                    `focus-ring grid h-10 w-full place-items-center rounded-lg transition-colors ${
                      isActive ? 'bg-accent-50 text-accent-700' : 'text-slate-600 hover:bg-slate-100'
                    }`
                  }
                >
                  <Icon className="h-4 w-4" />
                  <span className="sr-only">{label}</span>
                </NavLink>
              ))}
            </nav>
          ) : (
            <NavigationItems />
          )}
        </div>
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-slate-950/30"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close navigation"
          />
          <aside
            className="absolute inset-y-0 right-0 flex w-[min(86vw,320px)] flex-col bg-white shadow-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
          >
            <div className="flex h-16 items-center justify-between border-b border-line px-4">
              <div className="flex items-center gap-2 text-sm font-bold">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-accent-600 text-white">
                  <MessageSquareText className="h-4 w-4" />
                </span>
                FeedbackLens
              </div>
              <button
                type="button"
                className="focus-ring grid h-9 w-9 place-items-center rounded-lg text-muted hover:bg-slate-100"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close navigation"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-3">
              <NavigationItems onNavigate={() => setDrawerOpen(false)} />
            </div>
          </aside>
        </div>
      )}

      <div className={`min-h-screen transition-[margin] duration-150 ${sidebarCollapsed ? 'lg:ml-[72px]' : 'lg:ml-60'}`}>
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-line bg-white/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="focus-ring grid h-9 w-9 place-items-center rounded-lg border border-line text-muted lg:hidden"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation"
              aria-expanded={drawerOpen}
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-semibold text-ink lg:hidden">FeedbackLens</span>
          </div>
          <div className="flex items-center gap-2">
            {user && <span className="hidden text-sm text-muted sm:block">{user.name}</span>}
            <button
              type="button"
              className="focus-ring grid h-9 w-9 place-items-center rounded-lg text-muted hover:bg-slate-100"
              onClick={handleLogout}
              aria-label="Log out"
              title="Log out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1440px] p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
