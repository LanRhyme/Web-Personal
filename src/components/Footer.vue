<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue';
const footerRef = ref<HTMLElement | null>(null);
let observer: IntersectionObserver;
onMounted(() => {
  observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      // 只要露出超过 10%，就显示；一旦低于 10%（比如向上滚动离开时），就立刻移除 class 触发消失动画
      if (entry.isIntersecting && entry.intersectionRatio > 0.1) {
        entry.target.classList.add('is-visible');
      } else {
        entry.target.classList.remove('is-visible');
      }
    });
  }, { 
    threshold: [0, 0.1, 0.2, 0.5, 1.0] 
  });

  if (footerRef.value) {
    observer.observe(footerRef.value);
  }
});
onUnmounted(() => observer?.disconnect());
</script>

<template>
  <footer ref="footerRef" class="footer-reveal w-full py-3 md:py-4 mt-auto border-t-4 border-[var(--color-text)] bg-[var(--color-bg)] font-sans text-[9px] md:text-[10px] uppercase">
    <div class="max-w-[1400px] mx-auto px-4 md:px-6 grid grid-cols-1 sm:grid-cols-3 items-center gap-2 md:gap-4">
      <div class="footer-left text-center sm:text-left">
        <span>(C) 2024-2026 LANRHYME // ALL RIGHTS RESERVED</span>
      </div>
      
      <div class="footer-center flex justify-center items-center">
        <a 
          href="https://ebrao.com/csr/" 
          target="_blank" 
          rel="noopener noreferrer"
          class="inline-flex items-center justify-center transition-transform duration-300 hover:scale-105"
          title="Cool Site Revival (CSR)"
        >
          <img 
            src="/img/csr-logo.svg" 
            alt="Cool Site Revival" 
            class="h-7 md:h-8 w-auto invert opacity-75 hover:opacity-100 transition-opacity duration-300 drop-shadow-[0_0_8px_rgba(255,255,255,0.2)]"
          />
        </a>
      </div>

      <div class="footer-right text-center sm:text-right">
        <span>SYS.STATUS: RUNNING // EOF_REACHED</span>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.footer-reveal {
  overflow: clip;
  opacity: 0;
  transition: opacity 0.8s cubic-bezier(0.16, 1, 0.3, 1), transform 0.8s cubic-bezier(0.16, 1, 0.3, 1);
}
.footer-reveal.is-visible {
  opacity: 0.7; /* Original opacity limit */
}

.footer-left {
  opacity: 0;
  transform: translateX(-30px);
  transition: opacity 0.8s cubic-bezier(0.16, 1, 0.3, 1) 0.1s, transform 0.8s cubic-bezier(0.16, 1, 0.3, 1) 0.1s;
}
.footer-reveal.is-visible .footer-left {
  opacity: 1;
  transform: translateX(0);
}

.footer-center {
  opacity: 0;
  transform: translateY(10px);
  transition: opacity 0.8s cubic-bezier(0.16, 1, 0.3, 1) 0.15s, transform 0.8s cubic-bezier(0.16, 1, 0.3, 1) 0.15s;
}
.footer-reveal.is-visible .footer-center {
  opacity: 1;
  transform: translateY(0);
}

.footer-right {
  opacity: 0;
  transform: translateX(30px);
  transition: opacity 0.8s cubic-bezier(0.16, 1, 0.3, 1) 0.2s, transform 0.8s cubic-bezier(0.16, 1, 0.3, 1) 0.2s;
}
.footer-reveal.is-visible .footer-right {
  opacity: 1;
  transform: translateX(0);
}
</style>
