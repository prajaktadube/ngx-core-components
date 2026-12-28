import { Injectable, computed, inject, signal } from '@angular/core';
import { NgxCoreI18nService, NgxSupportedLocale } from 'ngx-core-components/i18n';

export interface DemoLocaleOption {
  code: NgxSupportedLocale;
  label: string;
  nativeLabel: string;
  dir: 'ltr' | 'rtl';
}

export interface DemoShellTranslations {
  navComponents: string;
  navExamples: string;
  navStorybook: string;
  navApi: string;
  navGitHub: string;
  switchToLight: string;
  switchToDark: string;
  languageLabel: string;
  toggleNavigation: string;
  sidebarTitle: string;
  searchPlaceholder: string;
  searchAriaLabel: string;
  clearSearch: string;
  homeLabel: string;
  noMatches: string;
  groups: Record<string, string>;
}

export const DEMO_LOCALE_OPTIONS: DemoLocaleOption[] = [
  { code: 'en', label: 'EN', nativeLabel: 'English', dir: 'ltr' },
  { code: 'es', label: 'ES', nativeLabel: 'Español', dir: 'ltr' },
  { code: 'fr', label: 'FR', nativeLabel: 'Français', dir: 'ltr' },
  { code: 'de', label: 'DE', nativeLabel: 'Deutsch', dir: 'ltr' },
  { code: 'ja', label: 'JA', nativeLabel: '日本語', dir: 'ltr' },
  { code: 'ar', label: 'AR', nativeLabel: 'العربية (RTL)', dir: 'rtl' },
];

const DEMO_TRANSLATIONS: Record<NgxSupportedLocale, DemoShellTranslations> = {
  en: {
    navComponents: 'Components',
    navExamples: 'Examples',
    navStorybook: 'Storybook',
    navApi: 'API',
    navGitHub: 'GitHub',
    switchToLight: 'Switch to Light Mode',
    switchToDark: 'Switch to Dark Mode',
    languageLabel: 'Language',
    toggleNavigation: 'Toggle component navigation',
    sidebarTitle: 'Component Categories',
    searchPlaceholder: 'Search components...',
    searchAriaLabel: 'Search component categories',
    clearSearch: 'Clear search',
    homeLabel: 'Overview',
    noMatches: 'No matching components found',
    groups: {
      'Start Here': 'Start Here',
      'Inputs & Controls': 'Inputs & Controls',
      'Layout & Navigation': 'Layout & Navigation',
      'Data & Workflow': 'Data & Workflow',
      'Charts & Visualization': 'Charts & Visualization',
      'AI & Intelligence': 'AI & Intelligence',
      'Feedback & Utilities': 'Feedback & Utilities',
    },
  },
  es: {
    navComponents: 'Componentes',
    navExamples: 'Ejemplos',
    navStorybook: 'Storybook',
    navApi: 'API',
    navGitHub: 'GitHub',
    switchToLight: 'Cambiar a modo claro',
    switchToDark: 'Cambiar a modo oscuro',
    languageLabel: 'Idioma',
    toggleNavigation: 'Alternar navegación de componentes',
    sidebarTitle: 'Categorías de componentes',
    searchPlaceholder: 'Buscar componentes...',
    searchAriaLabel: 'Buscar categorías de componentes',
    clearSearch: 'Limpiar búsqueda',
    homeLabel: 'Resumen',
    noMatches: 'No se encontraron componentes',
    groups: {
      'Start Here': 'Empezar aquí',
      'Inputs & Controls': 'Entradas y controles',
      'Layout & Navigation': 'Diseño y navegación',
      'Data & Workflow': 'Datos y flujo de trabajo',
      'Charts & Visualization': 'Gráficos y visualización',
      'AI & Intelligence': 'IA e inteligencia',
      'Feedback & Utilities': 'Mensajes y utilidades',
    },
  },
  fr: {
    navComponents: 'Composants',
    navExamples: 'Exemples',
    navStorybook: 'Storybook',
    navApi: 'API',
    navGitHub: 'GitHub',
    switchToLight: 'Passer en mode clair',
    switchToDark: 'Passer en mode sombre',
    languageLabel: 'Langue',
    toggleNavigation: 'Afficher/masquer la navigation',
    sidebarTitle: 'Catégories de composants',
    searchPlaceholder: 'Rechercher des composants...',
    searchAriaLabel: 'Rechercher des catégories de composants',
    clearSearch: 'Effacer la recherche',
    homeLabel: 'Aperçu',
    noMatches: 'Aucun composant trouvé',
    groups: {
      'Start Here': 'Commencer ici',
      'Inputs & Controls': 'Champs et contrôles',
      'Layout & Navigation': 'Mise en page et navigation',
      'Data & Workflow': 'Données et flux',
      'Charts & Visualization': 'Graphiques et visualisation',
      'AI & Intelligence': 'IA et intelligence',
      'Feedback & Utilities': 'Retours et utilitaires',
    },
  },
  de: {
    navComponents: 'Komponenten',
    navExamples: 'Beispiele',
    navStorybook: 'Storybook',
    navApi: 'API',
    navGitHub: 'GitHub',
    switchToLight: 'Zum hellen Modus wechseln',
    switchToDark: 'Zum dunklen Modus wechseln',
    languageLabel: 'Sprache',
    toggleNavigation: 'Komponenten-Navigation umschalten',
    sidebarTitle: 'Komponentenkategorien',
    searchPlaceholder: 'Komponenten suchen...',
    searchAriaLabel: 'Komponentenkategorien durchsuchen',
    clearSearch: 'Suche löschen',
    homeLabel: 'Übersicht',
    noMatches: 'Keine passenden Komponenten gefunden',
    groups: {
      'Start Here': 'Erste Schritte',
      'Inputs & Controls': 'Eingaben & Steuerelemente',
      'Layout & Navigation': 'Layout & Navigation',
      'Data & Workflow': 'Daten & Workflow',
      'Charts & Visualization': 'Diagramme & Visualisierung',
      'AI & Intelligence': 'KI & Intelligenz',
      'Feedback & Utilities': 'Feedback & Hilfsmittel',
    },
  },
  ja: {
    navComponents: 'コンポーネント',
    navExamples: 'サンプル',
    navStorybook: 'Storybook',
    navApi: 'API',
    navGitHub: 'GitHub',
    switchToLight: 'ライトモードに切替',
    switchToDark: 'ダークモードに切替',
    languageLabel: '言語',
    toggleNavigation: 'コンポーネントナビの開閉',
    sidebarTitle: 'コンポーネント分類',
    searchPlaceholder: 'コンポーネントを検索...',
    searchAriaLabel: 'コンポーネント分類を検索',
    clearSearch: '検索をクリア',
    homeLabel: '概要',
    noMatches: '一致するコンポーネントがありません',
    groups: {
      'Start Here': 'はじめに',
      'Inputs & Controls': '入力とコントロール',
      'Layout & Navigation': 'レイアウトとナビ',
      'Data & Workflow': 'データとワークフロー',
      'Charts & Visualization': 'チャートと可視化',
      'AI & Intelligence': 'AI・インテリジェンス',
      'Feedback & Utilities': 'フィードバックとユーティリティ',
    },
  },
  ar: {
    navComponents: 'المكونات',
    navExamples: 'أمثلة',
    navStorybook: 'Storybook',
    navApi: 'API',
    navGitHub: 'GitHub',
    switchToLight: 'التبديل إلى الوضع الفاتح',
    switchToDark: 'التبديل إلى الوضع الداكن',
    languageLabel: 'اللغة',
    toggleNavigation: 'تبديل قائمة المكونات',
    sidebarTitle: 'فئات المكونات',
    searchPlaceholder: 'ابحث عن المكونات...',
    searchAriaLabel: 'البحث في فئات المكونات',
    clearSearch: 'مسح البحث',
    homeLabel: 'نظرة عامة',
    noMatches: 'لم يتم العثور على مكونات مطابقة',
    groups: {
      'Start Here': 'ابدأ هنا',
      'Inputs & Controls': 'الإدخال وعناصر التحكم',
      'Layout & Navigation': 'التخطيط والتنقل',
      'Data & Workflow': 'البيانات وسير العمل',
      'Charts & Visualization': 'الرسوم البيانية',
      'AI & Intelligence': 'الذكاء الاصطناعي',
      'Feedback & Utilities': 'الإشعارات والأدوات',
    },
  },
};

