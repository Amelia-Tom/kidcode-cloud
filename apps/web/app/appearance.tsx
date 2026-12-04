'use client';

import { useLayoutEffect, useState } from 'react';
import { Moon } from 'lucide-react';

import { preferenceKey, type Appearance } from './appearance-settings';

export function AppearanceControl() {
  const [value, setValue] = useState<Appearance>('system');

  useLayoutEffect(() => {
    function readAppearance() {
      const preference = document.documentElement.dataset.appearance;
      setValue(
        preference === 'light' || preference === 'dark' ? preference : 'system',
      );
    }

    function sync(event: StorageEvent) {
      if (event.key !== preferenceKey && event.key !== null) return;
      applyAppearance(
        event.newValue === 'light' || event.newValue === 'dark'
          ? event.newValue
          : 'system',
      );
      readAppearance();
    }

    readAppearance();
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  return (
    <label className="appearance-control">
      <Moon size={16} aria-hidden="true" />
      <span className="appearance-label">外观</span>
      <select
        aria-label="外观"
        value={value}
        onChange={(event) => {
          const next = event.currentTarget.value as Appearance;
          applyAppearance(next);
          setValue(next);
          try {
            localStorage.setItem(preferenceKey, next);
          } catch {
            // The preference still applies to this page when storage is unavailable.
          }
        }}
      >
        <option value="system">跟随系统</option>
        <option value="light">浅色</option>
        <option value="dark">深色</option>
      </select>
    </label>
  );
}

function applyAppearance(preference: Appearance) {
  if (preference === 'system')
    delete document.documentElement.dataset.appearance;
  else document.documentElement.dataset.appearance = preference;
}
