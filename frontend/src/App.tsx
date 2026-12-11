import { ArrowLeft, Home, SearchX } from 'lucide-react'
import { Navigate, Route, Routes, useLocation, Link } from 'react-router-dom'
import type { ReactNode } from 'react'
import { Footer } from './components/Footer'
import { Navbar } from './components/Navbar'
import { useAuth } from './contexts/AuthContext'
import { AdminDashboardPage } from './pages/AdminDashboardPage'
import { AuthPage } from './pages/AuthPage'
import { BookingsPage } from './pages/BookingsPage'
import { EventDetailPage } from './pages/EventDetailPage'
import { HomePage } from './pages/HomePage'

function ProtectedRoute({ children, adminOnly = false }: { children: ReactNode; adminOnly?: boolean }) {
  const { user, isAuthenticated } = useAuth()
  const location = useLocation()
  if (!user || !isAuthenticated) {
    const next = encodeURIComponent(`${location.pathname}${location.search}`)
    return <Navigate to={`/login?next=${next}`} replace />
  }
  if (adminOnly && user.role !== 'ADMIN') return <Navigate to="/" replace />
  return children
}

function NotFoundPage() {
  return (
    <main className="grid min-h-[65vh] place-items-center px-5 py-16 text-center">
      <div className="max-w-md">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-white text-gold shadow-card"><SearchX size={25} /></span>
        <p className="mt-6 text-xs font-bold uppercase tracking-[0.18em] text-[#9A7449]">A little off the map</p>
        <h1 className="mt-3 font-editorial text-4xl text-navy">We can’t find that page.</h1>
        <p className="mt-3 text-sm leading-6 text-muted">The link may have changed, but there are plenty of experiences waiting to be discovered.</p>
        <Link to="/" className="mt-7 inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-navy px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#26364d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy focus-visible:ring-offset-2">
          <ArrowLeft size={16} /> Back to discovery <Home size={15} />
        </Link>
      </div>
    </main>
  )
}

export default function App() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <div className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/register" element={<AuthPage mode="register" />} />
          <Route path="/events/:id" element={<EventDetailPage />} />
          <Route path="/bookings" element={<ProtectedRoute><BookingsPage /></ProtectedRoute>} />
          <Route path="/admin" element={<ProtectedRoute adminOnly><AdminDashboardPage /></ProtectedRoute>} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </div>
      <Footer />
    </div>
  )
}
