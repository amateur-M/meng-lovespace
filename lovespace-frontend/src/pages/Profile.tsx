import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Field } from '../components/ui/Field'
import { Form } from '../components/ui/Form'
import { Input } from '../components/ui/Input'
import { Modal } from '../components/ui/Modal'
import { Select } from '../components/ui/Select'
import { DatePicker } from '../components/ui/DatePicker'
import { Switch } from '../components/ui/Switch'
import { Avatar } from '../components/ui/Avatar'
import { Tag } from '../components/ui/Tag'
import { useToast } from '../components/ui/Toast'
import { Icon } from '../components/common/Icon'
import { useConfirm } from '../components/common/ConfirmDialog'
import { useForm } from '../hooks/useForm'
import { useCoupleInfo } from '../hooks/useCouple'
import { useAuthStore } from '../stores/authStore'
import { changePassword } from '../services/auth'
import { updateCoupleStartDate } from '../services/couple'
import { queryKeys } from '../lib/queryKeys'
import { useQueryClient } from '@tanstack/react-query'
import { formatDate, formatShortDate } from '../lib/format'
import { toInputDateValue } from '../lib/date'
import { resolveMediaUrl } from '../utils/mediaUrl'

const GENDER_OPTIONS = [
  { label: '男', value: '1' },
  { label: '女', value: '2' },
  { label: '保密', value: '0' },
]

const PREFS_KEY = 'ls_profile_prefs'

type Prefs = { memorialReminder: boolean; messageNotice: boolean; weeklyDigest: boolean }

const DEFAULT_PREFS: Prefs = { memorialReminder: true, messageNotice: true, weeklyDigest: false }

function loadPrefs(): Prefs {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY)
    if (!raw) return DEFAULT_PREFS
    return { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<Prefs>) }
  } catch {
    return DEFAULT_PREFS
  }
}

