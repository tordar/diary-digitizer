'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'

const main = [
  { href: '/', label: 'Les' },
  { href: '/search', label: 'Søk' },
  { href: '/explore', label: 'Oversikt' },
]

const admin = [
  { href: '/review', label: 'Gjennomgå' },
  { href: '/upload', label: 'Last opp' },
  { href: '/books', label: 'Bøker' },
  { href: '/settings', label: 'Innstillinger' },
]

export const NAV_HEIGHT = 44

export function Nav({ reviewCount }: { reviewCount?: number }) {
  const pathname = usePathname()
  const menuRef = useRef<HTMLDetailsElement>(null)

  useEffect(() => {
    if (menuRef.current) menuRef.current.open = false
  }, [pathname])

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' || pathname.startsWith('/entries') : pathname.startsWith(href)

  return (
    <nav className="sticky top-0 z-20 flex h-11 items-center gap-6 border-b border-line bg-bg px-4 text-sm">
      <span className="font-serif text-base">Dagbok</span>
      <div className="flex gap-4">
        {main.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            className={isActive(href) ? 'text-fg underline decoration-accent decoration-2 underline-offset-[14px]' : 'text-muted hover:text-fg'}
          >
            {label}
          </Link>
        ))}
      </div>
      <details ref={menuRef} className="relative ml-auto">
        <summary className="cursor-pointer list-none text-muted hover:text-fg">
          Admin{reviewCount ? ` (${reviewCount})` : ''}
        </summary>
        <div className="absolute right-0 mt-2 flex w-44 flex-col rounded border border-line bg-bg py-1 shadow-sm">
          {admin.map(({ href, label }) => (
            <Link key={href} href={href} className="px-3 py-1.5 text-muted hover:bg-surface hover:text-fg">
              {label}
              {href === '/review' && reviewCount ? ` (${reviewCount})` : ''}
            </Link>
          ))}
        </div>
      </details>
    </nav>
  )
}
