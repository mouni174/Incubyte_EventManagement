import { CalendarCheck2, Ticket } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BookingCard } from '../components/BookingCard'
import { Button } from '../components/Button'
import { EmptyState } from '../components/EmptyState'
import { Modal } from '../components/Modal'
import { PageSkeleton } from '../components/LoadingSkeleton'
import { useToast } from '../contexts/ToastContext'
import { api } from '../lib/api'
import type { Booking } from '../lib/types'

export function BookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState<Booking | null>(null)
  const [cancelling, setCancelling] = useState(false)
  const { showToast } = useToast()

  const loadBookings = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setBookings(await api.getMyBookings())
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Your bookings could not be loaded.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void loadBookings() }, [loadBookings])

  async function cancelSelected() {
    if (!selected) return
    setCancelling(true)
    try {
      const cancelled = await api.cancelBooking(selected.id)
      setBookings((current) => current.map((booking) => booking.id === cancelled.id ? cancelled : booking))
      setSelected(null)
      showToast('Your booking has been cancelled.')
    } catch (reason) {
      showToast(reason instanceof Error ? reason.message : 'The booking could not be cancelled.', 'error')
    } finally {
      setCancelling(false)
    }
  }

  if (loading) return <PageSkeleton />

  return (
    <section className="page-enter mx-auto min-h-[60vh] max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#9A7449]">Your plans, all in one place</p>
          <h1 className="mt-3 font-editorial text-4xl text-navy sm:text-5xl">My bookings</h1>
          <p className="mt-3 text-sm leading-6 text-muted">A little something to look forward to.</p>
        </div>
        <Link to="/" className="text-sm font-semibold text-navy underline decoration-gold underline-offset-4">Discover more experiences</Link>
      </div>

      {error && (
        <div role="alert" className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700">
          {error}
          <Button variant="secondary" onClick={() => void loadBookings()}>Try again</Button>
        </div>
      )}

      {!error && bookings.length === 0 ? (
        <div className="mt-10">
          <EmptyState
            icon={<CalendarCheck2 size={25} />}
            title="Your next story is waiting"
            description="You haven’t booked anything yet. Find a gathering that feels like you and make a plan."
            action={<Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-navy">Explore experiences <Ticket size={15} /></Link>}
          />
        </div>
      ) : (
        <div className="mt-9 grid gap-5">
          {bookings.map((booking) => (
            <BookingCard
              key={booking.id}
              booking={booking}
              onCancel={() => setSelected(booking)}
            />
          ))}
        </div>
      )}

      {selected && (
        <Modal
          title="Cancel this booking?"
          description={`You’re about to release ${selected.quantity} ${selected.quantity === 1 ? 'ticket' : 'tickets'} for ${selected.event.name}. This can’t be undone.`}
          onClose={() => setSelected(null)}
        >
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button type="button" variant="secondary" onClick={() => setSelected(null)}>Keep booking</Button>
            <Button type="button" variant="danger" busy={cancelling} onClick={cancelSelected}>Cancel booking</Button>
          </div>
        </Modal>
      )}
    </section>
  )
}
