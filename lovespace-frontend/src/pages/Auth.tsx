import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { AuthShell } from '../components/layout/AuthShell'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Field } from '../components/ui/Field'
import { Form } from '../components/ui/Form'
import { Input } from '../components/ui/Input'
import { useToast } from '../components/ui/Toast'
import { Icon } from '../components/common/Icon'
import { useForm } from '../hooks/useForm'
import { useAuthStore } from '../stores/authStore'
import { cx } from '../lib/cx'

const CN_MOBILE = /^1[3-9]\d{9}$/

type Tab = 'login' | 'register'

/** 画板 01：登录 / 注册合并为同一页 Tab（D6 表单全部走 useForm） */
export default function Auth({ initialTab = 'login' }: { initialTab?: Tab }) {
  const [tab, setTab] = useState<Tab>(initialTab)

  return (
    <AuthShell>
      <Card padding="lg">
        <div
          role="tablist"
          aria-label="登录或注册"
          className="flex gap-2 rounded-chip bg-softPink p-1"
        >
          {(
            [
              { key: 'login' as Tab, label: '登录' },
              { key: 'register' as Tab, label: '注册' },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              role="tab"
              aria-selected={tab === item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={cx(
                'min-h-11 flex-1 rounded-chip text-body transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
                tab === item.key
                  ? 'bg-surface font-medium text-brand-deep shadow-card'
                  : 'text-secondary hover:text-ink',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="mt-8">
          {tab === 'login' ? (
            <LoginPanel onSwitch={() => setTab('register')} />
          ) : (
            <RegisterPanel onSwitch={() => setTab('login')} />
          )}
        </div>

        <div className="mt-8">
          <div className="flex items-center gap-3 text-caption text-muted">
            <span className="h-px flex-1 bg-subtle" />
            或使用以下方式
            <span className="h-px flex-1 bg-subtle" />
          </div>
          <Button
            variant="secondary"
            block
            className="mt-4"
            icon={<Icon name="chat" size={18} />}
            disabled
          >
            使用微信快速登录（即将支持）
          </Button>
          <p className="mt-6 text-center text-caption text-muted">
            登录即表示同意《用户协议》与《隐私政策》
          </p>
        </div>
      </Card>
    </AuthShell>
  )
}

function LoginPanel({ onSwitch }: { onSwitch: () => void }) {
  const navigate = useNavigate()
  const location = useLocation()
  const toast = useToast()
  const login = useAuthStore((s) => s.login)

  const form = useForm({
    initialValues: { phone: '', password: '', remember: true },
    rules: {
      phone: {
        required: '请输入手机号',
        pattern: { value: CN_MOBILE, message: '请输入有效的 11 位手机号' },
      },
      password: { required: '请输入密码' },
    },
    onSubmit: async (values) => {
      await login(values.phone, values.password, values.remember)
      toast.success('登录成功')
      const from = (location.state as { from?: string } | null)?.from
      navigate(from && from !== '/login' ? from : '/couple', { replace: true })
    },
  })

  return (
    <>
      <h1 className="text-pageTitle text-ink">欢迎回来</h1>
      <p className="mt-1 text-body text-secondary">用手机号与密码进入你们的空间</p>

      <Form className="mt-6" onSubmit={form.handleSubmit} noValidate>
        <Field label="手机号" htmlFor="login-phone" required error={form.errors.phone}>
          <Input
            id="login-phone"
            type="tel"
            inputMode="tel"
            maxLength={11}
            autoComplete="tel"
            placeholder="请输入手机号"
            {...form.getInputProps('phone')}
            invalid={Boolean(form.errors.phone)}
          />
        </Field>

        <Field label="密码" htmlFor="login-password" required error={form.errors.password}>
          <PasswordInput
            id="login-password"
            autoComplete="current-password"
            placeholder="请输入密码"
            value={form.values.password}
            onChange={(value) => form.setValue('password', value)}
            onBlur={() => form.handleBlur('password')}
            invalid={Boolean(form.errors.password)}
          />
        </Field>

        <div className="flex items-center justify-between">
          <label className="flex min-h-11 cursor-pointer items-center gap-2 text-caption text-secondary">
            <input
              type="checkbox"
              checked={form.values.remember}
              onChange={(event) => form.setValue('remember', event.target.checked)}
              className="h-4 w-4 accent-brand"
            />
            记住我
          </label>
          <button
            type="button"
            onClick={() => toast.info('找回密码请联系空间管理员重置')}
            className="min-h-11 text-caption text-brand-deep hover:text-ink"
          >
            忘记密码？
          </button>
        </div>

        {form.submitError ? (
          <p role="alert" className="text-caption text-error">
            {form.submitError}
          </p>
        ) : null}

        <Button type="submit" block size="lg" loading={form.isSubmitting}>
          登录
        </Button>

        <p className="text-center text-caption text-secondary">
          还没有属于你们的空间？
          <button type="button" onClick={onSwitch} className="ml-1 font-medium text-brand-deep">
            立即创建一个
          </button>
        </p>
      </Form>
    </>
  )
}

function RegisterPanel({ onSwitch }: { onSwitch: () => void }) {
  const toast = useToast()
  const register = useAuthStore((s) => s.register)

  const form = useForm({
    initialValues: { phone: '', username: '', password: '', confirmPassword: '' },
    rules: {
      phone: {
        required: '请输入手机号',
        pattern: { value: CN_MOBILE, message: '请输入有效的 11 位手机号' },
      },
      username: { required: '请输入昵称', max: 20 },
      password: { required: '请输入密码', min: 6 },
      confirmPassword: {
        required: '请再次输入密码',
        validate: (value, values) =>
          value === values.password ? undefined : '两次输入的密码不一致',
      },
    },
    onSubmit: async (values) => {
      await register(values.phone, values.username.trim(), values.password)
      toast.success('注册成功，请登录')
      onSwitch()
    },
  })

  return (
    <>
      <h1 className="text-pageTitle text-ink">创建你们的空间</h1>
      <p className="mt-1 text-body text-secondary">先创建账号，再邀请 TA 一起记录</p>

      <Form className="mt-6" onSubmit={form.handleSubmit} noValidate>
        <Field label="手机号" htmlFor="register-phone" required error={form.errors.phone}>
          <Input
            id="register-phone"
            type="tel"
            inputMode="tel"
            maxLength={11}
            autoComplete="tel"
            placeholder="11 位手机号（用于登录）"
            {...form.getInputProps('phone')}
            invalid={Boolean(form.errors.phone)}
          />
        </Field>

        <Field
          label="昵称"
          htmlFor="register-username"
          required
          error={form.errors.username}
          hint="展示给对方的名字，可在个人资料中修改"
        >
          <Input
            id="register-username"
            autoComplete="nickname"
            placeholder="比如：小满"
            {...form.getInputProps('username')}
            invalid={Boolean(form.errors.username)}
          />
        </Field>

        <Field
          label="密码"
          htmlFor="register-password"
          required
          error={form.errors.password}
          hint="至少 6 位"
        >
          <PasswordInput
            id="register-password"
            autoComplete="new-password"
            placeholder="请输入密码"
            value={form.values.password}
            onChange={(value) => form.setValue('password', value)}
            onBlur={() => form.handleBlur('password')}
            invalid={Boolean(form.errors.password)}
          />
        </Field>

        <Field
          label="确认密码"
          htmlFor="register-confirm"
          required
          error={form.errors.confirmPassword}
        >
          <PasswordInput
            id="register-confirm"
            autoComplete="new-password"
            placeholder="请再次输入密码"
            value={form.values.confirmPassword}
            onChange={(value) => form.setValue('confirmPassword', value)}
            onBlur={() => form.handleBlur('confirmPassword')}
            invalid={Boolean(form.errors.confirmPassword)}
          />
        </Field>

        {form.submitError ? (
          <p role="alert" className="text-caption text-error">
            {form.submitError}
          </p>
        ) : null}

        <Button type="submit" block size="lg" loading={form.isSubmitting}>
          注册
        </Button>

        <p className="text-center text-caption text-secondary">
          已经有账号？
          <button type="button" onClick={onSwitch} className="ml-1 font-medium text-brand-deep">
            去登录
          </button>
        </p>
      </Form>
    </>
  )
}

/** 密码输入：原生 input + 显隐切换（不自建表单库 / 不引入图标库） */
function PasswordInput({
  id,
  value,
  onChange,
  onBlur,
  invalid,
  placeholder,
  autoComplete,
}: {
  id: string
  value: string
  onChange: (value: string) => void
  onBlur: () => void
  invalid: boolean
  placeholder: string
  autoComplete: string
}) {
  const [visible, setVisible] = useState(false)
  return (
    <Input
      id={id}
      type={visible ? 'text' : 'password'}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      onBlur={onBlur}
      invalid={invalid}
      placeholder={placeholder}
      autoComplete={autoComplete}
      aria-invalid={invalid || undefined}
      suffix={
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? '隐藏密码' : '显示密码'}
          className="flex min-h-11 min-w-8 items-center justify-center text-muted hover:text-ink"
        >
          <Icon name="eye" size={18} />
        </button>
      }
    />
  )
}
