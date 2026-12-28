import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'
import { cn } from '../../utils/format'

export interface FormFieldProps {
  label: string
  htmlFor?: string
  required?: boolean
  hint?: string
  error?: string
  children: ReactNode
  className?: string
}

export function FormField({
  label,
  htmlFor,
  required = false,
  hint,
  error,
  children,
  className,
}: FormFieldProps) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label
        htmlFor={htmlFor}
        className="text-xs font-medium text-deep-navy flex items-center gap-1"
      >
        <span>{label}</span>
        {required && <span className="text-light-error">*</span>}
      </label>
      {children}
      {error ? (
        <p className="text-xs text-light-error" role="alert">
          {error}
        </p>
      ) : (
        hint && <p className="text-xs text-light-on-surface-variant">{hint}</p>
      )}
    </div>
  )
}

const baseControlClass =
  'w-full px-3 py-2 rounded-lg border bg-light-surface text-sm text-light-on-surface placeholder:text-light-on-surface-variant/80 focus:outline-none focus:ring-1 focus:ring-teal focus:border-teal disabled:bg-light-surface-container disabled:text-light-on-surface-variant disabled:cursor-not-allowed'

export function TextInput({
  className,
  invalid,
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  return (
    <input
      className={cn(
        baseControlClass,
        invalid ? 'border-light-error focus:border-light-error focus:ring-light-error' : 'border-light-outline-variant',
        className,
      )}
      {...rest}
    />
  )
}

export function SelectInput({
  className,
  invalid,
  children,
  ...rest
}: SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }) {
  return (
    <select
      className={cn(
        baseControlClass,
        invalid ? 'border-light-error focus:border-light-error focus:ring-light-error' : 'border-light-outline-variant',
        className,
      )}
      {...rest}
    >
      {children}
    </select>
  )
}

export function TextAreaInput({
  className,
  invalid,
  ...rest
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }) {
  return (
    <textarea
      className={cn(
        baseControlClass,
        'resize-y min-h-[84px]',
        invalid ? 'border-light-error focus:border-light-error focus:ring-light-error' : 'border-light-outline-variant',
        className,
      )}
      {...rest}
    />
  )
}
