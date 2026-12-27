import { useState, type ReactNode } from 'react';
import { browserLanguage, dictionaries, LanguageContext, type Language } from './context';

export function LanguageProvider({ initial, children }: { initial?: Language; children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(initial ?? browserLanguage);
  return (
    <LanguageContext.Provider value={{ language, setLanguage, t: dictionaries[language] }}>
      <div lang={language}>{children}</div>
    </LanguageContext.Provider>
  );
}
