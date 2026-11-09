import { Icon } from '../../common/Icon'

const QUESTIONS = [
  '我们第一次一起旅行去了哪？',
  '这周该轮到谁做饭了？',
  '帮我挑一个纪念日的惊喜',
  '吵架之后怎么好好说话？',
  '我们最近一次吵架是因为什么',
]

export type SuggestionsProps = {
  onPick: (question: string) => void
  disabled?: boolean
}

/** 画板 09 右列「大家都在问」 */
export function Suggestions({ onPick, disabled = false }: SuggestionsProps) {
  return (
    <ul className="flex flex-col gap-1">
      {QUESTIONS.map((question) => (
        <li key={question}>
          <button
            type="button"
            onClick={() => onPick(question)}
            disabled={disabled}
            className="flex min-h-11 w-full items-center gap-2 rounded-input px-2 text-left text-caption text-secondary hover:bg-softPink hover:text-ink disabled:opacity-50"
          >
            <Icon name="ask" size={14} className="shrink-0 text-brand" />
            <span className="truncate">{question}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}

export default Suggestions
