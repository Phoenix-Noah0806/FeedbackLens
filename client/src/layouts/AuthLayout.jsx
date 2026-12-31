import { Outlet } from 'react-router-dom'
import { MessageSquareText } from 'lucide-react'

export default function AuthLayout() {
  return (
    <main className="min-h-screen bg-canvas">
      <header className="flex h-16 items-center px-5 sm:px-8">
        <div className="flex items-center gap-2 text-sm font-bold text-ink">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-accent-600 text-white">
            <MessageSquareText className="h-4 w-4" />
          </span>
          FeedbackLens
        </div>
      </header>
      <Outlet />
    </main>
  )
}
