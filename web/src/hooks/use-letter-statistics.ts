import { useState, useEffect, useCallback } from 'react'
import { getLetterCountStatistics, type LetterCountStatisticsResponse } from '@/lib/statistics-service'

export interface UseLetterStatisticsReturn {
  statistics: LetterCountStatisticsResponse | null
  loading: boolean
  error: Error | null
  refetch: () => Promise<void>
}

export function useLetterStatistics(days: number = 30, includeGlobal: boolean = false): UseLetterStatisticsReturn {
  const [statistics, setStatistics] = useState<LetterCountStatisticsResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  const fetchStatistics = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await getLetterCountStatistics(days, includeGlobal)
      setStatistics(data)
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Unknown error')
      setError(error)
      console.error('Error fetching statistics:', error)
    } finally {
      setLoading(false)
    }
  }, [days, includeGlobal])

  useEffect(() => {
    fetchStatistics()
  }, [fetchStatistics])

  return {
    statistics,
    loading,
    error,
    refetch: fetchStatistics,
  }
}
