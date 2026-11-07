import { describe, expect, it } from 'vitest'
import {
  ARTICLE_STATUSES,
  availableActions,
  isEditable,
  nextStatus,
  type ArticleStatus,
  type WorkflowAction,
} from '../../shared/utils/article-workflow'

describe('article workflow transitions', () => {
  const allowed: [ArticleStatus, WorkflowAction, ArticleStatus][] = [
    ['draft', 'submit', 'in_review'],
    ['rejected', 'submit', 'in_review'],
    ['in_review', 'approve', 'published'],
    ['in_review', 'reject', 'rejected'],
  ]

  it.each(allowed)('FR2, FR3: %s --%s--> %s', (from, action, to) => {
    expect(nextStatus(from, action)).toBe(to)
  })

  it('NFR4: every other transition is refused', () => {
    const actions: WorkflowAction[] = ['submit', 'approve', 'reject']
    for (const status of ARTICLE_STATUSES) {
      for (const action of actions) {
        const isAllowed = allowed.some(([from, a]) => from === status && a === action)
        if (!isAllowed) expect(nextStatus(status, action), `${status} ${action}`).toBeNull()
      }
    }
  })

  it('NFR4: nothing leaves the published status', () => {
    expect(availableActions('doctor', 'published')).toEqual([])
    expect(availableActions('reviewer', 'published')).toEqual([])
  })

  it('FR1: only drafts and rejected articles are editable', () => {
    expect(ARTICLE_STATUSES.filter(isEditable)).toEqual(['draft', 'rejected'])
  })

  it('NFR3: actions depend on the role', () => {
    expect(availableActions('doctor', 'draft')).toEqual(['submit'])
    expect(availableActions('reviewer', 'draft')).toEqual([])
    expect(availableActions('reviewer', 'in_review')).toEqual(['approve', 'reject'])
    expect(availableActions('doctor', 'in_review')).toEqual([])
    expect(availableActions('admin', 'draft')).toEqual([])
  })

  it('FR3: an admin reviews like a reviewer', () => {
    for (const status of ARTICLE_STATUSES) {
      expect(availableActions('admin', status)).toEqual(availableActions('reviewer', status))
    }
  })
})
