/* 由 scripts/extract-icons.mjs 生成，请勿手工编辑。
 * 来源：lovespace-ui/index.html 的 13 个设计稿图标节点（按画板语义重绘）
 *      + 语义几何占位（31 个，清单 D1 / R-D1 允许）
 * 全部 24×24 / currentColor / 1.8 描边；重新生成：npm run gen:icons
 */
export type IconMode = 'fill' | 'stroke'

export type IconDef = {
  viewBox: string
  mode: IconMode
  paths: readonly string[]
  transform?: string
}

export const icons = {
  home: {
    viewBox: '0 0 24 24',
    mode: 'stroke',
    paths: ['M3.5 10.5 12 3.5l8.5 7', 'M5.5 9.5V20h13V9.5', 'M10 20v-5.5h4V20'],
  },
  timeline: {
    viewBox: '0 0 24 24',
    mode: 'stroke',
    paths: ['M8 4.5v15', 'M8 7.5h.01', 'M8 16.5h.01', 'M12 7.5h7', 'M12 16.5h5'],
  },
  album: {
    viewBox: '0 0 24 24',
    mode: 'stroke',
    paths: ['M3.5 5h17v14h-17z', 'm4 17 5-5 4 4 3-3 4 4', 'M15.5 9.5h.01'],
  },
  chat: {
    viewBox: '0 0 24 24',
    mode: 'stroke',
    paths: [
      'M20 11.5a7.5 7.5 0 0 1-7.5 7.5H8l-4 2 1-4a7.5 7.5 0 1 1 15-5.5Z',
      'M8.5 11.5h.01',
      'M12 11.5h.01',
      'M15.5 11.5h.01',
    ],
  },
  plan: {
    viewBox: '0 0 24 24',
    mode: 'stroke',
    paths: ['M6 4h12v16H6z', 'm9 10 1.5 1.5L14 8', 'M9 15h6'],
  },
  memorial: {
    viewBox: '0 0 24 24',
    mode: 'stroke',
    paths: [
      'M3.5 10h17v10h-17z',
      'M2.5 7h19v3h-19z',
      'M12 7v13',
      'M12 7S9 3 6.5 4.5 8 7 12 7Zm0 0s3-4 5.5-2.5S16 7 12 7Z',
    ],
  },
  loveqa: {
    viewBox: '0 0 24 24',
    mode: 'stroke',
    paths: [
      'M20 11a7.5 7.5 0 0 1-11.6 6.4L4 19l1.6-4.2A7.5 7.5 0 1 1 20 11Z',
      'M9.8 9.4a2.4 2.4 0 1 1 3.1 2.3c-.5.2-.7.6-.7 1.1v.4',
      'M12 16h.01',
    ],
  },
  letter: {
    viewBox: '0 0 24 24',
    mode: 'stroke',
    paths: ['M3.5 6h17v12h-17z', 'm4 7 8 6 8-6'],
  },
  pin: {
    viewBox: '0 0 24 24',
    mode: 'stroke',
    paths: [
      'M12 21s6-6.2 6-11a6 6 0 1 0-12 0c0 4.8 6 11 6 11Z',
      'M12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
    ],
  },
  profile: {
    viewBox: '0 0 24 24',
    mode: 'stroke',
    paths: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z', 'M4.5 20a7.5 7.5 0 0 1 15 0'],
  },
  writeMemory: {
    viewBox: '0 0 24 24',
    mode: 'stroke',
    paths: ['M4 20h4L19 9l-4-4L4 16v4Z', 'm13.5 6.5 4 4'],
  },
  uploadPhoto: {
    viewBox: '0 0 24 24',
    mode: 'stroke',
    paths: ['M3.5 5h17v14h-17z', 'M12 15V8', 'm9 11 3-3 3 3'],
  },
  makePlan: {
    viewBox: '0 0 24 24',
    mode: 'stroke',
    paths: ['M4 6.5h16v13H4z', 'M8 3v5', 'M16 3v5', 'M4 11h16', 'M12 13.5v4', 'M10 15.5h4'],
  },
  ask: {
    viewBox: '0 0 24 24',
    mode: 'stroke',
    paths: [
      'M20 11a7.5 7.5 0 0 1-11.6 6.4L4 19l1.6-4.2A7.5 7.5 0 1 1 20 11Z',
      'M9.8 9.4a2.4 2.4 0 1 1 3.1 2.3c-.5.2-.7.6-.7 1.1v.4',
      'M12 16h.01',
    ],
  },
  search: {
    viewBox: '0 0 24 24',
    mode: 'stroke',
    paths: ['M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z', 'm21 21-4.3-4.3'],
  },
  plus: {
    viewBox: '0 0 24 24',
    mode: 'stroke',
    paths: ['M12 5v14', 'M5 12h14'],
  },
  heart: {
    viewBox: '0 0 24 24',
    mode: 'stroke',
    paths: [
      'M12 20.5S3.5 15 3.5 9.2A4.7 4.7 0 0 1 12 6.8a4.7 4.7 0 0 1 8.5 2.4C20.5 15 12 20.5 12 20.5Z',
    ],
  },
  calendar: {
    viewBox: '0 0 24 24',
    mode: 'stroke',
    paths: ['M4 6.5h16v13H4z', 'M8 3v5', 'M16 3v5', 'M4 11h16'],
  },
  image: {
    viewBox: '0 0 24 24',
    mode: 'stroke',
    paths: ['M3.5 5h17v14h-17z', 'm4 17 5-5 4 4 3-3 4 4', 'M15.5 9.5h.01'],
  },
  message: {
    viewBox: '0 0 24 24',
    mode: 'stroke',
    paths: ['M20 11.5a7.5 7.5 0 0 1-7.5 7.5H8l-4 2 1-4a7.5 7.5 0 1 1 15-5.5Z'],
  },
  gift: {
    viewBox: '0 0 24 24',
    mode: 'stroke',
    paths: [
      'M3.5 10h17v10h-17z',
      'M2.5 7h19v3h-19z',
      'M12 7v13',
      'M12 7S9 3 6.5 4.5 8 7 12 7Zm0 0s3-4 5.5-2.5S16 7 12 7Z',
    ],
  },
  user: {
    viewBox: '0 0 24 24',
    mode: 'stroke',
    paths: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z', 'M4.5 20a7.5 7.5 0 0 1 15 0'],
  },
  bell: {
    viewBox: '0 0 24 24',
    mode: 'stroke',
    paths: ['M18 9a6 6 0 1 0-12 0c0 6-2 7-2 7h16s-2-1-2-7Z', 'M10 20a2 2 0 0 0 4 0'],
  },
  more: {
    viewBox: '0 0 24 24',
    mode: 'stroke',
    paths: ['M5 12h.01', 'M12 12h.01', 'M19 12h.01'],
  },
  send: {
    viewBox: '0 0 24 24',
    mode: 'stroke',
    paths: ['m21 3-9 18-2.5-7.5L2 11l19-8Z'],
  },
  paperclip: {
    viewBox: '0 0 24 24',
    mode: 'stroke',
    paths: [
      'M20 11.5 12.5 19a4.5 4.5 0 0 1-6.4-6.4l8-8a3 3 0 1 1 4.2 4.2l-8 8a1.5 1.5 0 0 1-2.1-2.1l7.3-7.3',
    ],
  },
  edit: {
    viewBox: '0 0 24 24',
    mode: 'stroke',
    paths: ['M4 20h4l11-11-4-4L4 16v4Z', 'm13.5 6.5 4 4'],
  },
  trash: {
    viewBox: '0 0 24 24',
    mode: 'stroke',
    paths: ['M4 7h16', 'M9 7V4h6v3', 'M6 7l1 13h10l1-13', 'M10 11v6', 'M14 11v6'],
  },
  star: {
    viewBox: '0 0 24 24',
    mode: 'stroke',
    paths: ['m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9L12 3Z'],
  },
  play: {
    viewBox: '0 0 24 24',
    mode: 'stroke',
    paths: ['M8 5.5 19 12 8 18.5v-13Z'],
  },
  copy: {
    viewBox: '0 0 24 24',
    mode: 'stroke',
    paths: ['M8 8h11v12H8z', 'M5 16H4V4h12v1'],
  },
  download: {
    viewBox: '0 0 24 24',
    mode: 'stroke',
    paths: ['M12 3v12', 'm8 11 4 4 4-4', 'M4 19h16'],
  },
  upload: {
    viewBox: '0 0 24 24',
    mode: 'stroke',
    paths: ['M12 17V4', 'm8 8 4-4 4 4', 'M4 19h16'],
  },
  logout: {
    viewBox: '0 0 24 24',
    mode: 'stroke',
    paths: ['M10 4H5v16h5', 'm14 8 4 4-4 4', 'M9 12h9'],
  },
  arrowLeft: {
    viewBox: '0 0 24 24',
    mode: 'stroke',
    paths: ['M19 12H5', 'm11 6-6 6 6 6'],
  },
  arrowRight: {
    viewBox: '0 0 24 24',
    mode: 'stroke',
    paths: ['M5 12h14', 'm13 6 6 6-6 6'],
  },
  close: {
    viewBox: '0 0 24 24',
    mode: 'stroke',
    paths: ['M6 6l12 12', 'M18 6 6 18'],
  },
  check: {
    viewBox: '0 0 24 24',
    mode: 'stroke',
    paths: ['m5 12 4.5 4.5L19 7'],
  },
  filter: {
    viewBox: '0 0 24 24',
    mode: 'stroke',
    paths: ['M3 5h18l-7 8v6l-4 2v-8L3 5Z'],
  },
  sort: {
    viewBox: '0 0 24 24',
    mode: 'stroke',
    paths: ['M7 4v16', 'm4 17 3 3 3-3', 'M17 20V4', 'm14 7 3-3 3 3'],
  },
  clock: {
    viewBox: '0 0 24 24',
    mode: 'stroke',
    paths: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z', 'M12 7v5l3.5 2'],
  },
  settings: {
    viewBox: '0 0 24 24',
    mode: 'stroke',
    paths: [
      'M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z',
      'M19.4 13.4a7.8 7.8 0 0 0 0-2.8l1.8-1.4-1.9-3.3-2.2.8a7.7 7.7 0 0 0-2.4-1.4L14.4 3H9.6l-.3 2.3a7.7 7.7 0 0 0-2.4 1.4l-2.2-.8-1.9 3.3 1.8 1.4a7.8 7.8 0 0 0 0 2.8l-1.8 1.4 1.9 3.3 2.2-.8a7.7 7.7 0 0 0 2.4 1.4l.3 2.3h4.8l.3-2.3a7.7 7.7 0 0 0 2.4-1.4l2.2.8 1.9-3.3-1.8-1.4Z',
    ],
  },
  eye: {
    viewBox: '0 0 24 24',
    mode: 'stroke',
    paths: [
      'M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z',
      'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
    ],
  },
  lock: {
    viewBox: '0 0 24 24',
    mode: 'stroke',
    paths: ['M5 11h14v9H5z', 'M8 11V8a4 4 0 0 1 8 0v3'],
  },
  sparkles: {
    viewBox: '0 0 24 24',
    mode: 'stroke',
    paths: [
      'm12 3 1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6L12 3Z',
      'm18 15 .8 2.2L21 18l-2.2.8L18 21l-.8-2.2L15 18l2.2-.8L18 15Z',
    ],
  },
} as const satisfies Record<string, IconDef>

export type IconName = keyof typeof icons

/** 导航 9 项（画板对照基准） */
export const navIconNames = [
  'home',
  'timeline',
  'album',
  'chat',
  'plan',
  'memorial',
  'loveqa',
  'letter',
  'profile',
] as const satisfies readonly IconName[]