/** 画板 11 · 个人信息：资料、关系、提醒偏好、账号安全 */
export default function Profile() {
  const navigate = useNavigate()
  const toast = useToast()
  const confirm = useConfirm()
  const queryClient = useQueryClient()
  const user = useAuthStore((s) => s.user)
  const updateProfile = useAuthStore((s) => s.updateProfile)
  const uploadAvatar = useAuthStore((s) => s.uploadAvatar)
  const logout = useAuthStore((s) => s.logout)
  const { data: couple } = useCoupleInfo()

  const [editOpen, setEditOpen] = useState(false)
  const [dateOpen, setDateOpen] = useState(false)
  const [passwordOpen, setPasswordOpen] = useState(false)
  const [avatarLoading, setAvatarLoading] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const [prefs, setPrefs] = useState<Prefs>(loadPrefs)

  useEffect(() => {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs))
  }, [prefs])

  const editForm = useForm({
    initialValues: {
      username: user?.username ?? '',
      email: user?.email ?? '',
      gender: user?.gender != null ? String(user.gender) : '',
      birthday: toInputDateValue(user?.birthday),
    },
    rules: {
      username: { required: '请输入昵称', max: 20 },
      email: {
        validate: (value) =>
          !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? undefined : '邮箱格式不正确',
      },
    },
    onSubmit: async (values) => {
      await updateProfile({
        username: values.username.trim(),
        email: values.email.trim(),
        gender: values.gender === '' ? null : Number(values.gender),
        birthday: values.birthday || null,
      })
      toast.success('个人信息已更新')
      setEditOpen(false)
    },
  })

  const dateForm = useForm({
    initialValues: { startDate: toInputDateValue(couple?.startDate) },
    rules: { startDate: { required: '请选择恋爱开始日' } },
    onSubmit: async (values) => {
      const resp = await updateCoupleStartDate(values.startDate)
      if (resp.code !== 0) throw new Error(resp.message || '更新失败')
      toast.success('恋爱开始日已更新')
      setDateOpen(false)
      await queryClient.invalidateQueries({ queryKey: queryKeys.couple.info() })
    },
  })

  const passwordForm = useForm({
    initialValues: { oldPassword: '', newPassword: '', confirmPassword: '' },
    rules: {
      oldPassword: { required: '请输入当前密码' },
      newPassword: {
        required: '请输入新密码',
        min: 6,
        max: 72,
        validate: (value, values) =>
          value && value === values.oldPassword ? '新密码不能与当前密码相同' : undefined,
      },
      confirmPassword: {
        required: '请再次输入新密码',
        validate: (value, values) =>
          value !== values.newPassword ? '两次输入的密码不一致' : undefined,
      },
    },
    onSubmit: async (values) => {
      const resp = await changePassword({
        oldPassword: values.oldPassword,
        newPassword: values.newPassword,
      })
      if (resp.code !== 0) throw new Error(resp.message || '修改失败，请重试')
      toast.success('密码已更新，下次登录请使用新密码')
      setPasswordOpen(false)
    },
  })

  const onPickAvatar = async (file: File | undefined) => {
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error('仅支持 jpg / png / webp 格式')
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error('头像大小不能超过 2MB')
      return
    }
    setAvatarLoading(true)
    try {
      await uploadAvatar(file)
      toast.success('头像已更新')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '头像上传失败')
    } finally {
      setAvatarLoading(false)
    }
  }

  const onOpenEdit = () => {
    editForm.reset({
      username: user?.username ?? '',
      email: user?.email ?? '',
      gender: user?.gender != null ? String(user.gender) : '',
      birthday: toInputDateValue(user?.birthday),
    })
    setEditOpen(true)
  }

  const onOpenDate = () => {
    dateForm.reset({ startDate: toInputDateValue(couple?.startDate) })
    setDateOpen(true)
  }

  const onLogout = async () => {
    const ok = await confirm({
      title: '退出登录？',
      content: '退出后需要重新输入手机号与密码。',
      confirmText: '退出登录',
      danger: true,
    })
    if (!ok) return
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="flex flex-col gap-card pb-4">
      <Card padding="lg">
        <div className="flex items-center gap-5">
          <div className="relative">
            <Avatar
              src={resolveMediaUrl(user?.avatarUrl) || undefined}
              name={user?.username ?? '小满'}
              size={72}
            />
            <button
              type="button"
              aria-label="更换头像"
              onClick={() => fileRef.current?.click()}
              disabled={avatarLoading}
              className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-chip border border-subtle bg-surface text-brand-deep shadow-card hover:bg-softPink disabled:opacity-60"
            >
              <Icon name="upload" size={14} />
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(event) => void onPickAvatar(event.target.files?.[0])}
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-3">
              <h2 className="text-pageTitle text-ink">{user?.username ?? '未设置昵称'}</h2>
              <Tag tone="brand" className="min-h-8 px-3">
                空间成员
              </Tag>
            </div>
            <p className="mt-1 text-body text-secondary">
              {couple?.partner?.username
                ? `和${couple.partner.username}在一起 · 第 ${couple.relationshipDays} 天`
                : '还没有绑定另一半'}
              {user?.createdAt ? ` · 空间创建于 ${formatDate(user.createdAt, 'YYYY 年 M 月')}` : ''}
            </p>
          </div>

          <Button variant="secondary" onClick={onOpenEdit}>
            编辑资料
          </Button>
        </div>
      </Card>

      <div className="grid grid-cols-2 items-start gap-card">
        <Card padding="lg">
          <h3 className="text-cardTitle text-ink">基本信息</h3>
          <dl className="mt-4 flex flex-col gap-4">
            <InfoRow label="昵称" value={user?.username ?? '—'} />
            <InfoRow label="手机号" value={user?.phone ? maskPhone(user.phone) : '—'} />
            <InfoRow label="邮箱" value={user?.email || '未填写'} />
            <InfoRow
              label="生日"
              value={user?.birthday ? formatShortDate(user.birthday) : '未填写'}
            />
          </dl>
        </Card>

        <Card padding="lg">
          <h3 className="text-cardTitle text-ink">我们在一起的日子</h3>
          <p className="mt-4 flex items-baseline gap-2">
            <span className="font-numeral text-numeral font-semibold text-brand">
              {couple?.relationshipDays ?? 0}
            </span>
            <span className="text-body text-secondary">天</span>
          </p>
          <p className="mt-1 text-body text-secondary">
            {couple?.startDate ? formatDate(couple.startDate) : '还没有设置开始日'}
          </p>
          <Button variant="secondary" size="sm" className="mt-4" onClick={onOpenDate}>
            修改开始日
          </Button>
        </Card>
      </div>

      <Card padding="lg">
        <h3 className="text-cardTitle text-ink">消息与提醒</h3>
        <p className="mt-1 text-caption text-muted">偏好保存在本机；站内推送能力待后续接入</p>
        <ul className="mt-4 flex flex-col">
          <PrefRow
            title="纪念日提前 7 天提醒"
            description="在纪念日到来前一周提示你准备"
            checked={prefs.memorialReminder}
            onChange={(checked) => setPrefs((prev) => ({ ...prev, memorialReminder: checked }))}
          />
          <PrefRow
            title="TA 发来新消息时通知我"
            description="仅站内提醒，不发送短信"
            checked={prefs.messageNotice}
            onChange={(checked) => setPrefs((prev) => ({ ...prev, messageNotice: checked }))}
          />
          <PrefRow
            title="每周日收到我们的回忆小结"
            description="汇总这一周的照片与回忆"
            checked={prefs.weeklyDigest}
            onChange={(checked) => setPrefs((prev) => ({ ...prev, weeklyDigest: checked }))}
          />
        </ul>
      </Card>

      <Card padding="lg">
        <h3 className="text-cardTitle text-ink">账号与安全</h3>
        <ul className="mt-2 flex flex-col">
          <ActionRow
            icon="lock"
            label="修改密码"
            hint="为了账号安全，建议定期更换"
            onClick={() => {
              passwordForm.reset()
              setPasswordOpen(true)
            }}
          />
          <ActionRow
            icon="download"
            label="导出我们所有的回忆与照片"
            hint="即将支持"
            onClick={() => toast.info('导出功能待接入')}
          />
          <ActionRow icon="logout" label="退出登录" danger onClick={() => void onLogout()} />
        </ul>
      </Card>

      <Card padding="lg">
        <h3 className="text-cardTitle text-ink">关于「小满」</h3>
        <p className="mt-2 max-w-2xl text-body leading-relaxed text-secondary">
          这个空间只属于你们两个人。照片、消息和回忆都保存在你们自己的服务器上，不会同步给任何第三方。
          需要带走或删除全部数据时，请联系空间管理员。
        </p>
      </Card>

      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="编辑资料"
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditOpen(false)}>
              取消
            </Button>
            <Button onClick={() => void editForm.handleSubmit()} loading={editForm.isSubmitting}>
              保存
            </Button>
          </>
        }
      >
        <Form onSubmit={editForm.handleSubmit} noValidate>
          <Field label="昵称" htmlFor="profile-username" required error={editForm.errors.username}>
            <Input
              id="profile-username"
              {...editForm.getInputProps('username')}
              invalid={Boolean(editForm.errors.username)}
            />
          </Field>
          <Field label="邮箱" htmlFor="profile-email" error={editForm.errors.email}>
            <Input
              id="profile-email"
              type="email"
              placeholder="选填"
              {...editForm.getInputProps('email')}
              invalid={Boolean(editForm.errors.email)}
            />
          </Field>
          <Field label="性别" htmlFor="profile-gender">
            <Select
              id="profile-gender"
              options={GENDER_OPTIONS}
              placeholder="未填写"
              value={editForm.values.gender}
              onChange={(event) => editForm.setValue('gender', event.target.value)}
            />
          </Field>
          <Field label="生日" htmlFor="profile-birthday">
            <DatePicker
              id="profile-birthday"
              value={editForm.values.birthday}
              onChange={(value) => editForm.setValue('birthday', value)}
            />
          </Field>
          {editForm.submitError ? (
            <p className="text-caption text-error">{editForm.submitError}</p>
          ) : null}
        </Form>
      </Modal>

      <Modal
        open={passwordOpen}
        onClose={() => setPasswordOpen(false)}
        title="修改密码"
        footer={
          <>
            <Button variant="ghost" onClick={() => setPasswordOpen(false)}>
              取消
            </Button>
            <Button
              onClick={() => void passwordForm.handleSubmit()}
              loading={passwordForm.isSubmitting}
            >
              确认修改
            </Button>
          </>
        }
      >
        <Form onSubmit={passwordForm.handleSubmit} noValidate>
          <Field
            label="当前密码"
            htmlFor="profile-old-password"
            required
            error={passwordForm.errors.oldPassword}
          >
            <Input
              id="profile-old-password"
              type="password"
              autoComplete="current-password"
              maxLength={72}
              placeholder="输入当前使用的密码"
              {...passwordForm.getInputProps('oldPassword')}
              invalid={Boolean(passwordForm.errors.oldPassword)}
            />
          </Field>
          <Field
            label="新密码"
            htmlFor="profile-new-password"
            required
            hint="6-72 位，建议字母与数字组合"
            error={passwordForm.errors.newPassword}
          >
            <Input
              id="profile-new-password"
              type="password"
              autoComplete="new-password"
              maxLength={72}
              placeholder="输入新密码"
              {...passwordForm.getInputProps('newPassword')}
              invalid={Boolean(passwordForm.errors.newPassword)}
            />
          </Field>
          <Field
            label="确认新密码"
            htmlFor="profile-confirm-password"
            required
            error={passwordForm.errors.confirmPassword}
          >
            <Input
              id="profile-confirm-password"
              type="password"
              autoComplete="new-password"
              maxLength={72}
              placeholder="再次输入新密码"
              {...passwordForm.getInputProps('confirmPassword')}
              invalid={Boolean(passwordForm.errors.confirmPassword)}
            />
          </Field>
          {passwordForm.submitError ? (
            <p className="text-caption text-error">{passwordForm.submitError}</p>
          ) : null}
        </Form>
      </Modal>

      <Modal
        open={dateOpen}
        onClose={() => setDateOpen(false)}
        title="恋爱开始日"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDateOpen(false)}>
              取消
            </Button>
            <Button onClick={() => void dateForm.handleSubmit()} loading={dateForm.isSubmitting}>
              保存
            </Button>
          </>
        }
      >
        <Form onSubmit={dateForm.handleSubmit} noValidate>
          <Field
            label="开始日期"
            htmlFor="profile-start-date"
            required
            error={dateForm.errors.startDate}
          >
            <DatePicker
              id="profile-start-date"
              value={dateForm.values.startDate}
              onChange={(value) => dateForm.setValue('startDate', value)}
              max={toInputDateValue(new Date())}
              invalid={Boolean(dateForm.errors.startDate)}
            />
          </Field>
          {dateForm.submitError ? (
            <p className="text-caption text-error">{dateForm.submitError}</p>
          ) : null}
        </Form>
      </Modal>
    </div>
  )
}

