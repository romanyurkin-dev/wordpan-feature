import { useState, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import { classifyWordDifficulty, type WordDifficulty } from '@/lib/ai-service'
import type { Database } from '@/lib/database.types'

type Word = Database['public']['Tables']['words']['Row']

export interface UseDifficultyClassifierReturn {
  classifications: WordDifficulty[]
  words: Word[]
  loading: boolean
  error: Error | null
  classifyWords: () => Promise<void>
}

/**
 * Custom hook to fetch random words from Supabase and classify their difficulty using AI
 */
export function useDifficultyClassifier(): UseDifficultyClassifierReturn {
  const [classifications, setClassifications] = useState<WordDifficulty[]>([])
  const [words, setWords] = useState<Word[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  const classifyWords = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      setClassifications([])

      // Fetch random words from Supabase
      const { data: randomWords, error: wordsError } = await supabase
        .from('words')
        .select('*')
        .limit(100)

      if (wordsError) {
        throw new Error(`Failed to fetch words: ${wordsError.message}`)
      }

      if (!randomWords || randomWords.length === 0) {
        throw new Error('No words found in the database')
      }

      // Pick 3 random words from the sample
      const shuffled = [...randomWords].sort(() => 0.5 - Math.random())
      const selectedWords = shuffled.slice(0, Math.min(3, randomWords.length))

      setWords(selectedWords)

      // Classify words using the AI service
      const wordStrings = selectedWords.map(w => w.word)
      const response = await classifyWordDifficulty(wordStrings)

      setClassifications(response.classifications)

    } catch (err) {
      const error = err instanceof Error ? err : new Error('An unknown error occurred')
      setError(error)
      console.error('Error classifying words:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  return {
    classifications,
    words,
    loading,
    error,
    classifyWords,
  }
}
