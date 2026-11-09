import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { Spinner } from '../../components/ui/Spinner'
import { useToast } from '../../components/ui/Toast'
import { useConfirm } from '../../components/common/ConfirmDialog'
import { Icon } from '../../components/common/Icon'
import { PlanList } from '../../components/feature/plan/PlanList'
import { PlanDetail } from '../../components/feature/plan/PlanDetail'
import { PlanForm } from '../../components/feature/plan/PlanForm'
import { useCoupleInfo } from '../../hooks/useCouple'
import { usePlans } from '../../hooks/usePlans'
import { deletePlan, getPlanTasks, listPlans, updatePlan } from '../../services/plan'
import type { Plan } from '../../services/plan'
import { queryKeys } from '../../lib/queryKeys'
import { unwrap } from '../../lib/api'
import { computeTaskProgressPercent } from '../../utils/planProgress'
import { useAuthStore } from '../../stores/authStore'

/** 画板 07 · 共同计划：左列表 + 右详情（任务 / 消费 / 进度） */
export default function PlanPage() {
  const me = useAuthStore((s) => s.user)
  const toast = useToast()
  const confirm = useConfirm()
  const queryClient = useQueryClient()
  const { data: couple, isPending } = useCoupleInfo()
  const coupleId = couple?.bindingId ?? null
  const plansQuery = usePlans(coupleId)
  const plans = useMemo(() => plansQuery.data ?? [], [plansQuery.data])

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [planFormOpen, setPlanFormOpen] = useState(false)
  const [editingPlan, setEditingPlan] = useState<Plan | null>(null)

  // 默认选中第一个计划；被删除后回落到第一个
  useEffect(() => {
    if (plans.length === 0) {
      setSelectedId(null)
      return
    }
    setSelectedId((prev) => (prev && plans.some((plan) => plan.id === prev) ? prev : plans[0].id))
  }, [plans])

  const selectedPlan = useMemo(
    () => plans.find((plan) => plan.id === selectedId) ?? null,
    [plans, selectedId],
  )

  const invalidatePlans = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.plan.list(coupleId ?? '') })

  /** 任务变动后：刷新列表并按任务完成度回写 progress（保持旧行为） */
  const handleChanged = async () => {
    await queryClient.invalidateQueries({ queryKey: ['plan'] })
    if (!coupleId || !selectedId) return
    try {
      const fresh = unwrap(await listPlans(coupleId), '刷新计划失败')
      const plan = fresh.find((item) => item.id === selectedId)
      if (!plan) return
      const pct = computeTaskProgressPercent(getPlanTasks(plan))
      if (pct == null || pct === plan.progress) return
      await updatePlan(plan.id, { progress: pct })
      await queryClient.invalidateQueries({ queryKey: ['plan'] })
    } catch {
      /* 进度同步失败不打断交互 */
    }
  }

  const removePlan = useMutation({
    mutationFn: async (plan: Plan) => unwrap(await deletePlan(plan.id), '删除失败'),
    onSuccess: async () => {
      toast.success('已删除计划')
      await invalidatePlans()
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : '删除失败'),
  })

  const onDeletePlan = async (plan: Plan) => {
    const ok = await confirm({
      title: `删除计划「${plan.title}」？`,
      content: '计划下的任务与消费记录会一起删除，且无法恢复。',
      confirmText: '删除',
      danger: true,
    })
    if (ok) removePlan.mutate(plan)
  }

  if (isPending) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-3 text-body text-secondary">
        <Spinner /> 正在加载共同计划…
      </div>
    )
  }

  if (!coupleId) {
    return (
      <Card padding="lg">
        <EmptyState
          icon="heart"
          title="还没有绑定另一半"
          description="绑定后才能一起做计划"
          action={
            <Link to="/couple">
              <Button>去绑定</Button>
            </Link>
          }
        />
      </Card>
    )
  }

  return (
    <div className="grid grid-cols-[340px_minmax(0,1fr)] items-start gap-section pb-4">
      <div className="sticky top-24">
        <PlanList
          plans={plans}
          selectedId={selectedId}
          onSelect={(plan) => setSelectedId(plan.id)}
          onCreate={() => {
            setEditingPlan(null)
            setPlanFormOpen(true)
          }}
        />
      </div>

      <section className="min-w-0">
        {plansQuery.isPending ? (
          <div className="flex min-h-[40vh] items-center justify-center gap-3 text-body text-secondary">
            <Spinner /> 加载计划…
          </div>
        ) : selectedPlan ? (
          <PlanDetail
            plan={selectedPlan}
            meId={me?.id ?? ''}
            meName={me?.username ?? '我'}
            partnerId={couple?.partner?.id}
            partnerName={couple?.partner?.username}
            onEditPlan={() => {
              setEditingPlan(selectedPlan)
              setPlanFormOpen(true)
            }}
            onDeletePlan={() => void onDeletePlan(selectedPlan)}
            onChanged={() => void handleChanged()}
          />
        ) : (
          <Card padding="lg">
            <EmptyState
              icon="makePlan"
              title="还没有共同计划"
              description="把想一起完成的事写下来，从一件小事开始"
              action={
                <Button
                  icon={<Icon name="plus" size={16} />}
                  onClick={() => {
                    setEditingPlan(null)
                    setPlanFormOpen(true)
                  }}
                >
                  新建计划
                </Button>
              }
            />
          </Card>
        )}
      </section>

      {planFormOpen ? (
        <PlanForm
          open
          coupleId={coupleId}
          plan={editingPlan}
          onClose={() => {
            setPlanFormOpen(false)
            setEditingPlan(null)
          }}
          onSaved={() => void invalidatePlans()}
        />
      ) : null}
    </div>
  )
}
