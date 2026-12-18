import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type Language = 'pt-PT' | 'en-GB';
/** Time window the lists and charts look at. */
export type Scope = '12w' | 'goal' | 'all';

interface UiState {
  language: Language;
  scope: Scope;
  /** Variants the user confirmed as the same movement: variant title → the title it counts as. */
  groups: Record<string, string>;
  setLanguage: (language: Language) => void;
  setScope: (scope: Scope) => void;
  /** Joins the variant to `main`, or splits them again when already joined. */
  toggleGroup: (variant: string, main: string) => void;
}

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      language: navigator.language.startsWith('pt') ? 'pt-PT' : 'en-GB',
      scope: 'all',
      groups: {},
      setLanguage: (language) => set({ language }),
      setScope: (scope) => set({ scope }),
      toggleGroup: (variant, main) =>
        set((s) => {
          const { [variant]: joined, ...rest } = s.groups;
          return { groups: joined ? rest : { ...rest, [variant]: main } };
        }),
    }),
    { name: 'overload-ui' },
  ),
);
