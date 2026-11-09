import type { ReactNode } from 'react'
import { Tag } from '../../components/ui/Tag'
import { formatDate, formatDateTime } from '../../lib/format'
import type { AdminCrudConfig } from './AdminCrudPage'
import type { User } from '../../services/auth'
import { deleteAdminUser, fetchAdminUsers } from '../../services/admin/users'
import { fetchAdminCouples, forceSeparateCouple } from '../../services/admin/couples'
import type { AdminCoupleItem } from '../../services/admin/couples'
import { deleteAdminTimelineRecord, fetchAdminTimelineRecords } from '../../services/admin/timeline'
import type { AdminTimelineRecord } from '../../services/admin/timeline'
import { deleteAdminAlbum, fetchAdminAlbums } from '../../services/admin/albums'
import type { AdminAlbum } from '../../services/admin/albums'
import { deleteAdminMessage, fetchAdminMessages } from '../../services/admin/messages'
import type { AdminMessage } from '../../services/admin/messages'
import { deleteAdminPlan, fetchAdminPlans } from '../../services/admin/plans'
import type { AdminPlan } from '../../services/admin/plans'
import { deleteAdminMemorialDay, fetchAdminMemorialDays } from '../../services/admin/memorial'
import type { AdminMemorialDay } from '../../services/admin/memorial'
import {
  deleteAdminLoveQaDocument,
  fetchAdminLoveQaConversations,
  fetchAdminLoveQaDocuments,
} from '../../services/admin/loveQa'
import type { AdminLoveQaConversation, AdminLoveQaDocument } from '../../services/admin/loveQa'
import { unwrap } from '../../lib/api'

/**
 * 后台 CRUD 配置集中维护（D4：设计稿外的内部规范）。
 * 与清单 6.11 的 adminConfigs/*.ts 一一对应，合并为单文件以保持同构配置可对比。
 */

const muted = (value: ReactNode) => <span className="text-muted">{value}</span>

export const usersConfig: AdminCrudConfig<User> = {
  title: '用户管理',
  description: '查看注册用户、角色与状态',
  resource: 'users',
  searchPlaceholder: '昵称 / 手机号',
  fetchPage: async ({ page, pageSize, keyword }) =>
    unwrap(
      await fetchAdminUsers({ keyword: keyword || undefined, page, pageSize }),
      '加载用户失败',
    ),
  rowKey: (row) => row.id,
  columns: [
    { key: 'name', title: '昵称', render: (row) => row.username || '—' },
    { key: 'phone', title: '手机号', render: (row) => row.phone || '—' },
    {
      key: 'role',
      title: '角色',
      render: (row) => (
        <Tag tone={row.role === 1 ? 'brand' : 'neutral'} className="min-h-7 px-2">
          {row.role === 1 ? '管理员' : '用户'}
        </Tag>
      ),
    },
    {
      key: 'status',
      title: '状态',
      render: (row) => (row.status === 1 ? '正常' : `状态 ${row.status ?? '—'}`),
    },
    { key: 'createdAt', title: '注册时间', render: (row) => muted(formatDate(row.createdAt)) },
  ],
  rowActions: [
    {
      label: '删除',
      danger: true,
      run: async (row) => {
        unwrap(await deleteAdminUser(row.id), '删除失败')
      },
    },
  ],
}

