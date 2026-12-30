<template>
  <div class="mx-auto max-w-7xl p-4 md:p-0">
    <!-- Confirmation -->
    <section v-if="lastOrder" class="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-card sm:p-10">
      <div class="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50">
        <CheckIcon class="h-8 w-8 text-emerald-600" />
      </div>
      <h1 class="font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">Commande enregistrée</h1>
      <p class="mt-3 text-sm font-medium text-slate-600">
        {{ lastOrder.erpNumber ? 'Devis' : 'Commande' }} {{ orderLabel(lastOrder) }} ·
        {{ formatPrice(lastOrder.totalAmount) }} FCFA
      </p>
      <p class="mt-2 text-sm text-slate-500">Notre équipe vous contacte pour confirmer la livraison.</p>
      <div class="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <button v-if="lastOrder.erpNumber" type="button" :disabled="downloading" @click="download" class="rounded-2xl bg-brand-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-brand-700 disabled:opacity-50">
          {{ downloading ? 'Préparation…' : 'Télécharger le devis' }}
        </button>
        <RouterLink to="/orders" class="rounded-2xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700 sm:px-6 transition hover:bg-slate-50">Suivre mes commandes</RouterLink>
      </div>
    </section>

    <!-- Main Cart View -->
    <div v-else>
      <!-- Back Button -->
      <div class="mb-6">
        <button @click="router.back()" class="inline-flex items-center gap-2 py-1 text-sm font-bold text-slate-500 transition hover:text-brand-600">
          <ArrowLeftIcon class="h-4 w-4" />
          Retour
        </button>
      </div>

      <div class="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px] xl:grid-cols-[minmax(0,1fr)_440px]">
        <section class="rounded-2xl border border-slate-200 bg-white p-4 shadow-card sm:p-8 md:p-10">
          <div class="flex flex-wrap items-center justify-between gap-3 mb-10">
             <div class="flex items-center gap-3">
                <div class="h-12 w-12 rounded-2xl bg-brand-50 flex items-center justify-center">
                  <ShoppingCartIcon class="h-6 w-6 text-brand-600" />
                </div>
                <h1 class="font-display text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">Votre Panier</h1>
             </div>
             <button v-if="cart.items.length" @click="cart.clear()" class="py-1 text-xs font-bold text-slate-500 hover:text-rose-500 transition uppercase tracking-widest">Vider tout</button>
          </div>

          <div v-if="cart.items.length" class="space-y-6">
            <div v-for="product in cart.items" :key="product.id" class="group relative flex flex-col sm:flex-row sm:items-center justify-between gap-x-4 rounded-3xl border border-slate-100 bg-slate-50/50 p-4 sm:p-6 transition hover:bg-white hover:shadow-xl hover:shadow-slate-200/50">
              <div class="flex min-w-0 items-center gap-3 sm:gap-6">
                <div class="h-16 w-16 sm:h-24 sm:w-24 rounded-2xl bg-white border border-slate-100 overflow-hidden shrink-0 shadow-sm">
                  <img
                    v-if="product.image"
                    :src="product.image"
                    :alt="product.name"
                    class="h-full w-full object-cover transition group-hover:scale-110 duration-500"
                    @error="(e) => { (e.target as HTMLImageElement).src='https://images.unsplash.com/photo-1509391366360-2e959784a276?w=200' }"
                  />
                  <div v-else class="h-full w-full flex items-center justify-center">
                    <BoxIcon class="h-10 w-10 text-slate-200" />
                  </div>
                </div>
                <div class="min-w-0">
                  <h3 class="break-words font-bold text-base sm:text-lg text-slate-900 group-hover:text-brand-600 transition">{{ product.name }}</h3>
                  <div class="flex flex-wrap items-center gap-x-6 gap-y-2 mt-2">
                    <div class="flex items-center rounded-xl border border-slate-100 bg-white overflow-hidden">
                      <button
                        @click="cart.updateQuantity(product.id, product.quantity - 1)"
                        class="flex h-9 w-9 items-center justify-center text-slate-500 hover:bg-brand-50 hover:text-brand-600 font-bold transition"
                        :aria-label="`Diminuer la quantité de ${product.name}`"
                      >−</button>
                      <span class="w-8 text-center text-sm font-black tabular-nums text-slate-700">{{ product.quantity }}</span>
                      <button
                        @click="cart.updateQuantity(product.id, product.quantity + 1)"
                        class="flex h-9 w-9 items-center justify-center text-slate-500 hover:bg-brand-50 hover:text-brand-600 font-bold transition"
                        :aria-label="`Augmenter la quantité de ${product.name}`"
                      >+</button>
                    </div>
                    <p class="text-sm font-bold text-slate-500">{{ formatPrice(product.price) }} FCFA</p>
                  </div>
                </div>
              </div>
              <div class="mt-4 flex shrink-0 flex-col items-end gap-3 whitespace-nowrap sm:mt-0">
                <span class="font-black text-slate-900 text-xl tabular-nums">{{ formatPrice(product.price * product.quantity) }} FCFA</span>
                <button class="flex items-center gap-1.5 py-1.5 text-[10px] font-bold text-rose-600 hover:text-rose-700 transition uppercase tracking-widest" @click="cart.remove(product.id)">
                  <Trash2Icon class="h-4 w-4" />
                  Supprimer
                </button>
              </div>
            </div>
          </div>

          <div v-else class="py-24 text-center">
              <div class="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-2xl border border-slate-100 bg-slate-50 shadow-inner">
                 <PackageOpenIcon class="h-12 w-12 text-slate-300" />
              </div>
              <h2 class="text-2xl font-bold text-slate-900 mb-2">Votre panier est vide</h2>
              <p class="text-slate-500 font-medium mb-8">Il semble que vous n'ayez pas encore ajouté de solutions solaires.</p>
              <RouterLink to="/products" class="px-8 py-4 bg-brand-600 text-white rounded-2xl font-bold shadow-lg shadow-brand-100 hover:bg-brand-700 transition inline-block">Découvrir le catalogue</RouterLink>
          </div>
        </section>

        <!-- Checkout Sidebar -->
        <aside class="space-y-6">
          <div class="relative overflow-hidden rounded-2xl bg-ink p-6 text-white shadow-card md:p-8">
            <!-- Decorative light -->
            <div class="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-brand-500/20 blur-3xl"></div>
            
            <div class="flex items-center gap-2 text-brand-400 mb-6 relative z-10">
               <ShieldCheckIcon class="h-4 w-4" />
               <p class="text-[10px] uppercase font-bold tracking-[0.4em]">Votre commande</p>
            </div>
            
            <div class="space-y-4 border-b border-slate-800 pb-6 mb-6 relative z-10">
               <div class="flex justify-between text-sm">
                  <span class="text-slate-300 font-medium">Sous-total</span>
                  <span class="font-bold tabular-nums">{{ formatPrice(cart.total) }} FCFA</span>
               </div>
               <div class="flex justify-between text-sm">
                  <span class="text-slate-300 font-medium">Livraison Express</span>
                  <span class="text-emerald-400 font-bold uppercase text-[10px] tracking-widest">Offerte</span>
               </div>
               <div class="flex justify-between items-end pt-2">
                  <p class="text-xs text-slate-300 font-bold uppercase tracking-widest">Total</p>
                  <p class="text-3xl font-black text-white tabular-nums">{{ formatPrice(cart.total) }} <span class="text-[10px] font-medium text-slate-300">FCFA</span></p>
               </div>
            </div>

            <!-- Shipping Address -->
            <div class="mb-6 relative z-10">
              <p class="text-[10px] uppercase font-black text-slate-300 tracking-[0.2em] mb-3">Adresse de livraison</p>
              <div class="relative">
                <MapPinIcon class="absolute left-3 top-3.5 h-4 w-4 text-slate-300" />
                <textarea
                  v-model="shippingAddress"
                  placeholder="Ex: Rue 10, Point E, Dakar..."
                  rows="2"
                  class="w-full rounded-xl border border-slate-700 bg-slate-800/50 pl-10 pr-4 py-3 text-sm text-white outline-none focus:border-brand-500 transition resize-none placeholder:text-slate-400"
                ></textarea>
              </div>
            </div>

            <!-- Checkout error banner -->
            <Transition name="slide-fade">
              <div v-if="checkoutError" class="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3">
                <AlertCircleIcon class="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <p class="text-xs font-semibold leading-snug text-rose-300">{{ checkoutError }}</p>
              </div>
            </Transition>

            <button
              type="button"
              class="relative z-10 flex w-full items-center justify-center gap-3 rounded-2xl bg-brand-600 px-4 py-5 text-sm font-bold text-white shadow-xl shadow-brand-900/20 transition hover:bg-brand-500 disabled:opacity-30"
              :disabled="!cart.items.length || processing"
              @click="checkout"
            >
              <Loader2Icon v-if="processing" class="h-5 w-5 animate-spin" />
              {{ processing ? 'Envoi de la commande…' : 'Valider la commande' }}
            </button>
            <p class="mt-4 px-4 text-center text-[11px] leading-relaxed text-slate-300">
              Aucun paiement en ligne : le règlement se fait avec notre équipe. En confirmant, vous acceptez nos conditions générales de vente et de protection des données.
            </p>
          </div>

          <!-- Help Card -->
          <div class="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
             <div class="h-12 w-12 rounded-2xl bg-slate-100 flex items-center justify-center shrink-0">
                <PhoneIcon class="h-6 w-6 text-slate-500" />
             </div>
             <div>
                <p class="text-xs font-bold text-slate-900">Besoin d'aide ?</p>
                <p class="text-[10px] text-slate-500">Appelez le <a :href="`tel:${settingsStore.company.phone.replace(/\s/g, '')}`" class="font-bold text-brand-600 hover:underline">{{ settingsStore.company.phone }}</a></p>
             </div>
          </div>
        </aside>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { orderLabel } from '../../utils/orders';
