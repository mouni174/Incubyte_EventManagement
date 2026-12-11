import { useState, type FormEvent } from 'react'
import type { Event } from '../lib/types'
import { dateTimeLocalValue } from '../lib/format'
import { Button } from './Button'
import { DateTimePicker } from './DateTimePicker'
import { Input } from './Input'

export interface EventFormValues {
  eventCode: string
  name: string
  description: string
  venue: string
  category: string
  eventDate: string
  price: number
  totalSeats?: number
}

export function EventForm({
  event,
  busy = false,
  onSave,
  onCancel,
}: {
  event?: Event
  busy?: boolean
  onSave: (values: EventFormValues) => Promise<void>
  onCancel: () => void
}) {
  const [eventCode, setEventCode] = useState(event?.eventCode ?? '')
  const [name, setName] = useState(event?.name ?? '')
  const [description, setDescription] = useState(event?.description ?? '')
  const [venue, setVenue] = useState(event?.venue ?? '')
  const [category, setCategory] = useState(event?.category ?? '')
  const [eventDate, setEventDate] = useState(event ? dateTimeLocalValue(event.eventDate) : '')
  const [price, setPrice] = useState(event ? (event.price / 100).toFixed(2) : '')
  const [totalSeats, setTotalSeats] = useState(event ? String(event.totalSeats) : '')
  const [error, setError] = useState('')
  const [dateTimeError, setDateTimeError] = useState('')

  async function submit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault()
    setError('')
    setDateTimeError('')
    const priceParts = price.split('.')
    const priceIsValid = /^\d+(?:\.\d{1,2})?$/.test(price)
    const pricePaise = Number(priceParts[0]) * 100 + Number((priceParts[1] ?? '').padEnd(2, '0'))
    const parsedSeats = Number(totalSeats)
    const parsedDate = new Date(eventDate)

    if (!priceIsValid || !Number.isSafeInteger(pricePaise)) {
      setError('Enter a valid ticket price with up to two decimal places.')
      return
    }
    if (!event && (!Number.isInteger(parsedSeats) || parsedSeats < 1)) {
      setError('Total seats must be a positive whole number.')
      return
    }
    if (!eventDate) {
      setDateTimeError('Please enter time.')
      return
    }
    if (!/T\d{2}:\d{2}$/.test(eventDate)) {
      setDateTimeError('Please enter time.')
      return
    }
    if (!Number.isFinite(parsedDate.getTime()) || parsedDate <= new Date()) {
      setError('Choose a date and time in the future.')
      return
    }

    try {
      await onSave({
        eventCode: eventCode.trim(),
        name: name.trim(),
        description: description.trim(),
        venue: venue.trim(),
        category: category.trim(),
        eventDate: parsedDate.toISOString(),
        price: pricePaise,
        ...(!event ? { totalSeats: parsedSeats } : {}),
      })
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'The event could not be saved.')
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Event code" name="eventCode" value={eventCode} onChange={(e) => setEventCode(e.target.value)} placeholder="CITY-JAZZ-01" required />
        <Input label="Event name" name="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="An evening of jazz" required />
        <Input label="Venue" name="venue" value={venue} onChange={(e) => setVenue(e.target.value)} placeholder="The Grand Room" required />
        <Input label="Category" name="category" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Music" required />
        <DateTimePicker
          value={eventDate}
          onChange={(value) => {
            setEventDate(value)
            setDateTimeError('')
          }}
          error={dateTimeError}
        />
        <Input label="Ticket price (₹)" name="price" type="number" min="0" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="0.00" required />
        {!event && (
          <Input label="Total seats" name="totalSeats" type="number" min="1" step="1" value={totalSeats} onChange={(e) => setTotalSeats(e.target.value)} placeholder="120" required />
        )}
      </div>
      <label htmlFor="event-description" className="block text-sm font-semibold text-ink">
        Description
        <textarea
          id="event-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
          rows={4}
          maxLength={5000}
          placeholder="What makes this gathering worth remembering?"
          className="mt-2 w-full resize-y rounded-xl border border-line bg-white px-4 py-3 text-sm leading-6 text-ink outline-none transition placeholder:text-[#98A0AA] focus:border-gold focus:ring-4 focus:ring-gold/15"
        />
      </label>
      {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
      <div className="flex flex-col-reverse gap-3 border-t border-line pt-4 sm:flex-row sm:justify-end">
        <Button type="button" variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" busy={busy}>{event ? 'Save changes' : 'Create event'}</Button>
      </div>
    </form>
  )
}
