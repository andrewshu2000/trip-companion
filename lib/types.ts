export interface Trip {
  id: string
  name: string
  access_code: string
  start_date: string | null
  end_date: string | null
  created_at: string
}

export interface Member {
  id: string
  trip_id: string
  name: string
  color: string
  created_at: string
}

export interface ItineraryDay {
  id: string
  trip_id: string
  title: string
  date: string | null
  sort_order: number
  created_at: string
}

export interface ItineraryItem {
  id: string
  day_id: string
  title: string
  start_time: string | null
  end_time: string | null
  location: string | null
  notes: string | null
  estimated_cost: number | null
  sort_order: number
  created_at: string
}

export interface Expense {
  id: string
  trip_id: string
  title: string
  amount: number
  payer_member_id: string | null
  category: string | null
  notes: string | null
  created_at: string
}

export interface ExpenseSplit {
  id: string
  expense_id: string
  member_id: string | null
  amount_owed: number
}

export interface ChecklistItem {
  id: string
  trip_id: string
  title: string
  completed: boolean
  assigned_member_id: string | null
  created_at: string
}

// Extended types with relations
export interface ExpenseWithSplits extends Expense {
  expense_splits: ExpenseSplit[]
  payer?: Member
}

export interface ItineraryDayWithItems extends ItineraryDay {
  itinerary_items: ItineraryItem[]
}

// Settlement calculation types
export interface DebtRecord {
  from: string
  to: string
  amount: number
}

export interface MemberBalance {
  memberId: string
  memberName: string
  paid: number
  owed: number
  balance: number
}

// Member colors for assignment
export const MEMBER_COLORS = [
  '#6366f1', // Indigo
  '#ec4899', // Pink
  '#10b981', // Emerald
  '#f59e0b', // Amber
  '#8b5cf6', // Violet
  '#06b6d4', // Cyan
  '#ef4444', // Red
  '#84cc16', // Lime
]

// Expense categories
export const EXPENSE_CATEGORIES = [
  { value: 'transport', label: '交通' },
  { value: 'accommodation', label: '住宿' },
  { value: 'food', label: '餐饮' },
  { value: 'activity', label: '活动' },
  { value: 'shopping', label: '购物' },
  { value: 'other', label: '其他' },
]
