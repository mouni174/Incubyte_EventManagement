import type { InputHTMLAttributes, ReactNode } from 'react'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  error?: string
  hint?: string
  trailing?: ReactNode
}

export function Input({ label, error, hint, trailing, className = '', id, ...props }: InputProps) {
  const inputId = id ?? props.name
  const errorId = `${inputId}-error`
  const hintId = `${inputId}-hint`

  return (
    <div className="w-full">
      <label htmlFor={inputId} className="mb-2 block text-sm font-semibold text-ink">
        {label}
      </label>
      <div className="relative">
        <input
          {...props}
          id={inputId}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : hint ? hintId : undefined}
          className={`min-h-12 w-full rounded-xl border bg-white px-4 py-3 text-sm text-ink outline-none transition placeholder:text-[#98A0AA] focus:border-gold focus:ring-4 focus:ring-gold/15 disabled:bg-cream/70 ${error ? 'border-rose-400' : 'border-line'} ${trailing ? 'pr-12' : ''} ${className}`}
        />
        {trailing && <div className="absolute inset-y-0 right-3 flex items-center">{trailing}</div>}
      </div>
      {error && <p id={errorId} className="mt-1.5 text-xs text-rose-600">{error}</p>}
      {!error && hint && <p id={hintId} className="mt-1.5 text-xs text-muted">{hint}</p>}
    </div>
  )
}
