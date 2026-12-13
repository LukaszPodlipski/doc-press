<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui'
import { reviewDecisionSchema, type ReviewDecisionInput } from '#shared/schemas/review'

definePageMeta({ layout: 'panel', roles: ['reviewer', 'admin'] })

type Decision = ReviewDecisionInput['decision']

const id = useRoute().params.id as string
const { user } = useUserSession()
const listPath = computed(() => PANEL_HOME[user.value!.role])
const toast = useToast()
const { d, t } = useI18n()
const formatDate = (value: string) => d(new Date(value), 'date')

const { data: article, error } = await useFetch(`/api/panel/reviews/${id}`, {
  key: `review-${id}`,
})
useSeoMeta({ title: () => article.value?.title ?? t('review.title'), robots: 'noindex, nofollow' })

const decisions = computed(() => ({
  approved: {
    title: t('review.approveTitle'),
    description: t('review.approveDescription'),
    field: t('review.approveField'),
    button: { label: t('review.approveButton'), icon: 'i-lucide-check' },
    done: t('review.approveDone'),
  },
  rejected: {
    title: t('review.rejectTitle'),
    description: t('review.rejectDescription'),
    field: t('review.rejectField'),
    button: { label: t('review.rejectButton'), icon: 'i-lucide-undo-2', color: 'error' as const },
    done: t('review.rejectDone'),
  },
}))

const state = reactive<{ decision?: Decision; comment: string }>({ comment: '' })
const current = computed(() => (state.decision ? decisions.value[state.decision] : undefined))
const open = ref(false)
const sending = ref(false)
const form = useTemplateRef('form')

function askDecision(decision: Decision) {
  state.decision = decision
  state.comment = ''
  open.value = true
}

function failureMessage(failure: unknown) {
  switch ((failure as { statusCode?: number }).statusCode) {
    case 409:
      return { title: t('review.alreadyReviewed'), description: t('common.listRefreshed') }
    default:
      return { title: t('review.decisionFailed'), description: t('common.tryAgainLater') }
  }
}

async function sendDecision(event: FormSubmitEvent<ReviewDecisionInput>) {
  sending.value = true
  try {
    await $fetch(`/api/panel/reviews/${id}/decision`, { method: 'POST', body: event.data })
    toast.add({
      title: decisions.value[event.data.decision].done,
      description: article.value?.title,
      icon: 'i-lucide-check',
    })
    open.value = false
    await refreshNuxtData(['review-queue', 'review-history'])
    await navigateTo(listPath.value)
  } catch (failure) {
    const conflict = (failure as { statusCode?: number }).statusCode === 409
    toast.add({ ...failureMessage(failure), color: 'error', icon: 'i-lucide-circle-alert' })
    open.value = false
    if (conflict) {
      await refreshNuxtData(['review-queue', 'review-history'])
      await navigateTo(listPath.value)
    }
  } finally {
    sending.value = false
  }
}
</script>

<template>
  <UDashboardPanel id="review" :ui="{ body: 'gap-0 p-0 sm:p-0' }">
    <template #header>
      <UDashboardNavbar
        :title="$t('review.title')"
        :ui="{ title: 'font-serif text-xl max-sm:sr-only' }"
      >
        <template #leading>
          <UButton
            :to="listPath"
            icon="i-lucide-arrow-left"
            color="neutral"
            variant="ghost"
            :aria-label="$t('common.backToArticles')"
          />
        </template>
        <template v-if="article" #right>
          <UButton
            :label="$t('review.reject')"
            icon="i-lucide-undo-2"
            color="neutral"
            variant="outline"
            @click="askDecision('rejected')"
          />
          <UButton
            :label="$t('review.approve')"
            icon="i-lucide-check"
            @click="askDecision('approved')"
          />
        </template>
      </UDashboardNavbar>
    </template>

    <template #body>
      <div v-if="error || !article" class="flex flex-wrap items-center gap-4 p-4 sm:p-6">
        <p class="flex items-center gap-2 text-toned">
          <UIcon name="i-lucide-circle-alert" class="size-5 shrink-0" />
          {{
            error?.statusCode === 404 ? $t('review.notAwaiting') : $t('common.articleLoadFailed')
          }}
        </p>
        <UButton
          :to="listPath"
          :label="$t('common.backToList')"
          color="neutral"
          variant="outline"
        />
      </div>

      <ArticlePreview v-else :article="article">
        <div class="mb-6 flex flex-wrap items-center gap-x-3 gap-y-2">
          <ArticleStatusBadge :status="article.status" />
          <span class="text-sm text-muted">
            {{
              $t('review.meta', {
                doctor: doctorName(article.doctor),
                date: formatDate(article.updatedAt),
              })
            }}
          </span>
        </div>

        <section v-if="article.reviews.length" :aria-label="$t('review.earlierNotes')" class="mb-8">
          <p class="font-medium text-highlighted">{{ $t('review.earlierNotes') }}</p>
          <ol class="mt-3 space-y-4">
            <li
              v-for="review in article.reviews"
              :key="review.createdAt"
              class="border-l-2 border-default pl-4"
            >
              <p class="text-sm text-muted">
                {{ $t('review.rejectedOn', { date: formatDate(review.createdAt) }) }}
              </p>
              <p class="mt-1 whitespace-pre-line text-toned">{{ review.comment }}</p>
            </li>
          </ol>
        </section>
      </ArticlePreview>

      <UModal
        v-model:open="open"
        :title="current?.title"
        :description="current?.description"
        :dismissible="!sending"
      >
        <template #body>
          <UForm ref="form" :schema="reviewDecisionSchema" :state="state" @submit="sendDecision">
            <UFormField
              :label="current?.field"
              name="comment"
              :required="state.decision === 'rejected'"
            >
              <UTextarea v-model="state.comment" :rows="4" autoresize autofocus class="w-full" />
            </UFormField>
          </UForm>
        </template>
        <template #footer="{ close }">
          <div class="flex w-full flex-wrap justify-end gap-2">
            <UButton
              :label="$t('common.cancel')"
              color="neutral"
              variant="ghost"
              :disabled="sending"
              @click="close"
            />
            <UButton v-bind="current?.button" :loading="sending" @click="form?.submit()" />
          </div>
        </template>
      </UModal>
    </template>
  </UDashboardPanel>
</template>
