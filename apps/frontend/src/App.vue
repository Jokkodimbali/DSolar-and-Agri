<template>
  <div class="min-h-screen flex flex-col bg-sand text-ink">
    <AppNavbar />

    <main
      class="flex-1"
      :class="isAuthPage
        ? 'flex items-center justify-center p-4 sm:p-6'
        : 'mx-auto w-full max-w-screen-xl px-4 pb-16 pt-7 sm:px-6 lg:px-8 lg:pb-20 lg:pt-9'"
    >
      <RouterView v-slot="{ Component }">
        <Transition name="fade" mode="out-in">
          <component :is="Component" />
        </Transition>
      </RouterView>
    </main>

    <AppFooter v-if="showFooter" />

    <!-- ── Global Toast Stack ───────────────────────────────── -->
    <Teleport to="body">
      <div class="fixed inset-x-4 bottom-4 z-[100] flex flex-col-reverse gap-3 pointer-events-none sm:inset-x-auto sm:bottom-6 sm:right-6">
        <TransitionGroup name="toast">
          <div
            v-for="toast in toastStore.toasts"
            :key="toast.id"
            class="pointer-events-auto flex items-start gap-3.5 rounded-2xl border px-4 py-4 shadow-2xl sm:min-w-[300px] sm:max-w-[400px]"
            :class="toastStyle(toast.type).wrapper"
          >
            <!-- Icon -->
            <div
              class="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
              :class="toastStyle(toast.type).iconBg"
            >
              <component :is="toastStyle(toast.type).icon" class="h-4 w-4" :class="toastStyle(toast.type).iconColor" />
            </div>

            <!-- Message -->
            <p class="flex-1 self-center text-sm font-semibold leading-snug" :class="toastStyle(toast.type).text">
              {{ toast.message }}
            </p>

            <!-- Close -->
            <button
              @click="toastStore.remove(toast.id)"
              aria-label="Fermer" class="shrink-0 text-slate-500 transition hover:text-slate-700"
            >
              <XIcon class="h-4 w-4" />
            </button>
          </div>
        </TransitionGroup>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { RouterView, useRoute } from 'vue-router';
import {
  XIcon,
  CheckCircle2Icon,
  AlertCircleIcon,
  AlertTriangleIcon,
  InfoIcon,
} from 'lucide-vue-next';
import AppNavbar from './components/AppNavbar.vue';
import AppFooter from './components/AppFooter.vue';
import { useSettingsStore } from './stores/settings';
import { useToastStore } from './stores/toast';
import type { ToastType } from './stores/toast';

const route       = useRoute();
const settingsStore = useSettingsStore();
const toastStore  = useToastStore();

const AUTH_PATHS = ['/login', '/register'];
const isAuthPage = computed(() => AUTH_PATHS.includes(route.path));

const showFooter = computed(() => !['/login', '/register'].includes(route.path));

onMounted(() => {
  void settingsStore.hydrate();
});

// ── Toast style map ──────────────────────────────────────────
const toastStyle = (type: ToastType) =>
  ({
    success: {
      wrapper:   'bg-white border-emerald-100',
      iconBg:    'bg-emerald-50',
      icon:       CheckCircle2Icon,
      iconColor: 'text-emerald-600',
      text:      'text-slate-800',
    },
    error: {
      wrapper:   'bg-white border-rose-100',
      iconBg:    'bg-rose-50',
      icon:       AlertCircleIcon,
      iconColor: 'text-rose-600',
      text:      'text-slate-800',
    },
    warning: {
      wrapper:   'bg-white border-amber-100',
      iconBg:    'bg-amber-50',
      icon:       AlertTriangleIcon,
      iconColor: 'text-amber-600',
      text:      'text-slate-800',
    },
    info: {
      wrapper:   'bg-white border-blue-100',
      iconBg:    'bg-blue-50',
      icon:       InfoIcon,
      iconColor: 'text-blue-600',
      text:      'text-slate-800',
    },
  }[type]);
</script>

<style>
.fade-enter-active, .fade-leave-active { transition: opacity 0.2s ease; }
.fade-enter-from,  .fade-leave-to      { opacity: 0; }

/* Toast enter/leave */
.toast-enter-active { transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1); }
.toast-leave-active { transition: all 0.2s ease-in; }
.toast-enter-from   { opacity: 0; transform: translateX(24px) scale(0.95); }
.toast-leave-to     { opacity: 0; transform: translateX(24px) scale(0.95); }
.toast-move         { transition: transform 0.3s ease; }
</style>
