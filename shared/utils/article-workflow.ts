import type { Role } from './roles'

export const ARTICLE_STATUSES = ['draft', 'in_review', 'rejected', 'published'] as const
export type ArticleStatus = (typeof ARTICLE_STATUSES)[number]

export const REVIEW_DECISIONS = ['approved', 'rejected'] as const
export type ReviewDecision = (typeof REVIEW_DECISIONS)[number]

export type WorkflowAction = 'submit' | 'approve' | 'reject'

export const REVIEWER_ROLES = ['reviewer', 'admin'] as const satisfies readonly Role[]

const TRANSITIONS: Record<
  WorkflowAction,
  { roles: readonly Role[]; from: ArticleStatus[]; to: ArticleStatus }
> = {
  submit: { roles: ['doctor'], from: ['draft', 'rejected'], to: 'in_review' },
  approve: { roles: REVIEWER_ROLES, from: ['in_review'], to: 'published' },
  reject: { roles: REVIEWER_ROLES, from: ['in_review'], to: 'rejected' },
}

export const EDITABLE_STATUSES: readonly ArticleStatus[] = ['draft', 'rejected']

export function isEditable(status: ArticleStatus) {
  return EDITABLE_STATUSES.includes(status)
}

export function canPerform(role: Role, action: WorkflowAction) {
  return TRANSITIONS[action].roles.includes(role)
}

export function nextStatus(status: ArticleStatus, action: WorkflowAction): ArticleStatus | null {
  const transition = TRANSITIONS[action]
  return transition.from.includes(status) ? transition.to : null
}

export function availableActions(role: Role, status: ArticleStatus): WorkflowAction[] {
  return (Object.keys(TRANSITIONS) as WorkflowAction[]).filter(
    (action) => canPerform(role, action) && nextStatus(status, action) !== null,
  )
}

export const ARTICLE_STATUS_LABELS: Record<ArticleStatus, string> = {
  draft: 'Szkic',
  in_review: 'W recenzji',
  rejected: 'Do poprawy',
  published: 'Opublikowany',
}
