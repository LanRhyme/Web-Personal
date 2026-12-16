import { ref } from 'vue';

function readProgress(key: string) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function saveProgress(key: string, value?: string) {
  try {
    if (value === undefined) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch { /* Keep playing with in-memory progress when storage is unavailable. */ }
}

function readKeys(): string[] {
  try {
    const keys: unknown = JSON.parse(readProgress('arg_keys') || '[]');
    return Array.isArray(keys) ? keys.filter(key => typeof key === 'string') : [];
  } catch { return []; }
}

const themeUnlocked = ref(readProgress('arg_theme_unlocked') === 'true');
const themeActive = ref(readProgress('arg_theme_active') === 'true');
const keysFound = ref<string[]>(readKeys());
const terminalUnlocked = ref(readProgress('arg_terminal_unlocked') === 'true');
const petDark = ref(readProgress('arg_pet_dark') === 'true');
const argStarted = ref(readProgress('arg_arg_started') === 'true');
const argCompleted = ref(readProgress('arg_completed') === 'true');

export function useARGState() {
  const applyTheme = (active: boolean) => {
    if (active) {
      document.documentElement.classList.add('theme-eclipse');
    } else {
      document.documentElement.classList.remove('theme-eclipse');
    }
  };

  const unlockTheme = () => {
    themeUnlocked.value = true;
    saveProgress('arg_theme_unlocked', 'true');
    themeActive.value = true;
    saveProgress('arg_theme_active', 'true');
    applyTheme(true);
  };

  const toggleTheme = () => {
    if (!themeUnlocked.value) return;
    themeActive.value = !themeActive.value;
    saveProgress('arg_theme_active', themeActive.value.toString());
    applyTheme(themeActive.value);
  };

  const initTheme = () => {
    if (themeActive.value) {
      applyTheme(true);
    }
  };

  const addKey = (key: string) => {
    if (!keysFound.value.includes(key)) {
      keysFound.value.push(key);
      saveProgress('arg_keys', JSON.stringify(keysFound.value));
    }
  };

  const hasKey = (key: string) => keysFound.value.includes(key);

  const unlockTerminal = () => {
    terminalUnlocked.value = true;
    saveProgress('arg_terminal_unlocked', 'true');
  };

  const startARG = () => {
    argStarted.value = true;
    saveProgress('arg_arg_started', 'true');
  };

  const completeARG = () => {
    argCompleted.value = true;
    saveProgress('arg_completed', 'true');
  };

  const setPetDark = () => {
    petDark.value = true;
    saveProgress('arg_pet_dark', 'true');
  };

  const resetARG = () => {
    keysFound.value = [];
    terminalUnlocked.value = false;
    themeUnlocked.value = false;
    themeActive.value = false;
    petDark.value = false;
    argStarted.value = false;
    argCompleted.value = false;
    saveProgress('arg_keys');
    saveProgress('arg_terminal_unlocked');
    saveProgress('arg_theme_unlocked');
    saveProgress('arg_theme_active');
    saveProgress('arg_pet_dark');
    saveProgress('arg_arg_started');
    saveProgress('arg_completed');
    document.documentElement.classList.remove('theme-eclipse');
  };

  return {
    themeUnlocked,
    themeActive,
    keysFound,
    terminalUnlocked,
    petDark,
    argStarted,
    argCompleted,
    unlockTheme,
    toggleTheme,
    initTheme,
    addKey,
    hasKey,
    unlockTerminal,
    startARG,
    completeARG,
    setPetDark,
    resetARG
  };
}
