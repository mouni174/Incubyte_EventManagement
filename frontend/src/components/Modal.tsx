import { useEffect, type ReactNode } from 'react'
import { X } from 'lucide-react'

interface ModalProps {
  title: string
  description?: string
  onClose: () => void
  children: ReactNode
  size?: 'sm' | 'lg'
}

export function Modal({ title, description, onClose, children, size = 'sm' }: ModalProps) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-[90] grid place-items-center overflow-y-auto bg-navy/45 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        className={`my-auto w-full rounded-3xl bg-white p-6 shadow-2xl sm:p-8 ${size === 'lg' ? 'max-w-2xl' : 'max-w-lg'}`}
      >
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h2 id="modal-title" className="font-editorial text-2xl text-navy">{title}</h2>
            {description && <p className="mt-1.5 text-sm leading-6 text-muted">{description}</p>}
          </div>
          <button
            type="button"
            aria-label="Close dialog"
            onClick={onClose}
            className="rounded-full p-2 text-muted transition hover:bg-cream hover:text-ink"
          >
            <X size={19} />
          </button>
        </div>
        {children}
      </section>
    </div>
  )
}
