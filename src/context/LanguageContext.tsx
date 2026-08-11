import React, { createContext, useContext, useState, useEffect } from 'react';

export interface Language {
  code: string;
  name: string;
  nativeName: string;
  flag: string;
}

export const WORLD_MAJOR_LANGUAGES: Language[] = [
  { code: 'en', name: 'English', nativeName: 'English (US)', flag: '🇺🇸' },
  { code: 'es', name: 'Spanish', nativeName: 'Español', flag: '🇪🇸' },
  { code: 'fr', name: 'French', nativeName: 'Français', flag: '🇫🇷' },
  { code: 'de', name: 'German', nativeName: 'Deutsch', flag: '🇩🇪' },
  { code: 'zh', name: 'Chinese', nativeName: '中文 (简体)', flag: '🇨🇳' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', flag: '🇯🇵' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', flag: '🇸🇦' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português', flag: '🇧🇷' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', flag: '🇮🇳' },
  { code: 'ru', name: 'Russian', nativeName: 'Русский', flag: '🇷🇺' },
  { code: 'it', name: 'Italian', nativeName: 'Italiano', flag: '🇮🇹' },
  { code: 'ko', name: 'Korean', nativeName: '한국어', flag: '🇰🇷' },
  { code: 'nl', name: 'Dutch', nativeName: 'Nederlands', flag: '🇳🇱' },
  { code: 'tr', name: 'Turkish', nativeName: 'Türkçe', flag: '🇹🇷' },
  { code: 'sv', name: 'Swedish', nativeName: 'Svenska', flag: '🇸🇪' },
  { code: 'pl', name: 'Polish', nativeName: 'Polski', flag: '🇵🇱' },
  { code: 'vi', name: 'Vietnamese', nativeName: 'Tiếng Việt', flag: '🇻🇳' },
  { code: 'id', name: 'Indonesian', nativeName: 'Bahasa Indonesia', flag: '🇮🇩' },
  { code: 'th', name: 'Thai', nativeName: 'ไทย', flag: '🇹🇭' },
  { code: 'sw', name: 'Swahili', nativeName: 'Kiswahili', flag: '🇰🇪' },
];

