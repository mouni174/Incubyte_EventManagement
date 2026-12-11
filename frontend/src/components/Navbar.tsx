import { CalendarDays, ChevronDown, LayoutDashboard, LogOut, Menu, Ticket, UserRound, X } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `text-sm font-medium transition hover:text-[#987044] ${isActive ? 'text-navy' : 'text-muted'}`

export function Navbar() {
  const { user, signOut } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)

  function closeMenu() {
    setMenuOpen(false)
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-canvas/95 backdrop-blur-xl">
      <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 sm:px-8">
        <Link to="/" className="flex items-center gap-2.5" aria-label="EVENTRA home" onClick={closeMenu}>
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-navy text-gold">
            <CalendarDays size={18} strokeWidth={1.7} />
          </span>
          <span className="text-[17px] font-bold tracking-[0.16em] text-navy">EVENTRA</span>
        </Link>

        <nav className="hidden items-center gap-8 md:flex" aria-label="Main navigation">
          <NavLink to="/" className={navLinkClass} end>Discover</NavLink>
          {user && <NavLink to="/bookings" className={navLinkClass}>My bookings</NavLink>}
          {user?.role === 'ADMIN' && (
            <NavLink to="/admin" className={navLinkClass}>Admin studio</NavLink>
          )}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              <div className="flex items-center gap-2 rounded-full bg-white px-3 py-2">
                <span className="grid h-7 w-7 place-items-center rounded-full bg-cream text-[#987044]">
                  <UserRound size={15} />
                </span>
                <span className="max-w-28 truncate text-sm font-medium text-ink">{user.name}</span>
                <ChevronDown size={14} className="text-muted" />
              </div>
              <button
                type="button"
                aria-label="Sign out"
                onClick={signOut}
                className="rounded-full p-2 text-muted transition hover:bg-white hover:text-navy"
              >
                <LogOut size={17} />
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="px-3 py-2 text-sm font-semibold text-navy transition hover:text-[#987044]">Log in</Link>
              <Link to="/register" className="inline-flex min-h-10 items-center justify-center rounded-full bg-navy px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#26364d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy focus-visible:ring-offset-2">Create account</Link>
            </>
          )}
        </div>

        <button
          type="button"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
          className="rounded-full p-2 text-navy hover:bg-white md:hidden"
        >
          {menuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
      </div>
      {menuOpen && (
        <nav className="border-t border-line bg-canvas px-5 py-5 md:hidden" aria-label="Mobile navigation">
          <div className="mx-auto flex max-w-7xl flex-col gap-4">
            <NavLink to="/" onClick={closeMenu} className={navLinkClass} end>Discover</NavLink>
            {user && <NavLink to="/bookings" onClick={closeMenu} className={navLinkClass}>My bookings</NavLink>}
            {user?.role === 'ADMIN' && (
              <NavLink to="/admin" onClick={closeMenu} className={navLinkClass}>
                <span className="inline-flex items-center gap-2"><LayoutDashboard size={16} />Admin studio</span>
              </NavLink>
            )}
            {user ? (
              <button
                type="button"
                onClick={() => { signOut(); closeMenu() }}
                className="flex items-center gap-2 py-1 text-left text-sm font-semibold text-muted"
              >
                <LogOut size={16} /> Sign out
              </button>
            ) : (
              <div className="flex items-center gap-3 pt-1">
                <Link to="/login" onClick={closeMenu} className="text-sm font-semibold text-navy">Log in</Link>
                <Link to="/register" onClick={closeMenu} className="inline-flex min-h-10 items-center justify-center rounded-full bg-navy px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#26364d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy focus-visible:ring-offset-2">Create account</Link>
              </div>
            )}
            {user && (
              <div className="flex items-center gap-2 border-t border-line pt-4 text-sm text-muted">
                <Ticket size={16} className="text-gold" /> Signed in as {user.name}
              </div>
            )}
          </div>
        </nav>
      )}
    </header>
  )
}
