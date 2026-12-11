import { CalendarDays, MapPin } from 'lucide-react'
import type { Booking } from '../lib/types'
import { formatDate, formatPrice, formatTime } from '../lib/format'
import { Button } from './Button'
import { EventImage } from './EventCard'

export function BookingCard({
  booking,
  onCancel,
  cancelling = false,
}: {
  booking: Booking
  onCancel?: () => void
  cancelling?: boolean
}) {
  const eligible = booking.status === 'CONFIRMED' && new Date(booking.event.eventDate) > new Date()

  return (
    <article className="overflow-hidden rounded-3xl bg-white shadow-card sm:grid sm:grid-cols-[220px_1fr]">
      <EventImage event={booking.event} className="aspect-[1.6] sm:aspect-auto sm:min-h-[230px]" />
      <div className="flex flex-col p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#997144]">{booking.event.category}</span>
            <h2 className="mt-2 font-editorial text-2xl text-navy">{booking.event.name}</h2>
          </div>
          <span
            className={`rounded-full px-3 py-1.5 text-xs font-semibold ${booking.status === 'CONFIRMED' ? 'bg-emerald-50 text-emerald-700' : 'bg-[#F1F0ED] text-muted'}`}
          >
            {booking.status === 'CONFIRMED' ? 'Confirmed' : 'Cancelled'}
          </span>
        </div>
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
          <span className="inline-flex items-center gap-2"><CalendarDays size={15} className="text-gold" />{formatDate(booking.event.eventDate)} · {formatTime(booking.event.eventDate)}</span>
          <span className="inline-flex items-center gap-2"><MapPin size={15} className="text-gold" />{booking.event.venue}</span>
        </div>
        <div className="mt-auto flex flex-wrap items-end justify-between gap-4 border-t border-line pt-5">
          <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-xs text-muted">
            <span>Tickets</span><strong className="text-ink">{booking.quantity}</strong>
            <span>Price per ticket</span><strong className="text-ink">{formatPrice(booking.unitPriceSnapshot)}</strong>
            <span>Booked</span><strong className="text-ink">{formatDate(booking.bookedAt, { weekday: undefined })}</strong>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-xs text-muted">Total paid</p>
              <p className="mt-1 text-lg font-semibold text-navy">{formatPrice(booking.totalPrice)}</p>
            </div>
            {eligible && onCancel && (
              <Button variant="secondary" onClick={onCancel} busy={cancelling} className="min-h-10 px-4 text-xs">
                Cancel booking
              </Button>
            )}
          </div>
        </div>
      </div>
    </article>
  )
}
