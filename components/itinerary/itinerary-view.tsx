'use client'

import { useState } from 'react'
import type { Member, ItineraryDayWithItems, ItineraryItem } from '@/lib/types'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Plus, Calendar, GripVertical, Clock, MapPin, Trash2, Pencil } from 'lucide-react'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { DayDialog } from './day-dialog'
import { ItemDialog } from './item-dialog'

interface ItineraryViewProps {
  tripId: string
  initialDays: ItineraryDayWithItems[]
  members: Member[]
}

function SortableItem({
  item,
  onEdit,
  onDelete,
}: {
  item: ItineraryItem
  onEdit: () => void
  onDelete: () => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: item.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="group flex items-start gap-2 rounded-lg border bg-card p-3"
    >
      <button
        {...attributes}
        {...listeners}
        className="mt-1 cursor-grab text-muted-foreground hover:text-foreground active:cursor-grabbing"
      >
        <GripVertical className="h-4 w-4" />
      </button>
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <h4 className="font-medium">{item.title}</h4>
          <div className="flex shrink-0 gap-1 opacity-0 transition-opacity group-hover:opacity-100">
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={onEdit}
            >
              <Pencil className="h-3 w-3" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-destructive hover:text-destructive"
              onClick={onDelete}
            >
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
          {item.start_time && (
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {item.start_time.slice(0, 5)}
              {item.end_time && ` - ${item.end_time.slice(0, 5)}`}
            </span>
          )}
          {item.location && (
            <span className="flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              {item.location}
            </span>
          )}
          {item.estimated_cost && (
            <Badge variant="secondary" className="text-xs">
              ¥{Number(item.estimated_cost).toFixed(0)}
            </Badge>
          )}
        </div>
        {item.notes && (
          <p className="mt-2 text-sm text-muted-foreground line-clamp-2">
            {item.notes}
          </p>
        )}
      </div>
    </div>
  )
}

