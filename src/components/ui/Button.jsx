import { Loader2 } from 'lucide-react'

const VARIANTS = {
  primary: 'bg-navy text-white border-navy hover:bg-navy-dark',
  secondary: 'bg-white text-navy border-line hover:bg-navy-50 hover:border-navy-200',
  danger: 'bg-white text-danger border-danger hover:bg-danger-bg',
  dangerSolid: 'bg-danger text-white border-danger hover:opacity-90',
  ghost: 'bg-transparent text-navy border-transparent hover:bg-navy-50',
}

const SIZES = {
  md: 'min-h-11 px-3.5 text-sm sm:min-h-9',
  sm: 'min-h-11 px-3 text-sm sm:min-h-8 sm:text-[13px]',
}

export default function Button({
  variant = 'secondary',
  size = 'md',
  icon: Icon,
  isLoading = false,
  children,
  className = '',
  type = 'button',
  disabled,
  ...rest
}) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      className={`inline-flex items-center justify-center gap-2 rounded border font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...rest}
    >
      {isLoading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : Icon ? <Icon className="h-4 w-4 shrink-0" aria-hidden="true" /> : null}
      {children}
    </button>
  )
}
