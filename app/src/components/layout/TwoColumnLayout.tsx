import type { ReactNode } from 'react'

interface TwoColumnLayoutProps {
  main: ReactNode
  aside: ReactNode
}

export function TwoColumnLayout({ main, aside }: TwoColumnLayoutProps) {
  return (
    <div className="grid grid-cols-1 items-start gap-6 px-6 py-5 lg:grid-cols-12">
      <div className="flex min-w-0 flex-col gap-5 lg:col-span-8">{main}</div>
      <aside className="flex min-w-0 flex-col gap-4 lg:col-span-4">{aside}</aside>
    </div>
  )
}
