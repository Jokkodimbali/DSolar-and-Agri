<template>
  <footer class="mt-auto bg-ink pt-16 pb-8 text-white">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div class="grid gap-12 md:grid-cols-3">

        <!-- Brand -->
        <div class="space-y-5">
          <RouterLink to="/" class="inline-flex">
            <img src="/logos/d-solar-and-agri.svg" alt="D-Solar and Agri" class="h-16 w-auto rounded bg-white p-1" />
          </RouterLink>
          <p class="text-sm leading-relaxed text-slate-400">
            D-Solar and Agri, à Passy : équipements solaires, agricoles, de plomberie et d’électricité pour vos projets au Sénégal.
          </p>
        </div>

        <!-- Plateforme -->
        <div>
          <h3 class="section-label mb-5 text-brand-400">Plateforme</h3>
          <ul class="space-y-3.5">
            <li v-for="l in platformLinks" :key="l.label">
              <RouterLink :to="l.to" class="text-sm font-medium text-slate-400 transition hover:text-white">
                {{ l.label }}
              </RouterLink>
            </li>
          </ul>
        </div>

        <!-- Assistance -->
        <div>
          <h3 class="section-label mb-5 text-brand-400">Assistance</h3>
          <ul class="space-y-3.5">
            <li v-for="l in supportLinks" :key="l.label">
              <RouterLink :to="l.to" class="text-sm font-medium text-slate-400 transition hover:text-white">
                {{ l.label }}
              </RouterLink>
            </li>
          </ul>
        </div>
      </div>

      <!-- Bottom bar -->
      <div class="mt-16 flex flex-col items-center justify-between gap-4 border-t border-slate-800 pt-8 sm:flex-row">
        <p class="text-xs font-medium text-slate-500">
          &copy; {{ new Date().getFullYear() }} D-Solar and Agri. Tous droits réservés.
        </p>
        <div class="flex items-center gap-6">
          <RouterLink to="/privacy" class="text-[10px] font-bold uppercase tracking-widest text-slate-400 transition hover:text-white">Vie privée</RouterLink>
          <RouterLink to="/terms" class="text-[10px] font-bold uppercase tracking-widest text-slate-400 transition hover:text-white">CGU</RouterLink>
          <RouterLink to="/legal" class="text-[10px] font-bold uppercase tracking-widest text-slate-400 transition hover:text-white">Mentions légales</RouterLink>
        </div>
      </div>
    </div>
  </footer>
</template>

<script setup lang="ts">
import { RouterLink } from 'vue-router';

const platformLinks = [
  { label: 'Tous nos produits',    to: '/products' },
  { label: 'Calculateur solaire',  to: '/' },
  { label: 'Mon tableau de bord',  to: '/dashboard' },
  { label: 'Mes commandes',        to: '/orders' },
];

const supportLinks = [
  { label: "Contactez-nous",       to: '/contact' },
  { label: "Centre d'aide",        to: '/contact' },
  { label: "Foire aux questions",  to: '/contact' },
  { label: "Suivre ma commande",   to: '/orders' },
];
</script>
