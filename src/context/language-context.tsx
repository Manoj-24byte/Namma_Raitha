
'use client';

import { createContext, useContext, useState, useCallback, useRef, useEffect, type ReactNode } from 'react';
import { translateTextAction } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';

type Language = 'en' | 'kn';

interface LanguageContextType {
  language: Language;
  toggleLanguage: () => void;
  translate: (text: string, key: string) => Promise<string>;
  getTranslation: (key: string, fallback: string) => string;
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

const uiStrings = {
    marketplaceTitle: {
        en: 'Fertilizer Procurement from Vendors and Companies',
        kn: 'ಮಾರಾಟಗಾರರು ಮತ್ತು ಕಂಪನಿಗಳಿಂದ ಗೊಬ್ಬರ ಸಂಗ್ರಹಣೆ',
    },
    marketplaceDescription: {
        en: 'Browse our selection of high-quality fertilizers and place your order. Click on a product for more details.',
        kn: 'ನಮ್ಮ ಉತ್ತಮ-ಗುಣಮಟ್ಟದ ಗೊಬ್ಬರಗಳ ಆಯ್ಕೆಯನ್ನು ಬ್ರೌಸ್ ಮಾಡಿ ಮತ್ತು ನಿಮ್ಮ ಆರ್ಡರ್ ಮಾಡಿ. ಹೆಚ್ಚಿನ ವಿವರಗಳಿಗಾಗಿ ಉತ್ಪನ್ನದ ಮೇಲೆ ಕ್ಲಿಕ್ ಮಾಡಿ.',
    },
    // Add other shared UI strings here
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
        if (language === 'en') return text;

        const cacheKey = `${language}:${key}`;
        if (translationCache.current[cacheKey]) {
            return translationCache.current[cacheKey];
        }
        
        setIsTranslating(true);
        try {
            const response = await translateTextAction({ text, targetLanguage: 'kn' });
            if (response.success && response.data) {
                const translatedText = response.data.translatedText;
                translationCache.current[cacheKey] = translatedText;
                return translatedText;
            }
            // Fallback to original text on failure
            return text;
        } catch (error) {
            console.error(`Translation failed for key ${key}:`, error);
            return text; // Fallback
        } finally {
            // This needs refinement to handle multiple parallel translations
            setIsTranslating(false);
        }
    }, [language]);

    const getTranslation = useCallback((key: keyof typeof uiStrings, fallback: string) => {
        if (language === 'en') {
            return uiStrings[key]?.en || fallback;
        }
        return translationCache.current[`kn:${key}`] || uiStrings[key]?.kn || fallback;

    }, [language]);

    // Pre-translate UI strings
    useEffect(() => {
        if (language === 'kn') {
            setIsTranslating(true);
            const translateAll = async () => {
                const promises = Object.entries(uiStrings).map(async ([key, value]) => {
                    const cacheKey = `kn:${key}`;
                     if (!translationCache.current[cacheKey]) {
                        const res = await translateTextAction({ text: value.en, targetLanguage: 'kn'});
                        if(res.success && res.data) {
                            translationCache.current[cacheKey] = res.data.translatedText;
                        }
                     }
                });
                await Promise.all(promises);
                setIsTranslating(false);
            };
            translateAll();
        }
    }, [language]);


    const contextValue = {
        language,
        toggleLanguage,
        translate,
        getTranslation,
        isTranslating,
    };

    return (
        <LanguageContext.Provider value={contextValue}>
            {children}
        </LanguageContext.Provider>
    );
}
