export type UserRole = 'USER' | 'ADMIN'

export interface User {
  id: string
  name: string
  email: string
  role: UserRole
  createdAt: string
  updatedAt: string
}

export interface Event {
  id: string
  eventCode: string
  name: string
  description: string
  venue: string
  category: string
  eventDate: string
  price: number
  totalSeats: number
  availableSeats: number
  createdAt: string
  updatedAt: string
}

export type EventInput = Omit<Event, 'id' | 'availableSeats' | 'createdAt' | 'updatedAt'>

export type EventUpdate = Partial<
  Pick<Event, 'eventCode' | 'name' | 'description' | 'venue' | 'category' | 'eventDate' | 'price' | 'totalSeats' | 'availableSeats'>
>

export interface Booking {
  id: string
  userId: string
  eventId: string
  quantity: number
  unitPriceSnapshot: number
  totalPrice: number
  bookedAt: string
  status: 'CONFIRMED' | 'CANCELLED'
  event: Event
}

export interface AuthResponse {
  status: 'success'
  token: string
  user: User
}

export interface EventFilters {
  search?: string
  dateFrom?: string
  dateTo?: string
  minPrice?: number
  maxPrice?: number
}
