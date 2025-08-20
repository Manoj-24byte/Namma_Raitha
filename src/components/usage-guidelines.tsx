
'use client';

import { useState, useEffect, useTransition } from 'react';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { getUsageGuidelinesAction, translateTextAction } from '@/app/actions';
import { type Guideline } from '@/lib/guidelines-db';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertCircle, ChevronRight, Languages, Loader2, Shield, SprayCan, Wheat } from 'lucide-react';
import { Badge } from './ui/badge';
import { useToast } from '@/hooks/use-toast';


const uiText = {
    en: {
        pageTitle: 'Usage Guidelines for Agricultural Products',
        pageDescription: 'Find important information on how to use various agricultural products safely and effectively.',
        searchPlaceholder: 'Search by product name...',
        categories: ['All', 'Fertilizer', 'Pesticide', 'Seed'],
        guidelinesTitle: 'Usage Guidelines',
        safetyTitle: 'Safety Precautions',
        rateTitle: 'Application Rate',
        noResults: 'No guidelines found matching your criteria.',
        translationError: 'Could not translate content.',
    },
    kn: {
        pageTitle: 'ಕೃಷಿ ಉತ್ಪನ್ನಗಳಿಗೆ ಬಳಕೆಯ ಮಾರ್ಗಸೂಚಿಗಳು',
        pageDescription: 'ವಿವಿಧ ಕೃಷಿ ಉತ್ಪನ್ನಗಳನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ಮತ್ತು ಪರಿಣಾಮಕಾರಿಯಾಗಿ ಬಳಸುವುದು ಹೇಗೆ ಎಂಬುದರ ಕುರಿತು ಪ್ರಮುಖ ಮಾಹಿತಿಯನ್ನು ಹುಡುಕಿ.',
        searchPlaceholder: 'ಉತ್ಪನ್ನದ ಹೆಸರಿನಿಂದ ಹುಡುಕಿ...',
        categories: ['ಎಲ್ಲಾ', 'ಗೊಬ್ಬರ', 'ಕೀಟನಾಶಕ', 'ಬೀಜ'],
        guidelinesTitle: 'ಬಳಕೆಯ ಮಾರ್ಗಸೂಚಿಗಳು',
        safetyTitle: 'ಸುರಕ್ಷತಾ ಮುನ್ನೆಚ್ಚರಿಕೆಗಳು',
        rateTitle: 'ಅಪ್ಲಿಕೇಶನ್ ದರ',
        noResults: 'ನಿಮ್ಮ ಮಾನದಂಡಗಳಿಗೆ ಹೊಂದುವ ಯಾವುದೇ ಮಾರ್ಗಸೂಚಿಗಳು ಕಂಡುಬಂದಿಲ್ಲ.',
        translationError: 'ವಿಷಯವನ್ನು ಅನುವಾದಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.',
    },
};

const categoryIcons: { [key: string]: React.ReactNode } = {
    'Fertilizer': <Wheat className="h-5 w-5 text-green-600" />,
    'Pesticide': <SprayCan className="h-5 w-5 text-red-600" />,
    'Seed': <ChevronRight className="h-5 w-5 text-yellow-600" />,
    'ಗೊಬ್ಬರ': <Wheat className="h-5 w-5 text-green-600" />,
    'ಕೀಟನಾಶಕ': <SprayCan className="h-5 w-5 text-red-600" />,
    'ಬೀಜ': <ChevronRight className="h-5 w-5 text-yellow-600" />
};

