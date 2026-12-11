import type {
  AuthResponse,
  Booking,
  Event,
  EventFilters,
  EventInput,
  EventUpdate,
} from './types'

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api'
const TOKEN_KEY = 'eventra_token'

export class ApiError extends Error {
  public readonly status: number

  constructor(
    message: string,
    status: number,
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  headers.set('Accept', 'application/json')
  if (init.body) headers.set('Content-Type', 'application/json')

  const token = localStorage.getItem(TOKEN_KEY)
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
  })

  if (response.status === 204) return undefined as T

  const text = await response.text()
  let payload: unknown
  try {
    payload = text ? JSON.parse(text) : null
  } catch {
    payload = null
  }

  if (!response.ok) {
    const message =
      typeof payload === 'object' &&
      payload !== null &&
      'message' in payload &&
      typeof payload.message === 'string'
        ? payload.message
        : 'Something went wrong. Please try again.'
    throw new ApiError(message, response.status)
  }

  return payload as T
}

function jsonBody(value: unknown): string {
  return JSON.stringify(value)
}

export const api = {
  getEvents(filters: EventFilters = {}): Promise<Event[]> {
    const params = new URLSearchParams()
    if (filters.search) params.set('search', filters.search)
    if (filters.dateFrom) params.set('dateFrom', filters.dateFrom)
    if (filters.dateTo) params.set('dateTo', filters.dateTo)
    if (filters.minPrice !== undefined) params.set('minPrice', String(filters.minPrice))
    if (filters.maxPrice !== undefined) params.set('maxPrice', String(filters.maxPrice))
    const query = params.toString()
    return request(`/events${query ? `?${query}` : ''}`)
  },

  getEvent(id: string): Promise<Event> {
    return request(`/events/${encodeURIComponent(id)}`)
  },

  register(name: string, email: string, password: string): Promise<AuthResponse> {
    return request('/auth/register', {
      method: 'POST',
      body: jsonBody({ name, email, password }),
    })
  },

  login(email: string, password: string): Promise<AuthResponse> {
    return request('/auth/login', {
      method: 'POST',
      body: jsonBody({ email, password }),
    })
  },

  createBooking(eventId: string, quantity: number): Promise<Booking> {
    return request(`/events/${encodeURIComponent(eventId)}/bookings`, {
      method: 'POST',
      body: jsonBody({ quantity }),
    })
  },

  getMyBookings(): Promise<Booking[]> {
    return request('/bookings/my')
  },

  cancelBooking(bookingId: string): Promise<Booking> {
    return request(`/bookings/${encodeURIComponent(bookingId)}`, {
      method: 'DELETE',
    })
  },

  createEvent(event: EventInput): Promise<Event> {
    return request('/events', {
      method: 'POST',
      body: jsonBody(event),
    })
  },

  updateEvent(id: string, event: EventUpdate): Promise<Event> {
    return request(`/events/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: jsonBody(event),
    })
  },

  addEventSeats(id: string, quantity: number): Promise<Event> {
    return request(`/events/${encodeURIComponent(id)}/seats`, {
      method: 'POST',
      body: jsonBody({ quantity }),
    })
  },

  deleteEvent(id: string): Promise<void> {
    return request(`/events/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    })
  },
}

export const authStorage = {
  tokenKey: TOKEN_KEY,
  userKey: 'eventra_user',
}
