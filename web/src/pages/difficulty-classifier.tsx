import { useEffect } from 'react'
import { useDifficultyClassifier } from '@/hooks/use-difficulty-classifier'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'

const difficultyColors: Record<string, string> = {
  beginner: 'bg-green-100 text-green-800 border-green-200',
  intermediate: 'bg-amber-100 text-amber-800 border-amber-200',
  advanced: 'bg-red-100 text-red-800 border-red-200',
}

export default function DifficultyClassifierPage() {
  const { classifications, words, loading, error, classifyWords } = useDifficultyClassifier()

  // Classify words on component mount
  useEffect(() => {
    classifyWords()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="container mx-auto py-8">
      <div className="max-w-3xl mx-auto space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Word Difficulty Classifier</CardTitle>
            <CardDescription>
              Classify random words by difficulty level using AI
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Selected Words Section */}
            <div>
              <h3 className="text-sm font-medium mb-3">Selected Words:</h3>
              <div className="flex gap-2 flex-wrap">
                {loading && words.length === 0 ? (
                  <>
                    <Skeleton className="h-6 w-20" />
                    <Skeleton className="h-6 w-20" />
                    <Skeleton className="h-6 w-20" />
                  </>
                ) : (
                  words.map((word) => (
                    <Badge key={word.id} variant="secondary" className="text-base px-3 py-1">
                      {word.word}
                    </Badge>
                  ))
                )}
              </div>
            </div>

            {/* Classifications Section */}
            <div>
              <h3 className="text-sm font-medium mb-3">Classifications:</h3>
              <div className="rounded-lg border bg-muted/50 p-6 min-h-[120px]">
                {loading ? (
                  <div className="space-y-4">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="flex items-start gap-3">
                        <Skeleton className="h-6 w-24 shrink-0" />
                        <Skeleton className="h-4 w-full" />
                      </div>
                    ))}
                  </div>
                ) : error ? (
                  <div className="text-center space-y-2 flex items-center justify-center min-h-[80px]">
                    <div>
                      <p className="text-destructive font-medium">Error classifying words</p>
                      <p className="text-sm text-muted-foreground">{error.message}</p>
                    </div>
                  </div>
                ) : classifications.length > 0 ? (
                  <div className="space-y-4">
                    {classifications.map((item) => (
                      <div key={item.word} className="flex items-start gap-3">
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-medium text-base">{item.word}</span>
                          <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${difficultyColors[item.difficulty] || 'bg-gray-100 text-gray-800 border-gray-200'}`}>
                            {item.difficulty}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground pt-0.5">{item.reason}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center justify-center min-h-[80px]">
                    <p className="text-muted-foreground text-center">
                      Click "Classify Words" to start
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Action Button */}
            <div className="flex justify-center pt-4">
              <Button
                size="lg"
                onClick={classifyWords}
                disabled={loading}
              >
                {loading ? 'Classifying...' : 'Classify Words'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Info Card */}
        <Card className="border-muted">
          <CardContent className="pt-6">
            <div className="text-sm text-muted-foreground space-y-2">
              <p>
                This feature pulls random words from the database and uses AI to classify
                each word as beginner, intermediate, or advanced difficulty.
              </p>
              <p>
                Classifications are based on word frequency, complexity, and typical
                language learning curricula.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
