<template>
  <div class="mb-10 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between lg:gap-6">
    <div>
      <p class="section-label mb-2">{{ eyebrow }}</p>
      <h2 class="font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
        {{ title }}
      </h2>
    </div>
    <p v-if="description" class="max-w-2xl text-sm leading-relaxed text-slate-500 lg:max-w-md lg:shrink-0 lg:text-right">
      {{ description }}
    </p>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  eyebrow: string;
  title: string;
  description?: string;
}>();
</script>
