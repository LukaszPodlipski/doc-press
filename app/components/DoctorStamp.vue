<script setup lang="ts">
withDefaults(
  defineProps<{
    doctor: { title: string | null; name: string; specializations: string[]; pwz: string }
    size?: 'sm' | 'md'
    tilt?: number
    press?: boolean
  }>(),
  { size: 'sm', tilt: -1, press: false },
)
</script>

<template>
  <span class="doctor-stamp" :class="[size, { press }]" :style="{ '--stamp-tilt': `${tilt}deg` }">
    <span class="font-semibold">{{
      doctor.title ? bindTitle(doctor.title, doctor.name) : doctor.name
    }}</span>
    <span>{{ doctor.specializations.join(', ') }}</span>
    <span class="tabular-nums">
      <abbr title="numer prawa wykonywania zawodu" class="no-underline">PWZ</abbr>
      {{ doctor.pwz }}
    </span>
  </span>
</template>

<style scoped>
.doctor-stamp {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  max-width: 100%;
  padding: 0.4em 0.9em;
  border: 1.5px solid currentColor;
  border-radius: 3px;
  outline: 1px solid currentColor;
  outline-offset: 2px;
  color: var(--ui-primary);
  font-size: 0.8125rem;
  line-height: 1.3;
  text-align: center;
  text-wrap: balance;
  transform: rotate(var(--stamp-tilt));
}

.md {
  padding: 0.55em 1.2em;
  font-size: 0.9375rem;
}

@media (prefers-reduced-motion: no-preference) {
  .press {
    animation: stamp-press 480ms cubic-bezier(0.16, 1, 0.3, 1) 200ms both;
  }
}

@keyframes stamp-press {
  from {
    transform: rotate(calc(var(--stamp-tilt) - 2deg)) scale(1.1);
  }
}
</style>
