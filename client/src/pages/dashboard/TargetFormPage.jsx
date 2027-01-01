import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, LoaderCircle, Save } from 'lucide-react'
import Button from '../../components/common/Button'
import ErrorState from '../../components/common/ErrorState'
import Input from '../../components/common/Input'
import LoadingState from '../../components/common/LoadingState'
import {
  createTarget,
  getTargetById,
  updateTarget,
} from '../../services/targetService'
import { getApiErrorMessage } from '../../utils/errorUtils'

const emptyForm = {
  name: '',
  type: 'physical_product',
  category: 'general',
  description: '',
}

function getRequestError(error, fallback) {
  const status = error?.response?.status
  const statusHint = {
    400: 'Review the highlighted fields and try again.',
    401: 'Your session may have expired. Sign in again to continue.',
    403: 'You do not have permission to access this target.',
    404: 'This target could not be found or is no longer available.',
    500: 'The server could not complete the request. Please try again.',
  }[status]

  return getApiErrorMessage(error, statusHint || fallback)
}

export default function TargetFormPage() {
  const { targetId } = useParams()
  const isEditing = Boolean(targetId)
  const navigate = useNavigate()
  const [form, setForm] = useState(emptyForm)
  const [slug, setSlug] = useState('')
  const [loadingTarget, setLoadingTarget] = useState(isEditing)
  const [saving, setSaving] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [submitError, setSubmitError] = useState('')
  const [errors, setErrors] = useState({})
  const submitting = useRef(false)

  useEffect(() => {
    if (!isEditing) return undefined

    let cancelled = false
    const loadTarget = async () => {
      setLoadingTarget(true)
      setLoadError('')
      try {
        const result = await getTargetById(targetId)
        if (!result?.success || !result.data) {
          throw new Error('The server returned an unexpected target response.')
        }
        if (!cancelled) {
          setForm({
            name: result.data.name || '',
            type: result.data.type || 'physical_product',
            category: result.data.category || 'general',
            description: result.data.description || '',
          })
          setSlug(result.data.slug || '')
        }
      } catch (error) {
        if (!cancelled) {
          setLoadError(
            getRequestError(error, 'Unable to load this target. Please try again.'),
          )
        }
      } finally {
        if (!cancelled) setLoadingTarget(false)
      }
    }

    loadTarget()
    return () => {
      cancelled = true
    }
  }, [isEditing, targetId])

  const updateField = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: '' }))
    setSubmitError('')
  }

  const validate = () => {
    const nextErrors = {}
    const name = form.name.trim()
    if (!name) nextErrors.name = 'Target name is required'
    else if (name.length > 120) {
      nextErrors.name = 'Target name must be 120 characters or fewer'
    }

    if (!['physical_product', 'digital_application'].includes(form.type)) {
      nextErrors.type = 'Choose a valid target type'
    }
    if (typeof form.category !== 'string') {
      nextErrors.category = 'Category must be text'
    }
    if (form.description.trim().length > 500) {
      nextErrors.description = 'Description must be 500 characters or fewer'
    }
    return nextErrors
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submitting.current) return

    const nextErrors = validate()
    setErrors(nextErrors)
    setSubmitError('')
    if (Object.keys(nextErrors).length > 0) return

    // Send only fields accepted by the backend; ownership and slug stay server-managed.
    const payload = {
      name: form.name.trim(),
      type: form.type,
      category: form.category.trim() || 'general',
      description: form.description.trim(),
    }

    submitting.current = true
    setSaving(true)
    try {
      if (isEditing) {
        const result = await updateTarget(targetId, payload)
        if (!result?.success || !result.data) {
          throw new Error('The server did not confirm the target update.')
        }

        navigate('/dashboard/targets', {
          replace: true,
          state: { notice: 'Target updated successfully.' },
        })
      } else {
        const result = await createTarget(payload)
        if (!result?.success || !result.data) {
          throw new Error('The server did not confirm target creation.')
        }
        navigate('/dashboard/targets', {
          replace: true,
          state: {
            notice: 'Target created successfully.',
            createdTarget: result.data,
          },
        })
      }
    } catch (error) {
      setSubmitError(
        getRequestError(error, 'Unable to save this target. Please try again.'),
      )
    } finally {
      submitting.current = false
      setSaving(false)
    }
  }

  if (loadingTarget) {
    return <LoadingState label="Loading target details..." />
  }

  if (loadError) {
    return (
      <section>
        <Link
          to="/dashboard/targets"
          className="focus-ring mb-5 inline-flex items-center gap-2 rounded-md text-sm font-medium text-muted hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to targets
        </Link>
        <ErrorState title="Unable to open target" message={loadError} />
      </section>
    )
  }

  return (
    <section className="mx-auto max-w-3xl">
      <Link
        to="/dashboard/targets"
        className="focus-ring mb-5 inline-flex items-center gap-2 rounded-md text-sm font-medium text-muted hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to targets
      </Link>

      <div className="mb-6">
        <p className="text-sm font-medium text-accent-700">Target management</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink">
          {isEditing ? 'Edit target' : 'Create a target'}
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          {isEditing
            ? 'Update the details customers see on your feedback page.'
            : 'Add a product or application to start collecting customer feedback.'}
        </p>
      </div>

      <div className="surface p-5 sm:p-7">
        {submitError && (
          <div className="mb-5">
            <ErrorState title="Could not save target" message={submitError} />
          </div>
        )}
        <form className="space-y-5" onSubmit={handleSubmit} noValidate>
          <Input
            id="target-name"
            name="name"
            label="Target name"
            placeholder="e.g. Wireless Earbuds X1"
            value={form.name}
            onChange={updateField}
            error={errors.name}
            maxLength={120}
            required
          />

          <div>
            <label htmlFor="target-type" className="mb-1.5 block text-sm font-medium text-ink">
              Target type
            </label>
            <select
              id="target-type"
              name="type"
              value={form.type}
              onChange={updateField}
              aria-invalid={Boolean(errors.type)}
              className="focus-ring h-11 w-full rounded-lg border border-line bg-white px-3.5 text-sm text-ink aria-[invalid=true]:border-red-400"
              required
            >
              <option value="physical_product">Physical Product</option>
              <option value="digital_application">Digital Application</option>
            </select>
            {errors.type && <p className="mt-1.5 text-sm text-red-600">{errors.type}</p>}
          </div>

          <Input
            id="target-category"
            name="category"
            label="Category"
            placeholder="general"
            value={form.category}
            onChange={updateField}
            error={errors.category}
          />
          <p className="-mt-3 text-xs text-muted">
            A business-defined label for this target. Leave blank to use “general”.
          </p>

          <div>
            <label htmlFor="target-description" className="mb-1.5 block text-sm font-medium text-ink">
              Description <span className="font-normal text-muted">(optional)</span>
            </label>
            <textarea
              id="target-description"
              name="description"
              rows={4}
              maxLength={500}
              value={form.description}
              onChange={updateField}
              aria-invalid={Boolean(errors.description)}
              className="focus-ring w-full resize-y rounded-lg border border-line bg-white px-3.5 py-3 text-sm text-ink placeholder:text-slate-400 aria-[invalid=true]:border-red-400"
              placeholder="Add context to help customers identify this target."
            />
            <div className="mt-1 flex justify-between gap-3">
              {errors.description ? (
                <p className="text-sm text-red-600">{errors.description}</p>
              ) : (
                <span />
              )}
              <span className="text-xs text-muted">{form.description.length}/500</span>
            </div>
          </div>

          {isEditing && slug && (
            <div>
              <label htmlFor="target-slug" className="mb-1.5 block text-sm font-medium text-ink">
                Public URL slug
              </label>
              <Input
                id="target-slug"
                value={slug}
                readOnly
                aria-describedby="slug-help"
                inputClassName="bg-slate-50 text-muted"
              />
              <p id="slug-help" className="mt-1.5 text-xs text-muted">
                This slug is fixed so existing public links continue to work.
              </p>
            </div>
          )}

          <div className="flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:justify-end">
            <Button
              variant="secondary"
              type="button"
              onClick={() => navigate('/dashboard/targets')}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? (
                <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="h-4 w-4" aria-hidden="true" />
              )}
              {saving ? 'Saving...' : isEditing ? 'Save changes' : 'Create target'}
            </Button>
          </div>
        </form>
      </div>
    </section>
  )
}
