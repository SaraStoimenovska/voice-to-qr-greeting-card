import { createContext, useContext } from 'react';
import { en, type Dictionary } from './en';
import { mk } from './mk';

export const dictionaries = { en, mk };
export type Language = keyof typeof dictionaries;
export const browserLanguage = (): Language => (navigator.language.startsWith('mk') ? 'mk' : 'en');

type Value = { language: Language; setLanguage: (language: Language) => void; t: Dictionary };
export const LanguageContext = createContext<Value>({ language: 'en', setLanguage: () => {}, t: en });
export const useText = () => useContext(LanguageContext);
