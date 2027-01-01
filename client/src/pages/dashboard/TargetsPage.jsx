import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Check,
  Copy,
  ExternalLink,
  LoaderCircle,
  PackageOpen,
  Pencil,
  Plus,
  RefreshCw,
} from 'lucide-react'
import Button from '../../components/common/Button'
import ErrorState from '../../components/common/ErrorState'
import LoadingState from '../../components/common/LoadingState'
import { getApiErrorMessage } from '../../utils/errorUtils'
import { getTargets, updateTargetStatus } from '../../services/targetService'

const targetTypeLabels = {
  physical_product: 'Physical Product',
  digital_application: 'Digital Application',
}

function getRequestError(error, fallback) {
  const status = error?.response?.status
  const statusHint = {
    400: 'Check the target information and try again.',
    401: 'Your session may have expired. Sign in again to continue.',
    403: 'You do not have permission to change this target.',
    404: 'This target could not be found. Refresh the list.',
    500: 'The server could not complete the request. Please try again.',
  }[status]

  return getApiErrorMessage(error, statusHint || fallback)
}

function publicUrl(slug) {
  return `${window.location.origin}/feedback/${slug}`
}

function TargetCard({ target, onToggleStatus, pending, copyState, onCopy }) {
  const link = publicUrl(target.slug)

  return (
    <article className="surface min-w-0 p-5 transition-shadow duration-150 hover:shadow-md sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-accent-50 text-accent-700">
            <PackageOpen className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="break-words text-base font-semibold text-ink">
                {target.name}
              </h2>
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                  target.isActive
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {target.isActive ? 'Active' : 'Inactive'}
              </span>
            </div>
            <p className="mt-1 text-sm text-muted">
              {targetTypeLabels[target.type] || target.type}
              {target.category ? ` · ${target.category}` : ''}
            </p>
          </div>
        </div>

        <Link
          to={`/dashboard/targets/${target._id}/edit`}
          className="focus-ring inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-white px-3 text-sm font-medium text-ink transition-colors hover:bg-slate-50"
          aria-label={`Edit ${target.name}`}
        >
          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
          Edit
        </Link>
      </div>

      <p className="mt-4 min-h-5 break-words text-sm leading-6 text-muted">
        {target.description || 'No description added.'}
      </p>

      <div className="mt-5 flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Public feedback link
          </p>
          <a
            href={link}
            target="_blank"
            rel="noreferrer"
            className="focus-ring mt-1 inline-flex max-w-full items-center gap-1.5 break-all text-sm text-accent-700 hover:text-accent-600"
          >
            {link}
            <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </a>
          {copyState && (
            <p
              className={`mt-1 text-xs ${
                copyState.type === 'success' ? 'text-emerald-700' : 'text-red-600'
              }`}
              role={copyState.type === 'error' ? 'alert' : 'status'}
            >
              {copyState.message}
            </p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button
            variant="secondary"
            className="h-9 px-3"
            onClick={() => onCopy(target)}
          >
            {copyState?.type === 'success' ? (
              <Check className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Copy className="h-4 w-4" aria-hidden="true" />
            )}
            Copy link
          </Button>
          <Button
            variant="ghost"
            className="h-9 px-3"
            onClick={() => onToggleStatus(target)}
            disabled={pending}
            aria-label={`${target.isActive ? 'Deactivate' : 'Activate'} ${target.name}`}
          >
            {pending ? (
              <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : null}
            {target.isActive ? 'Deactivate' : 'Activate'}
          </Button>
        </div>
      </div>
    </article>
  )
}

export default function TargetsPage() {
  const [targets, setTargets] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [pendingTargetId, setPendingTargetId] = useState(null)
  const [copyStates, setCopyStates] = useState({})
  const [reloadKey, setReloadKey] = useState(0)
  const location = useLocation()
  const navigate = useNavigate()
  const [notice, setNotice] = useState(location.state?.notice || '')
  const createdTarget = location.state?.createdTarget || null

  useEffect(() => {
    let cancelled = false

    const fetchTargets = async () => {
      try {
        const result = await getTargets()
        if (!result?.success || !Array.isArray(result.data)) {
          throw new Error('The server returned an unexpected targets response.')
        }
        if (!cancelled) {
          setTargets(result.data)
          setLoadError('')
        }
      } catch (error) {
        if (!cancelled) {
          setLoadError(
            getRequestError(error, 'Unable to load your targets. Check your connection and try again.'),
          )
        }
      }
    }

    fetchTargets()
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  const handleCopy = async (target) => {
    try {
      await navigator.clipboard.writeText(publicUrl(target.slug))
      setCopyStates((current) => ({
        ...current,
        [target._id]: { type: 'success', message: 'Link copied to clipboard.' },
      }))
    } catch {
      setCopyStates((current) => ({
        ...current,
        [target._id]: {
          type: 'error',
          message: 'Could not copy the link. Select and copy it manually.',
        },
      }))
    }
  }

  const handleToggleStatus = async (target) => {
    const nextIsActive = !target.isActive
    const confirmationMessage = nextIsActive
      ? 'Are you sure you want to activate this target? Its public feedback page will become available again.'
      : 'Are you sure you want to deactivate this target? Customers will no longer be able to submit feedback through its public page.'

    if (!window.confirm(confirmationMessage)) {
      return
    }

    setActionError('')
    setPendingTargetId(target._id)
    try {
      const result = await updateTargetStatus(target._id, nextIsActive)
      if (!result?.success || !result.data) {
        throw new Error('The server did not confirm the target status change.')
      }
      setTargets((current) =>
        current.map((item) => (item._id === target._id ? result.data : item)),
      )
      setNotice(`Target ${nextIsActive ? 'activated' : 'deactivated'}.`)
    } catch (error) {
      setActionError(
        getRequestError(error, 'Unable to update target status. Your target was not changed.'),
      )
    } finally {
      setPendingTargetId(null)
    }
  }

  return (
    <section>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-accent-700">FeedbackLens workspace</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink">Targets</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
            Manage the products and applications customers can leave feedback about.
          </p>
        </div>
        <Button onClick={() => navigate('/dashboard/targets/new')}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add target
        </Button>
      </div>

      {notice && (
        <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800" role="status">
          {notice}
        </div>
      )}
      {createdTarget?.slug && (
        <div className="mb-4 rounded-lg border border-accent-100 bg-accent-50 px-4 py-3">
          <p className="text-sm font-semibold text-ink">Target created successfully</p>
          <p className="mt-1 break-all text-sm text-accent-700">
            {publicUrl(createdTarget.slug)}
          </p>
        </div>
      )}
      {actionError && (
        <div className="mb-4">
          <ErrorState title="Target status was not changed" message={actionError} />
        </div>
      )}

      {targets === null && !loadError ? (
        <LoadingState label="Loading your targets..." />
      ) : loadError ? (
        <div>
          <ErrorState title="Unable to load targets" message={loadError} />
          <Button
            variant="secondary"
            className="mt-4"
            onClick={() => {
              setTargets(null)
              setLoadError('')
              setReloadKey((current) => current + 1)
            }}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Try again
          </Button>
        </div>
      ) : targets.length === 0 ? (
        <div className="surface px-5 py-12 text-center sm:py-16">
          <span className="mx-auto grid h-11 w-11 place-items-center rounded-xl bg-slate-100 text-slate-600">
            <PackageOpen className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-base font-semibold text-ink">No targets yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">
            Add a physical product or digital application to create its public feedback link.
          </p>
          <Button className="mt-5" onClick={() => navigate('/dashboard/targets/new')}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create your first target
          </Button>
        </div>
      ) : (
        <div className="grid min-w-0 gap-4 xl:grid-cols-2">
          {targets.map((target) => (
            <TargetCard
              key={target._id}
              target={target}
              onToggleStatus={handleToggleStatus}
              pending={pendingTargetId === target._id}
              copyState={copyStates[target._id]}
              onCopy={handleCopy}
            />
          ))}
        </div>
      )}
    </section>
  )
}
