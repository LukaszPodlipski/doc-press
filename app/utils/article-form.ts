import type { JSONContent } from '@tiptap/vue-3'
import type { ArticleInput } from '#shared/schemas/article'

export type ArticleFormState = Omit<ArticleInput, 'categoryId'> & { categoryId?: string }

export function emptyArticleForm(): ArticleFormState {
  return {
    title: '',
    categoryId: undefined,
    tagIds: [],
    content: { type: 'doc', content: [{ type: 'paragraph' }] },
  }
}

export function toArticleForm(article: {
  title: string
  category: { id: string }
  tags: { id: string }[]
  content: JSONContent
}): ArticleFormState {
  return {
    title: article.title,
    categoryId: article.category.id,
    tagIds: article.tags.map(({ id }) => id),
    content: article.content,
  }
}
