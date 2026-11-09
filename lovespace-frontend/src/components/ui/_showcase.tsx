import { useState } from 'react'
import type { ReactNode } from 'react'
import { colors, fontSize, radius, shadows, spacing } from '../../design/tokens'
import { icons, navIconNames } from '../../design/icons'
import type { IconName } from '../../design/icons'
import { Icon } from '../common/Icon'
import { AsyncBoundary } from '../common/AsyncBoundary'
import type { AsyncState } from '../common/AsyncBoundary'
import { useConfirm } from '../common/ConfirmDialog'
import { useForm } from '../../hooks/useForm'
import { useToast } from './Toast'
import {
  Avatar,
  Badge,
  Button,
  Card,
  Caption,
  CardTitle,
  DatePicker,
  Dialog,
  Display,
  EmptyState,
  Field,
  Form,
  Input,
  Modal,
  Numeral,
  PageTitle,
  Progress,
  Select,
  Space,
  Spinner,
  Switch,
  Tag,
  Text,
  Textarea,
} from './index'

function Section({
  index,
  title,
  children,
}: {
  index: string
  title: string
  children: ReactNode
}) {
  return (
    <Card padding="lg" className="mb-8">
      <div className="mb-6 flex items-baseline gap-4">
        <span className="font-numeral text-cardTitle text-brand">{index}</span>
        <PageTitle>{title}</PageTitle>
      </div>
      {children}
    </Card>
  )
}

type DemoForm = {
  nickname: string
  phone: string
  date: string
  mood: string
  note: string
}

