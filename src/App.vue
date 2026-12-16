<script setup lang="ts">
import NavBar from './components/NavBar.vue';
import Footer from './components/Footer.vue';
import { defineAsyncComponent } from 'vue';
const Background3D = defineAsyncComponent(() => import('./components/Background3D.vue'));
import { reducedMotion, toggleMotion } from './composables/motion';
import GlobalRain from './components/GlobalRain.vue';
import CycleIndicator from './components/CycleIndicator.vue';

import { onMounted, onUnmounted, ref, computed, watch } from 'vue';
import { useRoute } from 'vue-router';
import Lenis from 'lenis';

import asciiAvatarData from './data/avatar-ascii.json';
import { useARGState } from './composables/useARGState';
import { useRainCycle } from './composables/useRainCycle';
import { argDialogues } from './data/arg-dialogues';

const fallback = ref(false);
// Explicitly switching FX back on gives WebGL a fresh attempt.
watch(reducedMotion, reduced => {
  if (!reduced) fallback.value = false;
});
const showEpilepsyWarning = ref(false);
const route = useRoute();
const { away } = useRainCycle();
const { initTheme, themeUnlocked, themeActive, toggleTheme, argStarted, petDark, startARG, hasKey, terminalUnlocked } = useARGState();
const argTriggerCount = ref(0);

const asciiAvatar = ref(asciiAvatarData?.ascii || '');
const showAsciiOverlay = ref(false);

const isAdmin = computed(() => route.path.startsWith('/admin'));
const isWorldview = computed(() => route.path === '/worldview/core' || route.path === '/worldview/cloud');

// --- Custom Physics Cursor (Square Framing style) ---
const cursorDotRef = ref<HTMLElement | null>(null);
const cursorFrameRef = ref<HTMLElement | null>(null);

let rawMouseX = window.innerWidth / 2;
let rawMouseY = window.innerHeight / 2;
let currentClickableEl: HTMLElement | null = null;

let mouseX = window.innerWidth / 2;
let mouseY = window.innerHeight / 2;

let targetX = window.innerWidth / 2;
let targetY = window.innerHeight / 2;
let frameX = window.innerWidth / 2;
let frameY = window.innerHeight / 2;

let targetW = 24;
let targetH = 24;
let frameW = 24;
let frameH = 24;

let lastPercent = -1;
const scrollBarRef = ref<HTMLElement | null>(null);
const scrollTextRef = ref<HTMLElement | null>(null);

const isHovering = ref(false);
const isClicking = ref(false);

// --- Brutalist AI Companion (LanPet Refactor) ---
const petState = ref<'idle' | 'happy' | 'working' | 'active'>('idle');
const petHappiness = ref(85);
const bubbleText = ref('');

// --- Click Ripples ---
const clickRipples = ref<{id: number, x: number, y: number}[]>([]);
let rippleIdCounter = 0;

const addClickRipple = (x: number, y: number) => {
  const id = rippleIdCounter++;
  clickRipples.value.push({ id, x, y });
  
  setTimeout(() => {
    clickRipples.value = clickRipples.value.filter(r => r.id !== id);
  }, 800);
};

// --- Konami Code Easter Egg ---
const konamiCode = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
let konamiIndex = 0;
const isRedAlert = ref(false);

const handleKeyDown = (e: KeyboardEvent) => {
  if (e.key === konamiCode[konamiIndex]) {
    konamiIndex++;
    if (konamiIndex === konamiCode.length) {
      triggerRedAlert();
      konamiIndex = 0;
    }
  } else {
    konamiIndex = 0;
  }
};

const triggerRedAlert = () => {
  if (reducedMotion.value || isRedAlert.value) return;
  isRedAlert.value = true;
  document.documentElement.classList.add('red-alert');
  petTalking('WARNING! UNAUTHORIZED ACCESS DETECTED!');
  setTimeout(() => {
    isRedAlert.value = false;
    document.documentElement.classList.remove('red-alert');
    petTalking('System Restored. (Phew!)');
  }, 5000);
};

const lerp = (start: number, end: number, factor: number) => {
  return start + (end - start) * factor;
};

let eyeRotation = 0;
const petEyeRef = ref<HTMLElement | null>(null);
let lastHoveredElement: HTMLElement | null = null;
let lastHoveredRect: DOMRect | null = null;

