import { createClient } from '@/lib/supabase/server'
import { ChecklistView } from '@/components/checklist/checklist-view'

interface ChecklistPageProps {
  params: Promise<{ tripId: string }>
}

export default async function ChecklistPage({ params }: ChecklistPageProps) {
  const { tripId } = await params
  const supabase = await createClient()

  const [{ data: items }, { data: members }] = await Promise.all([
    supabase
      .from('checklist_items')
      .select('*')
      .eq('trip_id', tripId)
      .order('created_at'),
    supabase.from('members').select('*').eq('trip_id', tripId),
  ])

  return (
    <ChecklistView
      tripId={tripId}
      initialItems={items || []}
      members={members || []}
    />
  )
}
