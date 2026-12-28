import { RotateCcw } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '../../utils/format'
import { Button } from './Button'

export interface FilterPanelProps {
  children: ReactNode
  onReset?: () => void
  hasActiveFilters?: boolean
  className?: string
}

export function FilterPanel({
  children,
  onReset,
  hasActiveFilters = false,
  className,
}: FilterPanelProps) {
  return (
    <div
      className={cn(
        'bg-light-surface border border-light-outline-variant rounded-md p-4 shadow-sm flex flex-wrap items-end gap-3',
        className,
      )}
    >
      <div className="flex flex-wrap items-end gap-3 flex-1 min-w-0">{children}</div>
      {onReset && hasActiveFilters && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onReset}
          leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
        >
          Reset
        </Button>
      )}
    </div>
  )
}
