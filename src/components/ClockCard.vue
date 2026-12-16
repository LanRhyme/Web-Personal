<script setup lang="ts">
import { ref, onActivated, onDeactivated, computed } from 'vue';

const now = ref(new Date());
let timer: number | null = null;
const showEpoch = ref(false);

const updateTime = () => {
    now.value = new Date();
};

const startTimer = () => {
    if (timer !== null) return;
    timer = window.setInterval(updateTime, 100);
};

const stopTimer = () => {
    if (timer !== null) {
        clearInterval(timer);
        timer = null;
    }
};

const handleVisibilityChange = () => {
    if (document.hidden) {
        stopTimer();
    } else {
        updateTime();
        startTimer();
    }
};

const displayTime = computed(() => {
    if (showEpoch.value) {
        // Show UNIX timestamp when selected
        return now.value.getTime().toString();
    }
    // Normal format: HH:MM:SS:ms
    return now.value.toLocaleTimeString('en-US', { hour12: false }) + ':' + now.value.getMilliseconds().toString().padStart(3, '0');
});

const progress = computed(() => {
    // Progress of the current minute
    const ms = now.value.getSeconds() * 1000 + now.value.getMilliseconds();
    return (ms / 60000) * 100;
});

onActivated(() => {
    updateTime();
    startTimer();
    document.addEventListener('visibilitychange', handleVisibilityChange);
});

onDeactivated(() => {
    stopTimer();
    document.removeEventListener('visibilitychange', handleVisibilityChange);
});
</script>

<template>
  <div class="terminal-border p-3 md:p-4 font-mono flex flex-col justify-center relative overflow-hidden text-[var(--color-brand)]">
    <div class="flex justify-between items-center w-full mb-1 relative z-10">
        <span class="text-[0.65rem] tracking-widest font-bold opacity-60">SYS.CLOCK_MODULE</span>
        <button type="button" class="py-2 text-[0.65rem] tracking-widest opacity-75 hover:opacity-100"
                aria-label="Show Unix timestamp" :aria-pressed="showEpoch" @click="showEpoch = !showEpoch">
          [ {{ showEpoch ? 'UNIX_EPOCH' : 'LOCAL_TIME' }} ⇄ ]
        </button>
    </div>
    
    <div class="text-base sm:text-xl md:text-2xl font-bold tracking-wider sm:tracking-widest relative z-10 h-8 flex items-center whitespace-nowrap">
        <span class="opacity-50 mr-1.5 sm:mr-2">{{ showEpoch ? '*' : '>' }}</span>
        {{ displayTime }}
    </div>

    <!-- Minute Progress Bar -->
    <div class="w-full h-[2px] mt-3 relative z-10 overflow-hidden bg-[var(--color-brand)]/20">
        <div class="h-full bg-current transition-all duration-75" :style="{ width: progress + '%' }"></div>
    </div>
  </div>
</template>
