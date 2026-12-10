import { useId } from 'react'

const FIELD_CLASSES = 'w-full rounded border border-line bg-white px-3 py-2 text-base text-ink placeholder:text-muted focus:border-navy disabled:bg-surface disabled:text-muted sm:text-sm'

export function TextField({ label, hint, error, className = '', ...inputProps }) {
  const id = useId()
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-ink">
        {label}
      </label>
      <input id={id} aria-invalid={Boolean(error)} aria-describedby={hint || error ? `${id}-note` : undefined} className={`${FIELD_CLASSES} min-h-11 sm:min-h-10`} {...inputProps} />
      {(hint || error) && (
        <p id={`${id}-note`} className={`mt-1 text-xs ${error ? 'font-medium text-danger' : 'text-muted'}`}>
          {error || hint}
        </p>
      )}
    </div>
  )
}

export function TextArea({ label, hint, error, className = '', rows = 5, ...textareaProps }) {
  const id = useId()
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-ink">
        {label}
      </label>
      <textarea id={id} rows={rows} aria-invalid={Boolean(error)} aria-describedby={hint || error ? `${id}-note` : undefined} className={`${FIELD_CLASSES} resize-y leading-relaxed`} {...textareaProps} />
      {(hint || error) && (
        <p id={`${id}-note`} className={`mt-1 text-xs ${error ? 'font-medium text-danger' : 'text-muted'}`}>
          {error || hint}
        </p>
      )}
    </div>
  )
}

export function SelectField({ label, hint, className = '', children, ...selectProps }) {
  const id = useId()
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-ink">
        {label}
      </label>
      <select id={id} aria-describedby={hint ? `${id}-note` : undefined} className={`${FIELD_CLASSES} min-h-11 sm:min-h-10`} {...selectProps}>
        {children}
      </select>
      {hint && (
        <p id={`${id}-note`} className="mt-1 text-xs text-muted">
          {hint}
        </p>
      )}
    </div>
  )
}

export function Checkbox({ label, description, className = '', ...inputProps }) {
  const id = useId()
  return (
    <div className={`flex items-start gap-3 ${className}`}>
      <input id={id} type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 rounded-sm border-line accent-navy" {...inputProps} />
      <label htmlFor={id} className="text-sm text-ink">
        <span className="font-medium">{label}</span>
        {description && <span className="mt-0.5 block text-xs text-muted">{description}</span>}
      </label>
    </div>
  )
}
