<script setup lang="ts">
defineProps<{ active: boolean }>()
</script>

<template>
  <UBadge
    :label="active ? 'Aktywny' : 'Nieaktywny'"
    :color="active ? 'success' : 'neutral'"
    variant="subtle"
  />
</template>
