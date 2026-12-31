import { MessageSquareText } from 'lucide-react'

export default function PublicFeedbackPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-canvas p-5">
      <section className="surface w-full max-w-lg p-6 text-center sm:p-8">
        <span className="mx-auto grid h-11 w-11 place-items-center rounded-xl bg-accent-50 text-accent-700">
          <MessageSquareText className="h-5 w-5" />
        </span>
        <h1 className="mt-5 text-xl font-bold text-ink">Public feedback</h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          The public target and submission experience is ready for the next milestone.
        </p>
      </section>
    </main>
  )
}
