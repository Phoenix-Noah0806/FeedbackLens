import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-canvas p-5">
      <section className="text-center">
        <p className="text-sm font-semibold text-accent-700">404</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink">Page not found</h1>
        <p className="mt-3 text-sm text-muted">The page you requested does not exist in FeedbackLens.</p>
        <Link
          to="/dashboard"
          className="focus-ring mt-6 inline-flex h-10 items-center gap-2 rounded-lg border border-line bg-white px-4 text-sm font-semibold text-ink shadow-soft"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to workspace
        </Link>
      </section>
    </main>
  )
}
