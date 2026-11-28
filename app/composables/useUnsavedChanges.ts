export function useUnsavedChanges(source: () => unknown) {
  const { t } = useI18n()
  const snapshot = () => JSON.stringify(source())
  const saved = ref(snapshot())
  const dirty = computed(() => snapshot() !== saved.value)

  function markSaved(value = snapshot()) {
    saved.value = value
  }

  onBeforeRouteLeave(() => !dirty.value || window.confirm(t('common.unsavedChanges')))

  function onBeforeUnload(event: BeforeUnloadEvent) {
    if (dirty.value) event.preventDefault()
  }
  onMounted(() => window.addEventListener('beforeunload', onBeforeUnload))
  onBeforeUnmount(() => window.removeEventListener('beforeunload', onBeforeUnload))

  return { dirty, snapshot, markSaved }
}
