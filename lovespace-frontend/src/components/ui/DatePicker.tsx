import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import dayjs, { type Dayjs } from 'dayjs'
import { cx } from '../../lib/cx'
import { Icon } from '../common/Icon'
import { Select } from './Select'

export type DatePickerProps = {
  /** 控件值：YYYY-MM-DD 或 YYYY-MM-DDTHH:mm */
  value?: string
  onChange?: (value: string) => void
  /** true 精确到分钟（面板含时间选择），false 仅日期 */
  withTime?: boolean
  min?: string
  max?: string
  disabled?: boolean
  invalid?: boolean
  id?: string
  placeholder?: string
  /** 是否允许清空（默认 true） */
  clearable?: boolean
  className?: string
  'aria-label'?: string
}

const WEEKDAYS = ['一', '二', '三', '四', '五', '六', '日']
const PANEL_WIDTH = 288 // 与面板 w-72 一致
const PANEL_MARGIN = 8
const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'))
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'))
const HOUR_OPTIONS = HOURS.map((hour) => ({ label: hour, value: hour }))
const MINUTE_OPTIONS = MINUTES.map((minute) => ({ label: minute, value: minute }))

/** 周一为一周起点（中文日历惯例） */
function toGridStart(view: Dayjs): Dayjs {
  return view.startOf('month').subtract((view.day() + 6) % 7, 'day')
}

function parseDay(value?: string): Dayjs | null {
  if (!value) return null
  const d = dayjs(value.slice(0, 10))
  return d.isValid() ? d : null
}

function formatTimePart(value?: string): { hour: string; minute: string } {
  const time = value && value.length > 10 ? value.slice(11, 16) : ''
  const [hour = '12', minute = '00'] = time.split(':')
  return { hour, minute }
}

/**
 * 自建日历弹层日期选择（D6 演进：保留零第三方日历库，替换原生控件以统一观感与交互）。
 * 周一起始、今天高亮、min/max 禁选、withTime 面板内选时:分、支持清空；
 * 弹层 portal 到 body 并 fixed 定位锚定触发器（空间不足自动上翻、clamp 视口边缘），
 * 在 overflow-hidden 卡片、弹窗与页面底部等场景不会被截断，也不会撑大页面。
 * 点外部 / ESC 关闭（弹窗内使用时 ESC 优先关闭日历而不会连带关闭 Modal）。
 * 格式化工具见 lib/date.ts。
 */
