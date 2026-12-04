export const preferenceKey = 'kidcode.appearance';
export type Appearance = 'system' | 'light' | 'dark';

export const appearanceBootstrap = `try {
  const preference = localStorage.getItem('${preferenceKey}');
  if (preference === 'light' || preference === 'dark') {
    document.documentElement.dataset.appearance = preference;
  }
} catch {}`;