export const couplesConfig: AdminCrudConfig<AdminCoupleItem> = {
  title: '情侣关系',
  description: '查看绑定关系，必要时强制解除',
  resource: 'couples',
  searchPlaceholder: '昵称 / 手机号',
  fetchPage: async ({ page, pageSize, keyword }) =>
    unwrap(
      await fetchAdminCouples({ keyword: keyword || undefined, page, pageSize }),
      '加载情侣失败',
    ),
  rowKey: (row) => row.id,
  columns: [
    {
      key: 'pair',
      title: '双方',
      render: (row) =>
        `${row.user1Name || row.user1Phone || row.userId1} · ${row.user2Name || row.user2Phone || row.userId2}`,
    },
    { key: 'startDate', title: '开始日', render: (row) => muted(formatDate(row.startDate)) },
    {
      key: 'status',
      title: '状态',
      render: (row) => (
        <Tag tone={row.status === 1 ? 'success' : 'neutral'} className="min-h-7 px-2">
          {row.status === 1 ? '交往中' : `状态 ${row.status}`}
        </Tag>
      ),
    },
    { key: 'createdAt', title: '绑定时间', render: (row) => muted(formatDate(row.createdAt)) },
  ],
  rowActions: [
    {
      label: '强制解除',
      danger: true,
      hidden: (row) => row.status !== 1,
      run: async (row) => {
        unwrap(await forceSeparateCouple(row.id), '解除失败')
      },
    },
  ],
}

export const timelineConfig: AdminCrudConfig<AdminTimelineRecord> = {
  title: '时间轴记录',
  description: '按创建时间倒序，可删除违规内容',
  resource: 'timeline',
  searchPlaceholder: '关键字（当前仅支持分页）',
  fetchPage: async ({ page, pageSize }) =>
    unwrap(await fetchAdminTimelineRecords({ page, pageSize }), '加载记录失败'),
  rowKey: (row) => row.id,
  columns: [
    { key: 'date', title: '记录日期', render: (row) => formatDate(row.recordDate) },
    { key: 'content', title: '内容', render: (row) => row.content || '—' },
    { key: 'mood', title: '心情', render: (row) => muted(row.mood || '—') },
    {
      key: 'visibility',
      title: '可见',
      render: (row) => (row.visibility === 1 ? '仅自己' : '双方'),
    },
    { key: 'createdAt', title: '创建时间', render: (row) => muted(formatDateTime(row.createdAt)) },
  ],
  rowActions: [
    {
      label: '删除',
      danger: true,
      run: async (row) => {
        unwrap(await deleteAdminTimelineRecord(row.id), '删除失败')
      },
    },
  ],
}

export const albumsConfig: AdminCrudConfig<AdminAlbum> = {
  title: '相册管理',
  description: '点击行查看照片列表',
  resource: 'albums',
  fetchPage: async ({ page, pageSize }) =>
    unwrap(await fetchAdminAlbums({ page, pageSize }), '加载相册失败'),
  rowKey: (row) => row.id,
  columns: [
    { key: 'name', title: '相册名称', render: (row) => row.name || '—' },
    { key: 'couple', title: '情侣 ID', render: (row) => muted(row.coupleId) },
    { key: 'createdAt', title: '创建时间', render: (row) => muted(formatDateTime(row.createdAt)) },
  ],
  rowActions: [
    {
      label: '删除',
      danger: true,
      run: async (row) => {
        unwrap(await deleteAdminAlbum(row.id), '删除失败')
      },
    },
  ],
}

export const messagesConfig: AdminCrudConfig<AdminMessage> = {
  title: '私信管理',
  description: '查看消息内容与撤回状态',
  resource: 'messages',
  fetchPage: async ({ page, pageSize }) =>
    unwrap(await fetchAdminMessages({ page, pageSize }), '加载消息失败'),
  rowKey: (row) => row.id,
  columns: [
    { key: 'content', title: '内容', render: (row) => row.content || '—' },
    { key: 'sender', title: '发送者', render: (row) => muted(row.senderId) },
    { key: 'receiver', title: '接收者', render: (row) => muted(row.receiverId) },
    {
      key: 'state',
      title: '状态',
      render: (row) => (row.isRetracted === 1 ? '已撤回' : row.isRead === 1 ? '已读' : '未读'),
    },
    { key: 'createdAt', title: '时间', render: (row) => muted(formatDateTime(row.createdAt)) },
  ],
  rowActions: [
    {
      label: '删除',
      danger: true,
      run: async (row) => {
        unwrap(await deleteAdminMessage(row.id), '删除失败')
      },
    },
  ],
}

