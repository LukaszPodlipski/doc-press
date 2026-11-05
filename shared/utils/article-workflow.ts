import type { Role } from './roles'

export const ARTICLE_STATUSES = ['draft', 'in_review', 'rejected', 'published'] as const
export type ArticleStatus = (typeof ARTICLE_STATUSES)[number]

export const REVIEW_DECISIONS = ['approved', 'rejected'] as const
export type ReviewDecision = (typeof REVIEW_DECISIONS)[number]

export type WorkflowAction = 'submit' | 'approve' | 'reject'

const TRANSITIONS: Record<
  WorkflowAction,
  { role: Role; from: ArticleStatus[]; to: ArticleStatus }
> = {
  submit: { role: 'doctor', from: ['draft', 'rejected'], to: 'in_review' },
  approve: { role: 'reviewer', from: ['in_review'], to: 'published' },
  reject: { role: 'reviewer', from: ['in_review'], to: 'rejected' },
}

export const EDITABLE_STATUSES: readonly ArticleStatus[] = ['draft', 'rejected']

export function isEditable(status: ArticleStatus) {
  return EDITABLE_STATUSES.includes(status)
}

export function actionRole(action: WorkflowAction): Role {
  return TRANSITIONS[action].role
}

export function nextStatus(status: ArticleStatus, action: WorkflowAction): ArticleStatus | null {
  const transition = TRANSITIONS[action]
  return transition.from.includes(status) ? transition.to : null
}

export function availableActions(role: Role, status: ArticleStatus): WorkflowAction[] {
  return (Object.keys(TRANSITIONS) as WorkflowAction[]).filter(
    (action) => TRANSITIONS[action].role === role && nextStatus(status, action) !== null,
  )
}

export const ARTICLE_STATUS_LABELS: Record<ArticleStatus, string> = {
  draft: 'Szkic',
  in_review: 'W recenzji',
  rejected: 'Do poprawy',
  published: 'Opublikowany',
}
