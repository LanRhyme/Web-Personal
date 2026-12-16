import { getCurrentInstance, onMounted, onActivated, onDeactivated, onBeforeUnmount } from 'vue';

export function useScrollReveal() {
  const page = getCurrentInstance();
  let observer: IntersectionObserver | undefined;

  const setup = () => {
    const root = page?.proxy?.$el;
    if (!(root instanceof HTMLElement) || !root.isConnected) return;
    const items = root.querySelectorAll('.reveal, .reveal-left, .reveal-right, .reveal-scale');
    if (!('IntersectionObserver' in window)) {
      items.forEach(item => item.classList.add('is-visible'));
      return;
    }
    observer ??= new IntersectionObserver((entries, instance) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-visible');
        instance.unobserve(entry.target);
      }
    }, { rootMargin: '0px 0px 60px' });
    for (const item of items) {
      if (!item.classList.contains('is-visible')) observer.observe(item);
    }
  };

  const reset = () => {
    observer?.disconnect();
    observer = undefined;
  };
  onMounted(setup);
  onActivated(setup);
  onDeactivated(reset);
  onBeforeUnmount(reset);
  return { setup, reset };
}
