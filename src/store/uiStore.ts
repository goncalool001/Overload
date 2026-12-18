import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type Language = 'pt-PT' | 'en-GB';
/** Time window the lists and charts look at. */
export type Scope = '12w' | 'goal' | 'all';

interface UiState {
  language: Language;
  scope: Scope;
  setLanguage: (language: Language) => void;
  setScope: (scope: Scope) => void;
}

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      language: navigator.language.startsWith('pt') ? 'pt-PT' : 'en-GB',
      scope: '12w',
      setLanguage: (language) => set({ language }),
      setScope: (scope) => set({ scope }),
    }),
    { name: 'overload-ui' },
  ),
);
