import { useState } from 'react'
import { useLetterStatistics } from '@/hooks/use-letter-statistics'
import { LetterCountChart } from '@/components/letter-count-chart'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

export default function StatisticsPage() {
  const [days, setDays] = useState(30)
  const [showGlobal, setShowGlobal] = useState(false)
  const { statistics, loading, error } = useLetterStatistics(days, showGlobal)

  return (
    <div className="container mx-auto py-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Letter Count Statistics</h1>
            <p className="text-muted-foreground mt-1">
              Track word selection patterns over time
            </p>
          </div>
          <div className="flex items-center gap-4">
            {/* Global/Personal Toggle */}
            <div className="flex items-center space-x-2">
              <Switch
                id="global-mode"
                checked={showGlobal}
                onCheckedChange={setShowGlobal}
              />
              <Label htmlFor="global-mode">
                {showGlobal ? 'Global' : 'Personal'}
              </Label>
            </div>

            {/* Date Range Selector */}
            <Select value={days.toString()} onValueChange={(val) => setDays(parseInt(val))}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7">Last 7 days</SelectItem>
                <SelectItem value="30">Last 30 days</SelectItem>
                <SelectItem value="90">Last 90 days</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Error State */}
        {error && (
          <Card className="border-destructive">
            <CardContent className="pt-6">
              <p className="text-destructive">{error.message}</p>
            </CardContent>
          </Card>
        )}

        {/* Loading State */}
        {loading && (
          <div className="space-y-6">
            <Skeleton className="h-[400px] w-full" />
            <Skeleton className="h-[200px] w-full" />
          </div>
        )}

        {/* Data Display */}
        {statistics && !loading && (
          <>
            {/* Pie Chart */}
            <LetterCountChart
              data={statistics.total_by_letter_count}
              title="Letter Count Distribution"
              description={`${showGlobal ? 'Global' : 'Your'} word selections for the last ${days} days`}
            />

            {/* Total Summary */}
            <Card>
              <CardHeader>
                <CardTitle>Detailed Statistics</CardTitle>
                <CardDescription>
                  Number of word selections by letter count
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-4">
                  {Object.entries(statistics.total_by_letter_count)
                    .sort(([a], [b]) => parseInt(a) - parseInt(b))
                    .map(([letterCount, count]) => (
                      <div key={letterCount} className="flex flex-col items-center gap-2 min-w-[100px]">
                        <Badge variant="outline" className="text-base px-4 py-2">
                          {letterCount} {letterCount === '1' ? 'letter' : 'letters'}
                        </Badge>
                        <span className="text-3xl font-bold">{count}</span>
                        <span className="text-xs text-muted-foreground">selections</span>
                      </div>
                    ))}
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </div>
  )
}
