<script setup lang="ts">
import { ref, computed, onActivated, onDeactivated } from 'vue';

const now = ref(new Date());
let timer: number | null = null;

const currentDate = computed(() => now.value.getDate());
const year = computed(() => now.value.getFullYear());
const month = computed(() => now.value.getMonth() + 1);

const daysInMonth = computed(() => {
    return new Date(year.value, month.value, 0).getDate();
});

const firstDayWeekday = computed(() => {
    const day = new Date(year.value, month.value - 1, 1).getDay();
    return (day + 6) % 7;
});

// Calculate exactly how many empty slots are needed at the end to make it a full grid
// Year progress calculation
const yearProgress = computed(() => {
    const start = new Date(year.value, 0, 1).getTime();
    const end = new Date(year.value + 1, 0, 1).getTime();
    const percent = ((now.value.getTime() - start) / (end - start)) * 100;
    return percent.toFixed(3);
});

const weekDates = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];

const stopTimer = () => {
    if (timer) {
        clearInterval(timer);
        timer = null;
    }
};

const handleVisibilityChange = () => {
    stopTimer();
    if (document.hidden) return;
    now.value = new Date();
    timer = window.setInterval(() => { now.value = new Date(); }, 60000);
};

onActivated(() => {
    handleVisibilityChange();
    document.addEventListener('visibilitychange', handleVisibilityChange);
});

onDeactivated(() => {
    stopTimer();
    document.removeEventListener('visibilitychange', handleVisibilityChange);
});
</script>

<template>
  <div class="terminal-border p-3 md:p-4 font-mono text-[var(--color-text)] flex flex-col text-xs sm:text-sm relative overflow-hidden">
    <div class="border-b border-[var(--color-border)] pb-2 mb-2 flex justify-between relative z-10 transition-colors duration-300">
        <span class="opacity-60">SYS.DATE</span>
        <span class="font-bold tracking-widest">{{ year }}.{{ month.toString().padStart(2, '0') }}.{{ currentDate.toString().padStart(2, '0') }}</span>
    </div>

    <div class="grid grid-cols-7 gap-1 text-center mt-1 relative z-10">
      <div v-for="name in weekDates" :key="name" class="opacity-50 border-b border-[var(--color-border)] pb-1 mb-1 text-[10px]">
        {{ name }}
      </div>
      
      <div v-for="n in firstDayWeekday" :key="'empty-' + n" aria-hidden="true"></div>
      <div v-for="day in daysInMonth" :key="day" class="py-1"
           :aria-current="day === currentDate ? 'date' : undefined"
           :class="{ 'bg-[var(--color-text)] text-[var(--color-bg)] font-bold': day === currentDate }">
        {{ day }}
      </div>
    </div>

    <!-- Year Progress Footer -->
    <div class="mt-4 pt-2 border-t border-[var(--color-border)] flex justify-between items-center text-[10px] opacity-60">
        <span>YEAR_PROGRESS</span>
        <span>{{ yearProgress }}%</span>
    </div>
  </div>
</template>
