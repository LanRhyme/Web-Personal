import { ref, watch } from 'vue';

// The full-screen gallery covers the background, so it can stop drawing.
export const galleryOpen = ref(false);

const system = matchMedia('(prefers-reduced-motion: reduce)');
const key = 'lanrhyme-motion';
let preference: string | null = null;
try { preference = localStorage.getItem(key); } catch { /* Private browsing */ }

export const reducedMotion = ref(preference ? preference === 'reduce' : system.matches);
system.addEventListener('change', () => {
  if (!preference) reducedMotion.value = system.matches;
});
watch(reducedMotion, value => {
  document.documentElement.classList.toggle('reduce-motion', value);
}, { immediate: true });

export function toggleMotion() {
  reducedMotion.value = !reducedMotion.value;
  preference = reducedMotion.value ? 'reduce' : 'full';
  try { localStorage.setItem(key, preference); } catch { /* Session only */ }
}
