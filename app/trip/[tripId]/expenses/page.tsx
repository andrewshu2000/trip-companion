import { createClient } from '@/lib/supabase/server'
import { ExpensesView } from '@/components/expenses/expenses-view'

interface ExpensesPageProps {
  params: Promise<{ tripId: string }>
}

export default async function ExpensesPage({ params }: ExpensesPageProps) {
  const { tripId } = await params
  const supabase = await createClient()

  const [{ data: expenses }, { data: members }] = await Promise.all([
    supabase
      .from('expenses')
      .select('*, expense_splits(*)')
      .eq('trip_id', tripId)
      .order('created_at', { ascending: false }),
    supabase.from('members').select('*').eq('trip_id', tripId),
  ])

  return (
    <ExpensesView
      tripId={tripId}
      initialExpenses={expenses || []}
      members={members || []}
    />
  )
}
