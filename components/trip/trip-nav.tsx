'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { CalendarDays, Receipt, CheckSquare, LayoutDashboard } from 'lucide-react'

interface TripNavProps {
  tripId: string
}

const navItems = [
  { href: '', label: '概览', icon: LayoutDashboard },
  { href: '/itinerary', label: '行程', icon: CalendarDays },
  { href: '/expenses', label: '费用', icon: Receipt },
  { href: '/checklist', label: '清单', icon: CheckSquare },
]

export function TripNav({ tripId }: TripNavProps) {
  const pathname = usePathname()
  const basePath = `/trip/${tripId}`

  return (
    <nav className="sticky top-14 z-40 border-b bg-background">
      <div className="container mx-auto px-4">
        <div className="flex gap-1 overflow-x-auto py-2 scrollbar-hide">
          {navItems.map((item) => {
            const href = `${basePath}${item.href}`
            const isActive = pathname === href || 
              (item.href !== '' && pathname.startsWith(href))
            
            return (
              <Link
                key={item.href}
                href={href}
                className={cn(
                  'flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors',
                  'hover:bg-muted',
                  isActive
                    ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                    : 'text-muted-foreground'
                )}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </Link>
            )
          })}
        </div>
      </div>
    </nav>
  )
}
