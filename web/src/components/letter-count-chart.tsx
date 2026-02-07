import { Pie, PieChart, Cell, Legend, ResponsiveContainer } from 'recharts'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart'

interface LetterCountChartProps {
  data: Record<string, number>
  title?: string
  description?: string
}

export function LetterCountChart({ data, title, description }: LetterCountChartProps) {
  // Transform data for pie chart
  const chartData = Object.entries(data)
    .sort(([a], [b]) => parseInt(a) - parseInt(b))
    .map(([letterCount, count]) => ({
      name: `${letterCount} ${letterCount === '1' ? 'letter' : 'letters'}`,
      value: count,
      letterCount: parseInt(letterCount),
    }))

  // Define colors for pie chart segments
  const colors = [
    '#3b82f6', // Blue
    '#10b981', // Green
    '#f59e0b', // Amber
    '#ef4444', // Red
    '#8b5cf6', // Purple
    '#ec4899', // Pink
    '#06b6d4', // Cyan
    '#f97316', // Orange
  ]

  // Generate chart config
  const chartConfig: ChartConfig = chartData.reduce((acc, item, index) => ({
    ...acc,
    [item.letterCount]: {
      label: item.name,
      color: colors[index % colors.length],
    }
  }), {})

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title || 'Letter Count Distribution'}</CardTitle>
        <CardDescription>
          {description || 'Distribution of word selections by letter count'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-[400px] w-full">
          <PieChart>
            <ChartTooltip
              content={<ChartTooltipContent hideLabel />}
            />
            <Pie
              data={chartData}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              outerRadius={120}
              label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
            >
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
              ))}
            </Pie>
            <Legend />
          </PieChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
