export const locales = ['en', 'hi'] as const;
export type Locale = (typeof locales)[number];

type Dictionary = Record<string, string>;
export const translations: Record<Locale, Dictionary> = {
  en: {
    community: 'My Feed', builderProfile: 'Builder profile',
    language: 'Language', dashboard: 'My Site', settings: 'Settings', suppliers: 'Suppliers', reports: 'Reports', visualizer: 'AI Visualizer',
    menu: 'Menu', newProject: 'New project', startProject: 'Start a project', estimator: 'Estimator',
    howItWorks: 'How it works', skipContent: 'Skip to content', checkingAccess: 'Checking access…',
    homeLink: 'BuildSpace home', stageGuideLink: 'BuildSpace — 13 Stages', mobileNav: 'Primary mobile', appNav: 'Workspace', mobileAppNav: 'Mobile workspace',
    serviceProviders: 'Service Providers', materials: 'Materials', savedEstimate: 'your saved estimate',
    features: 'Features', stages: 'Stages', stageGuide: '13 Stages', workflow: 'Workflow', faq: 'FAQ', signIn: 'Sign in', getStarted: 'Get started', signOut: 'Sign out',
    createEstimate: 'Create free estimate', startEstimate: 'Start your estimate', seeHow: 'See how it works',
    accessibility: 'Accessibility and UX', ratePreferences: 'Rate preferences', defaultRegion: 'Default region', regionDescription: 'Kota, Rajasthan',
    login: 'Welcome back', loginSubtitle: 'Sign in to continue to BuildSpace', resetPassword: 'Reset your password', email: 'Email', password: 'Password', name: 'Full name', role: 'Your role',
    forgotPassword: 'Forgot password?', noAccount: "Don't have an account?", createAccount: 'Create account', alreadyAccount: 'Already have an account?',
    homeowner: 'Homeowner', contractor: 'Contractor', builder: 'Builder', engineer: 'Engineer', supplier: 'Supplier',
    continue: 'Continue', sendReset: 'Send reset link', resetSent: 'Check your email for a password reset link.', saving: 'Saving…', saved: 'Saved',
    invalidCredentials: 'Invalid email or password.', required: 'This field is required.', somethingWrong: 'Something went wrong. Please try again.',
    emailRegistered: 'This email may already be registered. Try signing in.',
    confirmEmailError: 'Please confirm your email before signing in.',
    passwordLength: 'Choose a password with at least 8 characters.',
    rateLimitError: 'Too many attempts. Please try again later.',
    constructionStages: 'Construction stages', materialItems: 'Material line items', localSuppliers: 'Local suppliers', costToStart: 'Cost to start',
    transparent: 'Transparent line items', localPricing: 'Local market pricing', supplierDiscovery: 'Supplier discovery',
    everyStage: 'Every stage from excavation to finishing — with local rates and nearby suppliers built in.',
  },
  hi: {
    community: 'मेरी फ़ीड', builderProfile: 'बिल्डर प्रोफ़ाइल',
    language: 'भाषा', dashboard: 'मेरी साइट', settings: 'सेटिंग्स', suppliers: 'सप्लायर', reports: 'रिपोर्ट्स', visualizer: 'AI विज़ुअलाइज़र',
    menu: 'मेनू', newProject: 'नया प्रोजेक्ट', startProject: 'प्रोजेक्ट शुरू करें', estimator: 'लागत अनुमान',
    howItWorks: 'यह कैसे काम करता है', skipContent: 'मुख्य सामग्री पर जाएँ', checkingAccess: 'खाते की जाँच हो रही है…',
    homeLink: 'BuildSpace होम', stageGuideLink: 'BuildSpace — 13 चरण', mobileNav: 'मुख्य मोबाइल नेविगेशन', appNav: 'कार्यक्षेत्र', mobileAppNav: 'मोबाइल कार्यक्षेत्र',
    serviceProviders: 'सेवा प्रदाता', materials: 'निर्माण सामग्री', savedEstimate: 'अपना सहेजा हुआ अनुमान',
    features: 'सुविधाएँ', stages: 'चरण', stageGuide: '13 चरण', workflow: 'कार्यप्रवाह', faq: 'सामान्य प्रश्न', signIn: 'साइन इन', getStarted: 'शुरू करें', signOut: 'साइन आउट',
    createEstimate: 'मुफ़्त अनुमान बनाएँ', startEstimate: 'अपना अनुमान शुरू करें', seeHow: 'यह कैसे काम करता है',
    accessibility: 'पहुँच और उपयोग', ratePreferences: 'दर प्राथमिकताएँ', defaultRegion: 'डिफ़ॉल्ट क्षेत्र', regionDescription: 'कोटा, राजस्थान',
    login: 'फिर से आपका स्वागत है', loginSubtitle: 'BuildSpace जारी रखने के लिए साइन इन करें', resetPassword: 'अपना पासवर्ड रीसेट करें', email: 'ईमेल', password: 'पासवर्ड', name: 'पूरा नाम', role: 'आपकी भूमिका',
    forgotPassword: 'पासवर्ड भूल गए?', noAccount: 'खाता नहीं है?', createAccount: 'खाता बनाएँ', alreadyAccount: 'पहले से खाता है?',
    homeowner: 'गृहस्वामी', contractor: 'ठेकेदार', builder: 'बिल्डर', engineer: 'इंजीनियर', supplier: 'सप्लायर',
    continue: 'जारी रखें', sendReset: 'रीसेट लिंक भेजें', resetSent: 'पासवर्ड रीसेट लिंक के लिए अपना ईमेल देखें।', saving: 'सेव हो रहा है…', saved: 'सेव हो गया',
    invalidCredentials: 'ईमेल या पासवर्ड सही नहीं है।', required: 'यह फ़ील्ड आवश्यक है।', somethingWrong: 'कुछ गड़बड़ हुई। कृपया फिर प्रयास करें।',
    emailRegistered: 'इस ईमेल से शायद पहले ही खाता बन चुका है। साइन इन करके देखें।',
    confirmEmailError: 'साइन इन करने से पहले अपने ईमेल की पुष्टि करें।',
    passwordLength: 'कम से कम 8 अक्षरों का पासवर्ड चुनें।',
    rateLimitError: 'बहुत बार कोशिश की गई है। थोड़ी देर बाद फिर कोशिश करें।',
    constructionStages: 'निर्माण चरण', materialItems: 'सामग्री की पंक्तियाँ', localSuppliers: 'स्थानीय सप्लायर', costToStart: 'शुरुआती लागत',
    transparent: 'पारदर्शी विवरण', localPricing: 'स्थानीय बाज़ार दरें', supplierDiscovery: 'सप्लायर खोज',
    everyStage: 'खुदाई से फिनिशिंग तक हर चरण — स्थानीय दरों और नज़दीकी सप्लायरों के साथ।',
  },
};

export const getLabel = (locale: Locale, key: string) => translations[locale][key] ?? translations.en[key] ?? key;
