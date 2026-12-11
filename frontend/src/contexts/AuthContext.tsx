import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import { api, authStorage } from '../lib/api'
import type { User } from '../lib/types'

interface AuthContextValue {
  user: User | null
  isAuthenticated: boolean
  signIn: (email: string, password: string) => Promise<void>
  signUp: (name: string, email: string, password: string) => Promise<void>
  signOut: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

function readStoredUser(): User | null {
  const value = localStorage.getItem(authStorage.userKey)
  if (!value) return null

  try {
    const user = JSON.parse(value) as User
    return user.id && user.email && user.role ? user : null
  } catch {
    localStorage.removeItem(authStorage.userKey)
    localStorage.removeItem(authStorage.tokenKey)
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(readStoredUser)

  const saveAuth = (response: Awaited<ReturnType<typeof api.login>>) => {
    localStorage.setItem(authStorage.tokenKey, response.token)
    localStorage.setItem(authStorage.userKey, JSON.stringify(response.user))
    setUser(response.user)
  }

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user && localStorage.getItem(authStorage.tokenKey)),
      signIn: async (email, password) => saveAuth(await api.login(email, password)),
      signUp: async (name, email, password) => saveAuth(await api.register(name, email, password)),
      signOut: () => {
        localStorage.removeItem(authStorage.tokenKey)
        localStorage.removeItem(authStorage.userKey)
        setUser(null)
      },
    }),
    [user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
