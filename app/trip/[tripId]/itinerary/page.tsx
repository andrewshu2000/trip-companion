import { createClient } from '@/lib/supabase/server'
import { ItineraryView } from '@/components/itinerary/itinerary-view'

interface ItineraryPageProps {
  params: Promise<{ tripId: string }>
}

export default async function ItineraryPage({ params }: ItineraryPageProps) {
  const { tripId } = await params
  const supabase = await createClient()

  const [{ data: days }, { data: members }] = await Promise.all([
    supabase
      .from('itinerary_days')
      .select('*, itinerary_items(*)')
      .eq('trip_id', tripId)
      .order('sort_order'),
    supabase.from('members').select('*').eq('trip_id', tripId),
  ])

  // Sort items within each day
  const sortedDays = (days || []).map((day) => ({
    ...day,
    itinerary_items: (day.itinerary_items || []).sort(
      (a: { sort_order: number }, b: { sort_order: number }) => a.sort_order - b.sort_order
    ),
  }))

  return (
    <ItineraryView
      tripId={tripId}
      initialDays={sortedDays}
      members={members || []}
    />
  )
}
