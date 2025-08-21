
'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { ShoppingCart, Loader2 } from 'lucide-react';
import { getUsageGuidelinesAction } from '@/app/actions';
import { Badge } from './ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import type { Guideline } from '@/lib/guidelines-db';
import { Skeleton } from './ui/skeleton';
import { useCart } from './cart-sheet';
import { useLanguage } from '@/context/language-context';

const initialFertilizers = [
  {
    id: 'fert-1',
    name: 'Nitrogen-Rich Urea',
    description: 'Promotes leafy growth, ideal for vegetables and lawns. 46-0-0 NPK ratio.',
    price: 270,
    image: 'https://placehold.co/600x400.png',
    dataAiHint: 'fertilizer bag',
    vendor: 'CropMax Solutions',
    guidelineId: '1'
  },
  {
    id: 'fert-2',
    name: 'Phosphorus Boost (DAP)',
    description: 'Essential for root development and flowering. Diammonium Phosphate.',
    price: 1350,
    image: 'https://placehold.co/600x400.png',
    dataAiHint: 'fertilizer pellets',
    vendor: 'AgriGrow Inc.',
    guidelineId: '4'
  },
  {
    id: 'fert-3',
    name: 'Potassium Sulphate (SOP)',
    description: 'Improves overall plant health, fruit quality, and stress resistance.',
    price: 2500,
    image: 'https://placehold.co/600x400.png',
    dataAiHint: 'white powder',
    vendor: 'Harvest Yield Ltd.',
    guidelineId: '1' // Placeholder, assuming similar guidelines to Urea for now
  },
  {
    id: 'fert-4',
    name: 'Balanced All-Purpose 10-10-10',
    description: 'A versatile fertilizer for gardens, flowers, and trees.',
    price: 1200,
    image: 'https://placehold.co/600x400.png',
    dataAiHint: 'garden fertilizer',
    vendor: 'SoilSavvy Co.',
    guidelineId: '1' // Placeholder
  },
  {
    id: 'fert-5',
    name: 'Organic Compost Blend',
    description: 'Enriches soil with essential organic matter and micronutrients.',
    price: 950,
    image: 'https://placehold.co/600x400.png',
    dataAiHint: 'rich soil',
    vendor: 'GreenEarth Organics',
    guidelineId: '1' // Placeholder
  },
  {
    id: 'fert-6',
    name: 'Micronutrient Mix',
    description: 'Contains Iron, Zinc, and Manganese to correct deficiencies.',
    price: 800,
    image: 'https://placehold.co/600x400.png',
    dataAiHint: 'gardening tools',
    vendor: 'AgriGrow Inc.',
    guidelineId: '1' // Placeholder
  }
];

type Fertilizer = typeof initialFertilizers[0];
type DisplayFertilizer = Fertilizer & { translatedName: string, translatedDescription: string };