export const TRANSLATIONS: Record<string, Record<string, string>> = {
  en: {
    dashboard: 'Dashboard & Trends',
    budgetSetup: 'Budget Setup',
    recurringBills: 'Recurring Bills',
    savingsGoals: 'Savings Goals',
    aiInsights: 'AI Insights',
    drawdownHub: 'Drawdown Hub',
    scanQuickAdd: 'Scan & Quick Add',
    allExpenses: 'All Expenses',
    settings: 'Settings & Preferences',
    selectLanguage: 'Select Language',
    selectCurrency: 'Select Currency',
    themeMode: 'Theme & Appearance',
    resetDemo: 'Reset Demo Data',
    exportData: 'Export & Preview',
    generalSettings: 'General Application Settings',
    languagePreference: 'Language Preferences',
    currencyPreference: 'Currency & Forex Preferences',
    budgetCategorySettings: 'Budget & Category Management',
    dataBackupSection: 'Data Backup, Export & System Reset',
    aiPreferences: 'AI Assistant & Automation Preferences',
    systemInformation: 'System Information & Version',
  },
  es: {
    dashboard: 'Panel y Tendencias',
    budgetSetup: 'Ajuste de Presupuesto',
    recurringBills: 'Facturas Recurrentes',
    savingsGoals: 'Objetivos de Ahorro',
    aiInsights: 'Perspectivas de IA',
    drawdownHub: 'Centro de Opciones',
    scanQuickAdd: 'Escanear y Añadir',
    allExpenses: 'Todos los Gastos',
    settings: 'Configuración y Preferencias',
    selectLanguage: 'Seleccionar Idioma',
    selectCurrency: 'Seleccionar Moneda',
    themeMode: 'Tema y Apariencia',
    resetDemo: 'Restablecer Datos',
    exportData: 'Exportar y Previsualizar',
    generalSettings: 'Configuración General de la Aplicación',
    languagePreference: 'Preferencias de Idioma',
    currencyPreference: 'Preferencias de Moneda',
    budgetCategorySettings: 'Gestión de Presupuesto y Categorías',
    dataBackupSection: 'Copia de Seguridad y Restablecimiento',
    aiPreferences: 'Preferencias de Asistente IA',
    systemInformation: 'Información del Sistema',
  },
  fr: {
    dashboard: 'Tableau de Bord',
    budgetSetup: 'Configuration Budget',
    recurringBills: 'Factures Récurrentes',
    savingsGoals: 'Objectifs d’Épargne',
    aiInsights: 'Analyses IA',
    drawdownHub: 'Centre d’Ajustement',
    scanQuickAdd: 'Numériser et Ajouter',
    allExpenses: 'Toutes les Dépenses',
    settings: 'Paramètres et Préférences',
    selectLanguage: 'Choisir la Langue',
    selectCurrency: 'Choisir la Devise',
    themeMode: 'Thème et Apparence',
    resetDemo: 'Réinitialiser la Démo',
    exportData: 'Exporter et Prévisualiser',
    generalSettings: 'Paramètres Généraux de l’Application',
    languagePreference: 'Préférences de Langue',
    currencyPreference: 'Préférences de Devise',
    budgetCategorySettings: 'Gestion des Budgets et Catégories',
    dataBackupSection: 'Sauvegarde et Réinitialisation',
    aiPreferences: 'Préférences de l’Assistant IA',
    systemInformation: 'Informations Système',
  },
  de: {
    dashboard: 'Dashboard & Trends',
    budgetSetup: 'Budget-Einrichtung',
    recurringBills: 'Wiederkehrende Rechnungen',
    savingsGoals: 'Sparziele',
    aiInsights: 'KI-Analysen',
    drawdownHub: 'Optionen-Hub',
    scanQuickAdd: 'Scannen & Schnellhinzufügen',
    allExpenses: 'Alle Ausgaben',
    settings: 'Einstellungen & Präferenzen',
    selectLanguage: 'Sprache Wählen',
    selectCurrency: 'Währung Wählen',
    themeMode: 'Design & Erscheinungsbild',
    resetDemo: 'Demo Zurücksetzen',
    exportData: 'Exportieren & Vorschau',
    generalSettings: 'Allgemeine Anwendungseinstellungen',
    languagePreference: 'Spracheinstellungen',
    currencyPreference: 'Währungseinstellungen',
    budgetCategorySettings: 'Budget- & Kategorieverwaltung',
    dataBackupSection: 'Datensicherung & Zurücksetzen',
    aiPreferences: 'KI-Assistent Einstellungen',
    systemInformation: 'Systeminformationen',
  },
  zh: {
    dashboard: '仪表板与趋势',
    budgetSetup: '预算设置',
    recurringBills: '定期账单',
    savingsGoals: '储蓄目标',
    aiInsights: 'AI 智能洞察',
    drawdownHub: '下拉功能中心',
    scanQuickAdd: '扫码与快速添加',
    allExpenses: '所有费用',
    settings: '设置与偏好',
    selectLanguage: '选择语言',
    selectCurrency: '选择货币',
    themeMode: '主题与外观',
    resetDemo: '重置演示数据',
    exportData: '导出与预览',
    generalSettings: '通用应用设置',
    languagePreference: '语言偏好',
    currencyPreference: '货币与汇率设置',
    budgetCategorySettings: '预算与分类管理',
    dataBackupSection: '数据备份与系统重置',
    aiPreferences: 'AI 助手与自动化偏好',
    systemInformation: '系统信息与版本',
  },
  ja: {
    dashboard: 'ダッシュボードとトレンド',
    budgetSetup: '予算設定',
    recurringBills: '定期支払',
    savingsGoals: '貯金目標',
    aiInsights: 'AI 分析',
    drawdownHub: 'ドローダウンハブ',
    scanQuickAdd: 'スキャン＆クイック追加',
    allExpenses: '全支出一覧',
    settings: '設定と環境設定',
    selectLanguage: '言語を選択',
    selectCurrency: '通貨を選択',
    themeMode: 'テーマと外観',
    resetDemo: 'デモデータをリセット',
    exportData: 'エクスポートとプレビュー',
    generalSettings: 'アプリの一般設定',
    languagePreference: '言語設定',
    currencyPreference: '通貨・為替設定',
    budgetCategorySettings: '予算＆カテゴリ管理',
    dataBackupSection: 'データバックアップ＆リセット',
    aiPreferences: 'AI アシスタント設定',
    systemInformation: 'システム情報',
  },
  ar: {
    dashboard: 'لوحة التحكم والاتجاهات',
    budgetSetup: 'إعداد الميزانية',
    recurringBills: 'الفواتير المتكررة',
    savingsGoals: 'أهداف الادخار',
    aiInsights: 'تحليلات الذكاء الاصطناعي',
    drawdownHub: 'مركز الخيارات المنسدلة',
    scanQuickAdd: 'مسح وإضافة سريعة',
    allExpenses: 'جميع المصروفات',
    settings: 'الإعدادات والتفضيلات',
    selectLanguage: 'اختر اللغة',
    selectCurrency: 'اختر العملة',
    themeMode: 'المظهر والنسق',
    resetDemo: 'إعادة ضبط البيانات التجريبية',
    exportData: 'تصدير ومعاينة',
    generalSettings: 'الإعدادات العامة للتطبيق',
    languagePreference: 'تفضيلات اللغة',
    currencyPreference: 'تفضيلات العملة والأسعار',
    budgetCategorySettings: 'إدارة الميزانية والفئات',
    dataBackupSection: 'نسخ احتياطي للبيانات وإعادة الضبط',
    aiPreferences: 'تفضيلات المساعد الذكي',
    systemInformation: 'معلومات النظام والإصدار',
  },
  pt: {
    dashboard: 'Painel e Tendências',
    budgetSetup: 'Configuração de Orçamento',
    recurringBills: 'Contas Recorrentes',
    savingsGoals: 'Metas de Economia',
    aiInsights: 'Insights com IA',
    drawdownHub: 'Central de Opções',
    scanQuickAdd: 'Escanear e Adicionar',
    allExpenses: 'Todas as Despesas',
    settings: 'Configurações e Preferências',
    selectLanguage: 'Selecionar Idioma',
    selectCurrency: 'Selecionar Moeda',
    themeMode: 'Tema e Aparência',
    resetDemo: 'Restaurar Dados Demonstrativos',
    exportData: 'Exportar e Visualizar',
    generalSettings: 'Configurações Gerais do Aplicativo',
    languagePreference: 'Preferências de Idioma',
    currencyPreference: 'Preferências de Moeda',
    budgetCategorySettings: 'Gestão de Orçamentos e Categorias',
    dataBackupSection: 'Backup de Dados e Restauração',
    aiPreferences: 'Preferências do Assistente de IA',
    systemInformation: 'Informações do Sistema',
  }
};

interface LanguageContextType {
  selectedLanguage: Language;
  languages: Language[];
  changeLanguage: (code: string) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [selectedLanguageCode, setSelectedLanguageCode] = useState<string>(() => {
    return localStorage.getItem('expenses_selected_language_code') || 'en';
  });

  useEffect(() => {
    localStorage.setItem('expenses_selected_language_code', selectedLanguageCode);
  }, [selectedLanguageCode]);

  const selectedLanguage = WORLD_MAJOR_LANGUAGES.find((l) => l.code === selectedLanguageCode) || WORLD_MAJOR_LANGUAGES[0];

  const changeLanguage = (code: string) => {
    if (WORLD_MAJOR_LANGUAGES.some((l) => l.code === code)) {
      setSelectedLanguageCode(code);
    }
  };

  const t = (key: string): string => {
    const langDict = TRANSLATIONS[selectedLanguageCode];
    if (langDict && langDict[key]) {
      return langDict[key];
    }
    // Fallback to English
    return TRANSLATIONS['en'][key] || key;
  };

  return (
    <LanguageContext.Provider
      value={{
        selectedLanguage,
        languages: WORLD_MAJOR_LANGUAGES,
        changeLanguage,
        t,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
