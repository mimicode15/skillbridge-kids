"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { copyFor, type Copy, type Lang } from "@/lib/i18n";

type LanguageValue = {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: Copy;
};

const LanguageContext = createContext<LanguageValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    const saved = sessionStorage.getItem("skillbridge-lang");
    if (saved === "th" || saved === "en") setLangState(saved);
  }, []);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    sessionStorage.setItem("skillbridge-lang", next);
    document.documentElement.lang = next === "th" ? "th" : "en";
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang === "th" ? "th" : "en";
  }, [lang]);

  const value = useMemo(() => ({ lang, setLang, t: copyFor(lang) }), [lang, setLang]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useI18n(): LanguageValue {
  const value = useContext(LanguageContext);
  if (!value) throw new Error("LanguageProvider is missing");
  return value;
}
