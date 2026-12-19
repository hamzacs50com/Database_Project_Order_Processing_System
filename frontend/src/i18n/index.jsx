import React, { createContext, useContext, useEffect, useState } from 'react';
import en from './en';
import ar0 from './ar';
import arPages from './ar.pages';
const ar = { ...ar0, ...arPages };
const dict = { en, ar };
const Ctx = createContext();
export function I18nProvider({ children }) {
  const [lang, setLang] = useState(() => localStorage.getItem('lang') || 'en');
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    localStorage.setItem('lang', lang);
  }, [lang]);
  const t = (k) => dict[lang][k] ?? en[k] ?? k;
  return <Ctx.Provider value={{ t, lang, toggle: () => setLang(lang === 'en' ? 'ar' : 'en') }}>{children}</Ctx.Provider>;
}
export const useI18n = () => useContext(Ctx);
