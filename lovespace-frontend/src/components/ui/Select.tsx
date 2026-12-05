import { forwardRef, useEffect, useMemo, useRef, useState } from 'react'
import type {
  ChangeEvent,
  FocusEvent,
  KeyboardEvent as ReactKeyboardEvent,
  SelectHTMLAttributes,
} from 'react'
import { cx } from '../../lib/cx'
import { Icon } from '../common/Icon'

export type SelectOption = {
  label: string
  value: string | number
  disabled?: boolean
}

export type SelectProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, 'children' | 'size'> & {
  options: readonly SelectOption[]
  placeholder?: string
  invalid?: boolean
  /** 选项超过 8 项时自动出现搜索框；可显式覆盖 */
  searchable?: boolean
  /** 紧凑尺寸（用于日历面板内的时/分选择），默认 md 保持 44px 热区 */
  size?: 'sm' | 'md'
}

const SEARCH_THRESHOLD = 8

/**
 * D6 演进：零第三方下拉库，替换原生 select 以统一观感。
 * 自建浮层：选中打勾、hover/键盘高亮、↑↓/Home/End/Enter/Esc、选项多时搜索、占位清空、点外部关闭。
 * 对外完整保留原生 select 的 HTML 属性与 onChange(event.target.value) 签名，
 * 并合成等价事件对象，使 useForm.getInputProps() 与全部既有调用点零改动。
 */