export function DatePicker({
  value = '',
  onChange,
  withTime = false,
  min,
  max,
  disabled,
  invalid,
  id,
  placeholder,
  clearable = true,
  className,
  'aria-label': ariaLabel,
}: DatePickerProps) {
  const [open, setOpen] = useState(false)
  const [viewMonth, setViewMonth] = useState<Dayjs>(() => parseDay(value) ?? dayjs())
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  const selected = parseDay(value)
  const today = dayjs()
  const minDay = parseDay(min)
  const maxDay = parseDay(max)
  const { hour, minute } = formatTimePart(value)

  // 依据触发器位置计算弹层坐标：优先向下，下方空间不足且上方放得下时上翻，均 clamp 在视口内
  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current
    if (!trigger) return
    const rect = trigger.getBoundingClientRect()
    const panelHeight = panelRef.current?.offsetHeight || 400
    const spaceBelow = window.innerHeight - rect.bottom - PANEL_MARGIN
    const flipUp = spaceBelow < panelHeight && rect.top > panelHeight + PANEL_MARGIN
    const top = flipUp
      ? Math.max(PANEL_MARGIN, rect.top - panelHeight - PANEL_MARGIN)
      : Math.min(rect.bottom + PANEL_MARGIN, window.innerHeight - panelHeight - PANEL_MARGIN)
    const left = Math.min(
      Math.max(PANEL_MARGIN, rect.left),
      window.innerWidth - PANEL_WIDTH - PANEL_MARGIN,
    )
    setPos({ top: Math.round(top), left: Math.round(left) })
  }, [])

  // 打开面板时把视图对齐到已选月份
  useEffect(() => {
    if (!open) return
    setViewMonth(selected ?? today)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  // 打开期间跟随触发器：首帧后按真实面板高度校准，窗口缩放与任意祖先滚动时重定位
  useEffect(() => {
    if (!open) return
    updatePosition()
    const raf = requestAnimationFrame(updatePosition)
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
    }
  }, [open, updatePosition])

  // 点外部关闭；ESC 走捕获阶段拦截，避免嵌套 Modal 时连带关闭弹窗
  useEffect(() => {
    if (!open) return
    const onDocMouseDown = (event: MouseEvent) => {
      const target = event.target as Node
      if (triggerRef.current?.contains(target)) return
      if (panelRef.current?.contains(target)) return
      setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        // 面板内若有打开的下拉（时/分），本次 ESC 只关最内层，不连带关日历
        if (panelRef.current?.querySelector('[data-dropdown-panel]')) return
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onDocMouseDown)
    document.addEventListener('keydown', onKeyDown, true)
    return () => {
      document.removeEventListener('mousedown', onDocMouseDown)
      document.removeEventListener('keydown', onKeyDown, true)
    }
  }, [open])

  // 网格从本月第一周周一起，行数按需 5/6 行
  const cells = useMemo(() => {
    const start = toGridStart(viewMonth)
    const needsSixRows = start.add(35, 'day').isBefore(viewMonth.endOf('month'))
    const total = needsSixRows ? 42 : 35
    const list: Dayjs[] = []
    for (let i = 0; i < total; i++) list.push(start.add(i, 'day'))
    return list
  }, [viewMonth])

  const isDisabled = (day: Dayjs) =>
    (minDay != null && day.isBefore(minDay, 'day')) ||
    (maxDay != null && day.isAfter(maxDay, 'day'))

  const emit = (day: Dayjs, time?: { hour: string; minute: string }) => {
    const t = time ?? (withTime ? { hour, minute } : undefined)
    onChange?.(t ? `${day.format('YYYY-MM-DD')}T${t.hour}:${t.minute}` : day.format('YYYY-MM-DD'))
  }

  const onPickDay = (day: Dayjs) => {
    if (isDisabled(day)) return
    emit(day)
    if (withTime) {
      // 带时间：保留面板继续调整时间，由「确定」关闭
      setViewMonth(day)
    } else {
      setOpen(false)
    }
  }

  const setTime = (nextHour: string, nextMinute: string) => {
    if (selected) emit(selected, { hour: nextHour, minute: nextMinute })
  }

  const pickToday = () => {
    if (isDisabled(today)) return
    emit(today)
    if (withTime) setViewMonth(today)
    else setOpen(false)
  }

  const clear = () => {
    onChange?.('')
    setOpen(false)
  }

  const shiftMonth = (offset: number) => setViewMonth((prev) => prev.add(offset, 'month'))

  const display = selected
    ? selected.format('YYYY-MM-DD') + (withTime ? ` ${hour}:${minute}` : '')
    : ''

  return (
    <div className={cx('relative', className)}>
      <button
        ref={triggerRef}
        type="button"
        id={id}
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={ariaLabel ?? (display || '选择日期')}
        onClick={() => setOpen((prev) => !prev)}
        className={cx(
          'flex min-h-11 w-full items-center gap-2 rounded-input border bg-surface px-4 text-left',
          'transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2',
          invalid
            ? 'border-error focus-visible:border-error focus-visible:ring-error'
            : 'border-subtle hover:border-brand focus-visible:border-brand focus-visible:ring-brand',
          disabled && 'cursor-not-allowed opacity-60',
        )}
      >
        <Icon name={withTime ? 'clock' : 'calendar'} size={16} className="shrink-0 text-muted" />
        <span
          className={cx(
            'font-numeral flex-1 truncate text-body',
            display ? 'text-ink' : 'text-muted',
          )}
        >
          {display || placeholder || (withTime ? '选择日期和时间' : '选择日期')}
        </span>
        {clearable && display && !disabled ? (
          <span
            role="button"
            tabIndex={-1}
            aria-label="清空"
            onClick={(event) => {
              event.stopPropagation()
              clear()
            }}
            className="flex h-6 w-6 items-center justify-center rounded-chip text-muted hover:bg-softPink hover:text-ink"
          >
            <Icon name="close" size={14} />
          </span>
        ) : null}
      </button>

      {open && pos
        ? createPortal(
            <div
              ref={panelRef}
              role="dialog"
              aria-label="选择日期"
              style={{ top: pos.top, left: pos.left }}
              className="animate-modal-in fixed z-[60] w-72 rounded-card border border-subtle bg-surface p-4 shadow-card"
            >
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  aria-label="上个月"
                  onClick={() => shiftMonth(-1)}
                  className="flex min-h-9 min-w-9 items-center justify-center rounded-chip text-secondary hover:bg-softPink hover:text-ink"
                >
                  <Icon name="arrowLeft" size={16} />
                </button>
                <p className="font-numeral text-cardTitle text-ink">
                  {viewMonth.format('YYYY 年 M 月')}
                </p>
                <button
                  type="button"
                  aria-label="下个月"
                  onClick={() => shiftMonth(1)}
                  className="flex min-h-9 min-w-9 items-center justify-center rounded-chip text-secondary hover:bg-softPink hover:text-ink"
                >
                  <Icon name="arrowRight" size={16} />
                </button>
              </div>

              <div className="mt-3 grid grid-cols-7 gap-1">
                {WEEKDAYS.map((w) => (
                  <span
                    key={w}
                    className="flex h-9 items-center justify-center text-caption text-muted"
                  >
                    {w}
                  </span>
                ))}
                {cells.map((day) => {
                  const inMonth = day.month() === viewMonth.month()
                  const isSelected = selected != null && day.isSame(selected, 'day')
                  const isToday = day.isSame(today, 'day')
                  const disabledDay = isDisabled(day)
                  return (
                    <button
                      key={day.format('YYYY-MM-DD')}
                      type="button"
                      disabled={disabledDay}
                      onClick={() => onPickDay(day)}
                      aria-label={day.format('YYYY-MM-DD')}
                      aria-pressed={isSelected}
                      className={cx(
                        'relative flex h-9 items-center justify-center rounded-chip text-caption transition-colors',
                        disabledDay
                          ? 'cursor-not-allowed text-muted opacity-40'
                          : 'hover:bg-softPink',
                        inMonth ? 'text-ink' : 'text-muted opacity-50',
                        isSelected && 'bg-brand font-semibold text-surface hover:bg-brand',
                      )}
                    >
                      {day.date()}
                      {isToday && !isSelected ? (
                        <span
                          aria-hidden="true"
                          className="absolute bottom-1.5 h-1 w-1 rounded-full bg-brand"
                        />
                      ) : null}
                    </button>
                  )
                })}
              </div>

              {withTime ? (
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-subtle pt-3">
                  <span className="text-caption text-muted">时间</span>
                  <div className="flex items-center gap-1.5">
                    <Select
                      aria-label="小时"
                      options={HOUR_OPTIONS}
                      value={hour}
                      onChange={(event) => setTime(event.target.value, minute)}
                      disabled={!selected}
                      searchable={false}
                      size="sm"
                      className="w-[4.5rem]"
                    />
                    <span className="text-caption text-muted">:</span>
                    <Select
                      aria-label="分钟"
                      options={MINUTE_OPTIONS}
                      value={minute}
                      onChange={(event) => setTime(hour, event.target.value)}
                      disabled={!selected}
                      searchable={false}
                      size="sm"
                      className="w-[4.5rem]"
                    />
                  </div>
                </div>
              ) : null}

              <div className="mt-3 flex items-center justify-between border-t border-subtle pt-3">
                <button
                  type="button"
                  onClick={pickToday}
                  disabled={isDisabled(today)}
                  className="flex min-h-9 items-center rounded-chip px-3 text-caption font-medium text-brand-deep hover:bg-softPink disabled:opacity-40"
                >
                  今天
                </button>
                <div className="flex items-center gap-2">
                  {clearable ? (
                    <button
                      type="button"
                      onClick={clear}
                      className="flex min-h-9 items-center rounded-chip px-3 text-caption text-secondary hover:bg-softPink"
                    >
                      清空
                    </button>
                  ) : null}
                  {withTime ? (
                    <button
                      type="button"
                      onClick={() => setOpen(false)}
                      disabled={!selected}
                      className="flex min-h-9 items-center rounded-chip bg-brand px-4 text-caption font-medium text-surface hover:bg-brand-deep disabled:opacity-40"
                    >
                      确定
                    </button>
                  ) : null}
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  )
}

export default DatePicker
