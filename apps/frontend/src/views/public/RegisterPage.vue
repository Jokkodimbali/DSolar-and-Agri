<template>
  <div class="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-card">
      <div class="grid md:grid-cols-[1fr_280px]">
        
        <!-- Form section -->
        <div class="p-8 md:p-12">
          <div class="mb-10">
            <h1 class="font-display text-4xl font-extrabold text-slate-900 tracking-tight">Créer un compte</h1>
            <p class="mt-3 text-slate-500 font-medium">Créez votre compte pour commander et suivre vos devis.</p>
          </div>

          <!-- Inline error -->
          <Transition name="fade">
            <div v-if="errorMsg" class="mb-6 flex items-start gap-3 rounded-2xl border border-rose-100 bg-rose-50 px-4 py-3.5">
              <AlertCircleIcon class="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <p class="text-sm font-semibold text-rose-700">{{ errorMsg }}</p>
            </div>
          </Transition>

          <form @submit.prevent="submit" class="space-y-6">
            <div class="grid gap-4 md:grid-cols-2">
              <div class="space-y-1.5">
                <label class="text-xs font-bold uppercase tracking-wider text-slate-500 ml-1">Prénom</label>
                <input 
                  v-model="form.firstName" 
                  type="text" 
                  required
                  placeholder="Moussa" 
                  class="w-full rounded-2xl border border-slate-200 bg-slate-50/50 px-5 py-3.5 outline-none transition focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-500/5 text-slate-900" 
                />
              </div>
              <div class="space-y-1.5">
                <label class="text-xs font-bold uppercase tracking-wider text-slate-500 ml-1">Nom</label>
                <input 
                  v-model="form.lastName" 
                  type="text" 
                  required
                  placeholder="Diop" 
                  class="w-full rounded-2xl border border-slate-200 bg-slate-50/50 px-5 py-3.5 outline-none transition focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-500/5 text-slate-900" 
                />
              </div>
            </div>

            <div class="space-y-1.5">
              <label class="text-xs font-bold uppercase tracking-wider text-slate-500 ml-1">Adresse e-mail</label>
              <input 
                v-model="form.email" 
                type="email" 
                required
                placeholder="moussa.diop@example.sn" 
                class="w-full rounded-2xl border border-slate-200 bg-slate-50/50 px-5 py-3.5 outline-none transition focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-500/5 text-slate-900" 
              />
            </div>

            <div class="space-y-1.5">
              <label class="text-xs font-bold uppercase tracking-wider text-slate-500 ml-1">Mot de passe</label>
              <div class="relative">
                <input 
                  v-model="form.password" 
                  :type="showPassword ? 'text' : 'password'" 
                  required
                  minlength="8"
                  placeholder="••••••••" 
                  class="w-full rounded-2xl border border-slate-200 bg-slate-50/50 px-5 py-3.5 outline-none transition focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-500/5 text-slate-900 pr-12" 
                />
                <button 
                  type="button" 
                  @click="showPassword = !showPassword"
              :aria-label="showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'"
                  class="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-brand-600 transition"
                  :title="showPassword ? 'Cacher' : 'Afficher'"
                >
                  <EyeIcon v-if="!showPassword" class="h-5 w-5" />
                  <EyeOffIcon v-else class="h-5 w-5" />
                </button>
              </div>
              <p class="text-[10px] text-slate-500 font-medium ml-1">Minimum 8 caractères requis.</p>
            </div>

            <div class="pt-4">
              <button 
                type="submit"
                :disabled="loading"
                class="group relative w-full overflow-hidden rounded-2xl bg-brand-600 py-4 text-sm font-bold text-white transition hover:bg-brand-700 shadow-lg shadow-brand-100 active:scale-[0.98]"
              >
                <span v-if="!loading" class="flex items-center justify-center gap-2">
                  Créer mon compte client
                  <ArrowRightIcon class="h-4 w-4 transition group-hover:translate-x-1" />
                </span>
                <span v-else class="flex items-center justify-center gap-2">
                  <Loader2Icon class="h-4 w-4 animate-spin" />
                  Création en cours...
                </span>
              </button>
            </div>

            <p class="text-center text-sm text-slate-500">
              Déjà un compte ? 
              <RouterLink to="/login" class="whitespace-nowrap font-bold text-brand-600 hover:underline">Connectez-vous</RouterLink>
            </p>
          </form>
        </div>

        <!-- Info section -->
        <div class="hidden md:flex flex-col justify-between bg-ink p-8 text-white">
          <div>
            <div class="h-10 w-10 bg-brand-500 rounded-xl flex items-center justify-center mb-6">
              <ShieldCheckIcon class="h-6 w-6 text-white" />
            </div>
            <h3 class="text-lg font-bold mb-4">Avantages Client</h3>
            <ul class="space-y-4">
              <li class="flex items-start gap-3 text-xs text-slate-300 leading-relaxed">
                <CheckCircle2Icon class="h-4 w-4 text-emerald-500 shrink-0" />
                Un devis officiel dès la commande
              </li>
              <li class="flex items-start gap-3 text-xs text-slate-300 leading-relaxed">
                <CheckCircle2Icon class="h-4 w-4 text-emerald-500 shrink-0" />
                Suivi de vos commandes et factures en ligne
              </li>
              <li class="flex items-start gap-3 text-xs text-slate-300 leading-relaxed">
                <CheckCircle2Icon class="h-4 w-4 text-emerald-500 shrink-0" />
                Garantie constructeur sur tout le matériel
              </li>
            </ul>
          </div>

          <div class="mt-8 border-t border-slate-800 pt-8">
            <p class="text-[10px] font-bold text-slate-300 uppercase tracking-widest mb-2">Sécurité</p>
            <p class="text-[10px] text-slate-300 leading-relaxed italic">
              La connexion au site est chiffrée (HTTPS).
            </p>
          </div>
        </div>

      </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue';
