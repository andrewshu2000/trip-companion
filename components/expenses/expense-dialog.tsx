'use client'

import { useState, useEffect } from 'react'
import type { Member, ExpenseWithSplits, ExpenseSplit } from '@/lib/types'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { EXPENSE_CATEGORIES } from '@/lib/types'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'

interface ExpenseDialogProps {
  tripId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  expense: ExpenseWithSplits | null
  members: Member[]
  onSave: (expense: ExpenseWithSplits) => void
}

export function ExpenseDialog({
  tripId,
  open,
  onOpenChange,
  expense,
  members,
  onSave,
}: ExpenseDialogProps) {
  const supabase = createClient()
  const [isLoading, setIsLoading] = useState(false)
  const [title, setTitle] = useState('')
  const [amount, setAmount] = useState('')
  const [payerId, setPayerId] = useState<string>('')
  const [category, setCategory] = useState<string>('')
  const [notes, setNotes] = useState('')
  const [splitType, setSplitType] = useState<'equal' | 'custom'>('equal')
  const [selectedMembers, setSelectedMembers] = useState<Set<string>>(new Set())
  const [customSplits, setCustomSplits] = useState<Record<string, string>>({})

  // Reset form when dialog opens
  useEffect(() => {
    if (open) {
      if (expense) {
        setTitle(expense.title)
        setAmount(expense.amount.toString())
        setPayerId(expense.payer_member_id || '')
        setCategory(expense.category || '')
        setNotes(expense.notes || '')
        
        // Check if all splits are equal
        const splits = expense.expense_splits || []
        const uniqueAmounts = new Set(splits.map((s) => Number(s.amount_owed).toFixed(2)))
        const isEqual = uniqueAmounts.size <= 1
        
        setSplitType(isEqual ? 'equal' : 'custom')
        setSelectedMembers(new Set(splits.map((s) => s.member_id!).filter(Boolean)))
        
        const customMap: Record<string, string> = {}
        splits.forEach((s) => {
          if (s.member_id) {
            customMap[s.member_id] = s.amount_owed.toString()
          }
        })
        setCustomSplits(customMap)
      } else {
        setTitle('')
        setAmount('')
        setPayerId(members[0]?.id || '')
        setCategory('')
        setNotes('')
        setSplitType('equal')
        setSelectedMembers(new Set(members.map((m) => m.id)))
        setCustomSplits({})
      }
    }
  }, [open, expense, members])

  const handleMemberToggle = (memberId: string) => {
    const newSelected = new Set(selectedMembers)
    if (newSelected.has(memberId)) {
      newSelected.delete(memberId)
    } else {
      newSelected.add(memberId)
    }
    setSelectedMembers(newSelected)
  }

  const calculateEqualSplit = () => {
    if (!amount || selectedMembers.size === 0) return 0
    return parseFloat(amount) / selectedMembers.size
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !amount || !payerId || selectedMembers.size === 0) return

    setIsLoading(true)
    try {
      // Calculate splits
      const splits: Omit<ExpenseSplit, 'id'>[] = []
      const amountNum = parseFloat(amount)

      if (splitType === 'equal') {
        const splitAmount = amountNum / selectedMembers.size
        selectedMembers.forEach((memberId) => {
          splits.push({
            expense_id: '', // Will be set after expense creation
            member_id: memberId,
            amount_owed: Math.round(splitAmount * 100) / 100,
          })
        })
      } else {
        selectedMembers.forEach((memberId) => {
          const customAmount = parseFloat(customSplits[memberId] || '0')
          if (customAmount > 0) {
            splits.push({
              expense_id: '',
              member_id: memberId,
              amount_owed: customAmount,
            })
          }
        })
      }

      if (expense) {
        // Update existing expense
        const { data: updatedExpense, error: expenseError } = await supabase
          .from('expenses')
          .update({
            title: title.trim(),
            amount: amountNum,
            payer_member_id: payerId,
            category: category || null,
            notes: notes.trim() || null,
          })
          .eq('id', expense.id)
          .select()
          .single()

        if (expenseError) throw expenseError

        // Delete existing splits and create new ones
        await supabase.from('expense_splits').delete().eq('expense_id', expense.id)

        const { data: newSplits, error: splitsError } = await supabase
          .from('expense_splits')
          .insert(splits.map((s) => ({ ...s, expense_id: expense.id })))
          .select()

        if (splitsError) throw splitsError

        onSave({
          ...updatedExpense,
          expense_splits: newSplits || [],
        } as ExpenseWithSplits)
      } else {
        // Create new expense
        const { data: newExpense, error: expenseError } = await supabase
          .from('expenses')
          .insert({
            trip_id: tripId,
            title: title.trim(),
            amount: amountNum,
            payer_member_id: payerId,
            category: category || null,
            notes: notes.trim() || null,
          })
          .select()
          .single()

        if (expenseError) throw expenseError

        // Create splits
        const { data: newSplits, error: splitsError } = await supabase
          .from('expense_splits')
          .insert(splits.map((s) => ({ ...s, expense_id: newExpense.id })))
          .select()

        if (splitsError) throw splitsError

        onSave({
          ...newExpense,
          expense_splits: newSplits || [],
        } as ExpenseWithSplits)
      }
    } catch (err) {
      console.error('Error saving expense:', err)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{expense ? '编辑费用' : '添加费用'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="expense-title">费用名称</Label>
            <Input
              id="expense-title"
              placeholder="例如：午餐"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="amount">金额</Label>
              <Input
                id="amount"
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="category">分类</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger>
                  <SelectValue placeholder="选择分类" />
                </SelectTrigger>
                <SelectContent>
                  {EXPENSE_CATEGORIES.map((cat) => (
                    <SelectItem key={cat.value} value={cat.value}>
                      {cat.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>付款人</Label>
            <Select value={payerId} onValueChange={setPayerId}>
              <SelectTrigger>
                <SelectValue placeholder="选择付款人" />
              </SelectTrigger>
              <SelectContent>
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
          </div>

          <div className="space-y-2">
            <Label>分摊方式</Label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="splitType"
                  checked={splitType === 'equal'}
                  onChange={() => setSplitType('equal')}
                  className="h-4 w-4"
                />
                <span className="text-sm">均摊</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="splitType"
                  checked={splitType === 'custom'}
                  onChange={() => setSplitType('custom')}
                  className="h-4 w-4"
                />
                <span className="text-sm">自定义</span>
              </label>
            </div>
          </div>

          <div className="space-y-2">
            <Label>参与人员</Label>
            <div className="space-y-2 rounded-lg border p-3">
              {members.map((member) => {
                const isSelected = selectedMembers.has(member.id)
                const equalAmount = calculateEqualSplit()
                
                return (
                  <div key={member.id} className="flex items-center gap-3">
                    <Checkbox
                      id={`member-${member.id}`}
                      checked={isSelected}
                      onCheckedChange={() => handleMemberToggle(member.id)}
                    />
                    <label
                      htmlFor={`member-${member.id}`}
                      className="flex flex-1 items-center gap-2 cursor-pointer"
                    >
                      <Avatar className="h-6 w-6">
                        <AvatarFallback
                          style={{ backgroundColor: member.color }}
                          className="text-[10px] text-white"
                        >
                          {member.name.slice(0, 2)}
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-sm">{member.name}</span>
                    </label>
                    {isSelected && (
                      splitType === 'equal' ? (
                        <span className="text-sm text-muted-foreground">
                          ¥{equalAmount.toFixed(2)}
                        </span>
                      ) : (
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          placeholder="0.00"
                          value={customSplits[member.id] || ''}
                          onChange={(e) =>
                            setCustomSplits({
                              ...customSplits,
                              [member.id]: e.target.value,
                            })
                          }
                          className="h-8 w-24 text-sm"
                        />
                      )
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">备注</Label>
            <Textarea
              id="notes"
              placeholder="添加备注..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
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
            <Button
              type="submit"
              disabled={isLoading || !title.trim() || !amount || !payerId || selectedMembers.size === 0}
            >
              {isLoading ? '保存中...' : '保存'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
