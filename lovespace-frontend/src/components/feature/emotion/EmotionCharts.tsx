import { useEffect, useRef } from 'react'
import * as echarts from 'echarts'
import { colors } from '../../../design/tokens'

export type EmotionChartsProps = {
  distribution: Record<string, number>
  trend: { date: string; moodScore: number; dominantMood: string }[]
}

const SERIES_COLORS = [
  colors.brandPrimary,
  colors.accentPeach,
  colors.warning,
  colors.accentSage,
  colors.brandDeep,
  colors.glowPink,
]

/** D4：无设计稿模块，仅做 token 化（ECharts 色值全部来自 design/tokens.ts） */
export function EmotionCharts({ distribution, trend }: EmotionChartsProps) {
  const pieRef = useRef<HTMLDivElement>(null)
  const lineRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!pieRef.current) return
    const chart = echarts.init(pieRef.current)
    chart.setOption({
      color: SERIES_COLORS,
      tooltip: {
        trigger: 'item',
        backgroundColor: colors.surface,
        borderColor: colors.borderSubtle,
        textStyle: { color: colors.textPrimary, fontSize: 12 },
      },
      legend: { bottom: 0, textStyle: { color: colors.textSecondary, fontSize: 11 } },
      series: [
        {
          type: 'pie',
          radius: ['45%', '70%'],
          center: ['50%', '45%'],
          avoidLabelOverlap: true,
          itemStyle: { borderColor: colors.surface, borderWidth: 2 },
          label: { color: colors.textSecondary, fontSize: 11, formatter: '{b}\n{d}%' },
          data: Object.entries(distribution).map(([name, value]) => ({ name, value })),
        },
      ],
    })
    const onResize = () => chart.resize()
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('resize', onResize)
      chart.dispose()
    }
  }, [distribution])

  useEffect(() => {
    if (!lineRef.current) return
    const chart = echarts.init(lineRef.current)
    const dates = trend.map((item) => item.date)
    chart.setOption({
      grid: { left: 40, right: 20, top: 24, bottom: 40 },
      tooltip: {
        trigger: 'axis',
        backgroundColor: colors.surface,
        borderColor: colors.borderSubtle,
        textStyle: { color: colors.textPrimary, fontSize: 12 },
      },
      xAxis: {
        type: 'category',
        data: dates,
        axisLine: { lineStyle: { color: colors.borderSubtle } },
        axisLabel: {
          color: colors.textSecondary,
          fontSize: 11,
          rotate: dates.length > 10 ? 35 : 0,
        },
      },
      yAxis: {
        type: 'value',
        min: 0,
        max: 100,
        axisLabel: { color: colors.textSecondary, fontSize: 11 },
        splitLine: { lineStyle: { color: colors.softPink } },
      },
      series: [
        {
          type: 'line',
          smooth: true,
          data: trend.map((item) => item.moodScore),
          lineStyle: { width: 3, color: colors.brandPrimary },
          itemStyle: { color: colors.brandDeep, borderColor: colors.surface, borderWidth: 2 },
          areaStyle: { color: colors.brandLight, opacity: 0.6 },
        },
      ],
    })
    const onResize = () => chart.resize()
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('resize', onResize)
      chart.dispose()
    }
  }, [trend])

  return (
    <div className="grid grid-cols-2 gap-card">
      <div className="rounded-card border border-subtle bg-surface p-card shadow-card">
        <h3 className="mb-2 text-cardTitle text-ink">情绪分布</h3>
        <div ref={pieRef} className="h-72 w-full" role="img" aria-label="情绪分布饼图" />
      </div>
      <div className="rounded-card border border-subtle bg-surface p-card shadow-card">
        <h3 className="mb-2 text-cardTitle text-ink">心情走势</h3>
        <div ref={lineRef} className="h-72 w-full" role="img" aria-label="心情走势折线图" />
      </div>
    </div>
  )
}

export default EmotionCharts
