import { Search, X } from 'lucide-react'
import { cn } from '../../utils/format'

export interface SearchInputProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  ariaLabel?: string
  className?: string
}

export function SearchInput({
  value,
  onChange,
  placeholder = 'Search…',
  ariaLabel = 'Search',
  className,
}: SearchInputProps) {
  return (
    <label className={cn('relative flex items-center', className)}>
      <span className="sr-only">{ariaLabel}</span>
      <Search className="w-4 h-4 text-light-on-surface-variant absolute left-3 pointer-events-none" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full pl-9 pr-8 py-2 rounded-lg border border-light-outline-variant bg-light-surface-container-low text-sm text-light-on-surface placeholder:text-light-on-surface-variant focus:bg-light-surface focus:border-teal focus:outline-none focus:ring-1 focus:ring-teal"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-2.5 p-0.5 rounded text-light-on-surface-variant hover:text-deep-navy"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </label>
  )
}
