import type { IconName } from '../design/icons'

/**
 * 主导航单一配置：侧栏渲染、顶栏标题、面包屑与全局搜索都从这里取，避免多处维护。
 * D3 / 清单 4 节：9 项主导航，含「个人中心」、不含「情感洞察」（后者为无设计稿页，经个人中心进入）。
 */
export type NavItem = {
  to: string
  label: string
  icon: IconName
}

export type NavGroup = {
  label: string
  items: NavItem[]
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: '我们的空间',
    items: [
      { to: '/couple', label: '情侣首页', icon: 'home' },
      { to: '/timeline', label: '恋爱时间轴', icon: 'timeline' },
      { to: '/album', label: '情侣相册', icon: 'album' },
      { to: '/chat', label: '私密消息', icon: 'chat' },
      { to: '/plan', label: '共同计划', icon: 'plan' },
      { to: '/memorial', label: '情侣纪念日', icon: 'memorial' },
      { to: '/love-qa', label: '恋爱问答', icon: 'loveqa' },
      { to: '/love-letter', label: 'AI 情书', icon: 'letter' },
      { to: '/profile', label: '个人中心', icon: 'profile' },
    ],
  },
]

export const NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((group) => group.items)

/** 顶栏标题与副标题：按路径前缀匹配，子路由回落到父级 */
const PAGE_META: { path: string; title: string; description: string }[] = [
  { path: '/couple', title: '情侣首页', description: '把日子过成两个人的样子' },
  { path: '/timeline', title: '恋爱时间轴', description: '记下每一个值得回看的瞬间' },
  { path: '/album', title: '情侣相册', description: '照片替我们记住那天' },
  { path: '/chat', title: '私密消息', description: '只属于两个人的对话' },
  { path: '/plan', title: '共同计划', description: '把想做的事一件件完成' },
  { path: '/memorial', title: '情侣纪念日', description: '值得一起倒数的日子' },
  { path: '/love-qa', title: '恋爱问答', description: '从你们的记忆里找答案' },
  { path: '/love-letter', title: 'AI 情书', description: '把想说的话写成信' },
  { path: '/profile', title: '个人中心', description: '资料、提醒与账号安全' },
  { path: '/inbox', title: '消息', description: '邀请、互动与提醒' },
  { path: '/emotion', title: '情感洞察', description: '一段时间里的心情曲线' },
]

export type PageMeta = { title: string; description: string }

export function resolvePageMeta(pathname: string): PageMeta {
  const matched = PAGE_META.filter(
    (item) => pathname === item.path || pathname.startsWith(`${item.path}/`),
  ).sort((a, b) => b.path.length - a.path.length)[0]
  return matched ?? { title: '小满', description: '把日子过成两个人的样子' }
}

/** 全局搜索（导航级）：匹配页面名称与路径，供顶栏搜索框使用 */
export function searchNavItems(keyword: string): NavItem[] {
  const q = keyword.trim().toLowerCase()
  if (!q) return []
  return NAV_ITEMS.filter(
    (item) =>
      item.label.toLowerCase().includes(q) ||
      item.to.toLowerCase().includes(q) ||
      resolvePageMeta(item.to).description.toLowerCase().includes(q),
  )
}