export function UsageGuidelines() {
  const [guidelines, setGuidelines] = useState<Guideline[]>([]);
  const [filteredGuidelines, setFilteredGuidelines] = useState<Guideline[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<'All' | 'Fertilizer' | 'Pesticide' | 'Seed'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [isPending, startTransition] = useTransition();
  const [language, setLanguage] = useState<'en' | 'kn'>('en');
  const [isTranslating, setIsTranslating] = useState(false);
  const [translatedGuidelines, setTranslatedGuidelines] = useState<Guideline[]>([]);
  const { toast } = useToast();

  const currentUiText = uiText[language];
  const categories = language === 'en' ? uiText.en.categories : uiText.kn.categories;
  const originalCategories = uiText.en.categories;

  useEffect(() => {
    startTransition(async () => {
      const response = await getUsageGuidelinesAction('', 'All');
      if (response.success && response.data) {
        setGuidelines(response.data);
        setFilteredGuidelines(response.data);
      }
    });
  }, []);

  const handleLanguageToggle = async () => {
    const targetLanguage = language === 'en' ? 'kn' : 'en';
    if (targetLanguage === 'en') {
        setLanguage('en');
        return;
    }

    if (translatedGuidelines.length > 0) {
        setLanguage('kn');
        return;
    }

    setIsTranslating(true);
    try {
        const translations = await Promise.all(
            guidelines.map(async (g) => {
                const [productNameRes, categoryRes, guidelinesRes, safetyRes, applicationRateRes] = await Promise.all([
                    translateTextAction({ text: g.productName, targetLanguage: 'kn' }),
                    translateTextAction({ text: g.category, targetLanguage: 'kn' }),
                    Promise.all(g.guidelines.map(line => translateTextAction({ text: line, targetLanguage: 'kn' }))),
                    Promise.all(g.safety.map(line => translateTextAction({ text: line, targetLanguage: 'kn' }))),
                    translateTextAction({ text: g.applicationRate, targetLanguage: 'kn' })
                ]);

                return {
                    ...g,
                    productName: productNameRes.success ? productNameRes.data!.translatedText : g.productName,
                    category: categoryRes.success ? categoryRes.data!.translatedText as any : g.category,
                    guidelines: guidelinesRes.map((res, i) => res.success ? res.data!.translatedText : g.guidelines[i]),
                    safety: safetyRes.map((res, i) => res.success ? res.data!.translatedText : g.safety[i]),
                    applicationRate: applicationRateRes.success ? applicationRateRes.data!.translatedText : g.applicationRate,
                };
            })
        );
        setTranslatedGuidelines(translations);
        setLanguage('kn');
    } catch (error) {
        console.error("Translation failed", error);
        toast({ variant: 'destructive', title: "Translation Error", description: currentUiText.translationError});
    } finally {
        setIsTranslating(false);
    }
  };
  
  useEffect(() => {
    startTransition(() => {
        const sourceGuidelines = language === 'kn' && translatedGuidelines.length > 0 ? translatedGuidelines : guidelines;
        
        let categoryToFilter: 'All' | 'Fertilizer' | 'Pesticide' | 'Seed' = 'All';
        const categoryIndex = categories.indexOf(selectedCategory as any);
        if (categoryIndex > 0) {
            categoryToFilter = originalCategories[categoryIndex] as 'Fertilizer' | 'Pesticide' | 'Seed';
        }
        
        let results = sourceGuidelines;

        if (categoryToFilter !== 'All') {
            const originalCategoryToFilter = language === 'en' ? categoryToFilter : Object.keys(uiText.kn).find(key => (uiText.kn as any)[key] === categoryToFilter);
            
            const englishCategory = originalCategories[categories.indexOf(selectedCategory as any)];
            
            results = guidelines.filter(g => g.category === englishCategory).map(g => {
                const translated = sourceGuidelines.find(t => t.id === g.id);
                return translated || g;
            });
        }
        
        if (searchQuery) {
            results = results.filter(item =>
                item.productName.toLowerCase().includes(searchQuery.toLowerCase())
            );
        }

        setFilteredGuidelines(results);
    });
  }, [searchQuery, selectedCategory, language, guidelines, translatedGuidelines]);


  const renderList = (items: string[]) => (
    <ul className="list-disc pl-5 space-y-1 text-sm">
        {items.map((item, index) => <li key={index}>{item}</li>)}
    </ul>
  );

  const displayGuidelines = language === 'kn' && translatedGuidelines.length > 0 ? filteredGuidelines : filteredGuidelines;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle className="text-2xl font-headline">{currentUiText.pageTitle}</CardTitle>
              <CardDescription>{currentUiText.pageDescription}</CardDescription>
            </div>
            <Button variant="outline" size="icon" onClick={handleLanguageToggle} disabled={isTranslating} title={language === 'en' ? "Switch to Kannada" : "Switch to English"}>
              {isTranslating ? <Loader2 className="animate-spin" /> : <Languages />}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-4">
                <Input
                    placeholder={currentUiText.searchPlaceholder}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="flex-grow"
                />
                <div className="flex items-center gap-2 overflow-x-auto pb-2">
                    {categories.map(category => (
                        <Button
                            key={category}
                            variant={(selectedCategory as any) === category ? 'default' : 'outline'}
                            onClick={() => setSelectedCategory(category as any)}
                            className="shrink-0"
                        >
                            {category}
                        </Button>
                    ))}
                </div>
            </div>
        </CardContent>
      </Card>
      
      <div className="grid gap-6">
        {isPending ? (
            Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-48 w-full" />)
        ) : (
          displayGuidelines.length > 0 ? (
            displayGuidelines.map(item => (
                <Card key={item.id}>
                    <CardHeader>
                        <div className="flex items-center gap-3">
                           {categoryIcons[item.category]}
                           <CardTitle className="text-xl">{item.productName}</CardTitle>
                           <Badge variant="secondary">{item.category}</Badge>
                        </div>
                    </CardHeader>
                    <CardContent className="grid md:grid-cols-2 gap-6">
                        <div className="space-y-3">
                            <h3 className="font-semibold">{currentUiText.guidelinesTitle}</h3>
                            {renderList(item.guidelines)}
                        </div>
                        <div className="space-y-3">
                            <h3 className="font-semibold text-amber-700 flex items-center gap-2"><AlertCircle className="h-5 w-5"/>{currentUiText.safetyTitle}</h3>
                            {renderList(item.safety)}
                             <div className="pt-4">
                                <h3 className="font-semibold text-blue-700 flex items-center gap-2"><Shield className="h-5 w-5" />{currentUiText.rateTitle}</h3>
                                <p className="text-sm">{item.applicationRate}</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            ))
          ) : (
            <p className="text-center text-muted-foreground py-8">{currentUiText.noResults}</p>
          )
        )}
      </div>
    </div>
  );
}