export function ItineraryView({ tripId, initialDays, members }: ItineraryViewProps) {
  const supabase = createClient()
  const [days, setDays] = useState<ItineraryDayWithItems[]>(initialDays)
  const [dayDialogOpen, setDayDialogOpen] = useState(false)
  const [itemDialogOpen, setItemDialogOpen] = useState(false)
  const [editingDay, setEditingDay] = useState<ItineraryDayWithItems | null>(null)
  const [editingItem, setEditingItem] = useState<ItineraryItem | null>(null)
  const [selectedDayId, setSelectedDayId] = useState<string | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  const handleDragEnd = async (event: DragEndEvent, dayId: string) => {
    const { active, over } = event
    if (!over || active.id === over.id) return

    const dayIndex = days.findIndex((d) => d.id === dayId)
    if (dayIndex === -1) return

    const day = days[dayIndex]
    const items = [...day.itinerary_items]
    const oldIndex = items.findIndex((item) => item.id === active.id)
    const newIndex = items.findIndex((item) => item.id === over.id)

    const newItems = arrayMove(items, oldIndex, newIndex)
    
    // Optimistic update
    const newDays = [...days]
    newDays[dayIndex] = { ...day, itinerary_items: newItems }
    setDays(newDays)

    // Update sort_order in database
    const updates = newItems.map((item, index) => ({
      id: item.id,
      sort_order: index,
    }))

    for (const update of updates) {
      await supabase
        .from('itinerary_items')
        .update({ sort_order: update.sort_order })
        .eq('id', update.id)
    }
  }

  const handleAddDay = () => {
    setEditingDay(null)
    setDayDialogOpen(true)
  }

  const handleEditDay = (day: ItineraryDayWithItems) => {
    setEditingDay(day)
    setDayDialogOpen(true)
  }

  const handleDeleteDay = async (dayId: string) => {
    await supabase.from('itinerary_days').delete().eq('id', dayId)
    setDays(days.filter((d) => d.id !== dayId))
  }

  const handleDaySaved = (day: ItineraryDayWithItems) => {
    if (editingDay) {
      setDays(days.map((d) => (d.id === day.id ? { ...day, itinerary_items: d.itinerary_items } : d)))
    } else {
      setDays([...days, { ...day, itinerary_items: [] }])
    }
    setDayDialogOpen(false)
  }

  const handleAddItem = (dayId: string) => {
    setSelectedDayId(dayId)
    setEditingItem(null)
    setItemDialogOpen(true)
  }

  const handleEditItem = (item: ItineraryItem) => {
    setSelectedDayId(item.day_id)
    setEditingItem(item)
    setItemDialogOpen(true)
  }

  const handleDeleteItem = async (itemId: string, dayId: string) => {
    await supabase.from('itinerary_items').delete().eq('id', itemId)
    setDays(
      days.map((d) =>
        d.id === dayId
          ? { ...d, itinerary_items: d.itinerary_items.filter((i) => i.id !== itemId) }
          : d
      )
    )
  }

  const handleItemSaved = (item: ItineraryItem) => {
    if (editingItem) {
      setDays(
        days.map((d) =>
          d.id === item.day_id
            ? { ...d, itinerary_items: d.itinerary_items.map((i) => (i.id === item.id ? item : i)) }
            : d
        )
      )
    } else {
      setDays(
        days.map((d) =>
          d.id === item.day_id
            ? { ...d, itinerary_items: [...d.itinerary_items, item] }
            : d
        )
      )
    }
    setItemDialogOpen(false)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">行程安排</h2>
        <Button onClick={handleAddDay} className="gap-2">
          <Plus className="h-4 w-4" />
          添加日程
        </Button>
      </div>

      {days.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Calendar className="mb-4 h-12 w-12 text-muted-foreground" />
            <h3 className="mb-2 text-lg font-medium">还没有行程安排</h3>
            <p className="mb-4 text-center text-muted-foreground">
              添加日程来规划您的旅行行程
            </p>
            <Button onClick={handleAddDay} className="gap-2">
              <Plus className="h-4 w-4" />
              添加第一天
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {days.map((day) => (
            <Card key={day.id}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <CardTitle className="text-lg">{day.title}</CardTitle>
                    {day.date && (
                      <Badge variant="outline">
                        {new Date(day.date).toLocaleDateString('zh-CN', {
                          month: 'short',
                          day: 'numeric',
                          weekday: 'short',
                        })}
                      </Badge>
                    )}
                  </div>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => handleEditDay(day)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:text-destructive"
                      onClick={() => handleDeleteDay(day.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragEnd={(event) => handleDragEnd(event, day.id)}
                >
                  <SortableContext
                    items={day.itinerary_items.map((i) => i.id)}
                    strategy={verticalListSortingStrategy}
                  >
                    <div className="space-y-2">
                      {day.itinerary_items.map((item) => (
                        <SortableItem
                          key={item.id}
                          item={item}
                          onEdit={() => handleEditItem(item)}
                          onDelete={() => handleDeleteItem(item.id, day.id)}
                        />
                      ))}
                    </div>
                  </SortableContext>
                </DndContext>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3 w-full gap-2"
                  onClick={() => handleAddItem(day.id)}
                >
                  <Plus className="h-4 w-4" />
                  添加活动
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <DayDialog
        tripId={tripId}
        open={dayDialogOpen}
        onOpenChange={setDayDialogOpen}
        day={editingDay}
        onSave={handleDaySaved}
        sortOrder={days.length}
      />

      <ItemDialog
        open={itemDialogOpen}
        onOpenChange={setItemDialogOpen}
        dayId={selectedDayId || ''}
        item={editingItem}
        onSave={handleItemSaved}
        sortOrder={
          selectedDayId
            ? days.find((d) => d.id === selectedDayId)?.itinerary_items.length || 0
            : 0
        }
      />
    </div>
  )
}
