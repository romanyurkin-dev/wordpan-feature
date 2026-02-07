import { supabase } from './supabase'

const AI_SERVICE_URL = import.meta.env.VITE_AI_SERVICE_URL || 'http://localhost:8000'

export interface DailyLetterCountStats {
  date: string
  letter_counts: Record<string, number>
}

export interface LetterCountStatisticsResponse {
  daily_stats: DailyLetterCountStats[]
  total_by_letter_count: Record<string, number>
}

export async function getLetterCountStatistics(
  days: number = 30,
  includeGlobal: boolean = false
): Promise<LetterCountStatisticsResponse> {
  const { data: { session } } = await supabase.auth.getSession()

  if (!session) {
    throw new Error('User must be authenticated')
  }

  const params = new URLSearchParams({
    days: days.toString(),
    global: includeGlobal.toString()
  })

  const response = await fetch(
    `${AI_SERVICE_URL}/api/statistics/letter-count?${params}`,
    {
      headers: {
        'Authorization': `Bearer ${session.access_token}`,
      },
    }
  )

  if (!response.ok) {
    throw new Error(`Failed to fetch statistics: ${response.statusText}`)
  }

  return response.json()
}
