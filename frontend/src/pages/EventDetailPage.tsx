import { ArrowLeft, CalendarDays, CheckCircle2, Clock3, MapPin, ShieldCheck, Ticket } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Button } from '../components/Button'
import { EmptyState } from '../components/EmptyState'
import { EventImage } from '../components/EventCard'
import { PageSkeleton } from '../components/LoadingSkeleton'
import { QuantitySelector } from '../components/QuantitySelector'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { api } from '../lib/api'
import { formatDate, formatPrice, formatTime } from '../lib/format'
import type { Booking, Event } from '../lib/types'

export function EventDetailPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { showToast } = useToast()
  const [event, setEvent] = useState<Event | null>(null)
  const [booking, setBooking] = useState<Booking | null>(null)
  const [quantity, setQuantity] = useState(1)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    api.getEvent(id)
      .then((result) => {
        if (active) setEvent(result)
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : 'This event could not be found.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [id])

  async function bookTickets() {
    if (!event) return
    if (!user) {
      navigate(`/login?next=${encodeURIComponent(`/events/${event.id}`)}`)
      return
    }

    setBusy(true)
    setError('')
    try {
      const saved = await api.createBooking(event.id, quantity)
      setBooking(saved)
      setEvent(saved.event)
      showToast('Your tickets are confirmed. We’ll see you there.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'We could not complete your booking.')
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <PageSkeleton />
  if (!event) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-20 sm:px-8">
        <EmptyState
          icon={<Ticket size={24} />}
          title="We couldn’t find that experience"
          description={error || 'The event may have been removed or the link may be incorrect.'}
          action={<Link to="/" className="text-sm font-semibold text-navy underline decoration-gold underline-offset-4">Back to discovery</Link>}
        />
      </div>
    )
  }

  const hasStarted = new Date(event.eventDate) <= new Date()
  const available = Math.max(0, event.availableSeats)

  return (
    <article className="page-enter mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-12">
      <Link to="/" className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-muted transition hover:text-navy">
        <ArrowLeft size={16} /> All experiences
      </Link>

      <div className="relative h-[300px] overflow-hidden rounded-3xl bg-cream sm:h-[440px] sm:rounded-4xl lg:h-[520px]">
        <EventImage event={event} className="h-full w-full" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-navy/70 via-transparent to-transparent" />
        <div className="absolute bottom-6 left-6 right-6 text-white sm:bottom-10 sm:left-10">
          <span className="rounded-full border border-white/35 bg-navy/20 px-3 py-1.5 text-xs font-semibold backdrop-blur-md">{event.category}</span>
          <h1 className="mt-4 max-w-4xl font-editorial text-4xl leading-tight sm:text-5xl lg:text-6xl">{event.name}</h1>
        </div>
      </div>

      <div className="grid gap-10 py-9 lg:grid-cols-[1fr_360px] lg:gap-16 lg:py-14">
        <div>
          <div className="grid gap-5 border-b border-line pb-7 sm:grid-cols-2">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-cream text-[#987044]"><CalendarDays size={18} /></span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">When</p>
                <p className="mt-1 text-sm font-semibold text-navy">{formatDate(event.eventDate)}</p>
                <p className="mt-0.5 text-sm text-muted">{formatTime(event.eventDate)} local time</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-cream text-[#987044]"><MapPin size={18} /></span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">Where</p>
                <p className="mt-1 text-sm font-semibold text-navy">{event.venue}</p>
                <p className="mt-0.5 text-sm text-muted">Eventra gathering place</p>
              </div>
            </div>
          </div>

          <section className="py-8">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#9A7449]">A little about it</p>
            <h2 className="mt-2 font-editorial text-3xl text-navy">Make an evening of it.</h2>
            <p className="mt-4 max-w-3xl whitespace-pre-line text-base leading-8 text-[#596273]">{event.description}</p>
          </section>

          <div className="flex flex-wrap gap-3 border-t border-line pt-6">
            <span className="rounded-full bg-cream px-4 py-2 text-xs font-semibold text-[#81613B]">{event.category}</span>
            <span className="rounded-full bg-cream px-4 py-2 text-xs font-semibold text-[#81613B]">{available} places still open</span>
          </div>
        </div>

        <aside className="h-fit rounded-3xl border border-line bg-white p-6 shadow-card lg:sticky lg:top-28">
          {booking ? (
            <div className="py-2 text-center">
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-50 text-emerald-600"><CheckCircle2 size={29} /></span>
              <p className="mt-5 text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">You’re on the list</p>
              <h2 className="mt-2 font-editorial text-2xl text-navy">It’s happening.</h2>
              <p className="mt-3 text-sm leading-6 text-muted">{booking.quantity} {booking.quantity === 1 ? 'ticket is' : 'tickets are'} confirmed for {event.name}.</p>
              <p className="mt-4 rounded-xl bg-cream px-4 py-3 text-sm font-semibold text-navy">Booking code · {booking.id.slice(-8).toUpperCase()}</p>
              <Link to="/bookings" className="mt-5 inline-block text-sm font-semibold text-navy underline decoration-gold underline-offset-4">View my bookings</Link>
            </div>
          ) : (
            <>
              <div className="flex items-end justify-between border-b border-line pb-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">From</p>
                  <p className="mt-1 text-2xl font-semibold text-navy">{formatPrice(event.price)} <span className="text-sm font-normal text-muted">/ ticket</span></p>
                </div>
                <span className="text-xs text-muted">{available} available</span>
              </div>
              <div className="py-5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-navy">Tickets</p>
                    <p className="mt-1 text-xs text-muted">Choose your party size</p>
                  </div>
                  <QuantitySelector value={quantity} onChange={setQuantity} max={available} />
                </div>
                <div className="mt-5 flex items-center justify-between border-t border-line pt-4 text-sm">
                  <span className="text-muted">Total</span>
                  <strong className="text-lg text-navy">{formatPrice(event.price * quantity)}</strong>
                </div>
              </div>
              {error && <p role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700">{error}</p>}
              <Button
                type="button"
                busy={busy}
                disabled={available < 1 || hasStarted}
                onClick={bookTickets}
                className="w-full"
              >
                {hasStarted ? 'This event has started' : available < 1 ? 'Sold out' : 'Book tickets'}
              </Button>
              <div className="mt-4 flex items-center justify-center gap-2 text-xs text-muted">
                <ShieldCheck size={15} className="text-[#9A7449]" />
                Secure booking · no hidden fees
              </div>
              <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-[11px] text-muted/80">
                <Clock3 size={12} /> Your place is held once booking is confirmed.
              </p>
            </>
          )}
        </aside>
      </div>
    </article>
  )
}
