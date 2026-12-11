import { CalendarDays, SlidersHorizontal } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import type { EventFilters } from '../lib/types'
import { Button } from './Button'

interface FilterPanelProps {
  onApply: (filters: Omit<EventFilters, 'search'>) => void
  onClear: () => void
}

export function FilterPanel({ onApply, onClear }: FilterPanelProps) {
  const [open, setOpen] = useState(false)
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [error, setError] = useState('')

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (dateFrom && dateTo && dateFrom > dateTo) {
      setError('The end date must be after the start date.')
      return
    }
    const min = minPrice === '' ? undefined : Number(minPrice)
    const max = maxPrice === '' ? undefined : Number(maxPrice)
    if ((min !== undefined && min < 0) || (max !== undefined && max < 0)) {
      setError('Prices cannot be negative.')
      return
    }
    if (min !== undefined && max !== undefined && min > max) {
      setError('Minimum price cannot be greater than maximum price.')
      return
    }
    onApply({
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
      minPrice: min === undefined ? undefined : Math.round(min * 100),
      maxPrice: max === undefined ? undefined : Math.round(max * 100),
    })
    setOpen(false)
  }

  function clear() {
    setDateFrom('')
    setDateTo('')
    setMinPrice('')
    setMaxPrice('')
    setError('')
    onClear()
  }

  return (
    <div className="relative">
      <Button
        type="button"
        variant="secondary"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className="min-h-11 rounded-full px-4"
      >
        <SlidersHorizontal size={16} />
        Filters
      </Button>
      {open && (
        <form
          onSubmit={submit}
          className="absolute right-0 z-30 mt-3 w-[min(90vw,390px)] rounded-3xl border border-line bg-white p-5 shadow-soft"
        >
          <div className="mb-5 flex items-center gap-2 text-sm font-semibold text-navy">
            <CalendarDays size={17} className="text-gold" />
            Refine your search
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs font-semibold text-muted">
              From
              <input
                type="date"
                value={dateFrom}
                onChange={(event) => setDateFrom(event.target.value)}
                className="mt-1.5 min-h-11 w-full rounded-xl border border-line bg-white px-3 text-sm text-ink outline-none focus:border-gold"
              />
            </label>
            <label className="text-xs font-semibold text-muted">
              Until
              <input
                type="date"
                value={dateTo}
                onChange={(event) => setDateTo(event.target.value)}
                className="mt-1.5 min-h-11 w-full rounded-xl border border-line bg-white px-3 text-sm text-ink outline-none focus:border-gold"
              />
            </label>
            <label className="text-xs font-semibold text-muted">
              Minimum price (₹)
              <input
                type="number"
                min="0"
                step="1"
                value={minPrice}
                onChange={(event) => setMinPrice(event.target.value)}
                placeholder="No minimum"
                className="mt-1.5 min-h-11 w-full rounded-xl border border-line bg-white px-3 text-sm text-ink outline-none placeholder:text-muted/60 focus:border-gold"
              />
            </label>
            <label className="text-xs font-semibold text-muted">
              Maximum price (₹)
              <input
                type="number"
                min="0"
                step="1"
                value={maxPrice}
                onChange={(event) => setMaxPrice(event.target.value)}
                placeholder="No maximum"
                className="mt-1.5 min-h-11 w-full rounded-xl border border-line bg-white px-3 text-sm text-ink outline-none placeholder:text-muted/60 focus:border-gold"
              />
            </label>
          </div>
          {error && <p role="alert" className="mt-3 text-xs text-rose-600">{error}</p>}
          <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4">
            <button type="button" onClick={clear} className="text-sm font-semibold text-muted hover:text-navy">
              Clear all
            </button>
            <Button type="submit" className="min-h-10 px-4">Apply filters</Button>
          </div>
        </form>
      )}
    </div>
  )
}
