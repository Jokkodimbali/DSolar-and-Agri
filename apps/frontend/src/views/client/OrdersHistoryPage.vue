<template>
  <div class="mx-auto max-w-4xl">
    <!-- Breadcrumb / Back -->
    <div class="mb-6 flex items-center justify-between">
      <button @click="router.back()" class="inline-flex items-center gap-2 py-1 text-sm font-bold text-slate-500 transition hover:text-brand-600">
        <ArrowLeftIcon class="h-4 w-4" />
        Retour
      </button>
      <RouterLink to="/products" class="py-1.5 text-xs font-bold text-brand-600 hover:underline">Continuer mes achats</RouterLink>
    </div>

    <div class="rounded-3xl border border-slate-200 bg-white p-4 sm:p-8">
      <div class="flex items-center gap-3 mb-10">
        <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50">
          <HistoryIcon class="h-5 w-5 text-brand-600" />
        </div>
        <h1 class="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">Historique des commandes</h1>
      </div>

      <div v-if="loading" class="flex flex-col items-center justify-center py-20 italic text-slate-500">
          <Loader2Icon class="h-8 w-8 animate-spin mb-2 text-brand-500" />
          Chargement de votre historique...
      </div>

      <template v-else-if="orders.length">
        <div class="space-y-6">
          <div v-for="order in orders" :key="order.id" class="group relative overflow-hidden rounded-2xl border border-slate-100 bg-slate-50 p-4 transition hover:bg-white hover:shadow-lg sm:p-6">
            <div class="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div class="flex items-start gap-4">
                <div class="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm border border-slate-100">
                  <BoxIcon class="h-5 w-5 text-slate-500" />
                </div>
                <div>
                  <div class="flex flex-wrap items-center gap-x-2 gap-y-1 mb-1">
                    <p class="font-bold text-slate-900">Commande {{ orderLabel(order) }}</p>
                    <span class="whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider" :class="statusClass(order.status)">
                      {{ translateStatus(order.status) }}
                    </span>
                  </div>
                  <p class="text-xs font-medium text-slate-500">Passée le {{ formatDate(order.createdAt) }}</p>
                  <p class="mt-1 text-xs font-medium text-slate-500">Livraison : {{ order.shippingAddress || 'Adresse non renseignée' }}</p>
                  <div class="mt-3 flex flex-wrap gap-2">
                     <div v-for="item in (order.items || [])" :key="item.productId" class="flex items-center gap-1.5 rounded-lg bg-white px-2 py-1 text-[10px] font-bold text-slate-600 border border-slate-100">
                        {{ item.name || 'Produit' }} (x{{ item.quantity }})
                     </div>
                  </div>
                </div>
              </div>

              <div class="flex shrink-0 flex-col items-end gap-3 self-end whitespace-nowrap sm:self-center">
                <div class="text-right">
                  <p class="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Montant total</p>
                  <p class="text-xl font-extrabold text-slate-900">{{ formatPrice(order.totalAmount) }} <span class="text-xs font-semibold text-slate-500">FCFA</span></p>
                </div>
                <button
                  v-if="order.erpNumber"
                  type="button"
                  :disabled="downloading === order.id"
                  @click="download(order)"
                  class="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  <FileTextIcon class="h-3.5 w-3.5 text-slate-500" />
                  {{ order.erpInvoiceNumber ? 'Facture' : 'Devis' }} (PDF)
                </button>
              </div>
            </div>
          </div>
        </div>
      </template>

      <div v-else class="py-20 text-center">
          <div class="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-slate-50 mb-6 border border-dashed border-slate-200">
             <PackageSearchIcon class="h-10 w-10 text-slate-300" />
          </div>
          <h3 class="text-lg font-bold text-slate-800">Aucune commande trouvée</h3>
          <p class="mt-2 text-sm text-slate-500 max-w-sm mx-auto">Vous n'avez pas encore passé de commande sur D-Solar and Agri.</p>
          <RouterLink to="/products" class="mt-8 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-brand-700">
            Commencer mes achats
          </RouterLink>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { orderLabel } from '../../utils/orders';
import { onMounted, ref } from 'vue';
import { useRouter, RouterLink } from 'vue-router';
import { 
  ArrowLeftIcon, 
  HistoryIcon, 
  Loader2Icon, 
  BoxIcon, 
  FileTextIcon, 
  PackageSearchIcon 
} from 'lucide-vue-next';
import { downloadOrderDocument, fetchMyOrders } from '../../services/orders';
import { useToastStore } from '../../stores/toast';
import {
  formatDate as formatLocaleDate,
  formatNumber as formatPrice,
} from '../../utils/format';
import type { Order } from '../../types/models';

const router = useRouter();
const toast = useToastStore();
const orders = ref<Order[]>([]);
const loading = ref(false);
const downloading = ref<string | null>(null);

const download = async (order: Order) => {
  downloading.value = order.id;
  try {
    await downloadOrderDocument(order);
  } catch {
    toast.error('Le document n’est pas disponible pour le moment.');
  } finally {
    downloading.value = null;
  }
};

const formatDate = (dateStr: string) => {
  return formatLocaleDate(dateStr, {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
};

const statusClass = (status: string) => {
  const s = status?.toLowerCase();
  if (s === 'paid' || s === 'delivered') return 'bg-emerald-50 text-emerald-700';
  if (s === 'pending') return 'bg-amber-50 text-amber-700';
  if (s === 'cancelled') return 'bg-rose-50 text-rose-700';
  return 'bg-slate-100 text-slate-600';
};

const translateStatus = (status: string) => {
  const map: Record<string, string> = {
    pending: 'En attente',
    paid: 'Payée',
    shipped: 'Expédiée',
    delivered: 'Livrée',
    cancelled: 'Annulée'
  };
  return map[status.toLowerCase()] || status;
};

onMounted(async () => {
  loading.value = true;
  try {
    const response = await fetchMyOrders({ page: 1, limit: 100 });
    orders.value = response.data;
  } catch {
    orders.value = [];
  } finally {
    loading.value = false;
  }
});
</script>