const STORAGE_KEY = 'ngx-demo-locale';

@Injectable({ providedIn: 'root' })
export class DemoI18nService {
  private readonly ngxI18n = inject(NgxCoreI18nService);
  private readonly isBrowser = typeof window !== 'undefined';

  readonly options = DEMO_LOCALE_OPTIONS;
  readonly locale = signal<NgxSupportedLocale>(this.readInitialLocale());
  readonly t = computed<DemoShellTranslations>(() => DEMO_TRANSLATIONS[this.locale()] ?? DEMO_TRANSLATIONS.en);
  readonly dir = computed<'ltr' | 'rtl'>(() => (this.locale() === 'ar' ? 'rtl' : 'ltr'));

  constructor() {
    this.applyLocale(this.locale(), false);
  }

  setLocale(locale: NgxSupportedLocale): void {
    if (!(locale in DEMO_TRANSLATIONS)) return;
    this.applyLocale(locale, true);
  }

  translateGroup(groupName: string): string {
    return this.t().groups[groupName] ?? groupName;
  }

  private readInitialLocale(): NgxSupportedLocale {
    if (!this.isBrowser) return 'en';
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY) as NgxSupportedLocale | null;
      if (saved && saved in DEMO_TRANSLATIONS) return saved;
    } catch {
      // Ignore storage access errors
    }
    return 'en';
  }

  private applyLocale(locale: NgxSupportedLocale, persist: boolean): void {
    this.locale.set(locale);
    const dir = locale === 'ar' ? 'rtl' : 'ltr';
    if (this.isBrowser && typeof document !== 'undefined') {
      document.documentElement.lang = locale;
      document.documentElement.dir = dir;
    }
    if (locale === 'en') {
      this.ngxI18n.setLocale('en', undefined, true);
    } else {
      void import('ngx-core-components/i18n/locales').then(m => {
        this.ngxI18n.setLocaleBundle(locale, m.getNgxLocalePreset(locale), true);
      });
    }
    if (persist && this.isBrowser) {
      try {
        window.localStorage.setItem(STORAGE_KEY, locale);
      } catch {
        // Ignore storage access errors
      }
    }
  }
}
