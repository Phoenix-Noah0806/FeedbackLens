export default function Input({
  label,
  id,
  error,
  className = '',
  inputClassName = '',
  ...props
}) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">
          {label}
        </label>
      )}
      <input
        id={id}
        className={`focus-ring h-11 w-full rounded-lg border border-line bg-white px-3.5 text-sm text-ink placeholder:text-slate-400 aria-[invalid=true]:border-red-400 ${inputClassName}`}
        aria-invalid={Boolean(error)}
        {...props}
      />
      {error && <p className="mt-1.5 text-sm text-red-600">{error}</p>}
    </div>
  )
}
