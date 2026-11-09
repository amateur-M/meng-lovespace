import type { ImgHTMLAttributes } from 'react'
import { cx } from '../../lib/cx'

export type AvatarProps = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> & {
  src?: string
  name?: string
  size?: number
}

/** 头像：无图时用姓名首字回退，颜色全部来自 tokens */
export function Avatar({ src, name = '', size = 40, className, alt, ...props }: AvatarProps) {
  const style = { width: size, height: size }

  if (!src) {
    return (
      <span
        role="img"
        aria-label={name || alt || '头像'}
        style={style}
        className={cx(
          'inline-flex shrink-0 items-center justify-center rounded-chip bg-brand-light font-medium text-brand-deep',
          className,
        )}
      >
        {name.slice(0, 1) || '小'}
      </span>
    )
  }

  return (
    <img
      src={src}
      alt={alt ?? name ?? '头像'}
      style={style}
      className={cx('shrink-0 rounded-chip object-cover', className)}
      {...props}
    />
  )
}

export default Avatar
