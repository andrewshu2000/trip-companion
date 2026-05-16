'use client'

import { useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { RealtimeChannel, RealtimePostgresChangesPayload } from '@supabase/supabase-js'

type TableName = 'members' | 'itinerary_days' | 'itinerary_items' | 'expenses' | 'expense_splits' | 'checklist_items'

interface UseRealtimeOptions<T> {
  tripId: string
  table: TableName
  onInsert?: (payload: T) => void
  onUpdate?: (payload: T) => void
  onDelete?: (payload: { id: string }) => void
  filterColumn?: string
}

export function useRealtime<T extends { id: string }>({
  tripId,
  table,
  onInsert,
  onUpdate,
  onDelete,
  filterColumn = 'trip_id',
}: UseRealtimeOptions<T>) {
  useEffect(() => {
    const supabase = createClient()
    let channel: RealtimeChannel

    const setupSubscription = () => {
      channel = supabase
        .channel(`${table}-${tripId}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table,
            filter: `${filterColumn}=eq.${tripId}`,
          },
          (payload: RealtimePostgresChangesPayload<T>) => {
            if (payload.new && onInsert) {
              onInsert(payload.new as T)
            }
          }
        )
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table,
            filter: `${filterColumn}=eq.${tripId}`,
          },
          (payload: RealtimePostgresChangesPayload<T>) => {
            if (payload.new && onUpdate) {
              onUpdate(payload.new as T)
            }
          }
        )
        .on(
          'postgres_changes',
          {
            event: 'DELETE',
            schema: 'public',
            table,
            filter: `${filterColumn}=eq.${tripId}`,
          },
          (payload: RealtimePostgresChangesPayload<T>) => {
            if (payload.old && onDelete) {
              onDelete({ id: (payload.old as T).id })
            }
          }
        )
        .subscribe()
    }

    setupSubscription()

    return () => {
      if (channel) {
        supabase.removeChannel(channel)
      }
    }
  }, [tripId, table, filterColumn, onInsert, onUpdate, onDelete])
}

// Hook for nested tables (like itinerary_items that belong to a day)
interface UseNestedRealtimeOptions<T> {
  parentIds: string[]
  table: TableName
  filterColumn: string
  onInsert?: (payload: T) => void
  onUpdate?: (payload: T) => void
  onDelete?: (payload: { id: string }) => void
}

export function useNestedRealtime<T extends { id: string }>({
  parentIds,
  table,
  filterColumn,
  onInsert,
  onUpdate,
  onDelete,
}: UseNestedRealtimeOptions<T>) {
  useEffect(() => {
    if (parentIds.length === 0) return

    const supabase = createClient()
    const channels: RealtimeChannel[] = []

    parentIds.forEach((parentId) => {
      const channel = supabase
        .channel(`${table}-${parentId}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table,
            filter: `${filterColumn}=eq.${parentId}`,
          },
          (payload: RealtimePostgresChangesPayload<T>) => {
            if (payload.eventType === 'INSERT' && payload.new && onInsert) {
              onInsert(payload.new as T)
            } else if (payload.eventType === 'UPDATE' && payload.new && onUpdate) {
              onUpdate(payload.new as T)
            } else if (payload.eventType === 'DELETE' && payload.old && onDelete) {
              onDelete({ id: (payload.old as T).id })
            }
          }
        )
        .subscribe()

      channels.push(channel)
    })

    return () => {
      channels.forEach((channel) => {
        supabase.removeChannel(channel)
      })
    }
  }, [parentIds.join(','), table, filterColumn, onInsert, onUpdate, onDelete])
}