import { ref } from 'vue';
import { useRouter, RouterLink } from 'vue-router';
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  BoxIcon,
  CheckIcon,
  Loader2Icon,
  MapPinIcon,
  PackageOpenIcon,
  PhoneIcon,
  ShieldCheckIcon,
  ShoppingCartIcon,
  Trash2Icon,
} from 'lucide-vue-next';
import { createOrder, downloadOrderDocument } from '../../services/orders';
import { useCartStore } from '../../stores/cart';
import { useSettingsStore } from '../../stores/settings';
import { useToastStore } from '../../stores/toast';
import type { Order } from '../../types/models';
import { extractApiErrorMessage } from '../../utils/api';
import { formatNumber as formatPrice } from '../../utils/format';
import { hasMinTrimmedLength } from '../../utils/validation';

const cart = useCartStore();
const settingsStore = useSettingsStore();
const router = useRouter();
const toast = useToastStore();

const shippingAddress = ref('');
const checkoutError = ref('');
const processing = ref(false);
const downloading = ref(false);
const lastOrder = ref<Order | null>(null);

const checkout = async () => {
  checkoutError.value = hasMinTrimmedLength(shippingAddress.value, 10)
    ? ''
    : 'Veuillez saisir une adresse de livraison précise.';
  if (checkoutError.value) {
    toast.error(checkoutError.value);
    return;
  }

  processing.value = true;
  try {
    lastOrder.value = await createOrder({
      items: cart.items.map((item) => ({ productId: item.id, quantity: item.quantity })),
      shippingAddress: shippingAddress.value.trim(),
    });
    cart.clear();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } catch (error: unknown) {
    checkoutError.value = extractApiErrorMessage(error, 'La commande n’a pas pu être envoyée. Veuillez réessayer.');
    toast.error(checkoutError.value);
  } finally {
    processing.value = false;
  }
};

const download = async () => {
  if (!lastOrder.value) return;
  downloading.value = true;
  try {
    await downloadOrderDocument(lastOrder.value);
  } catch {
    toast.error('Le document n’est pas disponible pour le moment.');
  } finally {
    downloading.value = false;
  }
};
</script>

<style scoped>
.slide-fade-enter-active {
  transition: all 0.3s ease-out;
}
.slide-fade-leave-active {
  transition: all 0.2s cubic-bezier(1, 0.5, 0.8, 1);
}
.slide-fade-enter-from,
.slide-fade-leave-to {
  transform: translateY(-20px);
  opacity: 0;
}
</style>