let animationFrameId: number;
let handleVisibilityChange: () => void = () => {};
const renderCursor = () => {
  // 1. Update mouse coordinates
  mouseX = rawMouseX;
  mouseY = rawMouseY;

  // 2. Direct DOM update for cursor-dot (zero latency tracking)
  if (cursorDotRef.value) {
    cursorDotRef.value.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0)`;
  }

  // 3. Process hover and snap logic once per frame
  if (currentClickableEl && currentClickableEl.isConnected) {
    const hoverEl = currentClickableEl;
    
    // Cache getBoundingClientRect to avoid layout thrashing
    if (hoverEl !== lastHoveredElement || !lastHoveredRect) {
      lastHoveredRect = hoverEl.getBoundingClientRect();
      lastHoveredElement = hoverEl;
    }
    
    const rect = lastHoveredRect;
    // Check if mouse is still in reasonable vicinity of the hovered bounding box
    const isInside = mouseX >= rect.left - 20 && mouseX <= rect.right + 20 && mouseY >= rect.top - 20 && mouseY <= rect.bottom + 20;

    if (isInside) {
      isHovering.value = true;
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      
      // Magnetic Pull (Parallax effect)
      const pullX = (mouseX - centerX) * 0.2;
      const pullY = (mouseY - centerY) * 0.2;
      
      targetX = centerX + pullX;
      targetY = centerY + pullY;
      targetW = rect.width + 16;
      targetH = rect.height + 16;
    } else {
      isHovering.value = false;
      lastHoveredElement = null;
      lastHoveredRect = null;
      targetX = mouseX;
      targetY = mouseY;
      targetW = 24;
      targetH = 24;
    }
  } else {
    isHovering.value = false;
    lastHoveredElement = null;
    lastHoveredRect = null;
    targetX = mouseX;
    targetY = mouseY;
    targetW = 24;
    targetH = 24;
  }

  // 4. Lerp custom physics cursor (snappier factor 0.35)
  frameX = lerp(frameX, targetX, 0.35);
  frameY = lerp(frameY, targetY, 0.35);
  frameW = lerp(frameW, targetW, 0.35);
  frameH = lerp(frameH, targetH, 0.35);

  // 5. Direct DOM update for cursor-frame (using hardware accelerated translate3d)
  if (cursorFrameRef.value) {
    cursorFrameRef.value.style.transform = `translate3d(calc(${frameX}px - 50%), calc(${frameY}px - 50%), 0)`;
    cursorFrameRef.value.style.width = `${frameW}px`;
    cursorFrameRef.value.style.height = `${frameH}px`;
  }

  // 6. Update eye rotation once per frame
  const petScreenX = window.innerWidth - 60; 
  const petScreenY = window.innerHeight - 60;
  const dx = mouseX - petScreenX;
  const dy = mouseY - petScreenY;
  eyeRotation = Math.atan2(dy, dx) * (180 / Math.PI);
  
  if (petEyeRef.value) {
    petEyeRef.value.style.transform = `translateY(${Math.sin(eyeRotation) * 4}px)`;
  }

  if (document.hidden) {
    animationFrameId = 0;
    return;
  }

  // 光标贴合目标后停止 rAF。
  // 鼠标静止时没必要继续每帧写 style（省电、省主线程）
  const settled =
    Math.abs(frameX - targetX) < 0.05 &&
    Math.abs(frameY - targetY) < 0.05 &&
    Math.abs(frameW - targetW) < 0.05 &&
    Math.abs(frameH - targetH) < 0.05;

  if (settled) {
    animationFrameId = 0;
    return;
  }

  animationFrameId = requestAnimationFrame(renderCursor);
};

const cursorVisible = ref(false);
let isCoarsePointer = false;

const updateMouse = (e: MouseEvent) => {
  if (reducedMotion.value || isCoarsePointer || isAdmin.value) return;
  cursorVisible.value = true;
  rawMouseX = e.clientX;
  rawMouseY = e.clientY;
  // 静止时光标动画会自行停下，这里负责重新唤醒
  if (!animationFrameId && !isCoarsePointer && !document.hidden) {
    animationFrameId = requestAnimationFrame(renderCursor);
  }
  const target = e.target as HTMLElement | null;
  if (target && target.isConnected) {
    const isExcluded = target.closest('.no-cursor-snap');
    currentClickableEl = !isExcluded ? (target.closest('a, button, .cursor-pointer, .nav-link') as HTMLElement | null) : null;
  } else {
    currentClickableEl = null;
  }
};

const idleDialogues = [
  '好无聊呀...( ´ ▽ ` )',
  '今天天气真不错～(o^▽^o)',
  '要不要点点我？(✧ω✧)',
  '随时待命！(๑>ᴗ<๑)',
  '发现了一名可爱的访客！(≧◡≦)',
  '发呆中... (￣▽￣*)',
  '听说按下F12会有惊喜哦...(¬‿¬)',
  '试试键盘输入：上上下下左右左右BA？(✧ω✧)',
  '嘘...长按我可以查看核心数据！(｀・ω・´)',
  '在屏幕上随便点点看？有波纹哦~(￣▽￣)'
];

