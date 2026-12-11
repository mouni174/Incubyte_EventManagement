import { ArrowUpRight, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Event } from '../lib/types'
import { formatDate, formatPrice } from '../lib/format'

const eventImages: Record<string, string> = {
  music: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1200&q=85',
  technology: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=85',
  business: 'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=1200&q=85',
  art: 'https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?auto=format&fit=crop&w=1200&q=85',
  sports: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=1200&q=85',
  workshops: 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=1200&q=85',
}

function eventImage(category: string): string {
  const key = category.toLowerCase()
  return eventImages[key] ?? eventImages.workshops
}

export function EventImage({ event, className = '' }: { event: Event; className?: string }) {
  return (
    <div className={`group relative overflow-hidden bg-cream ${className}`}>
      <img
        src={eventImage(event.category)}
        alt={`${event.name} — ${event.category} event`}
        loading="lazy"
        className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]"
        onError={(eventTarget) => {
          eventTarget.currentTarget.style.display = 'none'
        }}
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-navy/30 via-transparent to-transparent" />
    </div>
  )
}

export function EventCard({ event, featured = false }: { event: Event; featured?: boolean }) {
  if (featured) {
    return (
      <Link
        to={`/events/${event.id}`}
        className="group grid overflow-hidden rounded-4xl bg-white shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-soft md:grid-cols-[1.12fr_0.88fr]"
      >
        <EventImage event={event} className="min-h-64 md:min-h-[390px]" />
        <div className="flex flex-col justify-center p-7 sm:p-10 lg:p-12">
          <span className="mb-6 inline-flex w-fit items-center gap-2 rounded-full bg-cream px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#81613B]">
            <span className="h-1.5 w-1.5 rounded-full bg-gold" />
            Featured experience
          </span>
          <p className="text-sm font-semibold text-[#9A7449]">{event.category}</p>
          <h3 className="mt-3 font-editorial text-3xl leading-tight text-navy sm:text-4xl">{event.name}</h3>
          <p className="mt-4 line-clamp-3 text-sm leading-7 text-muted">{event.description}</p>
          <div className="mt-6 flex items-center gap-2 text-sm text-muted">
            <MapPin size={16} className="text-gold" />
            <span>{event.venue}</span>
            <span className="mx-1 text-[#D8D4CC]">·</span>
            <span>{formatDate(event.eventDate)}</span>
          </div>
          <div className="mt-8 flex items-center justify-between border-t border-line pt-5">
            <span className="text-lg font-semibold text-navy">{formatPrice(event.price)} <span className="text-sm font-normal text-muted">/ person</span></span>
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-navy transition group-hover:gap-3">
              Explore event <ArrowUpRight size={17} />
            </span>
          </div>
        </div>
      </Link>
    )
  }

  return (
    <Link
      to={`/events/${event.id}`}
      className="group overflow-hidden rounded-3xl bg-white shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-soft"
    >
      <EventImage event={event} className="aspect-[1.45]" />
      <div className="p-5">
        <div className="flex items-center justify-between gap-3">
          <span className="rounded-full bg-cream px-3 py-1 text-xs font-semibold text-[#81613B]">{event.category}</span>
          <span className="text-xs text-muted">{formatDate(event.eventDate, { weekday: undefined, year: undefined })}</span>
        </div>
        <h3 className="mt-4 line-clamp-1 font-editorial text-xl text-navy transition group-hover:text-[#81613B]">{event.name}</h3>
        <p className="mt-2 flex items-center gap-1.5 text-sm text-muted">
          <MapPin size={14} className="shrink-0 text-gold" />
          <span className="truncate">{event.venue}</span>
        </p>
        <div className="mt-5 flex items-center justify-between border-t border-line pt-4">
          <span className="text-sm font-semibold text-navy">{formatPrice(event.price)} <span className="font-normal text-muted">/ person</span></span>
          <span className="text-xs text-muted">{event.availableSeats} spots left</span>
        </div>
      </div>
    </Link>
  )
}
