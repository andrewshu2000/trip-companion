'use client'

import { useState } from 'react'
import type { Member, ExpenseWithSplits } from '@/lib/types'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Plus, Receipt, Trash2, Pencil, ArrowRight } from 'lucide-react'
import { formatCurrency, calculateMemberBalances, simplifyDebts } from '@/lib/utils/settlement'
import { EXPENSE_CATEGORIES } from '@/lib/types'
import { ExpenseDialog } from './expense-dialog'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'

interface ExpensesViewProps {
  tripId: string
  initialExpenses: ExpenseWithSplits[]
  members: Member[]
}

export function ExpensesView({ tripId, initialExpenses, members }: ExpensesViewProps) {
  const supabase = createClient()
  const [expenses, setExpenses] = useState<ExpenseWithSplits[]>(initialExpenses)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingExpense, setEditingExpense] = useState<ExpenseWithSplits | null>(null)
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)

  // Calculate stats
  const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.amount), 0)
  const balances = calculateMemberBalances(members, expenses)
  const settlements = simplifyDebts(balances)

  // Filter expenses by category
  const filteredExpenses = selectedCategory
    ? expenses.filter((e) => e.category === selectedCategory)
    : expenses

  const getMember = (memberId: string | null) =>
    members.find((m) => m.id === memberId)

  const getCategoryLabel = (category: string | null) =>
    EXPENSE_CATEGORIES.find((c) => c.value === category)?.label || '其他'

  const handleAddExpense = () => {
    setEditingExpense(null)
    setDialogOpen(true)
  }

  const handleEditExpense = (expense: ExpenseWithSplits) => {
    setEditingExpense(expense)
    setDialogOpen(true)
  }

  const handleDeleteExpense = async (expenseId: string) => {
    await supabase.from('expenses').delete().eq('id', expenseId)
    setExpenses(expenses.filter((e) => e.id !== expenseId))
  }

  const handleExpenseSaved = (expense: ExpenseWithSplits) => {
    if (editingExpense) {
      setExpenses(expenses.map((e) => (e.id === expense.id ? expense : e)))
    } else {
      setExpenses([expense, ...expenses])
    }
    setDialogOpen(false)
  }

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardContent className="flex flex-col items-center justify-center p-4">
            <span className="text-2xl font-bold text-primary">
              {formatCurrency(totalExpenses)}
            </span>
            <span className="text-xs text-muted-foreground">总费用</span>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col items-center justify-center p-4">
            <span className="text-2xl font-bold">{expenses.length}</span>
            <span className="text-xs text-muted-foreground">笔支出</span>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="expenses">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="expenses">费用明细</TabsTrigger>
          <TabsTrigger value="settlements">结算方案</TabsTrigger>
        </TabsList>

        <TabsContent value="expenses" className="mt-4 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex flex-wrap gap-2">
              <Badge
                variant={selectedCategory === null ? 'default' : 'outline'}
                className="cursor-pointer"
                onClick={() => setSelectedCategory(null)}
              >
                全部
              </Badge>
              {EXPENSE_CATEGORIES.map((cat) => (
                <Badge
                  key={cat.value}
                  variant={selectedCategory === cat.value ? 'default' : 'outline'}
                  className="cursor-pointer"
                  onClick={() => setSelectedCategory(cat.value)}
                >
                  {cat.label}
                </Badge>
              ))}
            </div>
            <Button onClick={handleAddExpense} size="sm" className="gap-2 shrink-0">
              <Plus className="h-4 w-4" />
              添加
            </Button>
          </div>

          {filteredExpenses.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Receipt className="mb-4 h-12 w-12 text-muted-foreground" />
                <h3 className="mb-2 text-lg font-medium">还没有费用记录</h3>
                <p className="mb-4 text-center text-muted-foreground">
                  添加费用来追踪旅行支出
                </p>
                <Button onClick={handleAddExpense} className="gap-2">
                  <Plus className="h-4 w-4" />
                  添加第一笔费用
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {filteredExpenses.map((expense) => {
                const payer = getMember(expense.payer_member_id)
                return (
                  <Card key={expense.id}>
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <h4 className="font-medium truncate">{expense.title}</h4>
                            <Badge variant="secondary" className="text-xs shrink-0">
                              {getCategoryLabel(expense.category)}
                            </Badge>
                          </div>
                          <div className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
                            {payer && (
                              <span className="flex items-center gap-1">
                                <Avatar className="h-5 w-5">
                                  <AvatarFallback
                                    style={{ backgroundColor: payer.color }}
                                    className="text-[10px] text-white"
                                  >
                                    {payer.name.slice(0, 2)}
                                  </AvatarFallback>
                                </Avatar>
                                {payer.name} 支付
                              </span>
                            )}
                          </div>
                          {expense.notes && (
                            <p className="mt-1 text-sm text-muted-foreground line-clamp-1">
                              {expense.notes}
                            </p>
                          )}
                          <div className="mt-2 flex flex-wrap gap-1">
                            {expense.expense_splits.map((split) => {
                              const member = getMember(split.member_id)
                              if (!member) return null
                              return (
                                <Badge
                                  key={split.id}
                                  variant="outline"
                                  className="text-xs"
                                  style={{ borderColor: member.color }}
                                >
                                  {member.name}: {formatCurrency(Number(split.amount_owed))}
                                </Badge>
                              )
                            })}
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-2 ml-4">
                          <span className="text-lg font-semibold text-primary">
                            {formatCurrency(Number(expense.amount))}
                          </span>
                          <div className="flex gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              onClick={() => handleEditExpense(expense)}
                            >
                              <Pencil className="h-3 w-3" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-destructive hover:text-destructive"
                              onClick={() => handleDeleteExpense(expense.id)}
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="settlements" className="mt-4 space-y-4">
          {/* Member Balances */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">个人收支</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {balances.map((balance) => {
                const member = getMember(balance.memberId)
                if (!member) return null
                return (
                  <div
                    key={balance.memberId}
                    className="flex items-center justify-between rounded-lg bg-muted/50 p-3"
                  >
                    <div className="flex items-center gap-2">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback
                          style={{ backgroundColor: member.color }}
                          className="text-xs text-white"
                        >
                          {member.name.slice(0, 2)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <span className="font-medium">{member.name}</span>
                        <div className="text-xs text-muted-foreground">
                          支付 {formatCurrency(balance.paid)} / 应付 {formatCurrency(balance.owed)}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`font-semibold ${
                        balance.balance > 0
                          ? 'text-green-600'
                          : balance.balance < 0
                          ? 'text-destructive'
                          : 'text-muted-foreground'
                      }`}
                    >
                      {balance.balance > 0 ? '+' : ''}
                      {formatCurrency(balance.balance)}
                    </span>
                  </div>
                )
              })}
            </CardContent>
          </Card>

          {/* Settlement Plan */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">结算方案</CardTitle>
            </CardHeader>
            <CardContent>
              {settlements.length > 0 ? (
                <div className="space-y-3">
                  {settlements.map((settlement, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between rounded-lg border p-3"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{settlement.from}</span>
                        <ArrowRight className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium">{settlement.to}</span>
                      </div>
                      <span className="font-semibold text-primary">
                        {formatCurrency(settlement.amount)}
                      </span>
                    </div>
                  ))}
                  <p className="text-center text-sm text-muted-foreground">
                    共需 {settlements.length} 笔转账即可结清所有费用
                  </p>
                </div>
              ) : expenses.length > 0 ? (
                <p className="py-4 text-center text-muted-foreground">
                  所有费用已结清，无需转账
                </p>
              ) : (
                <p className="py-4 text-center text-muted-foreground">
                  还没有费用记录
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <ExpenseDialog
        tripId={tripId}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        expense={editingExpense}
        members={members}
        onSave={handleExpenseSaved}
      />
    </div>
  )
}
