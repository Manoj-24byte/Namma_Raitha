
'use client';

import { createContext, useContext, useState, useCallback, useRef, type ReactNode, useEffect } from 'react';
import { translateTextBatchAction } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';

type Language = 'en' | 'kn';

type TranslationRequest = {
    key: string;
    text: string;
    resolve: (translated: string) => void;
    reject: (error: any) => void;
}

export const uiText = {
    en: {
        appName: 'Namma Raitha',
        fertilizersLink: 'Fertilizers',
        pesticidesLink: 'Pesticides',
        toolsLink: 'Tools',
        contractsLink: 'Contracts',
        usageGuidelinesLink: 'Usage Guidelines',
        languageToggle: 'Switch to Kannada',
        openCart: 'Open Cart',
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
        pesticide: 'Pesticide Recommendation',
        translating: 'Translating...',
        translationErrorTitle: 'Translation Error',
        translationError: 'Failed to translate content.',
        addToCart: 'Add to Cart',
        auth: {
            farmer: 'Farmer',
            company: 'Company',
            login: 'Login',
            register: 'Register',
            fullName: 'Full Name',
            aadhaar: 'Aadhaar Number',
            phone: 'WhatsApp Phone Number',
            email: 'Email Address',
            password: 'Password',
            companyName: 'Company Name',
            address: 'Address',
            addressPlaceholder: 'Street, Village/Town',
            city: 'City',
            state: 'State',
            pincode: 'Pincode',
            landSize: 'Land Size (in acres)',
            loginTitle: (type: string) => `Login as ${type}`,
            registerTitle: (type: string) => `Register as ${type}`,
            otpTitle: 'Verify OTP',
            otpDescription: 'An OTP has been sent to your WhatsApp. Please enter it below.',
            otpInput: 'Enter OTP',
            verify: 'Verify',
            verifying: 'Verifying...',
            loginSuccess: 'Login Successful!',
            loginSuccessDesc: 'Redirecting to your dashboard...',
            regSuccess: 'Registration Successful!',
            regSuccessDesc: 'Please check your WhatsApp to verify your account.',
            otpSent: 'OTP Sent!',
            otpSentDesc: 'An OTP has been sent to your WhatsApp.',
            error: 'Error',
            invalidOtp: 'Invalid OTP. Please try again.',
        }
    },
    kn: {
        appName: 'ನಮ್ಮ ರೈತ',
        fertilizersLink: 'ಗೊಬ್ಬರಗಳು',
        pesticidesLink: 'ಕೀಟನಾಶಕಗಳು',
        toolsLink: 'ಉಪಕರಣಗಳು',
        contractsLink: 'ಒಪ್ಪಂದಗಳು',
        usageGuidelinesLink: 'ಬಳಕೆಯ ಮಾರ್ಗಸೂಚಿಗಳು',
        languageToggle: 'ಇಂಗ್ಲಿಷ್‌ಗೆ ಬದಲಿಸಿ',
        openCart: 'ಕಾರ್ಟ್ ತೆರೆಯಿರಿ',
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
        pesticide: 'ಕೀಟನಾಶಕ ಶಿಫಾರಸು',
        translating: 'ಭಾಷಾಂತರಿಸಲಾಗುತ್ತಿದೆ...',
        translationErrorTitle: 'ಅನುವಾದ ದೋಷ',
        translationError: 'ವಿಷಯವನ್ನು ಅನುವಾದಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.',
        addToCart: 'ಕಾರ್ಟ್‌ಗೆ ಸೇರಿಸಿ',
        auth: {
            farmer: 'ರೈತ',
            company: 'ಕಂಪನಿ',
            login: 'ಲಾಗಿನ್',
            register: 'ನೋಂದಾಯಿಸಿ',
            fullName: 'ಪೂರ್ಣ ಹೆಸರು',
            aadhaar: 'ಆಧಾರ್ ಸಂಖ್ಯೆ',
            phone: 'ವಾಟ್ಸಾಪ್ ಫೋನ್ ಸಂಖ್ಯೆ',
            email: 'ಇಮೇಲ್ ವಿಳಾಸ',
            password: 'ಪಾಸ್ವರ್ಡ್',
            companyName: 'ಕಂಪನಿ ಹೆಸರು',
            address: 'ವಿಳಾಸ',
            addressPlaceholder: 'ಬೀದಿ, ಗ್ರಾಮ/ಪಟ್ಟಣ',
            city: 'ನಗರ',
            state: 'ರಾಜ್ಯ',
            pincode: 'ಪಿನ್ಕೋಡ್',
            landSize: 'ಭೂಮಿಯ ಗಾತ್ರ (ಎಕರೆಗಳಲ್ಲಿ)',
            loginTitle: (type: string) => `${type} ಆಗಿ ಲಾಗಿನ್ ಮಾಡಿ`,
            registerTitle: (type: string) => `${type} ಆಗಿ ನೋಂದಾಯಿಸಿ`,
            otpTitle: 'ಒಟಿಪಿ ಪರಿಶೀಲಿಸಿ',
            otpDescription: 'ನಿಮ್ಮ WhatsAppಗೆ ಒಟಿಪಿ ಕಳುಹಿಸಲಾಗಿದೆ. ದಯವಿಟ್ಟು ಅದನ್ನು ಕೆಳಗೆ ನಮೂದಿಸಿ.',
            otpInput: 'ಒಟಿಪಿ ನಮೂದಿಸಿ',
            verify: 'ಪರಿಶೀಲಿಸು',
            verifying: 'ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ...',
            loginSuccess: 'ಲಾಗಿನ್ ಯಶಸ್ವಿಯಾಗಿದೆ!',
            loginSuccessDesc: 'ನಿಮ್ಮ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ಗೆ ಮರುನಿರ್ದೇಶಿಸಲಾಗುತ್ತಿದೆ...',
            regSuccess: 'ನೋಂದಣಿ ಯಶಸ್ವಿಯಾಗಿದೆ!',
            regSuccessDesc: 'ನಿಮ್ಮ ಖಾತೆಯನ್ನು ಪರಿಶೀಲಿಸಲು ದಯವಿಟ್ಟು ನಿಮ್ಮ WhatsApp ಪರಿಶೀಲಿಸಿ.',
            otpSent: 'ಒಟಿಪಿ ಕಳುಹಿಸಲಾಗಿದೆ!',
            otpSentDesc: 'ನಿಮ್ಮ WhatsAppಗೆ ಒಟಿಪಿ ಕಳುಹಿಸಲಾಗಿದೆ.',
            error: 'ದೋಷ',
            invalidOtp: 'ಅಮಾನ್ಯ ಒಟಿಪಿ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
        }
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
    const translationQueue = useRef<TranslationRequest[]>([]);
    const debounceTimer = useRef<NodeJS.Timeout | null>(null);

    const toggleLanguage = () => {
        setLanguage(prevLang => (prevLang === 'en' ? 'kn' : 'en'));
    };

    const processTranslationQueue = useCallback(async () => {
        if (translationQueue.current.length === 0) return;

        const requestsToProcess = [...translationQueue.current];
        translationQueue.current = [];

        setIsTranslating(true);

        try {
            const batch = requestsToProcess.map(({ key, text }) => ({ key, text }));
            const response = await translateTextBatchAction({ texts: batch, targetLanguage: 'kn' });

            if (response.success && response.data) {
                const translations = new Map(response.data.translations.map(t => [t.key, t.translated]));
                
                requestsToProcess.forEach(({ key, resolve }) => {
                    const translated = translations.get(key);
                    if (translated) {
                        translationCache.current[key] = translated;
                        resolve(translated);
                    } else {
                        // This case should ideally not happen if the API is correct
                        resolve(''); // Resolve with empty to avoid hanging
                    }
                });
            } else {
                throw new Error(response.error || 'Batch translation failed');
            }
        } catch (error) {
            console.error('Error processing translation queue:', error);
            requestsToProcess.forEach(({ reject }) => reject(error));
        } finally {
            setIsTranslating(false);
        }
    }, []);
    
    const translate = useCallback((text: string, key: string): Promise<string> => {
        return new Promise((resolve, reject) => {
            if (language === 'en' || !text) {
                resolve(text);
                return;
            }

            const cacheKey = `${language}:${key}`;
            if (translationCache.current[cacheKey]) {
                resolve(translationCache.current[cacheKey]);
                return;
            }

            if (debounceTimer.current) {
                clearTimeout(debounceTimer.current);
            }

            translationQueue.current.push({ key: cacheKey, text, resolve, reject });

            debounceTimer.current = setTimeout(() => {
                processTranslationQueue();
            }, 100); // 100ms debounce window
        });
    }, [language, processTranslationQueue]);
    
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