const hoverDialogues = [
  '哇，你发现我啦！(*^ω^*)',
  '有什么吩咐吗主人？(☆▽☆)',
  '贴贴！(⁄ ⁄>⁄ ▽ ⁄<⁄ ⁄)',
  '好痒，不要碰我啦...(*/_＼)'
];

const happyDialogues = [
  '开心开心！o(≧▽≦)o',
  '谢谢你的摸摸！(๑˃ᴗ˂)ﻭ',
  '能量充满啦！(★ω★)',
  '最喜欢你啦！♡( ◡‿◡ )'
];

const routeDialogues = [
  '准备出发啦！(￣^￣)ゞ',
  '正在进入新区域...(⌐■_■)',
  '努力加载中...！(⊃｡•́‿•̀｡)⊃'
];

const getRandomText = (arr: string[]) => arr[Math.floor(Math.random() * arr.length)];

let petTalkTimer: number | null = null;
const petTalking = (text?: string) => {
  if (!text) return;
  bubbleText.value = text;
  if (petTalkTimer) clearTimeout(petTalkTimer);
  petTalkTimer = window.setTimeout(() => {
    if (bubbleText.value === text) {
      bubbleText.value = '';
    }
  }, 4000);
};

// ARG pet guidance
const getArgHint = (): string | null => {
  if (!argStarted.value) return null;
  
  if (route.path === '/' && !hasKey('BREATH_WHITE')) {
    return argDialogues.fragment1_hint[Math.floor(Math.random() * argDialogues.fragment1_hint.length)] ?? null;
  }
  if (route.path === '/projects' && !hasKey('CHORD_PATTERN')) {
    return argDialogues.fragment2_hint[Math.floor(Math.random() * argDialogues.fragment2_hint.length)] ?? null;
  }
  if (route.path === '/games' && !hasKey('SOS_ECHO')) {
    return argDialogues.fragment3_hint[Math.floor(Math.random() * argDialogues.fragment3_hint.length)] ?? null;
  }
  if (hasKey('BREATH_WHITE') && hasKey('CHORD_PATTERN') && hasKey('SOS_ECHO') && !hasKey('VOID_RESONANCE')) {
    return '检测到机密终端存在虚空阻断，我们需要引导虚空共鸣……试着故意进入一个不存在的网址看看？';
  }
  if (hasKey('BREATH_WHITE') && hasKey('CHORD_PATTERN') && hasKey('SOS_ECHO') && hasKey('VOID_RESONANCE') && !terminalUnlocked.value) {
    return argDialogues.phase2_hint[0] ?? null;
  }
  return null;
};

const onFragmentFound = (e: Event) => {
  const detail = (e as CustomEvent).detail;
  if (detail?.key === 'BREATH_WHITE') {
    petTalking(argDialogues.fragment1_found[0]);
  } else if (detail?.key === 'CHORD_PATTERN') {
    petTalking(argDialogues.fragment2_found[0]);
  } else if (detail?.key === 'SOS_ECHO') {
    petTalking(argDialogues.fragment3_found[0]);
    setTimeout(() => petTalking(argDialogues.all_found[0]), 4500);
    setTimeout(() => petTalking(argDialogues.all_found[1]), 9000);
    setTimeout(() => petTalking(argDialogues.all_found[2]), 14000);
    setTimeout(() => petTalking(argDialogues.all_found[3]), 20000);
  } else if (detail?.key === 'VOID_RESONANCE') {
    petTalking('虚空共鸣成功！空间轨道恢复同步！(≧◡≦)');
  }
};

