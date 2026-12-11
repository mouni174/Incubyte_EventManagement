import { ArrowUpRight, CalendarDays, Clock3, CirclePlus, Pencil, Plus, RefreshCw, Sparkles, Ticket, Trash2, UsersRound } from 'lucide-react'
import type { ReactNode } from 'react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '../components/Button'
import { EmptyState } from '../components/EmptyState'
import { EventForm, type EventFormValues } from '../components/EventForm'
import { EventImage } from '../components/EventCard'
import { Input } from '../components/Input'
import { Modal } from '../components/Modal'
import { PageSkeleton } from '../components/LoadingSkeleton'
import { useToast } from '../contexts/ToastContext'
import { api } from '../lib/api'
import { formatDate, formatPrice } from '../lib/format'
import type { Event, EventInput } from '../lib/types'

type DashboardDialog =
  | { type: 'create' }
  | { type: 'edit'; event: Event }
  | { type: 'seats'; event: Event }
  | { type: 'delete'; event: Event }
  | null

export function AdminDashboardPage() {
  const [events, setEvents] = useState<Event[]>([])
  const [dialog, setDialog] = useState<DashboardDialog>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [pageError, setPageError] = useState('')
  const [seatQuantity, setSeatQuantity] = useState('')
  const [seatError, setSeatError] = useState('')
  const { showToast } = useToast()

  const loadEvents = useCallback(async () => {
    setLoading(true)
    setPageError('')
    try {
      setEvents(await api.getEvents())
    } catch (reason) {
      setPageError(reason instanceof Error ? reason.message : 'Events could not be loaded.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void loadEvents() }, [loadEvents])

  async function saveEvent(values: EventFormValues) {
    setBusy(true)
    try {
      if (dialog?.type === 'create') {
        const eventInput: EventInput = {
          ...values,
          totalSeats: values.totalSeats ?? 1,
        }
        await api.createEvent(eventInput)
        showToast('Your event has been created.')
      } else if (dialog?.type === 'edit') {
        const { totalSeats: _totalSeats, ...updates } = values
        await api.updateEvent(dialog.event.id, updates)
        showToast('Event details have been updated.')
      }
      setDialog(null)
      await loadEvents()
    } finally {
      setBusy(false)
    }
  }

  async function addSeats() {
    if (dialog?.type !== 'seats') return
    const quantity = Number(seatQuantity)
    if (!Number.isInteger(quantity) || quantity < 1) {
      setSeatError('Enter a whole number of at least one seat.')
      return
    }
    setSeatError('')
    setBusy(true)
    try {
      await api.addEventSeats(dialog.event.id, quantity)
      showToast(`${quantity} ${quantity === 1 ? 'seat has' : 'seats have'} been added.`)
      setDialog(null)
      setSeatQuantity('')
      await loadEvents()
    } catch (reason) {
      setSeatError(reason instanceof Error ? reason.message : 'Seats could not be added.')
    } finally {
      setBusy(false)
    }
  }

  async function deleteEvent() {
    if (dialog?.type !== 'delete') return
    setBusy(true)
    try {
      await api.deleteEvent(dialog.event.id)
      showToast('The event has been removed.')
      setDialog(null)
      await loadEvents()
    } catch (reason) {
      showToast(reason instanceof Error ? reason.message : 'The event could not be deleted.', 'error')
    } finally {
      setBusy(false)
    }
  }

  const availableSeats = events.reduce((total, event) => total + event.availableSeats, 0)
  const startingPrice = events.length ? Math.min(...events.map((event) => event.price)) : 0

  if (loading) return <PageSkeleton />

  return (
    <div className="page-enter mx-auto grid max-w-[1440px] gap-6 px-4 py-6 sm:px-7 lg:grid-cols-[230px_1fr] lg:gap-9 lg:px-8 lg:py-10">
      <aside className="h-fit rounded-3xl bg-navy p-5 text-white lg:sticky lg:top-24">
        <div className="flex items-center gap-3 border-b border-white/10 pb-5">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-gold"><Sparkles size={18} /></span>
          <div>
            <p className="text-sm font-semibold">EVENTRA</p>
            <p className="mt-0.5 text-[10px] uppercase tracking-[0.16em] text-white/50">Admin studio</p>
          </div>
        </div>
        <nav className="mt-5 flex gap-2 overflow-x-auto lg:flex-col" aria-label="Admin navigation">
          <a href="#overview" className="flex min-w-fit items-center gap-3 rounded-xl bg-white/10 px-3 py-2.5 text-sm font-medium text-white">
            <CalendarDays size={16} className="text-gold" /> Overview
          </a>
          <a href="#events" className="flex min-w-fit items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-white/65 transition hover:bg-white/10 hover:text-white">
            <Ticket size={16} /> Events
          </a>
        </nav>
        <div className="mt-8 hidden rounded-2xl border border-white/10 bg-white/5 p-4 lg:block">
          <p className="text-xs font-semibold text-white/85">A note for hosts</p>
          <p className="mt-2 text-xs leading-5 text-white/50">The best gatherings begin with a thoughtful invitation.</p>
          <Link to="/" className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-gold hover:text-white">
            View discovery <ArrowUpRight size={13} />
          </Link>
        </div>
      </aside>

      <main id="overview" className="min-w-0">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#9A7449]">A good day to gather</p>
            <h1 className="mt-2 font-editorial text-4xl text-navy sm:text-5xl">Your event studio</h1>
            <p className="mt-2 text-sm text-muted">Create, shape, and keep an eye on what’s coming up.</p>
          </div>
          <Button onClick={() => setDialog({ type: 'create' })}>
            <CirclePlus size={17} /> Create an event
          </Button>
        </div>

        {pageError && (
          <div role="alert" className="mt-7 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700">
            {pageError}
            <Button variant="secondary" onClick={() => void loadEvents()}>Try again</Button>
          </div>
        )}

        <section className="mt-8 grid gap-4 sm:grid-cols-3">
          <StatCard label="Upcoming events" value={String(events.length)} icon={<CalendarDays size={18} />} note="Ready to be discovered" />
          <StatCard label="Available tickets" value={availableSeats.toLocaleString('en-IN')} icon={<UsersRound size={18} />} note="Across upcoming events" />
          <StatCard label="Starting from" value={formatPrice(startingPrice)} icon={<Ticket size={18} />} note="The lowest ticket price" />
        </section>

        <section id="events" className="mt-10 scroll-mt-24">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#9A7449]">The line-up</p>
              <h2 className="mt-2 font-editorial text-3xl text-navy">Upcoming events</h2>
            </div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-2 text-xs text-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Live from EVENTRA
            </span>
          </div>

          {events.length === 0 ? (
            <div className="mt-5">
              <EmptyState
                icon={<CalendarDays size={24} />}
                title="Your calendar is a blank canvas"
                description="Create your first event and invite people to be part of something memorable."
                action={<Button onClick={() => setDialog({ type: 'create' })}><Plus size={16} /> Create an event</Button>}
              />
            </div>
          ) : (
            <div className="mt-5 overflow-hidden rounded-3xl bg-white shadow-card">
              <div className="hidden grid-cols-[minmax(230px,1.5fr)_1fr_0.8fr_0.8fr_120px] gap-4 border-b border-line bg-[#F8F7F3] px-5 py-3.5 text-[10px] font-bold uppercase tracking-[0.13em] text-muted xl:grid">
                <span>Experience</span><span>Date & venue</span><span>Tickets</span><span>Price</span><span className="text-right">Actions</span>
              </div>
              <div className="divide-y divide-line">
                {events.map((event) => (
                  <div key={event.id} className="grid gap-4 p-4 sm:p-5 xl:grid-cols-[minmax(230px,1.5fr)_1fr_0.8fr_0.8fr_120px] xl:items-center">
                    <div className="flex min-w-0 items-center gap-4">
                      <EventImage event={event} className="h-16 w-20 shrink-0 rounded-xl sm:h-[76px] sm:w-24" />
                      <div className="min-w-0">
                        <p className="truncate font-editorial text-lg text-navy">{event.name}</p>
                        <p className="mt-1 truncate text-xs text-muted">{event.category} · {event.eventCode}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2 text-xs text-muted">
                      <Clock3 size={14} className="mt-0.5 shrink-0 text-gold" />
                      <div><p className="font-semibold text-ink">{formatDate(event.eventDate)}</p><p className="mt-1">{event.venue}</p></div>
                    </div>
                    <div className="text-sm text-ink"><strong>{event.availableSeats}</strong><span className="text-muted"> / {event.totalSeats}</span><p className="mt-1 text-[11px] text-muted">available</p></div>
                    <p className="text-sm font-semibold text-navy">{formatPrice(event.price)}<span className="ml-1 text-xs font-normal text-muted">/ ticket</span></p>
                    <div className="flex items-center justify-end gap-1">
                      <button type="button" aria-label={`Edit ${event.name}`} title="Edit event" onClick={() => setDialog({ type: 'edit', event })} className="rounded-xl p-2 text-muted transition hover:bg-cream hover:text-navy">
                        <Pencil size={16} />
                      </button>
                      <button type="button" aria-label={`Add seats to ${event.name}`} title="Add seats" onClick={() => { setSeatQuantity(''); setSeatError(''); setDialog({ type: 'seats', event }) }} className="rounded-xl p-2 text-muted transition hover:bg-cream hover:text-navy">
                        <UsersRound size={16} />
                      </button>
                      <button type="button" aria-label={`Delete ${event.name}`} title="Delete event" onClick={() => setDialog({ type: 'delete', event })} className="rounded-xl p-2 text-muted transition hover:bg-rose-50 hover:text-rose-600">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        <div className="mt-6 flex items-center justify-between rounded-2xl border border-line bg-white px-5 py-4 text-xs text-muted">
          <span>Events shown here are live from the EVENTRA API.</span>
          <button type="button" onClick={() => void loadEvents()} aria-label="Refresh events" className="rounded-lg p-2 text-muted transition hover:bg-cream hover:text-navy">
            <RefreshCw size={16} />
          </button>
        </div>
      </main>

      {dialog?.type === 'create' && (
        <Modal title="Create an experience" description="Give people a reason to get together." size="lg" onClose={() => setDialog(null)}>
          <EventForm busy={busy} onSave={saveEvent} onCancel={() => setDialog(null)} />
        </Modal>
      )}
      {dialog?.type === 'edit' && (
        <Modal title="Refine your event" description="Keep the details clear and inviting." size="lg" onClose={() => setDialog(null)}>
          <EventForm event={dialog.event} busy={busy} onSave={saveEvent} onCancel={() => setDialog(null)} />
        </Modal>
      )}
      {dialog?.type === 'seats' && (
        <Modal title="Make a little more room" description={`Add seats to ${dialog.event.name}. Existing bookings won’t be changed.`} onClose={() => setDialog(null)}>
          <div className="space-y-5">
            <div className="rounded-2xl bg-cream/70 p-4 text-sm text-muted">
              <p className="font-semibold text-navy">{dialog.event.availableSeats} of {dialog.event.totalSeats} seats currently available</p>
              <p className="mt-1">New seats are added to both event capacity and available tickets.</p>
            </div>
            <Input label="Additional seats" name="seatQuantity" type="number" min="1" step="1" value={seatQuantity} onChange={(event) => setSeatQuantity(event.target.value)} placeholder="How many seats?" error={seatError} required />
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button variant="secondary" onClick={() => setDialog(null)}>Not now</Button>
              <Button busy={busy} onClick={addSeats}><Plus size={16} /> Add seats</Button>
            </div>
          </div>
        </Modal>
      )}
      {dialog?.type === 'delete' && (
        <Modal title="Remove this event?" description={`“${dialog.event.name}” will be removed from discovery. Events with booking history can’t be deleted.`} onClose={() => setDialog(null)}>
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={() => setDialog(null)}>Keep event</Button>
            <Button variant="danger" busy={busy} onClick={deleteEvent}><Trash2 size={16} /> Delete event</Button>
          </div>
        </Modal>
      )}
    </div>
  )
}

function StatCard({ label, value, icon, note }: { label: string; value: string; icon: ReactNode; note: string }) {
  return (
    <article className="rounded-3xl border border-line/80 bg-white p-5 shadow-card">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-muted">{label}</span>
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-cream text-[#987044]">{icon}</span>
      </div>
      <p className="mt-5 truncate text-2xl font-semibold tracking-tight text-navy">{value}</p>
      <p className="mt-1 text-xs text-muted">{note}</p>
    </article>
  )
}
