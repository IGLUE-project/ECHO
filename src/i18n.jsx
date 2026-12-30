import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { en } from './constants/langs/en.js';
import { es } from './constants/langs/es.js';
import { sr } from './constants/langs/sr.js';
import { fi } from './constants/langs/fi.js';
import { externalLocales, externalRoom, roomVariables } from './content/external.js';

// init i18next
// detect user language
// learn more: https://github.com/i18next/i18next-browser-languageDetector
// for all options read: https://www.i18next.com/overview/configuration-options
// pass the i18n instance to react-i18next.  
i18n
  .use(initReactI18next)
  .use(LanguageDetector)
  .init({
    debug: true,
    fallbackLng: 'es', // Set the fallback language to Spanish
    supportedLngs: ['en', 'es', 'sr', 'fi'],
    // supportedLngs: ['es'],
    resources: {
      en: {
        translation: en
      },
      es: {
        translation: es
      },
      sr: {
        translation: sr
      },
      fi: {
        translation: fi
      }
    },
    interpolation: {
      escapeValue: false, // not needed for react as it escapes by default
    },
    detection: {
      // order and from where user language should be detected
      order: ['querystring', 'localStorage', 'navigator'],
      // keys or params to lookup language from
      lookupQuerystring: 'lang',
      lookupLocalStorage: 'i18nextLng',
    }
  });

/**
 * Swap in the interface text from an external content bundle, if one was
 * loaded, and let every string refer to the room's own settings. Called once
 * at boot, before the app renders; without a bundle it only does the latter.
 */
export function applyExternalLocales() {
  i18n.options.interpolation = {
    ...i18n.options.interpolation,
    defaultVariables: { ...roomVariables() },
  };
  const locales = externalLocales();
  if (!locales) return;
  for (const [lang, tree] of Object.entries(locales)) {
    if (!tree) continue;
    i18n.addResourceBundle(lang, 'translation', tree, true, true);
  }
  i18n.options.supportedLngs = Object.keys(locales);
  // i18next keeps its own copy of this list from init and rejects any language
  // missing from it, so an added language would be shown in the fallback one.
  i18n.services.languageUtils.supportedLngs = i18n.options.supportedLngs;
  // Spanish may not be one of the room's languages.
  i18n.options.fallbackLng = [externalRoom().defaultLanguage ?? externalRoom().languages[0]];
}

export default i18n;
