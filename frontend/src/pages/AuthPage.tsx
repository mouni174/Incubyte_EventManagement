import { ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole, Sparkles } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Button } from '../components/Button'
import { Input } from '../components/Input'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'

const authImage =
  'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1400&q=88'

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const isRegister = mode === 'register'
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { signIn, signUp } = useAuth()
  const { showToast } = useToast()

  const requestedPath = searchParams.get('next')
  const nextPath = requestedPath?.startsWith('/') && !requestedPath.startsWith('//')
    ? requestedPath
    : '/'

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (isRegister && !name.trim()) {
      setError('Please enter your name.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter a valid email address.')
      return
    }
    if (password.length < 8) {
      setError('Your password must be at least 8 characters.')
      return
    }

    setBusy(true)
    try {
      if (isRegister) {
        await signUp(name.trim(), email.trim(), password)
        showToast('Your EVENTRA account is ready.')
      } else {
        await signIn(email.trim(), password)
        showToast('Welcome back.')
      }
      navigate(nextPath, { replace: true })
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'We could not complete your request.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto grid max-w-7xl gap-10 px-5 py-8 sm:px-8 sm:py-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:py-16">
      <section className="relative hidden min-h-[650px] overflow-hidden rounded-4xl bg-navy lg:block">
        <img src={authImage} alt="A warmly lit evening event with people gathered together" className="absolute inset-0 h-full w-full object-cover opacity-75" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#101828]/95 via-[#101828]/20 to-[#101828]/10" />
        <div className="absolute left-8 top-8 inline-flex items-center gap-2 rounded-full border border-white/25 bg-navy/20 px-4 py-2 text-xs font-semibold tracking-[0.12em] text-white backdrop-blur-md">
          <Sparkles size={14} className="text-gold" /> THE ART OF SHOWING UP
        </div>
        <div className="absolute bottom-10 left-10 right-10 text-white">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold">For the moments in between</p>
          <h1 className="mt-4 max-w-lg font-editorial text-5xl leading-tight">
            The best stories start with a plan.
          </h1>
          <p className="mt-5 max-w-md text-sm leading-7 text-white/75">
            Discover places, people, and ideas that make an ordinary evening feel like something more.
          </p>
        </div>
      </section>

      <section className="flex items-center justify-center">
        <div className="w-full max-w-md">
          <Link to="/" className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-muted transition hover:text-navy">
            <ArrowLeft size={16} /> Back to discovery
          </Link>
          <div className="mb-8">
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#9A7449]">
              {isRegister ? 'A seat at the table' : 'Your next good story'}
            </span>
            <h2 className="mt-3 font-editorial text-4xl text-navy">
              {isRegister ? 'Create your account' : 'Welcome back'}
            </h2>
            <p className="mt-3 text-sm leading-6 text-muted">
              {isRegister ? 'Save the experiences you love and make your next plan.' : 'Sign in to pick up where your next experience begins.'}
            </p>
          </div>

          <form onSubmit={submit} className="space-y-5">
            {isRegister && (
              <Input
                label="Full name"
                name="name"
                autoComplete="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="How should we address you?"
                required
              />
            )}
            <Input
              label="Email address"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              required
            />
            <Input
              label="Password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder={isRegister ? 'At least 8 characters' : 'Enter your password'}
              required
              trailing={
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((show) => !show)}
                  className="rounded-lg p-1.5 text-muted transition hover:bg-cream hover:text-navy"
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              }
            />
            {error && (
              <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {error}
              </p>
            )}
            <Button type="submit" busy={busy} className="mt-2 w-full">
              {isRegister ? 'Create account' : 'Sign in'} <ArrowRight size={16} />
            </Button>
          </form>

          <div className="mt-6 flex items-start gap-3 rounded-2xl bg-cream/75 p-4 text-xs leading-5 text-muted">
            {isRegister ? <Sparkles size={16} className="mt-0.5 shrink-0 text-[#9A7449]" /> : <LockKeyhole size={16} className="mt-0.5 shrink-0 text-[#9A7449]" />}
            <p>{isRegister ? 'Your account is personal. We never share your information with event hosts.' : 'Your details are protected. We will never ask for your password outside this page.'}</p>
          </div>

          <p className="mt-7 text-center text-sm text-muted">
            {isRegister ? 'Already have an account?' : 'New to EVENTRA?'}{' '}
            <Link
              to={isRegister ? `/login${requestedPath ? `?next=${encodeURIComponent(requestedPath)}` : ''}` : `/register${requestedPath ? `?next=${encodeURIComponent(requestedPath)}` : ''}`}
              className="font-semibold text-navy underline decoration-gold/60 underline-offset-4 hover:text-[#987044]"
            >
              {isRegister ? 'Sign in' : 'Create an account'}
            </Link>
          </p>
        </div>
      </section>
    </div>
  )
}