const onFinalChoice = () => {
  petTalking(argDialogues.final_choice[0]);
  setTimeout(() => petTalking(argDialogues.final_choice[1]), 4000);
};

const triggerHappyPet = () => {
  if (showAsciiOverlay.value) return;
  
  // ARG trigger logic
  if (!argStarted.value) {
    argTriggerCount.value++;
    if (argTriggerCount.value === 1) {
      petTalking(argDialogues.trigger[0]);
      setTimeout(() => petTalking(argDialogues.trigger[1]), 3000);
      setTimeout(() => petTalking(argDialogues.trigger[2]), 6000);
      return;
    } else if (argTriggerCount.value >= 2) {
      startARG();
      petTalking('信号接收已启动！(★ω★)');
      argTriggerCount.value = 0;
      return;
    }
  }
  
  // ARG in progress - show hint
  if (argStarted.value) {
    const hint = getArgHint();
    if (hint) {
      petTalking(hint);
      return;
    }
  }
  
  // Pet dark idle dialogues (purge reward)
  if (petDark.value && Math.random() > 0.5) {
    petTalking(argDialogues.pet_dark_idle[Math.floor(Math.random() * argDialogues.pet_dark_idle.length)]);
    return;
  }
  
  // Normal happy logic
  petState.value = 'happy';
  petHappiness.value = Math.min(100, petHappiness.value + 12);
  petTalking(getRandomText(happyDialogues));
  
  setTimeout(() => {
    if (route.path === '/projects' || route.path === '/games' || route.path === '/github') {
      petState.value = 'working';
    } else {
      petState.value = 'idle';
    }
  }, 2200);
};

let longPressTimer: number | null = null;
let longPressMsgTimer: number | null = null;
const startLongPress = () => {
  if (longPressTimer) clearTimeout(longPressTimer);
  if (longPressMsgTimer) clearTimeout(longPressMsgTimer);
  longPressMsgTimer = window.setTimeout(() => {
    petTalking('正在注入核心数据...[HOLD]');
  }, 600);
  longPressTimer = window.setTimeout(() => {
    showAsciiOverlay.value = true;
    petTalking('SYSTEM_OVERRIDE_INIT!');
  }, 1500);
};

const endLongPress = () => {
  if (longPressTimer) {
    clearTimeout(longPressTimer);
    longPressTimer = null;
  }
  if (longPressMsgTimer) {
    clearTimeout(longPressMsgTimer);
    longPressMsgTimer = null;
  }
};

watch(() => route.path, (newPath) => {
  handleMouseLeave();
  // ARG hint priority
  if (argStarted.value) {
    const hint = getArgHint();
    if (hint) {
      petTalking(hint);
      return;
    }
  }
  
  // Normal route dialogues
  if (newPath === '/projects' || newPath === '/games' || newPath === '/github') {
    petState.value = 'working';
    petTalking(getRandomText(routeDialogues));
  } else if (newPath === '/works' || newPath === '/commissions') {
    petState.value = 'active';
    petTalking(getRandomText(routeDialogues));
  } else {
    petState.value = 'idle';
    petTalking('我回来啦！(＾▽＾)');
  }
  
});

const updateProgress = () => {
  if (window.scrollY > 40) showEpilepsyWarning.value = false;
  const progress = Math.min(1, Math.max(0, window.scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)));
  if (scrollBarRef.value) scrollBarRef.value.style.transform = `scaleY(${progress})`;
  const percent = Math.round(progress * 100);
  if (scrollTextRef.value && percent !== lastPercent) {
    scrollTextRef.value.textContent = `${percent}%`;
    lastPercent = percent;
  }
  lastHoveredRect = null;
  if (currentClickableEl && !animationFrameId && !reducedMotion.value) animationFrameId = requestAnimationFrame(renderCursor);
};

const handleMouseLeave = () => {
  cursorVisible.value = false;
  isHovering.value = false;
  lastHoveredElement = null;
  lastHoveredRect = null;
  currentClickableEl = null;
};

let idleTimer: number | null = null;

