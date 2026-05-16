'use client'

import { useState } from 'react'
import type { Member } from '@/lib/types'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Plus, X } from 'lucide-react'
import { MEMBER_COLORS } from '@/lib/types'

interface MembersListProps {
  tripId: string
  initialMembers: Member[]
}

export function MembersList({ tripId, initialMembers }: MembersListProps) {
  const supabase = createClient()
  const [members, setMembers] = useState<Member[]>(initialMembers)
  const [isAdding, setIsAdding] = useState(false)
  const [newMemberName, setNewMemberName] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const handleAddMember = async () => {
    if (!newMemberName.trim()) return
    
    setIsLoading(true)
    try {
      const colorIndex = members.length % MEMBER_COLORS.length
      const { data, error } = await supabase
        .from('members')
        .insert({
          trip_id: tripId,
          name: newMemberName.trim(),
          color: MEMBER_COLORS[colorIndex],
        })
        .select()
        .single()

      if (error) throw error

      setMembers([...members, data])
      setNewMemberName('')
      setIsAdding(false)
    } catch (err) {
      console.error('Error adding member:', err)
    } finally {
      setIsLoading(false)
    }
  }

  const handleRemoveMember = async (memberId: string) => {
    try {
      const { error } = await supabase
        .from('members')
        .delete()
        .eq('id', memberId)

      if (error) throw error

      setMembers(members.filter((m) => m.id !== memberId))
    } catch (err) {
      console.error('Error removing member:', err)
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      {members.map((member) => (
        <div
          key={member.id}
          className="group flex items-center gap-2 rounded-full bg-muted py-1 pl-1 pr-3"
        >
          <Avatar className="h-7 w-7">
            <AvatarFallback
              style={{ backgroundColor: member.color }}
              className="text-xs font-medium text-white"
            >
              {member.name.slice(0, 2)}
            </AvatarFallback>
          </Avatar>
          <span className="text-sm font-medium">{member.name}</span>
          {members.length > 1 && (
            <button
              onClick={() => handleRemoveMember(member.id)}
              className="hidden h-4 w-4 items-center justify-center rounded-full bg-destructive/10 text-destructive hover:bg-destructive/20 group-hover:flex"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
      ))}
      
      {isAdding ? (
        <div className="flex items-center gap-2">
          <Input
            value={newMemberName}
            onChange={(e) => setNewMemberName(e.target.value)}
            placeholder="输入昵称"
            className="h-8 w-28 text-sm"
            autoFocus
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleAddMember()
              if (e.key === 'Escape') {
                setIsAdding(false)
                setNewMemberName('')
              }
            }}
          />
          <Button
            size="sm"
            onClick={handleAddMember}
            disabled={isLoading || !newMemberName.trim()}
            className="h-8"
          >
            添加
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setIsAdding(false)
              setNewMemberName('')
            }}
            className="h-8"
          >
            取消
          </Button>
        </div>
      ) : (
        <Button
          variant="outline"
          size="sm"
          onClick={() => setIsAdding(true)}
          className="h-8 gap-1 rounded-full"
        >
          <Plus className="h-4 w-4" />
          添加成员
        </Button>
      )}
    </div>
  )
}
