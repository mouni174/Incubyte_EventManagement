import { ArrowUpRight, CalendarDays } from 'lucide-react'
import { Link } from 'react-router-dom'

export function Footer() {
  return (
    <footer className="mt-20 bg-navy text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-12 sm:px-8 md:grid-cols-[1.4fr_0.6fr_0.6fr] md:py-16">
        <div>
          <Link to="/" className="inline-flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/10 text-gold"><CalendarDays size={18} /></span>
            <span className="text-sm font-bold tracking-[0.17em]">EVENTRA</span>
          </Link>
          <p className="mt-5 max-w-sm text-sm leading-7 text-white/60">
            Find your people, discover new perspectives, and make room for the moments that stay with you.
          </p>
        </div>
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-white/45">Explore</h2>
          <div className="mt-5 flex flex-col gap-3 text-sm text-white/75">
            <Link to="/" className="hover:text-gold">Discover events</Link>
            <Link to="/bookings" className="hover:text-gold">Your bookings</Link>
          </div>
        </div>
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-white/45">A little note</h2>
          <p className="mt-5 text-sm leading-7 text-white/65">Good things happen when you step out and show up.</p>
          <Link to="/" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-gold hover:text-white">
            Find an experience <ArrowUpRight size={15} />
          </Link>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 py-5 text-xs text-white/45 sm:px-8 sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} EVENTRA. Made for meaningful moments.</span>
          <span>Thoughtful gatherings, beautifully found.</span>
        </div>
      </div>
    </footer>
  )
}
