<template>
  <div class="mx-auto max-w-4xl py-8">
    <div class="rounded-3xl border border-slate-200 bg-white p-8 shadow-card sm:p-12">
      <p class="section-label mb-3">Légal</p>
      <h1 class="font-display text-4xl font-extrabold text-slate-900">Mentions légales</h1>
      <div class="mt-8 space-y-6 text-sm leading-7 text-slate-600">
        <p><strong class="font-bold text-slate-800">Raison sociale :</strong> {{ company.legalName }}</p>
        <p><strong class="font-bold text-slate-800">Siège social :</strong> {{ company.addressLine1 }}, {{ company.addressLine2 }}</p>
        <p><strong class="font-bold text-slate-800">Identifiants :</strong> N.I.N.E.A : {{ company.ninea }} · RC : {{ company.rc }} · Capital : {{ company.capital }}</p>
        <p><strong class="font-bold text-slate-800">Contact :</strong> {{ company.phone }} · {{ company.email }}</p>
        <p><strong class="font-bold text-slate-800">Hébergement :</strong> La plateforme est hébergée sur des serveurs sécurisés. Pour toute réclamation, contactez-nous via le formulaire de contact.</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useSettingsStore } from '../../stores/settings';

const settingsStore = useSettingsStore();
const company = computed(() => settingsStore.company);
</script>
