<script setup lang="ts">
defineProps<{ active: boolean }>()
</script>

<template>
  <UBadge
    :label="active ? $t('accountStatus.active') : $t('accountStatus.inactive')"
    :color="active ? 'success' : 'neutral'"
    variant="subtle"
  />
</template>
