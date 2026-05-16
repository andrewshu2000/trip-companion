'use client'

import type { Trip, Member, ItineraryDayWithItems, ExpenseWithSplits, ChecklistItem } from '@/lib/types'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import Link from 'next/link'
import { 
  CalendarDays, 
  Receipt, 
  CheckSquare, 
  Users, 
  MapPin,
  ArrowRight,
  Clock
} from 'lucide-react'
import { formatCurrency, calculateMemberBalances, simplifyDebts } from '@/lib/utils/settlement'
import { MembersList } from './members-list'

interface TripDashboardProps {
  trip: Trip
  members: Member[]
  itineraryDays: ItineraryDayWithItems[]
  expenses: ExpenseWithSplits[]
  checklistItems: ChecklistItem[]
}

export function TripDashboard({
  trip,
  members,
  itineraryDays,
  expenses,
  checklistItems,
}: TripDashboardProps) {
  // Calculate stats
  const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.amount), 0)
  const totalActivities = itineraryDays.reduce(
    (sum, day) => sum + (day.itinerary_items?.length || 0),
    0
  )
  const completedChecklist = checklistItems.filter((item) => item.completed).length
  const checklistProgress = checklistItems.length > 0
    ? Math.round((completedChecklist / checklistItems.length) * 100)
    : 0

  // Calculate settlements
  const balances = calculateMemberBalances(members, expenses)
  const settlements = simplifyDebts(balances)

  // Get upcoming activities
  const today = new Date().toISOString().split('T')[0]
  const upcomingDays = itineraryDays
    .filter((day) => day.date && day.date >= today)
    .slice(0, 2)

  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Card>
          <CardContent className="flex flex-col items-center justify-center p-4">
            <Users className="mb-2 h-6 w-6 text-primary" />
            <span className="text-2xl font-bold">{members.length}</span>
            <span className="text-xs text-muted-foreground">成员</span>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col items-center justify-center p-4">
            <CalendarDays className="mb-2 h-6 w-6 text-accent" />
            <span className="text-2xl font-bold">{totalActivities}</span>
            <span className="text-xs text-muted-foreground">活动</span>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col items-center justify-center p-4">
            <Receipt className="mb-2 h-6 w-6 text-chart-3" />
            <span className="text-2xl font-bold">{formatCurrency(totalExpenses)}</span>
            <span className="text-xs text-muted-foreground">总费用</span>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col items-center justify-center p-4">
            <CheckSquare className="mb-2 h-6 w-6 text-chart-4" />
            <span className="text-2xl font-bold">{completedChecklist}/{checklistItems.length}</span>
            <span className="text-xs text-muted-foreground">已完成</span>
          </CardContent>
        </Card>
      </div>

      {/* Members Section */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Users className="h-5 w-5 text-primary" />
            成员
          </CardTitle>
        </CardHeader>
        <CardContent>
          <MembersList tripId={trip.id} initialMembers={members} />
        </CardContent>
      </Card>

      {/* Upcoming Itinerary */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <CalendarDays className="h-5 w-5 text-accent" />
            近期行程
          </CardTitle>
          <Link href={`/trip/${trip.id}/itinerary`}>
            <Button variant="ghost" size="sm" className="gap-1 text-xs">
              查看全部 <ArrowRight className="h-3 w-3" />
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          {upcomingDays.length > 0 ? (
            <div className="space-y-3">
              {upcomingDays.map((day) => (
                <div key={day.id} className="rounded-lg border p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="font-medium">{day.title}</span>
                    {day.date && (
                      <Badge variant="secondary" className="text-xs">
                        {new Date(day.date).toLocaleDateString('zh-CN', {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </Badge>
                    )}
                  </div>
                  {day.itinerary_items && day.itinerary_items.length > 0 ? (
                    <div className="space-y-1">
                      {day.itinerary_items.slice(0, 3).map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center gap-2 text-sm text-muted-foreground"
                        >
                          {item.start_time && (
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {item.start_time.slice(0, 5)}
                            </span>
                          )}
                          {item.location && (
                            <span className="flex items-center gap-1">
                              <MapPin className="h-3 w-3" />
                              {item.location}
                            </span>
                          )}
                          <span className="truncate">{item.title}</span>
                        </div>
                      ))}
                      {day.itinerary_items.length > 3 && (
                        <span className="text-xs text-muted-foreground">
                          +{day.itinerary_items.length - 3} 个活动
                        </span>
                      )}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">暂无活动</p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center">
              <p className="mb-4 text-muted-foreground">还没有行程安排</p>
              <Link href={`/trip/${trip.id}/itinerary`}>
                <Button variant="outline" size="sm">
                  开始规划
                </Button>
              </Link>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Expense Summary */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Receipt className="h-5 w-5 text-chart-3" />
            费用结算
          </CardTitle>
          <Link href={`/trip/${trip.id}/expenses`}>
            <Button variant="ghost" size="sm" className="gap-1 text-xs">
              查看详情 <ArrowRight className="h-3 w-3" />
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          {settlements.length > 0 ? (
            <div className="space-y-2">
              {settlements.slice(0, 3).map((settlement, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between rounded-lg bg-muted/50 p-3"
                >
                  <span className="text-sm">
                    <span className="font-medium">{settlement.from}</span>
                    <span className="mx-2 text-muted-foreground">需支付给</span>
                    <span className="font-medium">{settlement.to}</span>
                  </span>
                  <span className="font-semibold text-primary">
                    {formatCurrency(settlement.amount)}
                  </span>
                </div>
              ))}
              {settlements.length > 3 && (
                <p className="text-center text-xs text-muted-foreground">
                  还有 {settlements.length - 3} 笔待结算
                </p>
              )}
            </div>
          ) : expenses.length > 0 ? (
            <p className="py-4 text-center text-muted-foreground">
              所有费用已结清
            </p>
          ) : (
            <div className="py-8 text-center">
              <p className="mb-4 text-muted-foreground">还没有费用记录</p>
              <Link href={`/trip/${trip.id}/expenses`}>
                <Button variant="outline" size="sm">
                  添加费用
                </Button>
              </Link>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Checklist Progress */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <CheckSquare className="h-5 w-5 text-chart-4" />
            待办清单
          </CardTitle>
          <Link href={`/trip/${trip.id}/checklist`}>
            <Button variant="ghost" size="sm" className="gap-1 text-xs">
              查看全部 <ArrowRight className="h-3 w-3" />
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          {checklistItems.length > 0 ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span>进度</span>
                <span className="text-muted-foreground">
                  {completedChecklist} / {checklistItems.length} 已完成
                </span>
              </div>
              <Progress value={checklistProgress} className="h-2" />
              <div className="space-y-1">
                {checklistItems
                  .filter((item) => !item.completed)
                  .slice(0, 3)
                  .map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-2 text-sm text-muted-foreground"
                    >
                      <div className="h-1.5 w-1.5 rounded-full bg-chart-4" />
                      <span className="truncate">{item.title}</span>
                    </div>
                  ))}
              </div>
            </div>
          ) : (
            <div className="py-8 text-center">
              <p className="mb-4 text-muted-foreground">还没有待办事项</p>
              <Link href={`/trip/${trip.id}/checklist`}>
                <Button variant="outline" size="sm">
                  添加待办
                </Button>
              </Link>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
