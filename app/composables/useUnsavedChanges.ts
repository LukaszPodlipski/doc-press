export function useUnsavedChanges(source: () => unknown) {
  const snapshot = () => JSON.stringify(source())
  const saved = ref(snapshot())
  const dirty = computed(() => snapshot() !== saved.value)

  function markSaved(value = snapshot()) {
    saved.value = value
  }

  onBeforeRouteLeave(
    () => !dirty.value || window.confirm('Masz niezapisane zmiany. Wyjść bez zapisywania?'),
  )

  function onBeforeUnload(event: BeforeUnloadEvent) {
    if (dirty.value) event.preventDefault()
  }
  onMounted(() => window.addEventListener('beforeunload', onBeforeUnload))
  onBeforeUnmount(() => window.removeEventListener('beforeunload', onBeforeUnload))

  return { dirty, snapshot, markSaved }
}
