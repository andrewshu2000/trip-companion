import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { TripHeader } from '@/components/trip/trip-header'
import { TripNav } from '@/components/trip/trip-nav'

interface TripLayoutProps {
  children: React.ReactNode
  params: Promise<{ tripId: string }>
}

export default async function TripLayout({ children, params }: TripLayoutProps) {
  const { tripId } = await params
  const supabase = await createClient()

  const { data: trip, error } = await supabase
    .from('trips')
    .select('*')
    .eq('id', tripId)
    .single()

  if (error || !trip) {
    notFound()
  }

  return (
    <div className="min-h-screen bg-background">
      <TripHeader trip={trip} />
      <TripNav tripId={tripId} />
      <main className="container mx-auto px-4 pb-24 pt-4">
        {children}
      </main>
    </div>
  )
}