function maskPhone(phone: string): string {
  return phone.length === 11 ? `${phone.slice(0, 3)} **** ${phone.slice(7)}` : phone
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-subtle pb-3 last:border-0 last:pb-0">
      <dt className="text-body text-secondary">{label}</dt>
      <dd className="truncate text-body text-ink">{value}</dd>
    </div>
  )
}

function PrefRow({
  title,
  description,
  checked,
  onChange,
}: {
  title: string
  description: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <li className="flex min-h-16 items-center justify-between gap-6 border-b border-subtle py-3 last:border-0">
      <div>
        <p className="text-body text-ink">{title}</p>
        <p className="text-caption text-muted">{description}</p>
      </div>
      <Switch checked={checked} onChange={onChange} label={title} />
    </li>
  )
}

function ActionRow({
  icon,
  label,
  hint,
  danger = false,
  onClick,
}: {
  icon: 'lock' | 'download' | 'logout'
  label: string
  hint?: string
  danger?: boolean
  onClick: () => void
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className={`flex min-h-11 w-full items-center gap-3 border-b border-subtle px-1 text-left text-body hover:bg-softPink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand last:border-0 ${
          danger ? 'text-error' : 'text-ink'
        }`}
      >
        <Icon name={icon} size={18} className={danger ? 'text-error' : 'text-muted'} />
        <span className="flex-1">{label}</span>
        {hint ? <span className="text-caption text-muted">{hint}</span> : null}
        <Icon name="arrowRight" size={16} className="text-muted" />
      </button>
    </li>
  )
}
