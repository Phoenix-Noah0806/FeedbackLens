import { LayoutDashboard } from 'lucide-react'

export default function DashboardPlaceholderPage({ section = 'Overview' }) {
  return (
    <section>
      <div className="mb-6">
        <p className="text-sm font-medium text-accent-700">FeedbackLens workspace</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink">{section}</h1>
      </div>
      <div className="surface min-h-56 p-6">
        <div className="flex items-start gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-accent-50 text-accent-700">
            <LayoutDashboard className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-ink">Foundation ready</h2>
            <p className="mt-1 max-w-xl text-sm leading-6 text-muted">
              This route is wired into the responsive application shell. Product functionality will be added in the next milestones.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