export const Select = forwardRef<HTMLButtonElement, SelectProps>(function Select(props, ref) {
  const {
    options,
    placeholder,
    invalid = false,
    searchable,
    size = 'md',
    className,
    value,
    onChange,
    onBlur,
    disabled,
    required,
    id,
    'aria-label': ariaLabel,
    'aria-describedby': ariaDescribedBy,
  } = props

  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(-1)
  const rootRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  // document 监听器只注册一次，用 ref 读取最新开合状态，避免闭包过期
  const openRef = useRef(open)
  openRef.current = open

  const currentValue = value == null ? '' : String(value)
  const selectedOption = options.find((option) => String(option.value) === currentValue)
  const withSearch = searchable ?? options.length > SEARCH_THRESHOLD
  const compact = size === 'sm'

  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase()
    if (!keyword) return options
    return options.filter((option) => option.label.toLowerCase().includes(keyword))
  }, [options, query])

  // 打开时：重置搜索、把高亮定位到当前选中项、聚焦搜索框
  useEffect(() => {
    if (!open) return
    setQuery('')
    const index = options.findIndex(
      (option) => String(option.value) === currentValue && !option.disabled,
    )
    setActiveIndex(index >= 0 ? index : options.findIndex((option) => !option.disabled))
    if (withSearch) searchRef.current?.focus()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  // 点外部关闭 + ESC 捕获阶段拦截。
  // ESC 只关最内层：stopImmediatePropagation 挡住同在 document 上的 DatePicker/Modal 监听器；
  // 若本监听器注册较晚，DatePicker 侧另有 [data-dropdown-panel] 检测兜底。
  useEffect(() => {
    const onDocMouseDown = (event: MouseEvent) => {
      if (openRef.current && !rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || !openRef.current) return
      event.stopImmediatePropagation()
      event.stopPropagation()
      setOpen(false)
    }
    document.addEventListener('mousedown', onDocMouseDown)
    document.addEventListener('keydown', onKeyDown, true)
    return () => {
      document.removeEventListener('mousedown', onDocMouseDown)
      document.removeEventListener('keydown', onKeyDown, true)
    }
  }, [])

  // 键盘高亮项滚动进视野
  useEffect(() => {
    if (!open || activeIndex < 0) return
    listRef.current
      ?.querySelector<HTMLElement>(`[data-idx="${activeIndex}"]`)
      ?.scrollIntoView({ block: 'nearest' })
  }, [open, activeIndex])

  const emit = (next: string | number) => {
    onChange?.({ target: { value: String(next) } } as unknown as ChangeEvent<HTMLSelectElement>)
  }

  const pick = (option: SelectOption) => {
    if (option.disabled) return
    emit(option.value)
    setOpen(false)
  }

  const move = (delta: number) => {
    if (filtered.length === 0) return
    setActiveIndex((prev) => {
      let next = prev < 0 ? (delta > 0 ? -1 : 0) : prev
      for (let step = 0; step < filtered.length; step++) {
        next = (next + delta + filtered.length) % filtered.length
        if (!filtered[next]?.disabled) return next
      }
      return prev
    })
  }

  const onRootKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (disabled) return
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        if (!open) setOpen(true)
        else move(1)
        break
      case 'ArrowUp':
        event.preventDefault()
        if (!open) setOpen(true)
        else move(-1)
        break
      case 'Home':
        if (open) {
          event.preventDefault()
          setActiveIndex(filtered.findIndex((option) => !option.disabled))
        }
        break
      case 'End':
        if (open) {
          event.preventDefault()
          for (let i = filtered.length - 1; i >= 0; i--) {
            if (!filtered[i].disabled) {
              setActiveIndex(i)
              break
            }
          }
        }
        break
      case 'Enter':
        // 浮层打开时拦下 Enter，避免误触发表单提交
        if (open) {
          event.preventDefault()
          const option = filtered[activeIndex] ?? filtered.find((item) => !item.disabled)
          if (option) pick(option)
        }
        break
      case ' ':
        if (!open) {
          event.preventDefault()
          setOpen(true)
        }
        break
      default:
        break
    }
  }

  return (
    <div ref={rootRef} className={cx('relative', className)} onKeyDown={onRootKeyDown}>
      <button
        ref={ref}
        type="button"
        id={id}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        aria-describedby={ariaDescribedBy}
        aria-invalid={invalid || props['aria-invalid'] || undefined}
        aria-required={required || undefined}
        onBlur={onBlur as unknown as (event: FocusEvent<HTMLButtonElement>) => void}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        className={cx(
          'flex w-full items-center gap-2 rounded-input border bg-surface text-left',
          'transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2',
          compact ? 'min-h-9 px-2.5 text-caption' : 'min-h-11 px-4 text-body',
          invalid
            ? 'border-error focus-visible:border-error focus-visible:ring-error'
            : 'border-subtle hover:border-brand focus-visible:border-brand focus-visible:ring-brand',
          open && !invalid && 'border-brand ring-2 ring-brand',
          disabled && 'cursor-not-allowed opacity-60',
        )}
      >
        <span className={cx('flex-1 truncate', selectedOption ? 'text-ink' : 'text-muted')}>
          {selectedOption?.label ?? placeholder ?? '请选择'}
        </span>
        <Icon
          name="arrowRight"
          size={compact ? 14 : 16}
          className={cx(
            'shrink-0 text-muted transition-transform duration-200',
            open ? '-rotate-90' : 'rotate-90',
          )}
        />
      </button>

      {open ? (
        <div
          data-dropdown-panel
          role="listbox"
          aria-label={ariaLabel ?? placeholder ?? '选项'}
          className="animate-dropdown-in absolute left-0 top-full z-40 mt-2 w-full rounded-card border border-subtle bg-surface p-1.5 shadow-card"
        >
          {withSearch ? (
            <div className="mb-1 flex items-center gap-2 rounded-input border border-subtle px-2.5">
              <Icon name="search" size={14} className="shrink-0 text-muted" />
              <input
                ref={searchRef}
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value)
                  setActiveIndex(-1)
                }}
                placeholder="搜索"
                aria-label="搜索选项"
                className="min-h-9 w-full bg-transparent text-caption text-ink outline-none placeholder:text-muted"
              />
            </div>
          ) : null}

          {placeholder ? (
            <button
              type="button"
              role="option"
              aria-selected={currentValue === ''}
              onClick={() => {
                emit('')
                setOpen(false)
              }}
              className="flex min-h-9 w-full items-center rounded-chip px-3 text-left text-caption text-muted hover:bg-softPink"
            >
              {placeholder}
            </button>
          ) : null}

          <div ref={listRef} className="max-h-56 overflow-y-auto">
            {filtered.length === 0 ? (
              <p className="px-3 py-3 text-center text-caption text-muted">无匹配选项</p>
            ) : (
              filtered.map((option, index) => {
                const isSelected = String(option.value) === currentValue
                return (
                  <button
                    key={String(option.value)}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    aria-disabled={option.disabled || undefined}
                    data-idx={index}
                    disabled={option.disabled}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => pick(option)}
                    className={cx(
                      'flex min-h-9 w-full items-center justify-between gap-2 rounded-chip text-left transition-colors',
                      compact ? 'px-2 text-caption' : 'px-3 text-body',
                      option.disabled && 'cursor-not-allowed opacity-40',
                      isSelected ? 'bg-brand-light font-medium text-brand-deep' : 'text-ink',
                      !isSelected && !option.disabled && index === activeIndex && 'bg-softPink',
                    )}
                  >
                    <span className="truncate">{option.label}</span>
                    {isSelected ? <Icon name="check" size={15} className="shrink-0" /> : null}
                  </button>
                )
              })
            )}
          </div>
        </div>
      ) : null}
    </div>
  )
})

export default Select
