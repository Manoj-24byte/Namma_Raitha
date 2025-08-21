
'use client';

import { createContext, useContext, useState, useCallback, useRef, type ReactNode } from 'react';
import { translateTextAction } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';

type Language = 'en' | 'kn';

export const uiText = {
    en: {
        appName: 'AgriAssist',
        usageGuidelinesLink: 'Usage Guidelines',
        languageToggle: 'Switch to Kannada',
        openCart: 'Open Cart',
        marketplaceTitle: 'Fertilizer Procurement from Vendors and Companies',
        marketplaceDescription: 'Browse our selection of high-quality fertilizers and place your order. Click on a product for more details.',
        addToCart: 'Add to Cart',
        addedToCart: 'Added to Cart',
        addedToCartDesc: (name: string) => `${name} has been added to your cart.`,
        vendor: 'Vendor',
        guidelinesPageTitle: 'Usage Guidelines for Agricultural Products',
        guidelinesPageDescription: 'Find important information on how to use various agricultural products safely and effectively.',
        searchPlaceholder: 'Search by product name...',
        categories: {
            'All': 'All',
            'Fertilizer': 'Fertilizer',
            'Pesticide': 'Pesticide',
            'Seed': 'Seed'
        },
        usageGuidelines: 'Usage Guidelines',
        safetyPrecautions: 'Safety Precautions',
        applicationRate: 'Application Rate',
        noResults: 'No guidelines found matching your criteria.',
        diagnosisResult: 'Diagnosis Result',
        confidence: 'Confidence',
        remedies: 'Recommended Remedies',
        prevention: 'Prevention',
        fertilizer: 'Fertilizer Recommendation',
        translating: 'Translating...',
        translationErrorTitle: 'Translation Error',
        translationError: 'Failed to translate content.',
    },
    kn: {
        appName: 'ಅಗ್ರಿಅಸಿಸ್ಟ್',
        usageGuidelinesLink: 'ಬಳಕೆಯ ಮಾರ್ಗಸೂಚಿಗಳು',
        languageToggle: 'ಇಂಗ್ಲಿಷ್‌ಗೆ ಬದಲಿಸಿ',
        openCart: 'ಕಾರ್ಟ್ ತೆರೆಯಿರಿ',
        marketplaceTitle: 'ಮಾರಾಟಗಾರರು ಮತ್ತು ಕಂಪನಿಗಳಿಂದ ಗೊಬ್ಬರ ಸಂಗ್ರಹಣೆ',
        marketplaceDescription: 'ನಮ್ಮ ಉತ್ತಮ-ಗುಣಮಟ್ಟದ ಗೊಬ್ಬರಗಳ ಆಯ್ಕೆಯನ್ನು ಬ್ರೌಸ್ ಮಾಡಿ ಮತ್ತು ನಿಮ್ಮ ಆರ್ಡರ್ ಮಾಡಿ. ಹೆಚ್ಚಿನ ವಿವರಗಳಿಗಾಗಿ ಉತ್ಪನ್ನದ ಮೇಲೆ ಕ್ಲಿಕ್ ಮಾಡಿ.',
        addToCart: 'ಕಾರ್ಟ್‌ಗೆ ಸೇರಿಸಿ',
        addedToCart: 'ಕಾರ್ಟ್‌ಗೆ ಸೇರಿಸಲಾಗಿದೆ',
        addedToCartDesc: (name: string) => `${name} ನಿಮ್ಮ ಕಾರ್ಟ್‌ಗೆ ಸೇರಿಸಲಾಗಿದೆ.`,
        vendor: 'ಮಾರಾಟಗಾರ',
        guidelinesPageTitle: 'ಕೃಷಿ ಉತ್ಪನ್ನಗಳಿಗೆ ಬಳಕೆಯ ಮಾರ್ಗಸೂಚಿಗಳು',
        guidelinesPageDescription: 'ವಿವಿಧ ಕೃಷಿ ಉತ್ಪನ್ನಗಳನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ಮತ್ತು ಪರಿಣಾಮಕಾರಿಯಾಗಿ ಬಳಸುವುದು ಹೇಗೆ ಎಂಬುದರ ಕುರಿತು ಪ್ರಮುಖ ಮಾಹಿತಿಯನ್ನು ಹುಡುಕಿ.',
        searchPlaceholder: 'ಉತ್ಪನ್ನದ ಹೆಸರಿನಿಂದ ಹುಡುಕಿ...',
        categories: {
            'All': 'ಎಲ್ಲಾ',
            'Fertilizer': 'ಗೊಬ್ಬರ',
            'Pesticide': 'ಕೀಟನಾಶಕ',
            'Seed': 'ಬೀಜ'
        },
        usageGuidelines: 'ಬಳಕೆಯ ಮಾರ್ಗಸೂಚಿಗಳು',
        safetyPrecautions: 'ಸುರಕ್ಷತಾ ಮುನ್ನೆಚ್ಚರಿಕೆಗಳು',
        applicationRate: 'ಅಪ್ಲಿಕೇಶನ್ ದರ',
        noResults: 'ನಿಮ್ಮ ಮಾನದಂಡಗಳಿಗೆ ಹೊಂದುವ ಯಾವುದೇ ಮಾರ್ಗಸೂಚಿಗಳು ಕಂಡುಬಂದಿಲ್ಲ.',
        diagnosisResult: 'ರೋಗನಿರ್ಣಯದ ಫಲಿತಾಂಶ',
        confidence: 'ವಿಶ್ವಾಸ',
        remedies: 'ಶಿಫಾರಸು ಮಾಡಲಾದ ಪರಿಹಾರಗಳು',
        prevention: 'ತಡೆಗಟ್ಟುವಿಕೆ',
        fertilizer: 'ಗೊಬ್ಬರ ಶಿಫಾರಸು',
        translating: 'ಭಾಷಾಂತರಿಸಲಾಗುತ್ತಿದೆ...',
        translationErrorTitle: 'ಅನುವಾದ ದೋಷ',
        translationError: 'ವಿಷಯವನ್ನು ಅನುವಾದಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.',
    },
};

