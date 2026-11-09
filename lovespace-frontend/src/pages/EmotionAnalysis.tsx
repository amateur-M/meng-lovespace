import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import dayjs from 'dayjs'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Tag } from '../components/ui/Tag'
import { Progress } from '../components/ui/Progress'
import { DatePicker } from '../components/ui/DatePicker'
import { Spinner } from '../components/ui/Spinner'
import { EmptyState } from '../components/ui/EmptyState'
import { Icon } from '../components/common/Icon'
import { EmotionCharts } from '../components/feature/emotion/EmotionCharts'
import { useCoupleInfo } from '../hooks/useCouple'
import { getEmotionReport } from '../services/emotion'
import type { EmotionAnalysisReport, OverallMood } from '../services/emotion'
import { unwrap } from '../lib/api'
import { formatDate } from '../lib/format'
import { toInputDateValue } from '../lib/date'

const MOOD_META: Record<OverallMood, { label: string; tone: 'success' | 'neutral' | 'error' }> = {
  positive: { label: '积极向好', tone: 'success' },
  neutral: { label: '整体平稳', tone: 'neutral' },
  negative: { label: '需要关怀', tone: 'error' },
}

/** D4：无设计稿页面，按同一 token 重绘，只验功能（ECharts 色值已 token 化） */
export default function EmotionAnalysis() {
  const { data: couple, isPending } = useCoupleInfo()
  const coupleId = couple?.bindingId ?? null

  const [startDate, setStartDate] = useState(toInputDateValue(dayjs().subtract(29, 'day')))
  const [endDate, setEndDate] = useState(toInputDateValue(dayjs()))
  const [submitted, setSubmitted] = useState<{ start: string; end: string } | null>(null)

  const reportQuery = useQuery({
    queryKey: ['emotion', coupleId, submitted?.start, submitted?.end],
    queryFn: async () =>
      unwrap(
        await getEmotionReport(coupleId!, submitted?.start || null, submitted?.end || null),
        '分析失败',
      ),
    enabled: Boolean(coupleId && submitted),
    retry: 0,
  })

  if (isPending) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-3 text-body text-secondary">
        <Spinner /> 加载中…
      </div>
    )
  }

  if (!coupleId) {
    return (
      <Card padding="lg">
        <EmptyState
          icon="heart"
          title="还没有绑定另一半"
          description="绑定后才能一起看这段时间的心情"
          action={
            <Link to="/couple">
              <Button>去绑定</Button>
            </Link>
          }
        />
      </Card>
    )
  }

  const report: EmotionAnalysisReport | undefined = reportQuery.data
  const mood = report ? MOOD_META[report.overallMood] : null

  return (
    <div className="flex flex-col gap-section pb-4">
      <Card padding="lg">
        <div className="flex items-end justify-between gap-6">
          <div>
            <h2 className="text-cardTitle text-ink">情感洞察</h2>
            <p className="mt-1 text-caption text-secondary">
              结合这段时间的时间轴记录，看你们的心情走向（分析由 AI 生成，需要十几秒）
            </p>
          </div>
          <div className="flex items-end gap-3">
            <label className="flex flex-col gap-1 text-caption text-secondary">
              开始
              <DatePicker
                value={startDate}
                onChange={setStartDate}
                max={endDate || toInputDateValue(dayjs())}
              />
            </label>
            <label className="flex flex-col gap-1 text-caption text-secondary">
              结束
              <DatePicker
                value={endDate}
                onChange={setEndDate}
                min={startDate}
                max={toInputDateValue(dayjs())}
              />
            </label>
            <Button
              loading={reportQuery.isFetching}
              onClick={() => setSubmitted({ start: startDate, end: endDate })}
              icon={<Icon name="sparkles" size={16} />}
            >
              开始分析
            </Button>
          </div>
        </div>
      </Card>

      {reportQuery.isFetching ? (
        <Card padding="lg" className="min-h-[240px] items-center justify-center">
          <p className="flex items-center justify-center gap-3 py-16 text-body text-secondary">
            <Spinner /> 正在读这段时间的回忆…
          </p>
        </Card>
      ) : reportQuery.isError ? (
        <Card padding="lg">
          <EmptyState
            icon="sparkles"
            title="分析没有完成"
            description={
              reportQuery.error instanceof Error ? reportQuery.error.message : '请稍后再试'
            }
            action={<Button onClick={() => reportQuery.refetch()}>重试</Button>}
          />
        </Card>
      ) : !report ? (
        <Card padding="lg">
          <EmptyState
            icon="sparkles"
            title="选好时间范围后点「开始分析」"
            description="默认看最近 30 天"
          />
        </Card>
      ) : (
        <>
          <Card padding="lg">
            <div className="flex items-start justify-between gap-6">
              <div>
                <div className="flex items-center gap-3">
                  <h3 className="text-cardTitle text-ink">整体状态</h3>
                  {mood ? (
                    <Tag tone={mood.tone} className="min-h-7 px-3">
                      {mood.label}
                    </Tag>
                  ) : null}
                </div>
                <p className="mt-1 text-caption text-muted">
                  {formatDate(submitted?.start)} — {formatDate(submitted?.end)}
                </p>
              </div>
              <div className="w-64">
                <Progress value={report.moodScore} label="心情指数" showValue />
              </div>
            </div>
            <p className="mt-5 max-w-3xl whitespace-pre-wrap text-body leading-relaxed text-secondary">
              {report.insights}
            </p>
          </Card>

          <EmotionCharts distribution={report.emotionDistribution} trend={report.trendData} />
        </>
      )}
    </div>
  )
}
