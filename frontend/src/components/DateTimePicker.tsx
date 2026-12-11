import { CalendarDays, ChevronLeft, ChevronRight, Clock3 } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'

interface DateTimePickerProps {
  value: string
  onChange: (value: string) => void
  error?: string
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function dateKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatDisplayValue(value: string): string {
  if (!value) return 'Select date and time'

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Select date and time'

  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}

export function DateTimePicker({ value, onChange, error }: DateTimePickerProps) {
  const pickerRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [today] = useState(() => new Date())
  const selectedDate = value ? value.slice(0, 10) : ''
  const selectedTime = value.includes('T') ? value.slice(11, 16) : ''
  const initialView = selectedDate ? new Date(`${selectedDate}T12:00:00`) : today
  const [viewDate, setViewDate] = useState(() => new Date(initialView.getFullYear(), initialView.getMonth(), 1))
  const todayKey = dateKey(today)

  useEffect(() => {
    if (!open) return

    function closeOnOutsideClick(event: MouseEvent) {
      if (!pickerRef.current?.contains(event.target as Node)) setOpen(false)
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('mousedown', closeOnOutsideClick)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('mousedown', closeOnOutsideClick)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])

  const calendarDays = useMemo(() => {
    const firstDay = new Date(viewDate.getFullYear(), viewDate.getMonth(), 1)
    const gridStart = new Date(firstDay)
    gridStart.setDate(firstDay.getDate() - firstDay.getDay())

    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(gridStart)
      date.setDate(gridStart.getDate() + index)
      return date
    })
  }, [viewDate])

  function selectDate(date: Date) {
    const nextValue = `${dateKey(date)}T${selectedTime || '12:00'}`
    onChange(nextValue)
    setViewDate(new Date(date.getFullYear(), date.getMonth(), 1))
  }

  function changeMonth(offset: number) {
    setViewDate((current) => new Date(current.getFullYear(), current.getMonth() + offset, 1))
  }

  function changeTime(time: string) {
    if (!selectedDate) {
      onChange(`${todayKey}T${time}`)
      return
    }
    onChange(`${selectedDate}T${time}`)
  }

  const monthLabel = new Intl.DateTimeFormat('en-IN', {
    month: 'long',
    year: 'numeric',
  }).format(viewDate)

  return (
    <div ref={pickerRef} className="relative">
      <label htmlFor="eventDate" className="mb-2 block text-sm font-semibold text-ink">
        Date and time
      </label>
      <button
        id="eventDate"
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-required="true"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? 'eventDate-error' : undefined}
        onClick={() => setOpen((current) => !current)}
        className={`flex min-h-14 w-full items-center justify-between gap-3 rounded-xl border bg-white px-4 py-3 text-left text-base outline-none transition focus:ring-4 focus:ring-gold/15 ${
          error ? 'border-rose-500 text-rose-700 focus:border-rose-500' : 'border-line text-ink focus:border-gold'
        }`}
      >
        <span className={value ? 'font-medium' : 'text-muted'}>{formatDisplayValue(value)}</span>
        <CalendarDays size={22} className="shrink-0 text-[#9A7449]" />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Choose event date and time"
          className="absolute -left-6 z-50 mt-3 max-h-[calc(100vh-2rem)] w-[calc(100vw-2rem)] max-w-[560px] overflow-y-auto rounded-2xl border border-line bg-white p-4 shadow-2xl sm:left-0 sm:w-[560px] sm:p-5"
        >
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => changeMonth(-1)}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-line text-navy transition hover:border-gold hover:bg-cream"
            >
              <ChevronLeft size={22} />
            </button>
            <p className="text-center text-lg font-bold text-navy sm:text-xl">{monthLabel}</p>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => changeMonth(1)}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-line text-navy transition hover:border-gold hover:bg-cream"
            >
              <ChevronRight size={22} />
            </button>
          </div>

          <div className="mt-4 grid grid-cols-7 gap-1 text-center sm:gap-2">
            {WEEKDAYS.map((weekday) => (
              <span key={weekday} className="pb-2 text-xs font-bold uppercase tracking-wide text-muted sm:text-sm">
                {weekday}
              </span>
            ))}
            {calendarDays.map((date) => {
              const isCurrentMonth = date.getMonth() === viewDate.getMonth()
              const isSelected = dateKey(date) === selectedDate
              const isToday = dateKey(date) === todayKey

              return (
                <button
                  key={date.toISOString()}
                  type="button"
                  aria-label={new Intl.DateTimeFormat('en-IN', { dateStyle: 'long' }).format(date)}
                  aria-pressed={isSelected}
                  onClick={() => selectDate(date)}
                  className={`h-11 min-w-0 rounded-xl text-sm font-semibold transition sm:h-14 sm:text-base ${
                    isSelected
                      ? 'bg-navy text-white shadow-md'
                      : isCurrentMonth
                        ? 'text-ink hover:bg-cream hover:text-navy'
                        : 'text-muted/50 hover:bg-cream/70'
                  } ${isToday && !isSelected ? 'ring-2 ring-inset ring-gold' : ''}`}
                >
                  {date.getDate()}
                </button>
              )
            })}
          </div>

          <div className="mt-5 flex flex-col gap-3 border-t border-line pt-5 sm:flex-row sm:items-end">
            <label htmlFor="eventTime" className="flex-1 text-sm font-semibold text-ink">
              Time
              <span className="mt-2 flex min-h-12 items-center gap-3 rounded-xl border border-line bg-cream/50 px-3">
                <Clock3 size={19} className="shrink-0 text-[#9A7449]" />
                <input
                  id="eventTime"
                  type="time"
                  value={selectedTime}
                  onChange={(event) => changeTime(event.target.value)}
                  className="min-w-0 flex-1 bg-transparent text-base font-medium text-ink outline-none"
                />
              </span>
            </label>
            <button
              type="button"
              onClick={() => {
                setViewDate(new Date(today.getFullYear(), today.getMonth(), 1))
                selectDate(today)
              }}
              className="min-h-12 rounded-xl border border-gold/60 px-5 text-sm font-semibold text-navy transition hover:bg-cream"
            >
              Today
            </button>
          </div>
        </div>
      )}

      {error && <p id="eventDate-error" role="alert" className="mt-2 text-sm font-semibold leading-5 text-rose-700">{error}</p>}
    </div>
  )
}
