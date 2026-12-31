import { useRef, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, LoaderCircle, UserPlus } from 'lucide-react'
import { useAuth } from '../../context/useAuth'
import Button from '../../components/common/Button'
import Input from '../../components/common/Input'
import { getApiErrorMessage } from '../../utils/errorUtils'

export default function RegisterPage() {
  const { isAuthenticated, register, loading } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [success, setSuccess] = useState(false)
  const submitting = useRef(false)

  if (isAuthenticated) return <Navigate to="/dashboard" replace />

  const updateField = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: '' }))
    setSubmitError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const nextErrors = {}
    const name = form.name.trim()
    const email = form.email.trim()
    if (!name) nextErrors.name = 'Business name is required'
    if (!email) nextErrors.email = 'Email is required'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      nextErrors.email = 'Enter a valid email address'
    }
    if (!form.password) nextErrors.password = 'Password is required'
    else if (form.password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters'
    }

    setErrors(nextErrors)
    setSubmitError('')
    if (Object.keys(nextErrors).length > 0 || submitting.current) return

    submitting.current = true
    try {
      await register({ name, email: email.toLowerCase(), password: form.password })
      setSuccess(true)
      window.setTimeout(() => navigate('/dashboard', { replace: true }), 500)
    } catch (error) {
      setSubmitError(
        getApiErrorMessage(error, 'Unable to create your account. Please try again.'),
      )
      submitting.current = false
    }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-64px)] max-w-md items-center px-5 pb-16">
      <section className="surface w-full p-6 sm:p-8" aria-labelledby="register-title">
        <div className="mb-6">
          <span className="mb-4 grid h-10 w-10 place-items-center rounded-lg bg-accent-50 text-accent-700">
            <UserPlus className="h-5 w-5" />
          </span>
          <h1 id="register-title" className="text-2xl font-bold tracking-tight text-ink">
            Create your business account
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted">
            Start collecting and organizing feedback from your customers.
          </p>
        </div>
        {submitError && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700" role="alert">
            {submitError}
          </div>
        )}
        {success && (
          <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-700" role="status">
            Your account is ready. Redirecting to your dashboard...
          </div>
        )}
        <form className="space-y-4" onSubmit={handleSubmit} noValidate>
          <Input
            id="register-name"
            name="name"
            type="text"
            label="Business name"
            autoComplete="organization"
            placeholder="Your business"
            value={form.name}
            onChange={updateField}
            error={errors.name}
            required
          />
          <Input
            id="register-email"
            name="email"
            type="email"
            label="Business email"
            autoComplete="email"
            placeholder="you@company.com"
            value={form.email}
            onChange={updateField}
            error={errors.email}
            required
          />
          <div className="relative">
            <Input
              id="register-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              label="Password"
              autoComplete="new-password"
              placeholder="At least 6 characters"
              inputClassName="pr-12"
              value={form.password}
              onChange={updateField}
              error={errors.password}
              required
            />
            <button
              type="button"
              className="focus-ring absolute right-2 top-8 grid h-9 w-9 place-items-center rounded-md text-muted hover:bg-slate-100"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <Button type="submit" className="w-full" disabled={loading || success}>
            {loading && <LoaderCircle className="h-4 w-4 animate-spin" />}
            {loading ? 'Creating account...' : 'Create business account'}
          </Button>
        </form>
        <p className="mt-5 text-center text-sm text-muted">
          Already have an account?{' '}
          <Link className="font-semibold text-accent-700 hover:text-accent-600" to="/login">
            Sign in
          </Link>
        </p>
      </section>
    </div>
  )
}
