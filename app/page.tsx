'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { MapPin, Users, CalendarDays, Receipt, CheckSquare } from 'lucide-react'

function generateAccessCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return code
}

export default function HomePage() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Debug environment variables
  if (typeof window !== 'undefined') {
    console.log('[v0] NEXT_PUBLIC_SUPABASE_URL:', process.env.NEXT_PUBLIC_SUPABASE_URL ? '✓ Set' : '✗ Missing')
    console.log('[v0] NEXT_PUBLIC_SUPABASE_ANON_KEY:', process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? '✓ Set' : '✗ Missing')
  }

  // Create trip form state
  const [tripName, setTripName] = useState('')
  const [creatorName, setCreatorName] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  // Join trip form state
  const [accessCode, setAccessCode] = useState('')
  const [memberName, setMemberName] = useState('')

  async function handleCreateTrip(e: React.FormEvent) {
    e.preventDefault()
    if (!tripName.trim() || !creatorName.trim()) {
      setError('请填写旅程名称和您的昵称')
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      const supabase = createClient()
      const code = generateAccessCode()
      
      // Create trip
      const { data: trip, error: tripError } = await supabase
        .from('trips')
        .insert({
          name: tripName.trim(),
          access_code: code,
          start_date: startDate || null,
          end_date: endDate || null,
        })
        .select()
        .single()

      if (tripError) throw tripError

      // Add creator as first member
      const { error: memberError } = await supabase
        .from('members')
        .insert({
          trip_id: trip.id,
          name: creatorName.trim(),
          color: '#6366f1',
        })

      if (memberError) throw memberError

      // Store member name in localStorage for later use
      localStorage.setItem(`tabitomo_member_${trip.id}`, creatorName.trim())
      
      router.push(`/trip/${trip.id}`)
    } catch (err) {
      console.error('Error creating trip:', err)
      const errorMsg = err instanceof Error ? err.message : '创建旅程失败，请重试'
      setError(errorMsg)
    } finally {
      setIsLoading(false)
    }
  }

  async function handleJoinTrip(e: React.FormEvent) {
    e.preventDefault()
    if (!accessCode.trim() || !memberName.trim()) {
      setError('请填写访问码和您的昵称')
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      const supabase = createClient()
      // Find trip by access code
      const { data: trip, error: tripError } = await supabase
        .from('trips')
        .select('*')
        .eq('access_code', accessCode.trim().toUpperCase())
        .single()

      if (tripError || !trip) {
        setError('无效的访问码')
        setIsLoading(false)
        return
      }

      // Check if member already exists
      const { data: existingMember } = await supabase
        .from('members')
        .select('*')
        .eq('trip_id', trip.id)
        .eq('name', memberName.trim())
        .single()

      if (!existingMember) {
        // Get member count for color assignment
        const { count } = await supabase
          .from('members')
          .select('*', { count: 'exact', head: true })
          .eq('trip_id', trip.id)

        const colors = ['#6366f1', '#ec4899', '#10b981', '#f59e0b', '#8b5cf6', '#06b6d4', '#ef4444', '#84cc16']
        const colorIndex = (count || 0) % colors.length

        // Add new member
        const { error: memberError } = await supabase
          .from('members')
          .insert({
            trip_id: trip.id,
            name: memberName.trim(),
            color: colors[colorIndex],
          })

        if (memberError) throw memberError
      }

      // Store member name in localStorage
      localStorage.setItem(`tabitomo_member_${trip.id}`, memberName.trim())
      
      router.push(`/trip/${trip.id}`)
    } catch (err) {
      console.error('Error joining trip:', err)
      const errorMsg = err instanceof Error ? err.message : '加入旅程失败，请重试'
      setError(errorMsg)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-background">
      {/* Hero Section */}
      <div className="relative overflow-hidden bg-gradient-to-br from-primary/10 via-accent/5 to-background pb-12 pt-16">
        <div className="container mx-auto px-4">
          <div className="text-center">
            <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl md:text-6xl">
              <span className="text-primary">Tabitomo</span>
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
              轻松规划行程、管理费用、协作待办 - 让每一次旅行都井井有条
            </p>
          </div>

          {/* Features */}
          <div className="mx-auto mt-12 grid max-w-4xl grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="flex flex-col items-center gap-2 rounded-xl bg-card p-4 shadow-sm">
              <CalendarDays className="h-8 w-8 text-primary" />
              <span className="text-sm font-medium">行程规划</span>
            </div>
            <div className="flex flex-col items-center gap-2 rounded-xl bg-card p-4 shadow-sm">
              <Receipt className="h-8 w-8 text-accent" />
              <span className="text-sm font-medium">费用分摊</span>
            </div>
            <div className="flex flex-col items-center gap-2 rounded-xl bg-card p-4 shadow-sm">
              <CheckSquare className="h-8 w-8 text-chart-3" />
              <span className="text-sm font-medium">待办清单</span>
            </div>
            <div className="flex flex-col items-center gap-2 rounded-xl bg-card p-4 shadow-sm">
              <Users className="h-8 w-8 text-chart-4" />
              <span className="text-sm font-medium">实时协作</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Form */}
      <div className="container mx-auto -mt-6 px-4 pb-16">
        <Card className="mx-auto max-w-md shadow-lg">
          <CardHeader className="text-center">
            <CardTitle className="flex items-center justify-center gap-2">
              <MapPin className="h-5 w-5 text-primary" />
              开始您的旅程
            </CardTitle>
            <CardDescription>创建新旅程或使用访问码加入</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="create" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="create">创建旅程</TabsTrigger>
                <TabsTrigger value="join">加入旅程</TabsTrigger>
              </TabsList>

              <TabsContent value="create" className="mt-6">
                <form onSubmit={handleCreateTrip} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="tripName">旅程名称</Label>
                    <Input
                      id="tripName"
                      placeholder="例如：东京五日游"
                      value={tripName}
                      onChange={(e) => setTripName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="creatorName">您的昵称</Label>
                    <Input
                      id="creatorName"
                      placeholder="其他成员将看到此名称"
                      value={creatorName}
                      onChange={(e) => setCreatorName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="startDate">开始日期</Label>
                      <Input
                        id="startDate"
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="endDate">结束日期</Label>
                      <Input
                        id="endDate"
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                      />
                    </div>
                  </div>
                  {error && <p className="text-sm text-destructive">{error}</p>}
                  <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading ? '创建中...' : '创建旅程'}
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="join" className="mt-6">
                <form onSubmit={handleJoinTrip} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="accessCode">访问码</Label>
                    <Input
                      id="accessCode"
                      placeholder="输入6位访问码"
                      value={accessCode}
                      onChange={(e) => setAccessCode(e.target.value.toUpperCase())}
                      maxLength={6}
                      className="font-mono text-lg tracking-widest"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="memberName">您的昵称</Label>
                    <Input
                      id="memberName"
                      placeholder="其他成员将看到此名称"
                      value={memberName}
                      onChange={(e) => setMemberName(e.target.value)}
                      required
                    />
                  </div>
                  {error && <p className="text-sm text-destructive">{error}</p>}
                  <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading ? '加入中...' : '加入旅程'}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
