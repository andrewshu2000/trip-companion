import { createClient } from '@/lib/supabase/server'
import { TripDashboard } from '@/components/trip/trip-dashboard'

interface TripPageProps {
  params: Promise<{ tripId: string }>
}

export default async function TripPage({ params }: TripPageProps) {
  const { tripId } = await params
  const supabase = await createClient()

  // Fetch all data in parallel
  const [
    { data: trip },
    { data: members },
    { data: itineraryDays },
    { data: expenses },
    { data: checklistItems },
  ] = await Promise.all([
    supabase.from('trips').select('*').eq('id', tripId).single(),
    supabase.from('members').select('*').eq('trip_id', tripId).order('created_at'),
    supabase.from('itinerary_days').select('*, itinerary_items(*)').eq('trip_id', tripId).order('sort_order'),
    supabase.from('expenses').select('*, expense_splits(*)').eq('trip_id', tripId).order('created_at', { ascending: false }),
    supabase.from('checklist_items').select('*').eq('trip_id', tripId).order('created_at'),
  ])

  return (
    <TripDashboard
      trip={trip!}
      members={members || []}
      itineraryDays={itineraryDays || []}
      expenses={expenses || []}
      checklistItems={checklistItems || []}
    />
  )
}
