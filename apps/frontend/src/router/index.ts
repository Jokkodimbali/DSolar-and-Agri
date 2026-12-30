import { createRouter, createWebHistory } from 'vue-router';
import HomePage from '../views/public/HomePage.vue';
import { getStorageItem, readStorageJson, STORAGE_KEYS } from '../lib/storage';

const ProductListPage = () => import('../views/public/ProductListPage.vue');
const PreamblePage = () => import('../views/public/PreamblePage.vue');
const ProductDetailPage = () => import('../views/public/ProductDetailPage.vue');
const RealisationsPage = () => import('../views/public/RealisationsPage.vue');
const LoginPage = () => import('../views/public/LoginPage.vue');
const RegisterPage = () => import('../views/public/RegisterPage.vue');
const ContactPage = () => import('../views/public/ContactPage.vue');
const LegalPrivacyPage = () => import('../views/public/LegalPrivacyPage.vue');
const LegalTermsPage = () => import('../views/public/LegalTermsPage.vue');
const LegalNoticesPage = () => import('../views/public/LegalNoticesPage.vue');
const NotFoundPage = () => import('../views/public/NotFoundPage.vue');
const UserDashboardPage = () => import('../views/client/UserDashboardPage.vue');
const CartPage = () => import('../views/client/CartPage.vue');
const OrdersHistoryPage = () => import('../views/client/OrdersHistoryPage.vue');
const ProfilePage = () => import('../views/client/ProfilePage.vue');
const AdminContactPage = () => import('../views/admin/AdminContactPage.vue');
const AdminRealisationsPage = () => import('../views/admin/AdminRealisationsPage.vue');
const AdminSettingsPage = () => import('../views/admin/AdminSettingsPage.vue');
const FavoritesPage = () => import('../views/client/FavoritesPage.vue');
const NotificationsPage = () => import('../views/client/NotificationsPage.vue');

const routes = [
  // Public
  { path: '/', component: HomePage },
  { path: '/preambule', component: PreamblePage },
  { path: '/product', redirect: '/products' },
  {
    path: '/product/:id',
    redirect: (to: { params: Record<string, string | string[] | undefined> }) =>
      `/products/${String(to.params.id ?? '')}`,
  },
  { path: '/products', component: ProductListPage },
  { path: '/products/:id', component: ProductDetailPage },
  { path: '/realisations', component: RealisationsPage },
  { path: '/contact', component: ContactPage },
  { path: '/privacy', component: LegalPrivacyPage },
  { path: '/terms', component: LegalTermsPage },
  { path: '/legal', component: LegalNoticesPage },

  // Auth
  { path: '/login', component: LoginPage, meta: { guestOnly: true } },
  { path: '/register', component: RegisterPage, meta: { guestOnly: true } },

  // Client (protected)
  { path: '/dashboard', component: UserDashboardPage, meta: { requiresAuth: true } },
  { path: '/cart', component: CartPage, meta: { requiresAuth: true } },
  { path: '/orders', component: OrdersHistoryPage, meta: { requiresAuth: true } },
  { path: '/profile', component: ProfilePage, meta: { requiresAuth: true } },
  { path: '/favorites', component: FavoritesPage, meta: { requiresAuth: true } },
  { path: '/notifications', component: NotificationsPage, meta: { requiresAuth: true } },

  // Admin (protected + role). Le reste se gère dans D-Solar ERP.
  { path: '/admin', redirect: '/admin/realisations' },
  { path: '/admin/contact', component: AdminContactPage, meta: { requiresAuth: true, roles: ['admin'] } },
  { path: '/admin/realisations', component: AdminRealisationsPage, meta: { requiresAuth: true, roles: ['admin'] } },
  { path: '/admin/settings', component: AdminSettingsPage, meta: { requiresAuth: true, roles: ['admin'] } },

  // 404 — must be last
  { path: '/:pathMatch(.*)*', component: NotFoundPage },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0, behavior: 'smooth' }),
});

router.beforeEach((to) => {
  const accessToken = getStorageItem(STORAGE_KEYS.accessToken);
  const user = readStorageJson<{ role?: string } | null>(STORAGE_KEYS.authUser, null) as
    | { role?: string }
    | null;
  const roles = to.meta.roles as string[] | undefined;

  if (to.meta.requiresAuth && !accessToken) {
    return '/login';
  }

  if (to.meta.guestOnly && accessToken) {
    return user?.role === 'admin' ? '/admin' : '/dashboard';
  }

  if (roles && user?.role && !roles.includes(user.role)) {
    return '/';
  }

  return true;
});

export default router;
