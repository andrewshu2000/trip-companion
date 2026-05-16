'use client'

import { useState } from 'react'
import type { ItineraryDayWithItems } from '@/lib/types'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

interface DayDialogProps {
  tripId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  day: ItineraryDayWithItems | null
  onSave: (day: ItineraryDayWithItems) => void
  sortOrder: number
}

export function DayDialog({
  tripId,
  open,
  onOpenChange,
  day,
  onSave,
  sortOrder,
}: DayDialogProps) {
  const supabase = createClient()
  const [isLoading, setIsLoading] = useState(false)
  const [title, setTitle] = useState(day?.title || '')
  const [date, setDate] = useState(day?.date || '')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return

    setIsLoading(true)
    try {
      if (day) {
        // Update existing day
        const { data, error } = await supabase
          .from('itinerary_days')
          .update({
            title: title.trim(),
            date: date || null,
          })
          .eq('id', day.id)
          .select()
          .single()

        if (error) throw error
        onSave(data as ItineraryDayWithItems)
      } else {
        // Create new day
        const { data, error } = await supabase
          .from('itinerary_days')
          .insert({
            trip_id: tripId,
            title: title.trim(),
            date: date || null,
            sort_order: sortOrder,
          })
          .select()
          .single()

        if (error) throw error
        onSave(data as ItineraryDayWithItems)
      }
    } catch (err) {
      console.error('Error saving day:', err)
    } finally {
      setIsLoading(false)
    }
  }

  // Reset form when dialog opens
  const handleOpenChange = (open: boolean) => {
    if (open) {
      setTitle(day?.title || '')
      setDate(day?.date || '')
    }
    onOpenChange(open)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{day ? '编辑日程' : '添加日程'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">标题</Label>
            <Input
              id="title"
              placeholder="例如：第一天 - 抵达东京"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="date">日期（可选）</Label>
            <Input
              id="date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              取消
            </Button>
            <Button type="submit" disabled={isLoading || !title.trim()}>
              {isLoading ? '保存中...' : '保存'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
