import React, { createContext, useState, useContext, useEffect } from 'react';

const LanguageContext = createContext(null);

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return context;
};

const translations = {
  fr: {
    // Navigation
    dashboard: 'Tableau de bord',
    clubs: 'Clubs & Équipes',
    clubsList: 'Liste des clubs',
    teams: 'Équipes',
    players: 'Joueurs',
    playersList: 'Liste des joueurs',
    transfers: 'Transferts',
    contracts: 'Contrats',
    school: 'École',
    programs: 'Programmes',
    registrations: 'Inscriptions',
    payments: 'Paiements',
    reports: 'Rapports',
    matches: 'Matchs',
    calendar: 'Calendrier',
    matchesList: 'Liste des matchs',
    competitions: 'Compétitions',
    statistics: 'Statistiques',
    createMatch: 'Créer un match',
    settings: 'Paramètres',
    academySettings: 'Paramètres académie',
    fieldsLocations: 'Terrains & Emplacements',
    seasons: 'Saisons',
    pricingFees: 'Tarifs & Frais',
    paymentMethods: 'Méthodes de paiement',
    usersManagement: 'Gestion utilisateurs',
    
    // Common
    save: 'Enregistrer',
    cancel: 'Annuler',
    delete: 'Supprimer',
    edit: 'Modifier',
    add: 'Ajouter',
    search: 'Rechercher',
    filter: 'Filtrer',
    actions: 'Actions',
    name: 'Nom',
    email: 'Email',
    phone: 'Téléphone',
    address: 'Adresse',
    date: 'Date',
    status: 'Statut',
    active: 'Actif',
    inactive: 'Inactif',
    yes: 'Oui',
    no: 'Non',
    loading: 'Chargement...',
    noData: 'Aucune donnée disponible',
    confirm: 'Confirmer',
    logout: 'Déconnexion',
    profile: 'Profil',
    
    // Auth
    login: 'Connexion',
    password: 'Mot de passe',
    forgotPassword: 'Mot de passe oublié ?',
    welcomeBack: 'Bienvenue',
    
    // Dashboard
    totalPlayers: 'Total joueurs',
    totalTeams: 'Total équipes',
    upcomingMatches: 'Matchs à venir',
    paymentsThisMonth: 'Paiements ce mois',
    unpaidPlayers: 'Joueurs impayés',
    recentActivity: 'Activité récente',
    
    // Players
    firstName: 'Prénom',
    lastName: 'Nom',
    birthDate: 'Date de naissance',
    parentName: 'Nom du parent',
    parentPhone: 'Téléphone parent',
    team: 'Équipe',
    position: 'Position',
    jerseyNumber: 'Numéro maillot',
    addPlayer: 'Ajouter un joueur',
    editPlayer: 'Modifier le joueur',
    
    // Teams
    category: 'Catégorie',
    coach: 'Entraîneur',
    season: 'Saison',
    playerCount: 'Nombre de joueurs',
    addTeam: 'Ajouter une équipe',
    
    // Payments
    amount: 'Montant',
    paymentDate: 'Date de paiement',
    paymentMethod: 'Méthode de paiement',
    month: 'Mois',
    invoiceNumber: 'Numéro de facture',
    downloadInvoice: 'Télécharger la facture',
    addPayment: 'Ajouter un paiement',
    
    // Matches
    opponent: 'Adversaire',
    matchDate: 'Date du match',
    matchTime: 'Heure',
    location: 'Lieu',
    result: 'Résultat',
    scheduled: 'Programmé',
    finished: 'Terminé',
    cancelled: 'Annulé',
    
    // Settings
    academyName: 'Nom de l\'académie',
    city: 'Ville',
    country: 'Pays',
    currency: 'Devise',
  },
  ar: {
    // Navigation
    dashboard: 'لوحة القيادة',
    clubs: 'الأندية والفرق',
    clubsList: 'قائمة الأندية',
    teams: 'الفرق',
    players: 'اللاعبون',
    playersList: 'قائمة اللاعبين',
    transfers: 'الانتقالات',
    contracts: 'العقود',
    school: 'المدرسة',
    programs: 'البرامج',
    registrations: 'التسجيلات',
    payments: 'المدفوعات',
    reports: 'التقارير',
    matches: 'المباريات',
    calendar: 'التقويم',
    matchesList: 'قائمة المباريات',
    competitions: 'المسابقات',
    statistics: 'الإحصائيات',
    createMatch: 'إنشاء مباراة',
    settings: 'الإعدادات',
    academySettings: 'إعدادات الأكاديمية',
    fieldsLocations: 'الملاعب والمواقع',
    seasons: 'المواسم',
    pricingFees: 'الأسعار والرسوم',
    paymentMethods: 'طرق الدفع',
    usersManagement: 'إدارة المستخدمين',
    
    // Common
    save: 'حفظ',
    cancel: 'إلغاء',
    delete: 'حذف',
    edit: 'تعديل',
    add: 'إضافة',
    search: 'بحث',
    filter: 'تصفية',
    actions: 'الإجراءات',
    name: 'الاسم',
    email: 'البريد الإلكتروني',
    phone: 'الهاتف',
    address: 'العنوان',
    date: 'التاريخ',
    status: 'الحالة',
    active: 'نشط',
    inactive: 'غير نشط',
    yes: 'نعم',
    no: 'لا',
    loading: 'جار التحميل...',
    noData: 'لا توجد بيانات متاحة',
    confirm: 'تأكيد',
    logout: 'تسجيل الخروج',
    profile: 'الملف الشخصي',
    
    // Auth
    login: 'تسجيل الدخول',
    password: 'كلمة المرور',
    forgotPassword: 'نسيت كلمة المرور؟',
    welcomeBack: 'مرحباً بعودتك',
    
    // Dashboard
    totalPlayers: 'إجمالي اللاعبين',
    totalTeams: 'إجمالي الفرق',
    upcomingMatches: 'المباريات القادمة',
    paymentsThisMonth: 'المدفوعات هذا الشهر',
    unpaidPlayers: 'اللاعبون غير المسددين',
    recentActivity: 'النشاط الأخير',
    
    // Players
    firstName: 'الاسم الأول',
    lastName: 'اسم العائلة',
    birthDate: 'تاريخ الميلاد',
    parentName: 'اسم ولي الأمر',
    parentPhone: 'هاتف ولي الأمر',
    team: 'الفريق',
    position: 'المركز',
    jerseyNumber: 'رقم القميص',
    addPlayer: 'إضافة لاعب',
    editPlayer: 'تعديل اللاعب',
    
    // Teams
    category: 'الفئة',
    coach: 'المدرب',
    season: 'الموسم',
    playerCount: 'عدد اللاعبين',
    addTeam: 'إضافة فريق',
    
    // Payments
    amount: 'المبلغ',
    paymentDate: 'تاريخ الدفع',
    paymentMethod: 'طريقة الدفع',
    month: 'الشهر',
    invoiceNumber: 'رقم الفاتورة',
    downloadInvoice: 'تحميل الفاتورة',
    addPayment: 'إضافة دفعة',
    
    // Matches
    opponent: 'الخصم',
    matchDate: 'تاريخ المباراة',
    matchTime: 'الوقت',
    location: 'المكان',
    result: 'النتيجة',
    scheduled: 'مجدولة',
    finished: 'منتهية',
    cancelled: 'ملغاة',
    
    // Settings
    academyName: 'اسم الأكاديمية',
    city: 'المدينة',
    country: 'البلد',
    currency: 'العملة',
  }
};

export const LanguageProvider = ({ children }) => {
  const [language, setLanguage] = useState(localStorage.getItem('language') || 'fr');

  useEffect(() => {
    localStorage.setItem('language', language);
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = language;
  }, [language]);

  const toggleLanguage = () => {
    setLanguage(prev => prev === 'fr' ? 'ar' : 'fr');
  };

  const t = (key) => {
    return translations[language][key] || key;
  };

  const value = {
    language,
    setLanguage,
    toggleLanguage,
    t,
    isRTL: language === 'ar'
  };

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};
