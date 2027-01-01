import { useEffect, useRef, useState } from 'react'
import { CheckCircle2, MessageSquareText, Star } from 'lucide-react'
import { useParams } from 'react-router-dom'
import Button from '../../components/common/Button'
import ErrorState from '../../components/common/ErrorState'
import Input from '../../components/common/Input'
import LoadingState from '../../components/common/LoadingState'
import { getPublicTarget, submitPublicFeedback } from '../../services/publicService'

const initialForm = {
  title: '',
  description: '',
  rating: 0,
  category: '',
  customerName: '',
  customerEmail: '',
  isAnonymous: false,
}

function formatCategory(category) {
  return category
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

function responseMessage(error, fallback) {
  return error?.response?.data?.message || fallback
}

function validateForm(form, allowedCategories) {
  const errors = {}
  const title = form.title.trim()
  const description = form.description.trim()

  if (!title) errors.title = 'Title is required.'
  else if (title.length > 120) errors.title = 'Title must be 120 characters or fewer.'

  if (!description) errors.description = 'Description is required.'
  else if (description.length > 1000) {
    errors.description = 'Description must be 1000 characters or fewer.'
  }

  if (!Number.isInteger(form.rating) || form.rating < 1 || form.rating > 5) {
    errors.rating = 'Choose a rating from 1 to 5.'
  }

  if (!form.category.trim()) errors.category = 'Category is required.'
  else if (!allowedCategories.includes(form.category)) {
    errors.category = 'Choose a valid category.'
  }

  if (!form.isAnonymous) {
    const customerName = form.customerName.trim()
    const customerEmail = form.customerEmail.trim()

    if (customerName.length > 100) {
      errors.customerName = 'Name must be 100 characters or fewer.'
    }
    if (customerEmail.length > 160) {
      errors.customerEmail = 'Email must be 160 characters or fewer.'
    } else if (customerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
      errors.customerEmail = 'Enter a valid email address.'
    }
  }

  return errors
}

function getLookupFailure(error) {
  const status = error?.response?.status
  const message = responseMessage(error, 'Please try loading this page again.')

  if (status === 403) return { kind: 'inactive', message }
  if (status === 404) return { kind: 'not-found', message }
  if (status === 500) return { kind: 'server', message }
  if (!error?.response) {
    return { kind: 'network', message: 'Unable to connect. Check your connection and try again.' }
  }
  return { kind: 'other', message }
}

export default function PublicFeedbackPage() {
  const { slug } = useParams()
  const [lookup, setLookup] = useState({ status: 'loading' })
  const [retryCount, setRetryCount] = useState(0)
  const [form, setForm] = useState(initialForm)
  const [errors, setErrors] = useState({})
  const [requestError, setRequestError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSubmitted, setIsSubmitted] = useState(false)
  const submissionInFlight = useRef(false)
  const submissionComplete = useRef(false)

  useEffect(() => {
    let isCurrent = true

    async function loadTarget() {
      setLookup({ status: 'loading' })
      setForm(initialForm)
      setErrors({})
      setRequestError(null)
      setIsSubmitted(false)
      submissionInFlight.current = false
      submissionComplete.current = false

      try {
        const response = await getPublicTarget(slug)
        const target = response?.data?.data
        if (!target || !Array.isArray(target.allowedCategories)) {
          if (isCurrent) {
            setLookup({
              status: 'failure',
              kind: 'server',
              message: 'The server returned an invalid target response.',
            })
          }
          return
        }
        if (isCurrent) setLookup({ status: 'ready', target })
      } catch (error) {
        if (isCurrent) setLookup({ status: 'failure', ...getLookupFailure(error) })
      }
    }

    loadTarget()
    return () => {
      isCurrent = false
    }
  }, [slug, retryCount])

  function updateForm(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
    setRequestError(null)
  }

  function handleAnonymousChange(event) {
    const isAnonymous = event.target.checked
    setForm((current) => ({
      ...current,
      isAnonymous,
      customerName: '',
      customerEmail: '',
    }))
    setErrors((current) => ({
      ...current,
      customerName: undefined,
      customerEmail: undefined,
    }))
    setRequestError(null)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (submissionInFlight.current || submissionComplete.current) return

    const target = lookup.target
    const validationErrors = validateForm(form, target.allowedCategories)
    setErrors(validationErrors)
    setRequestError(null)
    if (Object.keys(validationErrors).length > 0) return

    submissionInFlight.current = true
    setIsSubmitting(true)

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      rating: form.rating,
      category: form.category,
      isAnonymous: form.isAnonymous,
    }
    if (!form.isAnonymous) {
      const customerName = form.customerName.trim()
      const customerEmail = form.customerEmail.trim()
      if (customerName) payload.customerName = customerName
      if (customerEmail) payload.customerEmail = customerEmail
    }

    try {
      await submitPublicFeedback(slug, payload)
      submissionComplete.current = true
      setIsSubmitted(true)
    } catch (error) {
      const status = error?.response?.status
      if (status === 400) {
        setRequestError({
          title: 'Please review your feedback',
          message: responseMessage(error, 'Some submitted information is invalid.'),
        })
      } else if (status === 403) {
        setRequestError({
          title: 'Feedback is unavailable',
          message: responseMessage(
            error,
            'This feedback target is inactive and no longer accepting responses.',
          ),
        })
      } else if (status === 404) {
        setRequestError({
          title: 'Target not found',
          message: responseMessage(error, 'This feedback page is no longer available.'),
        })
      } else if (status === 500) {
        setRequestError({
          title: 'Server error',
          message: 'Your feedback could not be submitted. Please try again later.',
        })
      } else if (!error?.response) {
        setRequestError({
          title: 'Connection error',
          message: 'Unable to connect. Check your connection and try again.',
        })
      } else {
        setRequestError({
          title: 'Unable to submit feedback',
          message: responseMessage(error, 'Please try again.'),
        })
      }
    } finally {
      submissionInFlight.current = false
      setIsSubmitting(false)
    }
  }

  return (
    <main className="min-h-screen bg-canvas px-4 py-10 sm:px-6 sm:py-14">
      <div className="mx-auto w-full max-w-2xl">
        <div className="mb-7 text-center">
          <span className="mx-auto grid h-11 w-11 place-items-center rounded-xl bg-accent-50 text-accent-700">
            <MessageSquareText className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="mt-3 text-sm font-semibold text-accent-700">FeedbackLens</p>
        </div>

        {lookup.status === 'loading' && <LoadingState label="Loading feedback page..." />}

        {lookup.status === 'failure' && (
          <section className="surface space-y-4 p-5 sm:p-8">
            {lookup.kind === 'inactive' ? (
              <ErrorState
                title="This feedback page is inactive"
                message={lookup.message || 'This target is not currently accepting feedback.'}
              />
            ) : lookup.kind === 'not-found' ? (
              <ErrorState
                title="Feedback page not found"
                message={lookup.message || 'Check the link and try again.'}
              />
            ) : (
              <ErrorState
                title={
                  lookup.kind === 'server'
                    ? 'Server error'
                    : lookup.kind === 'network'
                      ? 'Connection error'
                      : 'Unable to load feedback page'
                }
                message={lookup.message}
              />
            )}
            <Button
              variant="secondary"
              onClick={() => setRetryCount((count) => count + 1)}
              className="w-full sm:w-auto"
            >
              Try again
            </Button>
          </section>
        )}

        {lookup.status === 'ready' && (
          <section className="surface p-5 sm:p-8">
            {isSubmitted ? (
              <div className="py-5 text-center" role="status" aria-live="polite">
                <CheckCircle2
                  className="mx-auto h-12 w-12 text-emerald-600"
                  aria-hidden="true"
                />
                <h1 className="mt-4 text-2xl font-bold text-ink">Thank you for your feedback</h1>
                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">
                  Your response has been submitted successfully.
                </p>
              </div>
            ) : (
              <>
                <header className="mb-7">
                  <h1 className="text-2xl font-bold tracking-tight text-ink">
                    Share your feedback
                  </h1>
                  <p className="mt-2 text-sm leading-6 text-muted">
                    Your feedback helps <span className="font-medium text-ink">{lookup.target.name}</span>{' '}
                    improve.
                  </p>
                </header>

                {requestError && (
                  <div className="mb-5">
                    <ErrorState title={requestError.title} message={requestError.message} />
                  </div>
                )}

                <form noValidate onSubmit={handleSubmit} className="space-y-5">
                  <Input
                    id="feedback-title"
                    label="Title"
                    name="title"
                    value={form.title}
                    onChange={(event) => updateForm('title', event.target.value)}
                    placeholder="Summarize your feedback"
                    maxLength={120}
                    required
                    aria-required="true"
                    aria-describedby={errors.title ? 'feedback-title-error' : undefined}
                    error={errors.title}
                    inputClassName="transition-colors duration-150 motion-reduce:transition-none"
                  />
                  {errors.title && (
                    <span id="feedback-title-error" className="sr-only">
                      {errors.title}
                    </span>
                  )}

                  <div>
                    <label htmlFor="feedback-description" className="mb-1.5 block text-sm font-medium text-ink">
                      Description <span className="text-red-600" aria-hidden="true">*</span>
                    </label>
                    <textarea
                      id="feedback-description"
                      name="description"
                      value={form.description}
                      onChange={(event) => updateForm('description', event.target.value)}
                      placeholder="Tell us more about your experience"
                      maxLength={1000}
                      required
                      aria-required="true"
                      aria-invalid={Boolean(errors.description)}
                      aria-describedby={
                        errors.description ? 'feedback-description-error' : undefined
                      }
                      rows={5}
                      className="focus-ring w-full resize-y rounded-lg border border-line bg-white px-3.5 py-3 text-sm text-ink placeholder:text-slate-400 aria-[invalid=true]:border-red-400 transition-colors duration-150 motion-reduce:transition-none"
                    />
                    {errors.description && (
                      <p
                        id="feedback-description-error"
                        className="mt-1.5 text-sm text-red-600"
                      >
                        {errors.description}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="feedback-category"
                      className="mb-1.5 block text-sm font-medium text-ink"
                    >
                      Category <span className="text-red-600" aria-hidden="true">*</span>
                    </label>
                    <select
                      id="feedback-category"
                      name="category"
                      value={form.category}
                      onChange={(event) => updateForm('category', event.target.value)}
                      required
                      aria-required="true"
                      aria-invalid={Boolean(errors.category)}
                      aria-describedby={errors.category ? 'feedback-category-error' : undefined}
                      className="focus-ring h-11 w-full rounded-lg border border-line bg-white px-3.5 text-sm text-ink aria-[invalid=true]:border-red-400 transition-colors duration-150 motion-reduce:transition-none"
                    >
                      <option value="">Select a category</option>
                      {lookup.target.allowedCategories.map((category) => (
                        <option key={category} value={category}>
                          {formatCategory(category)}
                        </option>
                      ))}
                    </select>
                    {errors.category && (
                      <p id="feedback-category-error" className="mt-1.5 text-sm text-red-600">
                        {errors.category}
                      </p>
                    )}
                  </div>

                  <fieldset
                    aria-invalid={Boolean(errors.rating)}
                    aria-describedby={errors.rating ? 'feedback-rating-error' : undefined}
                  >
                    <legend className="mb-2 text-sm font-medium text-ink">
                      Rating <span className="text-red-600" aria-hidden="true">*</span>
                    </legend>
                    <div className="flex items-center gap-1" role="radiogroup" aria-label="Rating">
                      {[1, 2, 3, 4, 5].map((rating) => (
                        <span key={rating} className="relative">
                          <input
                            id={`feedback-rating-${rating}`}
                            type="radio"
                            name="rating"
                            value={rating}
                            checked={form.rating === rating}
                            onChange={() => updateForm('rating', rating)}
                            aria-label={`${rating} ${rating === 1 ? 'star' : 'stars'}`}
                            className="peer sr-only"
                          />
                          <label
                            htmlFor={`feedback-rating-${rating}`}
                            className="focus-ring flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg text-slate-300 transition-colors duration-150 hover:text-amber-500 peer-checked:text-amber-500 peer-focus-visible:ring-2 peer-focus-visible:ring-accent-500 peer-focus-visible:ring-offset-2 motion-reduce:transition-none"
                          >
                            <Star
                              className={`h-6 w-6 ${form.rating >= rating ? 'fill-current' : ''}`}
                              aria-hidden="true"
                            />
                          </label>
                        </span>
                      ))}
                      <span className="ml-2 text-sm text-muted" aria-live="polite">
                        {form.rating ? `${form.rating} out of 5` : 'Choose a rating'}
                      </span>
                    </div>
                    {errors.rating && (
                      <p id="feedback-rating-error" className="mt-1.5 text-sm text-red-600">
                        {errors.rating}
                      </p>
                    )}
                  </fieldset>

                  <div className="border-t border-line pt-5">
                    <label className="flex cursor-pointer items-start gap-3 text-sm text-ink">
                      <input
                        type="checkbox"
                        checked={form.isAnonymous}
                        onChange={handleAnonymousChange}
                        className="focus-ring mt-0.5 h-4 w-4 rounded border-line text-accent-600"
                      />
                      <span>
                        Submit anonymously
                        <span className="mt-0.5 block text-muted">
                          Your name and email will not be included with your feedback.
                        </span>
                      </span>
                    </label>
                  </div>

                  {!form.isAnonymous && (
                    <div className="grid gap-5 sm:grid-cols-2">
                      <Input
                        id="feedback-customer-name"
                        label="Name (optional)"
                        name="customerName"
                        value={form.customerName}
                        onChange={(event) => updateForm('customerName', event.target.value)}
                        placeholder="Your name"
                        maxLength={100}
                        error={errors.customerName}
                        inputClassName="transition-colors duration-150 motion-reduce:transition-none"
                      />
                      <Input
                        id="feedback-customer-email"
                        label="Email (optional)"
                        name="customerEmail"
                        type="text"
                        inputMode="email"
                        autoComplete="email"
                        value={form.customerEmail}
                        onChange={(event) => updateForm('customerEmail', event.target.value)}
                        placeholder="you@example.com"
                        maxLength={160}
                        error={errors.customerEmail}
                        inputClassName="transition-colors duration-150 motion-reduce:transition-none"
                      />
                    </div>
                  )}

                  <Button type="submit" disabled={isSubmitting} className="w-full">
                    {isSubmitting ? 'Submitting...' : 'Submit feedback'}
                  </Button>
                </form>
              </>
            )}
          </section>
        )}

        <p className="mt-5 text-center text-xs text-muted">
          Powered by FeedbackLens
        </p>
      </div>
    </main>
  )
}
