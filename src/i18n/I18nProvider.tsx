import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getI18n, I18nContext, initialLang, saveLang, type Lang } from '.';

/** Pitää valitun kielen tilassa, tallentaa sen ja päivittää <html lang>. */
export function I18nProvider({ children, initial }: { children: ReactNode; initial?: Lang }) {
  const [lang, setLangState] = useState<Lang>(() => initial ?? initialLang());

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    saveLang(next);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const value = useMemo(() => ({ i18n: getI18n(lang), setLang }), [lang, setLang]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}
