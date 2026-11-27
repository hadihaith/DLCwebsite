import { Eye, EyeOff } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'
import { useId, useState } from 'react'
import { Link, type LinkProps } from 'react-router-dom'

type Variant = 'primary' | 'secondary' | 'quiet' | 'danger' | 'light'

const variants: Record<Variant, string> = {
  primary: 'bg-council text-white hover:bg-council-deep',
  secondary: 'border border-council/30 text-council hover:border-council hover:bg-council-soft',
  quiet: 'text-council hover:bg-council-soft',
  danger: 'border border-danger/30 text-danger hover:bg-danger hover:text-white',
  light: 'bg-white text-council hover:bg-council-soft',
}

const base =
  'inline-flex items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50'

export function Button({
  variant = 'primary',
  busy,
  className = '',
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; busy?: boolean }) {
  return (
    <button className={`${base} ${variants[variant]} ${className}`} disabled={busy || props.disabled} {...props}>
      {busy && <Spinner />}
      {children}
    </button>
  )
}

export function LinkButton({ variant = 'primary', className = '', ...props }: LinkProps & { variant?: Variant }) {
  return <Link className={`${base} ${variants[variant]} ${className}`} {...props} />
}

export function Spinner({ className = '' }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={`inline-block size-4 animate-spin rounded-full border-2 border-current border-r-transparent ${className}`}
    />
  )
}

interface FieldShellProps {
  label: string
  hint?: string
  children: (id: string, describedBy?: string) => ReactNode
}

function FieldShell({ label, hint, children }: FieldShellProps) {
  const id = useId()
  const hintId = hint ? `${id}-hint` : undefined
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-ink">
        {label}
      </label>
      {children(id, hintId)}
      {hint && (
        <p id={hintId} className="text-sm text-muted">
          {hint}
        </p>
      )}
    </div>
  )
}

export function Field({ label, hint, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  return (
    <FieldShell label={label} hint={hint}>
      {(id, describedBy) => <input id={id} aria-describedby={describedBy} className="field-input" {...props} />}
    </FieldShell>
  )
}

export function PasswordField({ label, hint, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  const [visible, setVisible] = useState(false)
  return (
    <FieldShell label={label} hint={hint}>
      {(id, describedBy) => (
        <div className="relative">
          <input id={id} aria-describedby={describedBy} className="field-input pr-11" {...props} type={visible ? 'text' : 'password'} />
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? 'Hide password' : 'Show password'}
            aria-pressed={visible}
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-md text-muted hover:text-council"
          >
            {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
      )}
    </FieldShell>
  )
}

export function TextArea({ label, hint, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; hint?: string }) {
  return (
    <FieldShell label={label} hint={hint}>
      {(id, describedBy) => <textarea id={id} aria-describedby={describedBy} className="field-input min-h-28" {...props} />}
    </FieldShell>
  )
}

export function Select({ label, hint, children, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { label: string; hint?: string }) {
  return (
    <FieldShell label={label} hint={hint}>
      {(id, describedBy) => (
        <select id={id} aria-describedby={describedBy} className="field-input" {...props}>
          {children}
        </select>
      )}
    </FieldShell>
  )
}

export function Notice({ tone, children }: { tone: 'error' | 'success' | 'info'; children: ReactNode }) {
  const styles = {
    error: 'border-danger/30 bg-danger/5 text-danger',
    success: 'border-success/30 bg-success/5 text-success',
    info: 'border-council/20 bg-council-soft text-council-deep',
  }
  return (
    <AnimatePresence initial={false}>
      {children && (
        <motion.div
          role={tone === 'error' ? 'alert' : 'status'}
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="overflow-hidden"
        >
          <div className={`rounded-md border px-4 py-3 text-sm ${styles[tone]}`}>{children}</div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function LoadState({ loading, error, children }: { loading: boolean; error: string | null; children: ReactNode }) {
  if (error) return <Notice tone="error">{error}</Notice>
  if (loading)
    return (
      <div className="flex items-center gap-3 py-10 text-muted">
        <Spinner /> Loading…
      </div>
    )
  return <>{children}</>
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-ink/15 px-6 py-12 text-center">
      <p className="font-display text-xl text-ink">{title}</p>
      {children && <div className="mt-2 text-sm text-muted">{children}</div>}
    </div>
  )
}