/** P1 视觉验收页：对照画板 `00 · 设计系统规范` 的色板 / 字阶 / 组件 / 间距 / 四态 */
export function Showcase() {
  const toast = useToast()
  const confirm = useConfirm()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [switchOn, setSwitchOn] = useState(false)
  const [phase, setPhase] = useState<'loading' | 'error' | 'empty' | 'success'>('success')

  const form = useForm<DemoForm>({
    initialValues: { nickname: '', phone: '', date: '', mood: '', note: '' },
    rules: {
      nickname: { required: '请输入昵称', min: 2, max: 12 },
      phone: { pattern: { value: /^1[3-9]\d{9}$/, message: '手机号格式不正确' } },
      date: { required: '请选择日期' },
    },
    onSubmit: (values) => {
      toast.success(`保存成功：${values.nickname}`)
    },
  })

  const fakeQuery: AsyncState<string[]> = {
    data: phase === 'success' ? ['第一条记录', '第二条记录'] : phase === 'empty' ? [] : undefined,
    isPending: phase === 'loading',
    isError: phase === 'error',
    error: new Error('模拟加载失败'),
    refetch: () => setPhase('success'),
  }

  return (
    <main className="min-h-screen bg-canvas px-page py-section font-sans">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex flex-col items-start gap-3">
          <Caption className="font-numeral tracking-widest">XIAOMAN / DESIGN SYSTEM / V1.0</Caption>
          <Display>小满 · 情侣生活空间 设计规范</Display>
          <Text className="max-w-3xl text-secondary">
            温柔、清晰、可复用。以 8px 为基准的间距体系，玫瑰粉为唯一强调色，24px 圆角卡片与 50px
            胶囊按钮构成柔软但不失效率的视觉语言。全站遵循 WCAG AA 对比度要求。
          </Text>
          <Tag tone="brand">P1 · 自建 UI 组件验收</Tag>
        </header>

        <Section index="01" title="色彩系统">
          <div className="grid grid-cols-3 gap-4 lg:grid-cols-6">
            {Object.entries(colors).map(([name, hex]) => (
              <div key={name} className="rounded-card border border-subtle p-3">
                <div
                  className="mb-3 h-16 rounded-image border border-subtle"
                  style={{ backgroundColor: hex }}
                />
                <p className="text-caption font-medium text-ink">{name}</p>
                <p className="font-numeral text-caption text-secondary">{hex}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-caption text-muted">
            色值唯一来源：lovespace-ui/变量信息.json → design/tokens.css / tokens.ts
          </p>
        </Section>

        <Section index="02" title="字体与层级">
          <Card padding="md" className="mb-6">
            <Display>把日子过成两个人的样子</Display>
            <Text className="mt-2 text-secondary">
              记录、聊天、计划、纪念。一个只属于你们两个人的小小空间。
            </Text>
            <Space gap={6} className="mt-4">
              <Numeral>428</Numeral>
              <Caption>天 · Outfit 数字 / Noto Sans SC 中文</Caption>
            </Space>
          </Card>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
            {Object.entries(fontSize).map(([name, size]) => (
              <div
                key={name}
                className="flex items-baseline justify-between rounded-input bg-softPink px-4 py-3"
              >
                <span className="text-body text-ink">{name}</span>
                <span className="font-numeral text-caption text-secondary">{size}px</span>
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-4">
            <span className="text-pageTitle text-ink">页面标题 26/34 SemiBold</span>
            <span className="text-cardTitle text-ink">卡片标题 18/26</span>
            <span className="text-body text-ink">正文内容 14/24</span>
            <span className="text-caption text-secondary">辅助文字 12/18</span>
          </div>
        </Section>

        <Section index="03" title="基础组件">
          <CardTitle className="mb-4">按钮</CardTitle>
          <Space gap={4} wrap className="mb-6">
            <Button variant="primary">主按钮</Button>
            <Button variant="secondary">次按钮</Button>
            <Button variant="ghost">文字按钮</Button>
            <Button variant="danger">危险操作</Button>
            <Button loading>提交中</Button>
            <Button disabled>禁用态</Button>
            <Button icon={<Icon name="plus" size={18} />}>带图标</Button>
          </Space>
          <CardTitle className="mb-4">输入框与选择</CardTitle>
          <div className="mb-6 grid grid-cols-2 gap-4">
            <Input placeholder="请输入内容" aria-label="普通输入框" />
            <Input placeholder="错误态" invalid aria-label="错误态输入框" />
            <Input
              prefix={<Icon name="search" size={18} />}
              placeholder="搜索回忆、相册、计划"
              aria-label="搜索框"
            />
            <Select
              placeholder="请选择心情"
              aria-label="心情选择"
              options={[
                { label: '开心', value: 'happy' },
                { label: '平静', value: 'calm' },
                { label: '想念', value: 'miss' },
              ]}
            />
            <Textarea placeholder="写点什么…" aria-label="多行输入" />
            <DatePicker aria-label="日期选择" />
          </div>
          <CardTitle className="mb-4">状态标签与数据展示</CardTitle>
          <Space gap={4} wrap className="mb-6">
            <Tag tone="brand">进行中</Tag>
            <Tag tone="success">已完成</Tag>
            <Tag tone="warning">待处理</Tag>
            <Tag tone="error">已逾期</Tag>
            <Tag tone="neutral">草稿</Tag>
            <Badge count={3}>
              <Avatar name="小满" />
            </Badge>
            <Badge dot>
              <Avatar name="阿屿" size={32} />
            </Badge>
          </Space>
          <Progress value={68} label="共同计划完成度" showValue className="mb-6 max-w-md" />
          <Spinner /> <Caption>加载指示器</Caption>
        </Section>

        <Section index="04" title="图标（D1 · 零图标库）">
          <CardTitle className="mb-4">导航 9 项 · 与设计稿同源</CardTitle>
          <div className="mb-6 grid grid-cols-9 gap-4">
            {navIconNames.map((name) => (
              <div
                key={name}
                className="flex flex-col items-center gap-2 rounded-input bg-softPink p-3"
              >
                <Icon name={name} size={24} className="text-brand" />
                <span className="text-caption text-secondary">{name}</span>
              </div>
            ))}
          </div>
          <CardTitle className="mb-4">全部 {Object.keys(icons).length} 个语义图标</CardTitle>
          <div className="grid grid-cols-6 gap-3 lg:grid-cols-11">
            {(Object.keys(icons) as IconName[]).map((name) => (
              <div
                key={name}
                className="flex flex-col items-center gap-1 rounded-input border border-subtle p-2"
              >
                <Icon name={name} size={22} className="text-ink" />
                <span className="text-caption text-muted">{name}</span>
              </div>
            ))}
          </div>
          <Space gap={4} className="mt-4">
            <Caption>随文字色变化：</Caption>
            <Icon name="heart" className="text-brand" />
            <Icon name="heart" className="text-error" />
            <Icon name="heart" className="text-success" />
          </Space>
        </Section>

        <Section index="05" title="表单（D6 · useForm + 原生日期）">
          <Form onSubmit={form.handleSubmit} className="max-w-xl">
            <Field label="昵称" htmlFor="nickname" required error={form.errors.nickname}>
              <Input id="nickname" placeholder="2–12 个字符" {...form.getInputProps('nickname')} />
            </Field>
            <Field
              label="手机号"
              htmlFor="phone"
              error={form.errors.phone}
              hint="用于找回账号，不会公开"
            >
              <Input
                id="phone"
                inputMode="tel"
                placeholder="11 位手机号"
                {...form.getInputProps('phone')}
              />
            </Field>
            <Field label="纪念日" htmlFor="anniversary" required error={form.errors.date}>
              <DatePicker
                id="anniversary"
                value={form.values.date}
                onChange={(value) => form.setValue('date', value)}
                invalid={Boolean(form.errors.date)}
              />
            </Field>
            <Field label="心情" htmlFor="mood">
              <Select
                id="mood"
                placeholder="请选择"
                options={[
                  { label: '开心', value: 'happy' },
                  { label: '平静', value: 'calm' },
                ]}
                {...form.getInputProps('mood')}
              />
            </Field>
            <Field label="备注" htmlFor="note">
              <Textarea id="note" placeholder="选填" {...form.getInputProps('note')} />
            </Field>
            {form.submitError ? (
              <p role="alert" className="text-caption text-error">
                {form.submitError}
              </p>
            ) : null}
            <Space gap={4}>
              <Button type="submit" loading={form.isSubmitting}>
                提交并校验
              </Button>
              <Button variant="ghost" onClick={() => form.reset()}>
                重置
              </Button>
            </Space>
          </Form>
        </Section>

        <Section index="06" title="间距、圆角与阴影">
          <div className="mb-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {Object.entries(spacing).map(([name, value]) => (
              <div key={name} className="rounded-input bg-softPink px-4 py-3 text-body text-ink">
                {name} <span className="font-numeral text-secondary">{value}px</span>
              </div>
            ))}
          </div>
          <div className="mb-4 grid grid-cols-2 gap-4 lg:grid-cols-5">
            {Object.entries(radius).map(([name, value]) => (
              <div key={name} className="flex items-center gap-3 text-body text-ink">
                <span
                  className="h-10 w-10 border border-subtle bg-brand-light"
                  style={{ borderRadius: value }}
                />
                {name} <span className="font-numeral text-caption text-secondary">{value}px</span>
              </div>
            ))}
          </div>
          <Card padding="md" className="max-w-md">
            <CardTitle>唯一阴影</CardTitle>
            <Caption className="font-numeral">{shadows.card}</Caption>
          </Card>
        </Section>

        <Section index="07" title="四态与浮层">
          <Space gap={4} wrap className="mb-6">
            {(['loading', 'error', 'empty', 'success'] as const).map((item) => (
              <Button
                key={item}
                variant={phase === item ? 'primary' : 'secondary'}
                onClick={() => setPhase(item)}
              >
                {item}
              </Button>
            ))}
          </Space>
          <Card padding="md" className="mb-6">
            <AsyncBoundary query={fakeQuery}>
              <ul className="flex flex-col gap-2">
                {fakeQuery.data?.map((item) => (
                  <li key={item} className="rounded-input bg-softPink px-4 py-2 text-body text-ink">
                    {item}
                  </li>
                ))}
              </ul>
            </AsyncBoundary>
          </Card>

          <EmptyState
            icon="album"
            title="还没有相册"
            description="上传第一张照片，开始记录你们的故事"
            action={<Button icon={<Icon name="upload" size={18} />}>上传照片</Button>}
          />

          <Space gap={4} wrap className="mt-6">
            <Button onClick={() => toast.success('保存成功')}>success Toast</Button>
            <Button onClick={() => toast.error('提交失败')}>error Toast</Button>
            <Button onClick={() => setDialogOpen(true)}>Dialog</Button>
            <Button onClick={() => setModalOpen(true)}>Modal</Button>
            <Button
              variant="danger"
              onClick={async () => {
                const ok = await confirm({
                  title: '确定删除这条回忆吗？',
                  content: '删除后不可恢复',
                  danger: true,
                })
                toast.info(ok ? '已确认删除' : '已取消')
              }}
            >
              命令式 Confirm
            </Button>
          </Space>

          <div className="mt-6 flex items-center gap-4">
            <Switch checked={switchOn} onChange={setSwitchOn} label="定时发送" />
            <Caption>定时发送（D6：Switch + 原生 datetime-local）</Caption>
            <DatePicker withTime value="" disabled={!switchOn} aria-label="定时时间" />
          </div>

          <Dialog
            open={dialogOpen}
            title="确认保存？"
            content="保存后将同步到你们的空间。"
            onCancel={() => setDialogOpen(false)}
            onConfirm={() => {
              setDialogOpen(false)
              toast.success('已保存')
            }}
          />
          <Modal
            open={modalOpen}
            onClose={() => setModalOpen(false)}
            title="自定义弹窗"
            footer={<Button onClick={() => setModalOpen(false)}>知道了</Button>}
          >
            <Text>ESC、遮罩点击、滚动锁定与焦点归还均已实现。</Text>
          </Modal>
        </Section>

        <footer className="pb-section text-center">
          <Caption>
            每屏一个主任务、一个主按钮 · 交互热区 ≥44px · 状态可见（加载 / 空 / 错误 / 成功）
          </Caption>
        </footer>
      </div>
    </main>
  )
}

export default Showcase
