import type { SVGProps } from 'react'
import { icons, type IconDef, type IconName } from '../../design/icons'

export type IconProps = Omit<SVGProps<SVGSVGElement>, 'name'> & {
  name: IconName
  /** 默认 24；数字按 px 处理，字符串原样传给宽高 */
  size?: number | string
  /** 提供时图标作为可访问图片，否则视为装饰并 aria-hidden */
  title?: string
}

/**
 * D1：零图标库，全部图形来自 design/icons.ts。
 * 单色 currentColor —— 颜色由父级 Tailwind `text-*` 或 CSS color 控制。
 */
export function Icon({ name, size = 24, title, ...props }: IconProps) {
  const def: IconDef = icons[name]
  const stroke = def.mode === 'stroke'

  return (
    <svg
      width={size}
      height={size}
      viewBox={def.viewBox}
      fill={stroke ? 'none' : 'currentColor'}
      stroke={stroke ? 'currentColor' : 'none'}
      strokeWidth={stroke ? 1.8 : undefined}
      strokeLinecap={stroke ? 'round' : undefined}
      strokeLinejoin={stroke ? 'round' : undefined}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      focusable="false"
      {...props}
    >
      {title ? <title>{title}</title> : null}
      <g transform={def.transform}>
        {def.paths.map((d, index) => (
          <path key={index} d={d} />
        ))}
      </g>
    </svg>
  )
}

export default Icon
