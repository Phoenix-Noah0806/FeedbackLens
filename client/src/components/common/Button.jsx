export default function Button({
  children,
  variant = 'primary',
  type = 'button',
  className = '',
  ...props
}) {
  const variants = {
    primary:
      'bg-accent-600 text-white hover:bg-accent-700 active:bg-accent-700 disabled:bg-slate-300',
    secondary:
      'border border-line bg-white text-ink hover:bg-slate-50 active:bg-slate-100',
    ghost: 'text-muted hover:bg-slate-100 active:bg-slate-200',
  }

  return (
    <button
      type={type}
      className={`focus-ring inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}
