import { Minus, Plus } from 'lucide-react'

export function QuantitySelector({
  value,
  onChange,
  max,
}: {
  value: number
  onChange: (value: number) => void
  max: number
}) {
  return (
    <div className="inline-flex items-center gap-3 rounded-full border border-line bg-white p-1.5">
      <button
        type="button"
        aria-label="Remove one ticket"
        disabled={value <= 1}
        onClick={() => onChange(Math.max(1, value - 1))}
        className="grid h-9 w-9 place-items-center rounded-full text-ink transition hover:bg-cream disabled:cursor-not-allowed disabled:opacity-35"
      >
        <Minus size={16} />
      </button>
      <span className="min-w-5 text-center text-sm font-semibold text-navy" aria-live="polite">{value}</span>
      <button
        type="button"
        aria-label="Add one ticket"
        disabled={value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
        className="grid h-9 w-9 place-items-center rounded-full text-ink transition hover:bg-cream disabled:cursor-not-allowed disabled:opacity-35"
      >
        <Plus size={16} />
      </button>
    </div>
  )
}
