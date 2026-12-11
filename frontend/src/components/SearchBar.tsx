import { Search } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Button } from './Button'

export function SearchBar({
  value,
  onSearch,
}: {
  value: string
  onSearch: (value: string) => void
}) {
  const [query, setQuery] = useState(value)
  useEffect(() => setQuery(value), [value])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSearch(query.trim())
  }

  return (
    <form
      onSubmit={submit}
      className="flex w-full flex-col gap-2 rounded-2xl border border-white/80 bg-white p-2 shadow-soft sm:flex-row sm:items-center sm:rounded-full sm:pl-5"
      role="search"
    >
      <Search className="hidden shrink-0 text-gold sm:block" size={19} aria-hidden="true" />
      <label htmlFor="event-search" className="sr-only">Search events, places, or categories</label>
      <input
        id="event-search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Try “live music”, a venue, or a category"
        className="min-h-11 flex-1 bg-transparent px-3 text-sm text-ink outline-none placeholder:text-muted/70 sm:px-1"
      />
      <Button type="submit" className="w-full sm:w-auto sm:px-7">
        <Search size={16} aria-hidden="true" />
        Find events
      </Button>
    </form>
  )
}
