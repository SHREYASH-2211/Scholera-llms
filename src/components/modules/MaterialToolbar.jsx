import { Search, X } from 'lucide-react'
import { FILE_TYPE_FILTERS } from '../../lib/fileTypes'

export default function MaterialToolbar({ query, onQueryChange, typeFilter, onTypeFilterChange, typeCounts, placeholder = 'Search files and modules' }) {
  return (
    <div className="space-y-2">
      <div className="relative">
        <label htmlFor="material-search" className="sr-only">
          Search materials
        </label>
        <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" aria-hidden="true" />
        <input
          id="material-search"
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder={placeholder}
          autoComplete="off"
          enterKeyHint="search"
          className="min-h-12 w-full rounded border border-line bg-white pl-10 pr-11 text-base text-ink placeholder:text-muted focus:border-navy sm:min-h-10 sm:text-sm [&::-webkit-search-cancel-button]:hidden"
        />
        {query && (
          <button type="button" onClick={() => onQueryChange('')} aria-label="Clear search" className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded text-muted hover:text-ink sm:h-9 sm:w-9">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
      <div role="group" aria-label="Filter by file type" className="flex gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
        {FILE_TYPE_FILTERS.map((filter) => {
          const isActive = typeFilter === filter.value
          const count = typeCounts?.[filter.value]
          return (
            <button
              key={filter.value}
              type="button"
              aria-pressed={isActive}
              onClick={() => onTypeFilterChange(filter.value)}
              className={`min-h-11 shrink-0 rounded border px-3 text-sm font-medium transition-colors sm:min-h-8 sm:text-[13px] ${
                isActive ? 'border-navy bg-navy text-white' : 'border-line bg-white text-ink hover:border-navy-200 hover:bg-navy-50'
              }`}
            >
              {filter.label}
              {count !== undefined && (
                <span className={`ml-1.5 tabular-nums ${isActive ? 'text-navy-100' : 'text-muted'}`}>{count}</span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
