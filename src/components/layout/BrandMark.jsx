export default function BrandMark({ inverted = false, showSubtitle = false }) {
  return (
    <div className="flex items-center gap-2.5">
      <span
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded border ${
          inverted ? 'border-navy-200 bg-white text-navy' : 'border-navy bg-navy text-white'
        }`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
          <path d="M9 7h6" />
          <path d="M9 11h4" />
        </svg>
      </span>
      <span className="min-w-0 leading-tight">
        <span className={`block text-base font-bold tracking-tight ${inverted ? 'text-white' : 'text-navy'}`}>Scholera</span>
        {showSubtitle && (
          <span className={`block text-[11px] font-medium tracking-wide ${inverted ? 'text-navy-100' : 'text-muted'}`}>
            University LMS
          </span>
        )}
      </span>
    </div>
  )
}