interface LanguageContextType {
  language: Language;
  toggleLanguage: () => void;
  translate: (text: string, key: string) => Promise<string>;
  getUiText: () => typeof uiText.en | typeof uiText.kn;
  isTranslating: boolean;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const useLanguage = () => {
    const context = useContext(LanguageContext);
    if (!context) {
        throw new Error('useLanguage must be used within a LanguageProvider');
    }
    return context;
};

export function LanguageProvider({ children }: { children: ReactNode }) {
    const [language, setLanguage] = useState<Language>('en');
    const [isTranslating, setIsTranslating] = useState(false);
    const translationCache = useRef<Record<string, string>>({});
    const { toast } = useToast();

    const toggleLanguage = () => {
        setLanguage(prevLang => (prevLang === 'en' ? 'kn' : 'en'));
    };
    
    const translate = useCallback(async (text: string, key: string): Promise<string> => {
        if (language === 'en' || !text) return text;

        const cacheKey = `${language}:${key}`;
        if (translationCache.current[cacheKey]) {
            return translationCache.current[cacheKey];
        }
        
        let activeRequests = 0;

        const startRequest = () => {
            activeRequests++;
            if (!isTranslating) {
                setIsTranslating(true);
            }
        };

        const endRequest = () => {
            activeRequests--;
            if (activeRequests === 0 && isTranslating) {
                setIsTranslating(false);
            }
        };

        startRequest();
        try {
            const response = await translateTextAction({ text, targetLanguage: 'kn' });
            if (response.success && response.data) {
                const translatedText = response.data.translatedText;
                translationCache.current[cacheKey] = translatedText;
                return translatedText;
            }
            return text; // Fallback to original text on failure
        } catch (error) {
            console.error(`Translation failed for key ${key}:`, error);
            return text; // Fallback to original text on error
        } finally {
            endRequest();
        }
    }, [language, isTranslating]);
    
    const getUiText = useCallback(() => {
        return uiText[language];
    }, [language]);


    const contextValue = {
        language,
        toggleLanguage,
        translate,
        getUiText,
        isTranslating,
    };

    return (
        <LanguageContext.Provider value={contextValue}>
            {children}
        </LanguageContext.Provider>
    );
}
