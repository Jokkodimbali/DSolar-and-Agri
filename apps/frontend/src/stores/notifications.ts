import { defineStore } from 'pinia';
import {
  fetchMyNotifications,
  markNotificationRead,
  type AppNotification,
} from '../services/notifications';
import { getStorageItem, setStorageItem } from '../lib/storage';
import { useToastStore } from './toast';

const SOUND_KEY = 'notificationSoundEnabled';
const POLL_INTERVAL_MS = 25_000;
let pollingTimer: ReturnType<typeof setInterval> | null = null;
let audioContext: AudioContext | null = null;
let unlockBound = false;
let requestVersion = 0;

const unlockAudio = () => {
  if (typeof window === 'undefined') return;
  window.removeEventListener('pointerdown', unlockAudio);
  window.removeEventListener('keydown', unlockAudio);
  unlockBound = false;
  if (!('AudioContext' in window)) return;
  try {
    audioContext ??= new AudioContext();
    if (audioContext.state === 'suspended') void audioContext.resume();
  } catch {
    // Le navigateur peut ne pas fournir de sortie audio.
  }
};

const playChime = () => {
  if (typeof window === 'undefined' || !('AudioContext' in window)) return;
  try {
    audioContext ??= new AudioContext();
    if (audioContext.state === 'suspended') void audioContext.resume();

    const oscillator = audioContext.createOscillator();
    const volume = audioContext.createGain();
    const start = audioContext.currentTime;
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(740, start);
    oscillator.frequency.setValueAtTime(990, start + 0.13);
    volume.gain.setValueAtTime(0.0001, start);
    volume.gain.exponentialRampToValueAtTime(0.16, start + 0.025);
    volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.38);
    oscillator.connect(volume);
    volume.connect(audioContext.destination);
    oscillator.start(start);
    oscillator.stop(start + 0.4);
  } catch {
    // Le navigateur peut refuser le son tant que l'utilisateur n'a pas activé les alertes.
  }
};

const showSystemAlert = (item: AppNotification) => {
  if (typeof window === 'undefined' || !('Notification' in window) || Notification.permission !== 'granted') return;
  try {
    const notification = new Notification(item.subject, {
      body: item.message,
      icon: '/logos/d-solar-and-agri.svg',
      tag: item.id,
    });
    notification.onclick = () => {
      window.focus();
      if (item.orderId) window.location.assign(`/orders?order=${encodeURIComponent(item.orderId)}`);
      notification.close();
    };
  } catch {
    // Certaines plateformes n'autorisent les alertes que via un service worker.
  }
};

export const useNotificationsStore = defineStore('notifications', {
  state: () => ({
    items: [] as AppNotification[],
    loading: false,
    initialized: false,
    soundEnabled: getStorageItem(SOUND_KEY) !== 'false',
  }),
  getters: {
    count: (state) => state.items.filter((item) => !item.readAt).length,
  },
  actions: {
    async hydrate() {
      if (this.loading) return;
      this.startPolling();
      const version = requestVersion;
      this.loading = true;
      try {
        const next = await fetchMyNotifications();
        if (version !== requestVersion) return;
        if (this.initialized) {
          const knownIds = new Set(this.items.map((item) => item.id));
          const fresh = next.filter((item) => !knownIds.has(item.id) && !item.readAt);
          if (fresh.length) {
            const toast = useToastStore();
            for (const item of fresh) {
              toast.add(item.subject, 'info', 7000);
              if (this.soundEnabled) showSystemAlert(item);
            }
            if (this.soundEnabled) playChime();
          }
        }
        this.items = next;
        this.initialized = true;
      } finally {
        if (version === requestVersion) this.loading = false;
      }
    },
    startPolling() {
      if (pollingTimer !== null) return;
      if (typeof window !== 'undefined' && !unlockBound && !audioContext) {
        window.addEventListener('pointerdown', unlockAudio);
        window.addEventListener('keydown', unlockAudio);
        unlockBound = true;
      }
      pollingTimer = setInterval(() => void this.hydrate().catch(() => undefined), POLL_INTERVAL_MS);
    },
    async enableAlerts() {
      this.soundEnabled = true;
      setStorageItem(SOUND_KEY, 'true');
      playChime();
      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
        try {
          await Notification.requestPermission();
        } catch {
          // Le son reste activé si le navigateur ne propose pas les notifications système.
        }
      }
    },
    disableAlerts() {
      this.soundEnabled = false;
      setStorageItem(SOUND_KEY, 'false');
    },
    clear() {
      requestVersion += 1;
      if (pollingTimer !== null) clearInterval(pollingTimer);
      pollingTimer = null;
      this.loading = false;
      this.initialized = false;
      this.items = [];
    },
    async markRead(id: string) {
      await markNotificationRead(id);
      this.items = this.items.map((item) =>
        item.id === id ? { ...item, readAt: new Date().toISOString() } : item,
      );
    },
  },
});
