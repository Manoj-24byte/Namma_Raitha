
'use client';

import { useState, useEffect, useTransition, useMemo } from 'react';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { getUsageGuidelinesAction } from '@/app/actions';
import { type Guideline } from '@/lib/guidelines-db';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertCircle, ChevronRight, Loader2, Shield, SprayCan, Wheat } from 'lucide-react';
import { Badge } from './ui/badge';
import { useLanguage } from '@/context/language-context';

type EnglishCategory = 'All' | 'Fertilizer' | 'Pesticide' | 'Seed';
type KannadaCategory = 'ಎಲ್ಲಾ' | 'ಗೊಬ್ಬರ' | 'ಕೀಟನಾಶಕ' | 'ಬೀಜ';

const categoryIcons: { [key: string]: React.ReactNode } = {
    'Fertilizer': <Wheat className="h-5 w-5 text-green-600" />,
    'Pesticide': <SprayCan className="h-5 w-5 text-red-600" />,
    'Seed': <ChevronRight className="h-5 w-5 text-yellow-600" />,
    'ಗೊಬ್ಬರ': <Wheat className="h-5 w-5 text-green-600" />,
    'ಕೀಟನಾಶಕ': <SprayCan className="h-5 w-5 text-red-600" />,
    'ಬೀಜ': <ChevronRight className="h-5 w-5 text-yellow-600" />
};

export function UsageGuidelines() {
  const [initialGuidelines, setInitialGuidelines] = useState<Guideline[]>([]);
  const [displayGuidelines, setDisplayGuidelines] = useState<Guideline[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<EnglishCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [isPending, startTransition] = useTransition();
  const { language, translate, isTranslating, getUiText } = useLanguage();

  const currentUiText = getUiText();
  const categories = useMemo(() => currentUiText.categories, [currentUiText.categories]);
  
  const categoryMap = useMemo(() => ({
    'All': 'ಎಲ್ಲಾ',
    'Fertilizer': 'ಗೊಬ್ಬರ',
    'Pesticide': 'ಕೀಟನಾಶಕ',
    'Seed': 'ಬೀಜ'
  }), []);

  const reverseCategoryMap = useMemo(() => Object.fromEntries(Object.entries(categoryMap).map(([k, v]) => [v, k])), [categoryMap]);


  useEffect(() => {
    startTransition(async () => {
      const response = await getUsageGuidelinesAction('', 'All');
      if (response.success && response.data) {
        setInitialGuidelines(response.data);
      }
    });
  }, []);

  const translateGuideline = async (guideline: Guideline): Promise<Guideline> => {
    const [productName, category, guidelines, safety, applicationRate] = await Promise.all([
        translate(guideline.productName, `g_pname_${guideline.id}`),
        translate(guideline.category, `g_cat_${guideline.id}`),
        Promise.all(guideline.guidelines.map((line, i) => translate(line, `g_guide_${guideline.id}_${i}`))),
        Promise.all(guideline.safety.map((line, i) => translate(line, `g_safety_${guideline.id}_${i}`))),
        translate(guideline.applicationRate, `g_rate_${guideline.id}`)
    ]);

    return {
        ...guideline,
        productName,
        category: category as any,
        guidelines,
        safety,
        applicationRate,
    };
  };

  useEffect(() => {
    const processGuidelines = async () => {
        if (!initialGuidelines.length) return;

        startTransition(async () => {
            let results = initialGuidelines;
            
            // Filter by category in English first, regardless of current language
            if (selectedCategory !== 'All') {
                results = results.filter(item => item.category === selectedCategory);
            }

            if (searchQuery) {
                 const lowerCaseQuery = searchQuery.toLowerCase();
                 results = results.filter(item => 
                    item.productName.toLowerCase().includes(lowerCaseQuery)
                 );
            }
            
            if (language === 'kn') {
                const translated = await Promise.all(results.map(item => translateGuideline(item)));
                setDisplayGuidelines(translated);
            } else {
                setDisplayGuidelines(results);
            }
        });
    };

    processGuidelines();
  }, [searchQuery, selectedCategory, language, initialGuidelines, translate]);


  const renderList = (items: string[]) => (
    <ul className="list-disc pl-5 space-y-1 text-sm">
        {items.map((item, index) => <li key={index}>{item}</li>)}
    </ul>
  );
  
  const isLoading = isPending || (isTranslating && displayGuidelines.length === 0);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl font-headline">{currentUiText.guidelinesPageTitle}</CardTitle>
          <CardDescription>{currentUiText.guidelinesPageDescription}</CardDescription>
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
                    {(Object.keys(categories) as EnglishCategory[]).map(category => (
                        <Button
                            key={category}
                            variant={selectedCategory === category ? 'default' : 'outline'}
                            onClick={() => setSelectedCategory(category)}
                            className="shrink-0"
                        >
                            {categories[category]}
                        </Button>
                    ))}
                </div>
            </div>
        </CardContent>
      </Card>
      
      <div className="grid gap-6">
        {isLoading ? (
            Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-48 w-full" />)
        ) : (
          displayGuidelines.length > 0 ? (
            displayGuidelines.map(item => (
                <Card key={item.id}>
                    <CardHeader>
                        <div className="flex items-center gap-3">
                           {categoryIcons[item.category] || <Wheat className="h-5 w-5 text-gray-600" />}
                           <CardTitle className="text-xl">{item.productName}</CardTitle>
                           <Badge variant="secondary">{item.category}</Badge>
                        </div>
                    </CardHeader>
                    <CardContent className="grid md:grid-cols-2 gap-6">
                        <div className="space-y-3">
                            <h3 className="font-semibold">{currentUiText.usageGuidelines}</h3>
                            {renderList(item.guidelines)}
                        </div>
                        <div className="space-y-3">
                            <h3 className="font-semibold text-amber-700 flex items-center gap-2"><AlertCircle className="h-5 w-5"/>{currentUiText.safetyPrecautions}</h3>
                            {renderList(item.safety)}
                             <div className="pt-4">
                                <h3 className="font-semibold text-blue-700 flex items-center gap-2"><Shield className="h-5 w-5" />{currentUiText.applicationRate}</h3>
                                <p className="text-sm">{item.applicationRate}</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            ))
          ) : (
             <div className="text-center text-muted-foreground py-8">
                {isPending || isTranslating ? <Loader2 className="mx-auto h-8 w-8 animate-spin" /> : <p>{currentUiText.noResults}</p>}
            </div>
          )
        )}
      </div>
    </div>
  );
}
