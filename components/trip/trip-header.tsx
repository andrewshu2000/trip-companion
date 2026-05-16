'use client'

import type { Trip } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Share2, Copy, Check } from 'lucide-react'
import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'

interface TripHeaderProps {
  trip: Trip
}

export function TripHeader({ trip }: TripHeaderProps) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(trip.access_code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const formatDate = (date: string | null) => {
    if (!date) return null
    return new Date(date).toLocaleDateString('zh-CN', {
      month: 'short',
      day: 'numeric',
    })
  }

  const dateRange = trip.start_date && trip.end_date
    ? `${formatDate(trip.start_date)} - ${formatDate(trip.end_date)}`
    : trip.start_date
    ? `${formatDate(trip.start_date)} 起`
    : null

  return (
    <header className="sticky top-0 z-50 border-b bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/60">
      <div className="container mx-auto flex h-14 items-center justify-between px-4">
        <div className="flex items-center gap-3">
          <h1 className="text-lg font-semibold text-foreground">{trip.name}</h1>
          {dateRange && (
            <span className="hidden text-sm text-muted-foreground sm:inline">
              {dateRange}
            </span>
          )}
        </div>
        
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm" className="gap-2">
              <Share2 className="h-4 w-4" />
              <span className="hidden sm:inline">邀请成员</span>
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>邀请成员加入</DialogTitle>
              <DialogDescription>
                分享此访问码给您的旅伴，他们可以在首页使用此码加入旅程
              </DialogDescription>
            </DialogHeader>
            <div className="flex flex-col items-center gap-4 py-4">
              <div className="flex items-center gap-2">
                <span className="font-mono text-3xl font-bold tracking-widest text-primary">
                  {trip.access_code}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleCopy}
                  className="h-8 w-8"
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-green-500" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </div>
              <p className="text-center text-sm text-muted-foreground">
                访问 tabitomo.app 并输入此访问码即可加入
              </p>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </header>
  )
}
