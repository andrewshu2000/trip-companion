'use client'

import { useState, useCallback } from 'react'
import type { Member, ChecklistItem } from '@/lib/types'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Plus, CheckSquare, Trash2, User } from 'lucide-react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useRealtime } from '@/hooks/use-realtime'

interface ChecklistViewProps {
  tripId: string
  initialItems: ChecklistItem[]
  members: Member[]
}

export function ChecklistView({ tripId, initialItems, members }: ChecklistViewProps) {
  const supabase = createClient()
  const [items, setItems] = useState<ChecklistItem[]>(initialItems)

  // Realtime subscriptions
  const handleInsert = useCallback((newItem: ChecklistItem) => {
    setItems((prev) => {
      if (prev.some((item) => item.id === newItem.id)) return prev
      return [...prev, newItem]
    })
  }, [])

  const handleUpdate = useCallback((updatedItem: ChecklistItem) => {
    setItems((prev) =>
      prev.map((item) => (item.id === updatedItem.id ? updatedItem : item))
    )
  }, [])

  const handleDelete = useCallback((payload: { id: string }) => {
    setItems((prev) => prev.filter((item) => item.id !== payload.id))
  }, [])

  useRealtime<ChecklistItem>({
    tripId,
    table: 'checklist_items',
    onInsert: handleInsert,
    onUpdate: handleUpdate,
    onDelete: handleDelete,
  })
  const [newItemTitle, setNewItemTitle] = useState('')
  const [isAdding, setIsAdding] = useState(false)
  const [filterMember, setFilterMember] = useState<string | null>(null)
  const [showCompleted, setShowCompleted] = useState(true)

  const completedCount = items.filter((item) => item.completed).length
  const progress = items.length > 0 ? Math.round((completedCount / items.length) * 100) : 0

  const getMember = (memberId: string | null) =>
    members.find((m) => m.id === memberId)

  // Filter items
  const filteredItems = items.filter((item) => {
    if (filterMember && item.assigned_member_id !== filterMember) return false
    if (!showCompleted && item.completed) return false
    return true
  })

  const pendingItems = filteredItems.filter((item) => !item.completed)
  const completedItems = filteredItems.filter((item) => item.completed)

  const handleAddItem = async () => {
    if (!newItemTitle.trim()) return

    setIsAdding(true)
    try {
      const { data, error } = await supabase
        .from('checklist_items')
        .insert({
          trip_id: tripId,
          title: newItemTitle.trim(),
          completed: false,
        })
        .select()
        .single()

      if (error) throw error

      setItems([...items, data])
      setNewItemTitle('')
    } catch (err) {
      console.error('Error adding item:', err)
    } finally {
      setIsAdding(false)
    }
  }

  const handleToggleItem = async (itemId: string, completed: boolean) => {
    // Optimistic update
    setItems(items.map((item) =>
      item.id === itemId ? { ...item, completed } : item
    ))

    try {
      const { error } = await supabase
        .from('checklist_items')
        .update({ completed })
        .eq('id', itemId)

      if (error) throw error
    } catch (err) {
      console.error('Error updating item:', err)
      // Revert on error
      setItems(items.map((item) =>
        item.id === itemId ? { ...item, completed: !completed } : item
      ))
    }
  }

  const handleAssignMember = async (itemId: string, memberId: string | null) => {
    // Optimistic update
    setItems(items.map((item) =>
      item.id === itemId ? { ...item, assigned_member_id: memberId } : item
    ))

    try {
      const { error } = await supabase
        .from('checklist_items')
        .update({ assigned_member_id: memberId })
        .eq('id', itemId)

      if (error) throw error
    } catch (err) {
      console.error('Error assigning member:', err)
    }
  }

  const handleDeleteItem = async (itemId: string) => {
    try {
      const { error } = await supabase
        .from('checklist_items')
        .delete()
        .eq('id', itemId)

      if (error) throw error

      setItems(items.filter((item) => item.id !== itemId))
    } catch (err) {
      console.error('Error deleting item:', err)
    }
  }

  const renderItem = (item: ChecklistItem) => {
    const assignedMember = getMember(item.assigned_member_id)

    return (
      <div
        key={item.id}
        className="group flex items-center gap-3 rounded-lg border bg-card p-3"
      >
        <Checkbox
          checked={item.completed}
          onCheckedChange={(checked) =>
            handleToggleItem(item.id, checked as boolean)
          }
        />
        <span
          className={`flex-1 text-sm ${
            item.completed ? 'text-muted-foreground line-through' : ''
          }`}
        >
          {item.title}
        </span>
        <div className="flex items-center gap-2">
          <Select
            value={item.assigned_member_id || 'unassigned'}
            onValueChange={(value) =>
              handleAssignMember(item.id, value === 'unassigned' ? null : value)
            }
          >
            <SelectTrigger className="h-8 w-8 border-0 p-0 [&>svg]:hidden">
              {assignedMember ? (
                <Avatar className="h-7 w-7">
                  <AvatarFallback
                    style={{ backgroundColor: assignedMember.color }}
                    className="text-[10px] text-white"
                  >
                    {assignedMember.name.slice(0, 2)}
                  </AvatarFallback>
                </Avatar>
              ) : (
                <div className="flex h-7 w-7 items-center justify-center rounded-full border border-dashed">
                  <User className="h-3 w-3 text-muted-foreground" />
                </div>
              )}
            </SelectTrigger>
            <SelectContent align="end">
              <SelectItem value="unassigned">
                <span className="text-muted-foreground">未分配</span>
              </SelectItem>
              {members.map((member) => (
                <SelectItem key={member.id} value={member.id}>
                  <div className="flex items-center gap-2">
                    <Avatar className="h-5 w-5">
                      <AvatarFallback
                        style={{ backgroundColor: member.color }}
                        className="text-[10px] text-white"
                      >
                        {member.name.slice(0, 2)}
                      </AvatarFallback>
                    </Avatar>
                    {member.name}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 opacity-0 group-hover:opacity-100 text-destructive hover:text-destructive"
            onClick={() => handleDeleteItem(item.id)}
          >
            <Trash2 className="h-3 w-3" />
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Progress */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">完成进度</span>
            <span className="text-sm text-muted-foreground">
              {completedCount} / {items.length}
            </span>
          </div>
          <Progress value={progress} className="h-2" />
        </CardContent>
      </Card>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <Badge
          variant={filterMember === null ? 'default' : 'outline'}
          className="cursor-pointer"
          onClick={() => setFilterMember(null)}
        >
          全部
        </Badge>
        {members.map((member) => (
          <Badge
            key={member.id}
            variant={filterMember === member.id ? 'default' : 'outline'}
            className="cursor-pointer"
            style={
              filterMember === member.id
                ? { backgroundColor: member.color }
                : undefined
            }
            onClick={() => setFilterMember(member.id)}
          >
            {member.name}
          </Badge>
        ))}
        <div className="ml-auto">
          <label className="flex items-center gap-2 cursor-pointer text-sm">
            <Checkbox
              checked={showCompleted}
              onCheckedChange={(checked) => setShowCompleted(checked as boolean)}
            />
            显示已完成
          </label>
        </div>
      </div>

      {/* Add Item */}
      <div className="flex gap-2">
        <Input
          placeholder="添加待办事项..."
          value={newItemTitle}
          onChange={(e) => setNewItemTitle(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleAddItem()
          }}
        />
        <Button onClick={handleAddItem} disabled={isAdding || !newItemTitle.trim()}>
          <Plus className="h-4 w-4" />
        </Button>
      </div>

      {/* Item Lists */}
      {items.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <CheckSquare className="mb-4 h-12 w-12 text-muted-foreground" />
            <h3 className="mb-2 text-lg font-medium">还没有待办事项</h3>
            <p className="text-center text-muted-foreground">
              添加待办事项来追踪旅行准备工作
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Pending Items */}
          {pendingItems.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-medium text-muted-foreground">
                待完成 ({pendingItems.length})
              </h3>
              <div className="space-y-2">
                {pendingItems.map(renderItem)}
              </div>
            </div>
          )}

          {/* Completed Items */}
          {showCompleted && completedItems.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-medium text-muted-foreground">
                已完成 ({completedItems.length})
              </h3>
              <div className="space-y-2">
                {completedItems.map(renderItem)}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