export const plansConfig: AdminCrudConfig<AdminPlan> = {
  title: '共同计划',
  description: '查看计划标题与状态',
  resource: 'plans',
  fetchPage: async ({ page, pageSize }) =>
    unwrap(await fetchAdminPlans({ page, pageSize }), '加载计划失败'),
  rowKey: (row) => row.id,
  columns: [
    { key: 'title', title: '标题', render: (row) => row.title || '—' },
    { key: 'status', title: '状态', render: (row) => muted(row.status || '—') },
    { key: 'couple', title: '情侣 ID', render: (row) => muted(row.coupleId) },
    { key: 'createdAt', title: '创建时间', render: (row) => muted(formatDateTime(row.createdAt)) },
  ],
  rowActions: [
    {
      label: '删除',
      danger: true,
      run: async (row) => {
        unwrap(await deleteAdminPlan(row.id), '删除失败')
      },
    },
  ],
}

export const memorialConfig: AdminCrudConfig<AdminMemorialDay> = {
  title: '纪念日',
  description: '查看与清理纪念日数据',
  resource: 'memorial',
  fetchPage: async ({ page, pageSize }) =>
    unwrap(await fetchAdminMemorialDays({ page, pageSize }), '加载纪念日失败'),
  rowKey: (row) => row.id,
  columns: [
    { key: 'name', title: '名称', render: (row) => row.name || '—' },
    { key: 'date', title: '日期', render: (row) => formatDate(row.memorialDate) },
    { key: 'desc', title: '备注', render: (row) => muted(row.description || '—') },
    { key: 'couple', title: '情侣 ID', render: (row) => muted(row.coupleId) },
  ],
  rowActions: [
    {
      label: '删除',
      danger: true,
      run: async (row) => {
        unwrap(await deleteAdminMemorialDay(row.id), '删除失败')
      },
    },
  ],
}

export const loveQaDocumentsConfig: AdminCrudConfig<AdminLoveQaDocument> = {
  title: '知识库文档',
  description: 'RAG 入库状态与片段数',
  resource: 'loveqa-documents',
  fetchPage: async ({ page, pageSize }) =>
    unwrap(await fetchAdminLoveQaDocuments({ page, pageSize }), '加载文档失败'),
  rowKey: (row) => row.documentId,
  columns: [
    { key: 'title', title: '标题', render: (row) => row.title || '未命名' },
    { key: 'scope', title: '范围', render: (row) => muted(row.scope || '—') },
    {
      key: 'status',
      title: '状态',
      render: (row) => (
        <Tag tone={row.status === 'READY' ? 'success' : 'warning'} className="min-h-7 px-2">
          {row.status || '—'}
        </Tag>
      ),
    },
    { key: 'chunks', title: '片段数', render: (row) => String(row.chunkCount ?? 0) },
    { key: 'createdAt', title: '入库时间', render: (row) => muted(formatDateTime(row.createdAt)) },
  ],
  rowActions: [
    {
      label: '删除',
      danger: true,
      run: async (row) => {
        unwrap(await deleteAdminLoveQaDocument(row.documentId), '删除失败')
      },
    },
  ],
}

export const loveQaConversationsConfig: AdminCrudConfig<AdminLoveQaConversation> = {
  title: '问答会话',
  description: '仅查看，不提供删除接口',
  resource: 'loveqa-conversations',
  fetchPage: async ({ page, pageSize }) =>
    unwrap(await fetchAdminLoveQaConversations({ page, pageSize }), '加载会话失败'),
  rowKey: (row) => row.conversationId,
  columns: [
    { key: 'title', title: '标题', render: (row) => row.title || '未命名对话' },
    { key: 'user', title: '用户 ID', render: (row) => muted(row.userId) },
    { key: 'updatedAt', title: '最近更新', render: (row) => muted(formatDateTime(row.updatedAt)) },
  ],
}
