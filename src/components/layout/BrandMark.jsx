export default function BrandMark({ light = false }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className={`flex h-8 w-8 items-center justify-center rounded-sm text-lg font-bold ${light ? 'bg-white text-navy' : 'bg-navy text-white'}`} aria-hidden="true">
        S
      </span>
      <span className="text-lg font-semibold tracking-tight text-navy">Scholera</span>
    </div>
  )
}
