<template>
  <div class="min-h-dvh flex flex-col">
    <UHeader title="doc-press" to="/" />
    <UMain>
      <slot />
    </UMain>
    <UFooter>
      <template #left>
        <p class="text-sm text-muted">doc-press — blog medyczny</p>
      </template>
    </UFooter>
  </div>
</template>
