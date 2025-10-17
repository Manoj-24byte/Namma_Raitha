

'use client';

import { useState, useEffect, useTransition, useMemo, useCallback } from 'react';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { getUsageGuidelinesAction, translateTextAction } from '@/app/actions';
import { type Guideline } from '@/lib/guidelines-db';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertCircle, Loader2, Shield, SprayCan, Wheat } from 'lucide-react';
import { Badge } from './ui/badge';
import { useLanguage } from '@/context/language-context';

type EnglishCategory = 'All' | 'Fertilizer' | 'Pesticide' | 'Seed' | 'Tool';
const englishCategories: EnglishCategory[] = ['All', 'Fertilizer', 'Pesticide', 'Seed', 'Tool'];

const categoryIcons: { [key in 'Fertilizer' | 'Pesticide' | 'Seed' | 'Tool']: React.ReactNode } = {
    'Fertilizer': <Wheat className="h-5 w-5 text-green-600" />,
    'Pesticide': <SprayCan className="h-5 w-5 text-red-600" />,
    'Seed': <Wheat className="h-5 w-5 text-yellow-600" />,
    'Tool': <Wheat className="h-5 w-5 text-gray-600" />,
};

export function UsageGuidelines() {
  const [allGuidelines, setAllGuidelines] = useState<Guideline[]>([]);
  const [displayGuidelines, setDisplayGuidelines] = useState<Guideline[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<EnglishCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [isPending, startTransition] = useTransition();
  const { language, getUiText, isTranslating } = useLanguage();

  const currentUiText = getUiText();
  const categories = useMemo(() => currentUiText.guidelines.categories, [currentUiText.guidelines.categories]);

  // Fetch all guidelines once on mount
  useEffect(() => {
    startTransition(async () => {
      const response = await getUsageGuidelinesAction('', 'All');
      if (response.success && response.data) {
        setAllGuidelines(response.data);
      }
    });
  }, []);

  const translateText = async (text: string, lang: string): Promise<string> => {
    if (lang === 'en' || !text) return text;
    const res = await translateTextAction({ text, targetLanguage: lang });
    return res.success ? res.data.translatedText : text;
  }

  const translateGuideline = useCallback(async (guideline: Guideline, lang: string): Promise<Guideline> => {
    if (lang === 'en') return { ...guideline };
    const [productName, category, guidelines, safety, applicationRate] = await Promise.all([
        translateText(guideline.productName, lang),
        translateText(guideline.category, lang),
        Promise.all(guideline.guidelines.map((line) => translateText(line, lang))),
        Promise.all(guideline.safety.map((line) => translateText(line, lang))),
        translateText(guideline.applicationRate, lang)
    ]);

    return {
        ...guideline,
        productName,
        category: category as any,
        guidelines,
        safety,
        applicationRate,
    };
  }, []);

  useEffect(() => {
    const processAndTranslateGuidelines = async () => {
        if (!allGuidelines.length) return;

        startTransition(async () => {
            // 1. Filter by category (using original English categories)
            let filteredGuidelines = selectedCategory === 'All'
                ? allGuidelines
                : allGuidelines.filter(item => item.category === selectedCategory);

            // 2. Translate the filtered results
            const translatedGuidelines = await Promise.all(filteredGuidelines.map(g => translateGuideline(g, language)));

            // 3. Filter by search query on the translated text
            const lowerCaseQuery = searchQuery.toLowerCase();
            const finalGuidelines = searchQuery
                ? translatedGuidelines.filter(item => 
                    item.productName.toLowerCase().includes(lowerCaseQuery)
                 )
                : translatedGuidelines;
            
            setDisplayGuidelines(finalGuidelines);
        });
    };

    processAndTranslateGuidelines();
  }, [searchQuery, selectedCategory, language, allGuidelines, translateGuideline]);


  const renderList = (items: string[]) => (
    <ul className="list-disc pl-5 space-y-1 text-sm">
        {items.map((item, index) => <li key={index}>{item}</li>)}
    </ul>
  );
  
  const isLoading = isPending || isTranslating;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl font-headline">{currentUiText.guidelines.title}</CardTitle>
          <CardDescription>{currentUiText.guidelines.description}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-4">
                <Input
                    placeholder={currentUiText.guidelines.searchPlaceholder}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="flex-grow"
                />
                <div className="flex items-center gap-2 overflow-x-auto pb-2">
                    {categories && englishCategories.map(category => (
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
                           {categoryIcons[item.category as 'Fertilizer' | 'Pesticide' | 'Seed' | 'Tool'] || <Wheat className="h-5 w-5 text-gray-600" />}
                           <CardTitle className="text-xl">{item.productName}</CardTitle>
                           <Badge variant="secondary">{item.category}</Badge>
                        </div>
                    </CardHeader>
                    <CardContent className="grid md:grid-cols-2 gap-6">
                        <div className="space-y-3">
                            <h3 className="font-semibold">{currentUiText.guidelines.usage}</h3>
                            {renderList(item.guidelines)}
                        </div>
                        <div className="space-y-3">
                            <h3 className="font-semibold text-amber-700 flex items-center gap-2"><AlertCircle className="h-5 w-5"/>{currentUiText.guidelines.safety}</h3>
                            {renderList(item.safety)}
                             <div className="pt-4">
                                <h3 className="font-semibold text-blue-700 flex items-center gap-2"><Shield className="h-5 w-5" />{currentUiText.guidelines.rate}</h3>
                                <p className="text-sm">{item.applicationRate}</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            ))
          ) : (
             <div className="text-center text-muted-foreground py-8">
                {isPending ? <Loader2 className="mx-auto h-8 w-8 animate-spin" /> : <p>{currentUiText.guidelines.noResults}</p>}
            </div>
          )
        )}
      </div>
    </div>
  );
}
