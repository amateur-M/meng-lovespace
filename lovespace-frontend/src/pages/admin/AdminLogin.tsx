import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Field } from '../../components/ui/Field'
import { Form } from '../../components/ui/Form'
import { Input } from '../../components/ui/Input'
import { useToast } from '../../components/ui/Toast'
import { Icon } from '../../components/common/Icon'
import { useForm } from '../../hooks/useForm'
import { useAuthStore } from '../../stores/authStore'
import { isAdminUser } from '../../utils/adminRole'

/** 后台登录（D4：无设计稿，沿用 D6 表单） */
export default function AdminLogin() {
  const navigate = useNavigate()
  const toast = useToast()
  const login = useAuthStore((s) => s.login)
  const fetchProfile = useAuthStore((s) => s.fetchProfile)
  const [error, setError] = useState<string | null>(null)

  const form = useForm({
    initialValues: { phone: '', password: '' },
    rules: {
      phone: {
        required: '请输入手机号',
        pattern: { value: /^1[3-9]\d{9}$/, message: '请输入有效的 11 位手机号' },
      },
      password: { required: '请输入密码' },
    },
    onSubmit: async (values) => {
      setError(null)
      await login(values.phone, values.password)
      await fetchProfile()
      const user = useAuthStore.getState().user
      if (!isAdminUser(user?.role)) {
        await useAuthStore.getState().logout()
        setError('该账号没有管理员权限')
        return
      }
      toast.success('登录成功')
      navigate('/admin', { replace: true })
    },
  })

  return (
    <div className="flex min-h-screen min-w-[1280px] items-center justify-center bg-canvas px-page">
      <Card padding="lg" className="w-full max-w-md">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex h-10 w-10 items-center justify-center rounded-card bg-ink text-surface"
          >
            <Icon name="settings" size={20} />
          </span>
          <div>
            <h1 className="text-cardTitle text-ink">管理员登录</h1>
            <p className="text-caption text-muted">小满 · 后台管理系统</p>
          </div>
        </div>

        <Form className="mt-6" onSubmit={form.handleSubmit} noValidate>
          <Field label="手机号" htmlFor="admin-phone" required error={form.errors.phone}>
            <Input
              id="admin-phone"
              type="tel"
              inputMode="tel"
              maxLength={11}
              autoComplete="tel"
              placeholder="11 位手机号"
              {...form.getInputProps('phone')}
              invalid={Boolean(form.errors.phone)}
            />
          </Field>
          <Field label="密码" htmlFor="admin-password" required error={form.errors.password}>
            <Input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              placeholder="请输入密码"
              {...form.getInputProps('password')}
              invalid={Boolean(form.errors.password)}
            />
          </Field>

          {error || form.submitError ? (
            <p role="alert" className="text-caption text-error">
              {error ?? form.submitError}
            </p>
          ) : null}

          <Button type="submit" block size="lg" loading={form.isSubmitting}>
            登录
          </Button>
        </Form>
      </Card>
    </div>
  )
}