import { useRouter, RouterLink } from 'vue-router';
import { 
  ArrowRightIcon, 
  Loader2Icon, 
  ShieldCheckIcon, 
  CheckCircle2Icon,
  AlertCircleIcon,
  EyeIcon,
  EyeOffIcon,
} from 'lucide-vue-next';
import { useAuthStore } from '../../stores/auth';
import { useToastStore } from '../../stores/toast';
import { useCartStore } from '../../stores/cart';
import { extractApiErrorMessage } from '../../utils/api';
import {
  hasMinTrimmedLength,
  isValidEmail,
  isValidPhoneNumber,
} from '../../utils/validation';

const auth   = useAuthStore();
const router = useRouter();
const toast  = useToastStore();
const loading = ref(false);
const showPassword = ref(false);
const errorMsg = ref('');

const form = reactive({
  firstName: '',
  lastName: '',
  email: '',
  password: '',
  role: 'client' as const,
  phone: '',
  country: '',
});

const submit = async () => {
  errorMsg.value = '';

  if (!hasMinTrimmedLength(form.firstName, 2)) {
    errorMsg.value = 'Le prénom doit contenir au moins 2 caractères.';
    return;
  }
  if (!hasMinTrimmedLength(form.lastName, 2)) {
    errorMsg.value = 'Le nom doit contenir au moins 2 caractères.';
    return;
  }
  if (!isValidEmail(form.email)) {
    errorMsg.value = 'Veuillez saisir une adresse e-mail valide.';
    return;
  }
  if (!hasMinTrimmedLength(form.password, 8)) {
    errorMsg.value = 'Le mot de passe doit contenir au moins 8 caractères.';
    return;
  }
  if (form.phone.trim() && !isValidPhoneNumber(form.phone)) {
    errorMsg.value = 'Veuillez saisir un numéro de téléphone valide.';
    return;
  }

  loading.value = true;
  try {
    await auth.register({
      ...form,
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim() || undefined,
      country: form.country.trim() || undefined,
    });
    toast.success('Compte créé avec succès. Bienvenue !');
    void router.push(useCartStore().items.length ? '/cart' : '/dashboard');
  } catch (err: unknown) {
    errorMsg.value = extractApiErrorMessage(
      err,
      "Erreur lors de l'inscription. Veuillez vérifier vos informations.",
    );
  } finally {
    loading.value = false;
  }
};
</script>
