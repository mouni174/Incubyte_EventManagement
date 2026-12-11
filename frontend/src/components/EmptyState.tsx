import type { ReactNode } from 'react'

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="rounded-3xl border border-dashed border-[#DAD5CB] bg-white/70 px-6 py-12 text-center sm:px-12">
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-cream text-[#987044]">{icon}</span>
      <h2 className="mt-5 font-editorial text-2xl text-navy">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}
