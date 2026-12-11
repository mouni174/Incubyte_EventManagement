import { ArrowDown, ArrowRight, BriefcaseBusiness, Cpu, Lightbulb, Palette, SearchX, Trophy, Waves } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { EmptyState } from '../components/EmptyState'
import { EventCard } from '../components/EventCard'
import { FilterPanel } from '../components/FilterPanel'
import { EventCardSkeleton } from '../components/LoadingSkeleton'
import { SearchBar } from '../components/SearchBar'
import { api } from '../lib/api'
import type { Event, EventFilters } from '../lib/types'

const categories = [
  { name: 'Music', icon: Waves },
  { name: 'Technology', icon: Cpu },
  { name: 'Business', icon: BriefcaseBusiness },
  { name: 'Art', icon: Palette },
  { name: 'Sports', icon: Trophy },
  { name: 'Workshops', icon: Lightbulb },
]

export function HomePage() {
  const [events, setEvents] = useState<Event[]>([])
  const [filters, setFilters] = useState<EventFilters>({})
  const [activeCategory, setActiveCategory] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    api.getEvents(filters)
      .then((result) => {
        if (active) setEvents(result)
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : 'Events could not be loaded.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [filters])

  function searchEvents(search: string) {
    setActiveCategory('')
    setFilters((current) => ({ ...current, search: search || undefined }))
  }

  function chooseCategory(category: string) {
    const next = activeCategory === category ? '' : category
    setActiveCategory(next)
    setFilters((current) => ({ ...current, search: next || undefined }))
  }

  function applyFilters(next: Omit<EventFilters, 'search'>) {
    setFilters((current) => ({ ...current, ...next }))
  }

  const featured = events[0]
  const upcoming = events.slice(1)

  return (
    <div className="page-enter">
      <section className="relative overflow-hidden bg-cream">
        <div className="pointer-events-none absolute -right-36 -top-32 h-[440px] w-[440px] rounded-full border border-[#E8DDCB] sm:h-[600px] sm:w-[600px]" />
        <div className="pointer-events-none absolute -right-16 top-6 h-[300px] w-[300px] rounded-full border border-[#E8DDCB]/80 sm:h-[440px] sm:w-[440px]" />
        <div className="relative mx-auto max-w-7xl px-5 pb-12 pt-16 sm:px-8 sm:pb-16 sm:pt-24 lg:pt-28">
          <div className="max-w-3xl">
            <p className="mb-5 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[#92704C]">
              <span className="h-px w-8 bg-gold" /> Make room for a good story
            </p>
            <h1 className="font-editorial text-5xl leading-[1.08] tracking-[-0.035em] text-navy sm:text-6xl lg:text-[76px]">
              Discover experiences <span className="text-[#A17A4E]">worth remembering.</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-[#596273] sm:text-lg sm:leading-8">
              From intimate creative gatherings to nights that turn into stories, find the moments that feel like yours.
            </p>
          </div>
          <div className="mt-9 max-w-3xl">
            <SearchBar value={filters.search ?? ''} onSearch={searchEvents} />
          </div>
          <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-muted">
            <span className="uppercase tracking-[0.14em]">A good place to start</span>
            <span className="hidden h-1 w-1 rounded-full bg-gold sm:inline-block" />
            <span>Small rooms, big ideas</span>
            <span className="h-1 w-1 rounded-full bg-gold" />
            <span>Live, local, and worth the trip</span>
          </div>
          <a href="#discover" className="mt-12 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-navy hover:text-[#987044]">
            Explore what’s on <ArrowDown size={15} />
          </a>
        </div>
      </section>

      <section id="discover" className="mx-auto max-w-7xl scroll-mt-24 px-5 py-14 sm:px-8 sm:py-20">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#9A7449]">The city is yours</p>
            <h2 className="mt-3 font-editorial text-3xl text-navy sm:text-4xl">Find your kind of gathering</h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {categories.map(({ name, icon: Icon }) => (
              <button
                type="button"
                key={name}
                aria-pressed={activeCategory === name}
                onClick={() => chooseCategory(name)}
                className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold transition ${activeCategory === name ? 'border-navy bg-navy text-white' : 'border-line bg-white text-muted hover:border-gold hover:text-navy'}`}
              >
                <Icon size={14} /> {name}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#9A7449]">Curated for the curious</p>
            <h2 className="mt-2 font-editorial text-3xl text-navy">Upcoming experiences</h2>
          </div>
          <div className="flex items-center justify-between gap-4 sm:justify-end">
            {!loading && <span className="text-sm text-muted">{events.length} {events.length === 1 ? 'experience' : 'experiences'}</span>}
            <FilterPanel
              onApply={applyFilters}
              onClear={() => setFilters((current) => ({
                search: current.search,
              }))}
            />
          </div>
        </div>

        {error ? (
          <div role="alert" className="mt-7 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700">
            {error}
          </div>
        ) : loading ? (
          <div className="mt-7 space-y-7">
            <EventCardSkeleton featured />
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }, (_, index) => <EventCardSkeleton key={index} />)}
            </div>
          </div>
        ) : events.length === 0 ? (
          <div className="mt-7">
            <EmptyState
              icon={<SearchX size={25} />}
              title="Nothing on the calendar just yet"
              description="Try another search or clear your filters. New experiences are added as they’re announced."
              action={
                <button
                  type="button"
                  onClick={() => { setActiveCategory(''); setFilters({}) }}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-navy hover:text-[#987044]"
                >
                  Clear search and filters <ArrowRight size={15} />
                </button>
              }
            />
          </div>
        ) : (
          <div className="mt-7 space-y-8">
            {featured && <EventCard event={featured} featured />}
            {upcoming.length > 0 ? (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {upcoming.map((event) => <EventCard key={event.id} event={event} />)}
              </div>
            ) : (
              <p className="rounded-2xl bg-white px-5 py-6 text-center text-sm text-muted">
                You’re all caught up. Check back soon for more experiences.
              </p>
            )}
          </div>
        )}

        {!loading && events.length > 0 && (
          <div className="mt-10 flex justify-center">
            <Link to="#discover" className="inline-flex items-center gap-2 text-sm font-semibold text-navy transition hover:gap-3">
              You’re right where you need to be <ArrowRight size={16} />
            </Link>
          </div>
        )}
      </section>
    </div>
  )
}
