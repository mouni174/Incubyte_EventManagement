export function EventCardSkeleton({ featured = false }: { featured?: boolean }) {
  return (
    <div className={`overflow-hidden rounded-3xl bg-white ${featured ? 'md:grid md:grid-cols-[1.15fr_0.85fr]' : ''}`}>
      <div className={`animate-pulse bg-[#ebe8e1] ${featured ? 'h-64 md:h-full' : 'aspect-[1.45]'}`} />
      <div className="space-y-4 p-5">
        <div className="h-3 w-24 animate-pulse rounded bg-[#ebe8e1]" />
        <div className="h-6 w-3/4 animate-pulse rounded bg-[#ebe8e1]" />
        <div className="h-4 w-1/2 animate-pulse rounded bg-[#ebe8e1]" />
        <div className="h-4 w-28 animate-pulse rounded bg-[#ebe8e1]" />
      </div>
    </div>
  )
}

export function PageSkeleton() {
  return (
    <div className="mx-auto max-w-7xl animate-pulse px-5 py-12 sm:px-8">
      <div className="h-8 w-64 rounded bg-[#ebe8e1]" />
      <div className="mt-4 h-4 w-96 max-w-full rounded bg-[#ebe8e1]" />
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => <EventCardSkeleton key={index} />)}
      </div>
    </div>
  )
}
