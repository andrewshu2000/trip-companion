'use client'

import { useState } from 'react'
import type { ItineraryItem } from '@/lib/types'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

interface ItemDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  dayId: string
  item: ItineraryItem | null
  onSave: (item: ItineraryItem) => void
  sortOrder: number
}

export function ItemDialog({
  open,
  onOpenChange,
  dayId,
  item,
  onSave,
  sortOrder,
}: ItemDialogProps) {
  const supabase = createClient()
  const [isLoading, setIsLoading] = useState(false)
  const [title, setTitle] = useState(item?.title || '')
  const [startTime, setStartTime] = useState(item?.start_time?.slice(0, 5) || '')
  const [endTime, setEndTime] = useState(item?.end_time?.slice(0, 5) || '')
  const [location, setLocation] = useState(item?.location || '')
  const [notes, setNotes] = useState(item?.notes || '')
  const [estimatedCost, setEstimatedCost] = useState(
    item?.estimated_cost?.toString() || ''
  )

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return

    setIsLoading(true)
    try {
      const payload = {
        day_id: dayId,
        title: title.trim(),
        start_time: startTime || null,
        end_time: endTime || null,
        location: location.trim() || null,
        notes: notes.trim() || null,
        estimated_cost: estimatedCost ? parseFloat(estimatedCost) : null,
        sort_order: item?.sort_order ?? sortOrder,
      }

      if (item) {
        const { data, error } = await supabase
          .from('itinerary_items')
          .update(payload)
          .eq('id', item.id)
          .select()
          .single()

        if (error) throw error
        onSave(data as ItineraryItem)
      } else {
        const { data, error } = await supabase
          .from('itinerary_items')
          .insert(payload)
          .select()
          .single()

        if (error) throw error
        onSave(data as ItineraryItem)
      }
    } catch (err) {
      console.error('Error saving item:', err)
    } finally {
      setIsLoading(false)
    }
  }

  const handleOpenChange = (open: boolean) => {
    if (open) {
      setTitle(item?.title || '')
      setStartTime(item?.start_time?.slice(0, 5) || '')
      setEndTime(item?.end_time?.slice(0, 5) || '')
      setLocation(item?.location || '')
      setNotes(item?.notes || '')
      setEstimatedCost(item?.estimated_cost?.toString() || '')
    }
    onOpenChange(open)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{item ? '编辑活动' : '添加活动'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="item-title">活动名称</Label>
            <Input
              id="item-title"
              placeholder="例如：参观东京塔"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="start-time">开始时间</Label>
              <Input
                id="start-time"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="end-time">结束时间</Label>
              <Input
                id="end-time"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="location">地点</Label>
            <Input
              id="location"
              placeholder="例如：东京都港区芝公园"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="estimated-cost">预计费用（可选）</Label>
            <Input
              id="estimated-cost"
              type="number"
              min="0"
              step="0.01"
              placeholder="0.00"
              value={estimatedCost}
              onChange={(e) => setEstimatedCost(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">备注</Label>
            <Textarea
              id="notes"
              placeholder="添加任何额外信息..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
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