export function FertilizerOrderSystem() {
  const { addToCart } = useCart();
  const { language, translate, getUiText, isTranslating } = useLanguage();
  const [fertilizers, setFertilizers] = useState<Fertilizer[]>(initialFertilizers);
  const [selectedFertilizer, setSelectedFertilizer] = useState<Fertilizer | null>(null);
  const [translatedSelectedFertilizer, setTranslatedSelectedFertilizer] = useState<Fertilizer | null>(null);
  const [guideline, setGuideline] = useState<Guideline | null>(null);
  const [isLoadingGuideline, setIsLoadingGuideline] = useState(false);
  const { toast } = useToast();

  const currentUiText = getUiText();

  const translateGuideline = async (g: Guideline): Promise<Guideline> => {
      const [productName, category, guidelines, safety, applicationRate] = await Promise.all([
          translate(g.productName, `g_pname_${g.id}`),
          translate(g.category, `g_cat_${g.id}`),
          Promise.all(g.guidelines.map((line, i) => translate(line, `g_guide_${g.id}_${i}`))),
          Promise.all(g.safety.map((line, i) => translate(line, `g_safety_${g.id}_${i}`))),
          translate(g.applicationRate, `g_rate_${g.id}`)
      ]);
      return { ...g, productName, category: category as any, guidelines, safety, applicationRate };
  };

  useEffect(() => {
    const translateFertilizers = async () => {
      if (language === 'kn') {
        const translated = await Promise.all(
          initialFertilizers.map(async (f) => {
            const name = await translate(f.name, `fertilizer_name_${f.id}`);
            const description = await translate(f.description, `fertilizer_desc_${f.id}`);
            const vendor = await translate(f.vendor, `fertilizer_vendor_${f.id}`);
            return { ...f, name, description, vendor };
          })
        );
        setFertilizers(translated);
      } else {
        setFertilizers(initialFertilizers);
      }
    };
    translateFertilizers();
  }, [language, translate]);


  const handleProductClick = async (fertilizer: Fertilizer) => {
    setSelectedFertilizer(fertilizer);
    setGuideline(null);
    setTranslatedSelectedFertilizer(null);
    setIsLoadingGuideline(true);

    const response = await getUsageGuidelinesAction(fertilizer.guidelineId, 'id');
    
    if (response.success && response.data && response.data.length > 0) {
        let guidelineData = response.data[0];
        if (language === 'kn') {
            const [translatedFert, translatedGuideline] = await Promise.all([
                (async () => {
                    const name = await translate(fertilizer.name, `fertilizer_name_${fertilizer.id}`);
                    const description = await translate(fertilizer.description, `fertilizer_desc_${fertilizer.id}`);
                    const vendor = await translate(fertilizer.vendor, `fertilizer_vendor_${fertilizer.id}`);
                    return { ...fertilizer, name, description, vendor };
                })(),
                translateGuideline(guidelineData)
            ]);
            setTranslatedSelectedFertilizer(translatedFert);
            setGuideline(translatedGuideline);
        } else {
            setGuideline(guidelineData);
            setTranslatedSelectedFertilizer(fertilizer);
        }
    } else {
        console.error("Could not fetch guidelines");
    }
    setIsLoadingGuideline(false);
  }

  const formatCurrency = (amount: number) => {
    return `Rs ${new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount)}`;
  }
  
  const handleAddToCart = (product: Fertilizer) => {
    addToCart({
      id: product.id,
      name: product.name,
      price: product.price,
      image: product.image,
      quantity: 1,
    });
     toast({
      title: currentUiText.addedToCart,
      description: currentUiText.addedToCartDesc(product.name),
    });
  };
  
  const renderGuidelineList = (items: string[]) => (
    <ul className="list-disc pl-5 space-y-1 text-sm text-muted-foreground">
        {items.map((item, index) => <li key={index}>{item}</li>)}
    </ul>
  );

  const displayFertilizerInModal = translatedSelectedFertilizer || selectedFertilizer;

  return (
    <>
    <div>
        <Card>
            <CardHeader>
                <CardTitle>{currentUiText.marketplaceTitle}</CardTitle>
                <CardDescription>{currentUiText.marketplaceDescription}</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {(isTranslating && language === 'kn' && fertilizers[0]?.name === initialFertilizers[0]?.name) ? (
                    Array.from({length: 6}).map((_, i) => <Skeleton key={i} className="h-96 w-full" />)
                ) : (
                    fertilizers.map((fertilizer) => (
                        <Card key={fertilizer.id} className="flex flex-col">
                            <div className="cursor-pointer flex-grow" onClick={() => handleProductClick(fertilizer)}>
                              <CardHeader className="p-0">
                                  <div className="relative w-full h-48">
                                      <Image src={fertilizer.image} alt={fertilizer.name} fill className="object-cover rounded-t-lg" data-ai-hint={fertilizer.dataAiHint} />
                                  </div>
                                  <div className="p-4">
                                       <CardTitle className="text-lg">{fertilizer.name}</CardTitle>
                                       <Badge variant="secondary">{currentUiText.vendor}: {fertilizer.vendor}</Badge>
                                  </div>
                              </CardHeader>
                              <CardContent className="flex-grow p-4 pt-0">
                                  <p className="text-sm text-muted-foreground">{fertilizer.description}</p>
                              </CardContent>
                            </div>
                            <CardFooter className="p-4 pt-0 flex justify-between items-center mt-auto">
                                <p className="text-xl font-bold text-primary">{formatCurrency(fertilizer.price)}</p>
                                <Button onClick={() => handleAddToCart(fertilizer)}>
                                    <ShoppingCart className="mr-2 h-4 w-4"/>
                                    {currentUiText.addToCart}
                                </Button>
                            </CardFooter>
                        </Card>
                    ))
                )}
            </CardContent>
        </Card>
    </div>

    {/* Product Guideline Dialog */}
    <Dialog open={!!selectedFertilizer} onOpenChange={(isOpen) => !isOpen && setSelectedFertilizer(null)}>
        <DialogContent className="max-w-3xl">
          {displayFertilizerInModal && (
            <>
            <DialogHeader>
              <DialogTitle className="text-2xl">{displayFertilizerInModal.name}</DialogTitle>
              <DialogDescription>{displayFertilizerInModal.description}</DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-4">
                <div className="relative w-full h-64 rounded-lg overflow-hidden">
                    <Image src={displayFertilizerInModal.image} alt={displayFertilizerInModal.name} fill className="object-cover" data-ai-hint={displayFertilizerInModal.dataAiHint} />
                </div>
                <div className="space-y-4">
                    {isLoadingGuideline ? (
                        <div className="space-y-4">
                            <Skeleton className="h-8 w-1/2" />
                            <Skeleton className="h-4 w-full" />
                            <Skeleton className="h-4 w-3/4" />
                            <Skeleton className="h-8 w-1/2" />
                            <Skeleton className="h-4 w-full" />
                            <Skeleton className="h-4 w-3/4" />
                        </div>
                    ) : guideline ? (
                        <>
                            <div>
                                <h3 className="font-semibold text-lg mb-2">{currentUiText.usageGuidelines}</h3>
                                {renderGuidelineList(guideline.guidelines)}
                            </div>
                            <div>
                                <h3 className="font-semibold text-lg mb-2">{currentUiText.safetyPrecautions}</h3>
                                {renderGuidelineList(guideline.safety)}
                            </div>
                             <div>
                                <h3 className="font-semibold text-lg mb-2">{currentUiText.applicationRate}</h3>
                                <p className="text-sm text-muted-foreground">{guideline.applicationRate}</p>
                            </div>
                        </>
                    ) : (
                       <p className="text-muted-foreground">{currentUiText.noResults}</p>
                    )}
                </div>
            </div>
            </>
          )}
        </DialogContent>
    </Dialog>
    </>
  );
}

    