onMounted(() => {
  initTheme();
  try {
    if (!sessionStorage.getItem('has_shown_epilepsy_warning') && !reducedMotion.value) {
      showEpilepsyWarning.value = true;
      sessionStorage.setItem('has_shown_epilepsy_warning', 'true');
    }
  } catch { showEpilepsyWarning.value = !reducedMotion.value; }
  if (showEpilepsyWarning.value) window.setTimeout(() => showEpilepsyWarning.value = false, 5000);
  // Keep the browser in charge of touch scrolling and nested scroll areas.
  const finePointer = matchMedia('(pointer: fine)');
  const desktop = ref(finePointer.matches);
  const updatePointer = () => { desktop.value = finePointer.matches; };
  finePointer.addEventListener('change', updatePointer);
  onUnmounted(() => finePointer.removeEventListener('change', updatePointer));
  watch([desktop, reducedMotion, () => route.path], ([fine, reduce, path], _, cleanup) => {
    if (!fine || reduce || path.startsWith('/worldview') || path.startsWith('/admin')) return;
    const lenis = new Lenis({
      lerp: .14,
      autoRaf: true,
      allowNestedScroll: true,
      virtualScroll: ({ event }) => !event.defaultPrevented && document.body.style.overflow !== 'hidden'
    });
    cleanup(() => lenis.destroy());
  }, { immediate:true });
  window.addEventListener('scroll', updateProgress, { passive:true });
  window.addEventListener('resize', updateProgress);
  watch(() => route.path, path => {
    away.value = path !== '/';
    window.scrollTo({ top:0, behavior:'instant' });
    updateProgress();
  }, { immediate:true });

  document.addEventListener('mousemove', updateMouse);
  document.addEventListener('mouseleave', handleMouseLeave);
  document.addEventListener('mousedown', (e: MouseEvent) => {
    isClicking.value = true;
    if (!reducedMotion.value) addClickRipple(e.clientX, e.clientY);
  });
  document.addEventListener('mouseup', () => isClicking.value = false);

  document.addEventListener('keydown', handleKeyDown);

  // --- Page Title Easter Egg ---
  const originalTitle = document.title || 'LanRhyme.OS';
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      document.title = "[ SYS.SLEEP ] 💤";
    } else {
      document.title = "WAKING_UP... ⚡";
      setTimeout(() => {
        document.title = originalTitle;
      }, 1500);
    }
  });

  rawMouseX = window.innerWidth / 2;
  rawMouseY = window.innerHeight / 2;
  mouseX = window.innerWidth / 2;
  mouseY = window.innerHeight / 2;
  targetX = window.innerWidth / 2;
  targetY = window.innerHeight / 2;
  frameX = targetX;
  frameY = targetY;

  if (cursorDotRef.value) {
    cursorDotRef.value.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0)`;
  }
  if (cursorFrameRef.value) {
    cursorFrameRef.value.style.transform = `translate3d(calc(${frameX}px - 50%), calc(${frameY}px - 50%), 0)`;
    cursorFrameRef.value.style.width = `${frameW}px`;
    cursorFrameRef.value.style.height = `${frameH}px`;
  }

  // Set initial eye rotation
  const petScreenX = window.innerWidth - 60; 
  const petScreenY = window.innerHeight - 60;
  const dx = mouseX - petScreenX;
  const dy = mouseY - petScreenY;
  eyeRotation = Math.atan2(dy, dx) * (180 / Math.PI);
  
  if (petEyeRef.value) {
    petEyeRef.value.style.transform = `translateY(${Math.sin(eyeRotation) * 4}px)`;
  }
  
  isCoarsePointer = window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  if (!isCoarsePointer) {
    animationFrameId = requestAnimationFrame(renderCursor);
  }
  
  handleVisibilityChange = () => {
    if (document.hidden) {
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = 0;
      }
    } else {
      if (!isCoarsePointer && !animationFrameId) {
        animationFrameId = requestAnimationFrame(renderCursor);
      }
    }
  };
  document.addEventListener('visibilitychange', handleVisibilityChange);

  idleTimer = window.setInterval(() => {
    if (petState.value === 'idle' && !bubbleText.value && Math.random() > 0.4 && !document.hidden) {
      petTalking(getRandomText(idleDialogues));
    }
  }, 8000);

  window.addEventListener('arg-fragment-found', onFragmentFound);
  window.addEventListener('arg-final-choice', onFinalChoice);
});

onUnmounted(() => {
  window.removeEventListener('scroll', updateProgress);
  window.removeEventListener('resize', updateProgress);
  document.removeEventListener('mousemove', updateMouse);
  document.removeEventListener('mouseleave', handleMouseLeave);
  document.removeEventListener('keydown', handleKeyDown);
  document.removeEventListener('visibilitychange', handleVisibilityChange);
  if (animationFrameId) cancelAnimationFrame(animationFrameId);
  if (idleTimer) clearInterval(idleTimer);
  if (petTalkTimer) clearTimeout(petTalkTimer);
  window.removeEventListener('arg-fragment-found', onFragmentFound);
  window.removeEventListener('arg-final-choice', onFinalChoice);
});
</script>

<template>
  <transition name="warning-fade">
    <aside v-if="showEpilepsyWarning && !isAdmin && !reducedMotion" class="motion-warning font-mono" role="status">
      <span>[ WARNING ] FLASHING LIGHTS / SCREEN SHAKE</span>
      <button @click="toggleMotion(); showEpilepsyWarning = false">FX.OFF</button>
      <button @click="showEpilepsyWarning = false" aria-label="Dismiss warning">×</button>
    </aside>
  </transition>
  <div class="app-root relative" :class="{ 'tracking-cursor': cursorVisible && !isAdmin && !reducedMotion }">
    <!-- Custom Fluid Cursor (Square Framing style) -->
    <div v-if="!isAdmin && !reducedMotion" v-show="cursorVisible" class="custom-cursor-wrapper hidden md:block">
      <div ref="cursorDotRef" class="cursor-dot" :class="{ 'hovering': isHovering, 'clicking': isClicking }"></div>
      <div ref="cursorFrameRef" class="cursor-frame" :class="{ 'hovering': isHovering, 'clicking': isClicking }"></div>
    </div>

    <!-- Rain World Cycle Indicator (Left Side on Desktop, Bottom on Mobile) -->
    <div v-if="!isAdmin && !isWorldview && !reducedMotion" class="fixed z-50 pointer-events-auto bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 translate-y-0 top-auto scale-90 md:scale-100 md:bottom-auto md:left-8 md:top-1/2 md:-translate-y-1/2 md:translate-x-0">
      <CycleIndicator v-if="!isAdmin" />
    </div>

    <!-- AI Companion (LanPet Refactor) -->
    <div 
      v-if="!isAdmin && !isWorldview" 
      class="fixed z-50 pointer-events-auto flex items-end gap-3 md:gap-6 bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 md:bottom-[30px] md:right-[30px]"
    >
      <div class="lanpet-container flex flex-col select-none font-mono items-end">
        <transition name="page">
          <div 
            v-if="bubbleText" 
            class="bubble-text cyber-glass !px-2.5 !py-1 mb-2 text-[10px] sm:text-xs bg-black/80 border border-[var(--color-brand)] text-[var(--color-brand)] font-bold tracking-widest relative uppercase max-w-[170px] sm:max-w-[260px] text-right"
          >
            > {{ bubbleText }} <span class="animate-pulse">_</span>
          </div>
        </transition>

        <!-- AI Core Widget (Iterator / Ruin Style) -->
        <div 
          class="cyber-glass p-2 flex flex-col items-center justify-center bg-[#0a0a0c] border border-[var(--color-border)] hover:border-[var(--color-brand)] transition-all duration-500 cursor-pointer group w-12 h-12 md:w-14 md:h-14 animate-float-slow hover:shadow-[0_0_30px_rgba(255,255,255,0.3)] rotate-45"
          :class="{ 'scale-90': petState === 'happy', 'pet-dark': petDark }"
          @click="triggerHappyPet"
          @mousedown="startLongPress"
          @touchstart="startLongPress"
          @mouseup="endLongPress"
          @mouseleave="endLongPress"
          @touchend="endLongPress"
          @mouseenter="petTalking(getRandomText(hoverDialogues))"
        >
          <!-- Inner rotating square -->
          <div class="absolute inset-0 border border-dashed border-[var(--color-text-dim)] group-hover:border-[var(--color-brand)] animate-spin-slow opacity-30 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"></div>
          
          <!-- The Core Center -->
          <div class="relative w-8 h-8 border border-[var(--color-text-dim)] group-hover:border-[var(--color-brand)] flex items-center justify-center transition-all duration-300 overflow-hidden bg-black -rotate-45">
            <!-- The Eye/Sensor -->
            <div 
              ref="petEyeRef"
              class="w-full h-1 transition-all duration-300 shadow-[0_0_10px_currentColor]"
              :class="petDark ? 'bg-red-800 group-hover:bg-red-600' : 'bg-[var(--color-text-dim)] group-hover:bg-[var(--color-brand)]'"
              :style="{ 
                height: petState === 'happy' ? '4px' : '2px'
              }"
            ></div>
          </div>
        </div>
      </div>
    </div>

    <!-- ASCII Avatar Easter Egg Overlay -->
    <transition name="page">
      <div 
        v-if="showAsciiOverlay" 
        class="fixed inset-0 z-[9999] bg-[var(--color-bg)] bg-opacity-95 backdrop-blur-md flex flex-col items-center justify-center text-[var(--color-brand)] overflow-hidden"
        @click="showAsciiOverlay = false"
      >
        <!-- Background noise/scanlines just for overlay -->
        <div class="absolute inset-0 scanlines opacity-50 pointer-events-none"></div>
        <div class="absolute inset-0 flex items-center justify-center opacity-5 pointer-events-none">
          <span class="font-art text-[40vw] tracking-tighter leading-none animate-pulse">OVERRIDE</span>
        </div>
        
        <pre class="relative z-10 m-0 text-[8px] sm:text-[10px] md:text-xs font-mono leading-[1.1] animate-fade-in-up glitch-hover shadow-[0_0_30px_rgba(255,255,255,0.2)]">
{{ asciiAvatar }}
        </pre>
        <div class="absolute bottom-10 font-mono text-xs opacity-50 tracking-[0.3em] animate-pulse">
          > SYSTEM_OVERRIDE_ACTIVE [CLICK TO RESTORE] <
        </div>
      </div>
    </transition>

    <!-- Scanlines Background Overlay -->
    <div class="scanlines"></div>
    
    <!-- Click Ripples -->
    <div 
      v-for="ripple in clickRipples" 
      :key="ripple.id" 
      class="fixed pointer-events-none z-[99999] text-[var(--color-brand)] font-mono text-[10px] flex items-center justify-center animate-ripple"
      :style="{ left: ripple.x + 'px', top: ripple.y + 'px', width: '20px', height: '20px', marginLeft: '-10px', marginTop: '-10px' }"
    >
      [+]
    </div>

    <!-- 3D Fluid Geometry Background -->
    <div v-if="!isAdmin && !isWorldview" aria-hidden="true" class="void-sky fixed inset-0 pointer-events-none">
      <Background3D v-if="!reducedMotion && !fallback" @fallback="fallback = true" />
    </div>

    <!-- Minimalist HUD Corner Accents & Scroll Tracker -->
    <div v-if="!isAdmin && !isWorldview" class="fixed top-0 left-0 w-full h-full pointer-events-none z-20">
      <!-- Scroll Progress Tracker -->
      <div class="absolute top-[30%] right-[2%] w-[1px] h-[40%] bg-[var(--color-border)] opacity-30">
        <div ref="scrollBarRef" class="w-[2px] h-full origin-top bg-[var(--color-brand)] -ml-[0.5px] shadow-[0_0_8px_var(--color-brand)]" style="transform:scaleY(0)"></div>
        <div ref="scrollTextRef" class="absolute -bottom-6 left-1/2 -translate-x-1/2 text-[8px] font-mono text-[var(--color-text-dim)] tracking-widest">0%</div>
      </div>

      <div class="hud-corner hud-tl"></div>
      <div class="hud-corner hud-tr"></div>
      <div class="hud-corner hud-bl"></div>
      <div class="hud-corner hud-br"></div>
    </div>

      <!-- Main Content Wrapper (shake target - fixed elements stay outside) -->
      <div class="shake-container overflow-x-clip relative z-10 min-h-screen flex flex-col w-full font-mono text-[var(--color-text)]">
        <NavBar v-if="!isAdmin && !isWorldview" />
      
      <!-- Theme Toggle (ARG Reward) -->
      <button 
        v-if="themeUnlocked && !isAdmin" 
        @click="toggleTheme" 
        class="fixed top-24 right-6 z-50 text-2xl drop-shadow-[0_0_8px_currentColor] transition-all duration-500 hover:scale-110"
        :class="themeActive ? 'text-[var(--color-brand)]' : 'text-[var(--color-text-dim)]'"
        title="Toggle Eclipse Theme"
      >
        <i class="fa-solid fa-moon"></i>
      </button>

      <!-- Main Router View -->
      <div :class="isWorldview ? 'fixed inset-0 z-0 bg-black w-full h-screen overflow-hidden' : 'flex-grow w-full mx-auto pt-20 md:pt-28 pb-24 md:pb-12'">
        <router-view v-slot="{ Component, route }">
          <transition name="page" mode="out-in">
            <keep-alive include="Home">
              <component :is="Component" :key="route.name || route.path" />
            </keep-alive>
          </transition>
        </router-view>
      </div>

      <Footer v-if="!isAdmin && !isWorldview" />
    </div>
  </div>

  <!-- Rain World Global Heavy Rain -->
  <GlobalRain v-if="!reducedMotion && !isAdmin && !isWorldview && route.path === '/'" />
</template>

<style>
/* Photosensitive Epilepsy Warning Transition */
.warning-fade-enter-active,
.warning-fade-leave-active {
  transition: opacity 1.5s cubic-bezier(0.16, 1, 0.3, 1), filter 1.5s ease-out;
}
.warning-fade-enter-from,
.warning-fade-leave-to {
  opacity: 0;
  filter: blur(8px);
}

.void-sky {background: #050608 url('/img/void-desktop.webp') center / cover no-repeat}
@media (max-aspect-ratio: 3/4) {
  .void-sky {background-image:url('/img/void-mobile.webp')}
}
.motion-warning {
  position:fixed;top:120px;left:50%;translate:-50% 0;z-index:99999;
  background:#09090be0;border:1px solid var(--color-border);display:flex;
  gap:12px;align-items:center;white-space:nowrap;font-size:12px;padding:0 12px;
}
.motion-warning button {color:var(--color-brand);min-height:38px}
body.menu-open .motion-warning {display:none}
@media(max-width:899px){.motion-warning {top:40px;font-size:clamp(8px,2.5vw,10px);gap:8px;padding:0 8px}}
.app-root {
  opacity: 1;
  width: 100%;
  min-height: 100vh;
}

/* Screen shaking animations for rain cycle - applied to .shake-container to avoid breaking fixed positioning */
@keyframes shake-light {
  0%, 100% { transform: translate(0, 0); }
  10% { transform: translate(-4px, 2px); }
  30% { transform: translate(4px, -3px); }
  50% { transform: translate(-3px, 4px); }
  70% { transform: translate(3px, -4px); }
  90% { transform: translate(-4px, -2px); }
}

@keyframes shake-violent {
  0%, 100% { transform: translate(0, 0); }
  5% { transform: translate(-14px, 8px); }
  15% { transform: translate(12px, -10px); }
  25% { transform: translate(-10px, 14px); }
  35% { transform: translate(14px, -6px); }
  45% { transform: translate(-8px, -12px); }
  55% { transform: translate(10px, 12px); }
  65% { transform: translate(-12px, -8px); }
  75% { transform: translate(8px, 10px); }
  85% { transform: translate(-14px, 6px); }
  95% { transform: translate(12px, -14px); }
}

.shake-container.screen-shaking-light {
  animation: shake-light 0.15s infinite;
}

.shake-container.screen-shaking-violent {
  animation: shake-violent 0.08s infinite;
}

.pet-dark {
  border-color: #991b1b !important;
}
.pet-dark:hover {
  border-color: #dc2626 !important;
  box-shadow: 0 0 30px rgba(153, 27, 27, 0.3) !important;
}

/* --- LanPet Responsive Positioning --- */
.lanpet-container {
  position: fixed;
  z-index: 60;
  transition: opacity 0.5s cubic-bezier(0.16, 1, 0.3, 1), transform 0.5s cubic-bezier(0.16, 1, 0.3, 1), bottom 0.5s cubic-bezier(0.16, 1, 0.3, 1);
}

@media (min-width: 1024px) {
  .lanpet-container {
    bottom: 2rem;
    right: 2rem;
    align-items: flex-end;
    opacity: 1;
    pointer-events: auto;
    transform: none;
  }
  .bubble-text {
    text-align: right;
  }
}

@media (max-width: 1023px) {
  .lanpet-container {
    bottom: 2rem;
    right: 1.5rem;
    transform: translateY(20px) scale(0.9);
    align-items: flex-end;
    opacity: 0;
    pointer-events: none;
  }
  .bubble-text {
    text-align: right;
  }
  :global(body.menu-open) .lanpet-container {
    opacity: 1;
    pointer-events: auto;
    transform: translateY(0) scale(1);
  }
}
</style>
