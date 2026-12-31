import { AlertCircle } from 'lucide-react'

export default function ErrorState({ title = 'Unable to load', message }) {
  return (
    <div className="surface flex items-start gap-3 p-4 text-sm" role="alert">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
      <div>
        <p className="font-semibold text-ink">{title}</p>
        {message && <p className="mt-1 text-muted">{message}</p>}
      </div>
    </div>
  )
}
