import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import enGB from '@/locales/en-GB/translation.json';
import ptPT from '@/locales/pt-PT/translation.json';
import { useUiStore } from '@/store/uiStore';

void i18n.use(initReactI18next).init({
  resources: { 'pt-PT': { translation: ptPT }, 'en-GB': { translation: enGB } },
  lng: useUiStore.getState().language,
  fallbackLng: 'pt-PT',
  interpolation: { escapeValue: false },
});

useUiStore.subscribe((state) => {
  if (state.language !== i18n.language) void i18n.changeLanguage(state.language);
  document.documentElement.lang = state.language;
});

export default i18n;
