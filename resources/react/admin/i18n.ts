import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import adminAr from "../../../public/locales/admin/ar.json";

/**
 * Admin dashboard translations (namespace "admin"). Arabic ships in the main bundle,
 * English is a separate chunk loaded on switch.
 */
const lazyAdminLanguages: Record<string, () => Promise<{ default: Record<string, unknown> }>> = {
  en: () => import("../../../public/locales/admin/en.json"),
};

i18n
  .use(initReactI18next)
  .init({
    resources: {
      ar: {
        admin: adminAr,
      },
    },
    lng: "ar",
    fallbackLng: "ar",
    interpolation: {
      escapeValue: false,
    },
  });

/** Make sure an admin dashboard language's translations are loaded. */
export async function ensureAdminLanguageLoaded(language: string): Promise<void> {
  const loader = lazyAdminLanguages[language];
  if (!loader || i18n.hasResourceBundle(language, "admin")) return;

  try {
    const { default: translations } = await loader();
    i18n.addResourceBundle(language, "admin", translations, true, true);
  } catch {
    // Network error: keep the Arabic fallback rather than breaking the page.
  }
}

export function getAdminLanguage(): "ar" | "en" {
  return localStorage.getItem("admin_language") === "en" ? "en" : "ar";
}

export async function switchAdminLanguage(language: "ar" | "en"): Promise<void> {
  await ensureAdminLanguageLoaded(language);
  localStorage.setItem("admin_language", language);
  await i18n.changeLanguage(language);
  document.documentElement.lang = language;
  document.documentElement.dir = language === "en" ? "ltr" : "rtl";
}

export default i18n;
