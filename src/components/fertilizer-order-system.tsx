
'use client';

import { useState, useEffect, useCallback } from 'react';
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
    dataAiHint: 'phosphate fertilizer',
    vendor: 'AgriGrow Inc.',
    guidelineId: '4'
  },
  {
    id: 'fert-3',
    name: 'Potassium Sulphate (SOP)',
    description: 'Improves overall plant health, fruit quality, and stress resistance.',
    price: 2500,
    image: 'https://placehold.co/600x400.png',
    dataAiHint: 'potassium fertilizer',
    vendor: 'Harvest Yield Ltd.',
    guidelineId: '1'
  },
  {
    id: 'fert-4',
    name: 'Balanced All-Purpose 10-10-10',
    description: 'A versatile fertilizer for gardens, flowers, and trees.',
    price: 1200,
    image: 'https://placehold.co/600x400.png',
    dataAiHint: 'fertilizer granules',
    vendor: 'SoilSavvy Co.',
    guidelineId: '1'
  },
  {
    id: 'fert-5',
    name: 'Organic Compost Blend',
    description: 'Enriches soil with essential organic matter and micronutrients.',
    price: 950,
    image: 'https://placehold.co/600x400.png',
    dataAiHint: 'organic compost',
    vendor: 'GreenEarth Organics',
    guidelineId: '1'
  },
  {
    id: 'fert-6',
    name: 'Micronutrient Mix',
    description: 'Contains Iron, Zinc, and Manganese to correct deficiencies.',
    price: 800,
    image: 'https://placehold.co/600x400.png',
    dataAiHint: 'micronutrient fertilizer',
    vendor: 'AgriGrow Inc.',
    guidelineId: '1'
  },
  {
    id: 'pest-1',
    name: 'Neem Oil Insecticide',
    description: 'Organic and effective against common pests like aphids and mites.',
    price: 750,
    image: 'https://placehold.co/600x400.png',
    dataAiHint: 'neem oil bottle',
    vendor: 'GreenEarth Organics',
    guidelineId: '2'
  },
  {
    id: 'seed-1',
    name: 'Hybrid Maize Seeds',
    description: 'High-yield hybrid maize seeds, resistant to common diseases.',
    price: 550,
    image: 'https://placehold.co/600x400.png',
    dataAiHint: 'maize seeds',
    vendor: 'Harvest Yield Ltd.',
    guidelineId: '3'
  },
  {
    id: 'pest-2',
    name: 'Chlorpyrifos 20% EC',
    description: 'Broad-spectrum insecticide for various crops.',
    price: 1100,
    image: 'https://placehold.co/600x400.png',
    dataAiHint: 'pesticide bottle',
    vendor: 'CropMax Solutions',
    guidelineId: '5'
  },
  {
    id: 'seed-2',
    name: 'Hybrid Tomato Seeds',
    description: 'Produces large, juicy tomatoes. High resistance to wilt and mosaic virus.',
    price: 650,
    image: 'https://placehold.co/600x400.png',
    dataAiHint: 'tomato seeds packet',
    vendor: 'Harvest Yield Ltd.',
    guidelineId: '3'
  },
  {
    id: 'pest-3',
    name: 'Spinosad Insecticide',
    description: 'Organic insecticide derived from fermentation, effective on caterpillars.',
    price: 1800,
    image: 'https://placehold.co/600x400.png',
    dataAiHint: 'organic insecticide',
    vendor: 'GreenEarth Organics',
    guidelineId: '2'
  },
  {
    id: 'fert-7',
    name: 'Calcium Nitrate Fertilizer',
    description: 'Provides soluble calcium and nitrogen. Prevents blossom end rot.',
    price: 900,
    image: 'https://placehold.co/600x400.png',
    dataAiHint: 'calcium nitrate fertilizer',
    vendor: 'AgriGrow Inc.',
    guidelineId: '1'
  },
  {
    id: 'pest-4',
    name: 'Mancozeb Fungicide',
    description: 'A broad-spectrum fungicide for controlling various fungal diseases.',
    price: 850,
    image: 'https://placehold.co/600x400.png',
    dataAiHint: 'fungicide powder',
    vendor: 'CropMax Solutions',
    guidelineId: '5'
  },
  {
    id: 'seed-3',
    name: 'Hybrid Chilli Seeds',
    description: 'High-yield and spicy variety, suitable for various climates.',
    price: 450,
    image: 'https://placehold.co/600x400.png',
    dataAiHint: 'chilli seeds packet',
    vendor: 'SoilSavvy Co.',
    guidelineId: '3'
  },
  {
    id: 'fert-8',
    name: 'Magnesium Sulphate',
    description: 'Corrects magnesium deficiency, improves photosynthesis.',
    price: 600,
    image: 'https://placehold.co/600x400.png',
    dataAiHint: 'magnesium sulphate',
    vendor: 'SoilSavvy Co.',
    guidelineId: '1'
  }
];

type Fertilizer = typeof initialFertilizers[0];

export function FertilizerOrderSystem() {
  const { addToCart, setOpen: setCartOpen } = useCart();
  const { language, translate, getUiText, isTranslating } = useLanguage();
  const [fertilizers, setFertilizers] = useState<Fertilizer[]>(initialFertilizers);
  const [selectedFertilizer, setSelectedFertilizer] = useState<Fertilizer | null>(null);
  const [guideline, setGuideline] = useState<Guideline | null>(null);
  const [isLoadingGuideline, setIsLoadingGuideline] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { toast } = useToast();

  const currentUiText = getUiText();
  
  const translateFertilizer = useCallback(async (f: Fertilizer): Promise<Fertilizer> => {
      if (language === 'en' || !f) return { ...f };
      const [name, description, vendor] = await Promise.all([
          translate(f.name, `fertilizer_name_${f.id}`),
          translate(f.description, `fertilizer_desc_${f.id}`),
          translate(f.vendor, `fertilizer_vendor_${f.id}`)
      ]);
      return { ...f, name, description, vendor };
  }, [language, translate]);

  const translateGuideline = useCallback(async (g: Guideline | null): Promise<Guideline | null> => {
      if (language === 'en' || !g) return g;
      const [productName, category, guidelines, safety, applicationRate] = await Promise.all([
          translate(g.productName, `g_pname_${g.id}`),
          translate(g.category, `g_cat_${g.id}`),
          Promise.all(g.guidelines.map((line, i) => translate(line, `g_guide_${g.id}_${i}`))),
          Promise.all(g.safety.map((line, i) => translate(line, `g_safety_${g.id}_${i}`))),
          translate(g.applicationRate, `g_rate_${g.id}`)
      ]);
      return { ...g, productName, category: category as any, guidelines, safety, applicationRate };
  }, [language, translate]);


  useEffect(() => {
    const translateAllFertilizers = async () => {
      const translated = await Promise.all(initialFertilizers.map(translateFertilizer));
      setFertilizers(translated);
    };

    if (language !== 'en') {
      translateAllFertilizers();
    } else {
      setFertilizers(initialFertilizers);
    }
  }, [language, translateFertilizer]);

  const handleProductClick = async (clickedFertilizer: Fertilizer) => {
    setIsDialogOpen(true);
    setIsLoadingGuideline(true);
    setGuideline(null);
    setSelectedFertilizer(null);

    try {
        const originalFertilizer = initialFertilizers.find(f => f.id === clickedFertilizer.id) ?? clickedFertilizer;

        const translatedFertilizerForDialog = await translateFertilizer(originalFertilizer);
        setSelectedFertilizer(translatedFertilizerForDialog);

        const response = await getUsageGuidelinesAction(originalFertilizer.guidelineId, 'id');
        if (response.success && response.data && response.data.length > 0) {
            const guidelineData = response.data[0];
            const translatedGuideline = await translateGuideline(guidelineData);
            setGuideline(translatedGuideline);
        } else {
            console.error("Could not fetch guidelines:", response.error);
            toast({
                variant: 'destructive',
                title: "Error",
                description: "Could not load guidelines for this product.",
            });
        }
    } catch (error) {
        console.error("Failed to fetch or translate guidelines:", error);
         toast({
            variant: 'destructive',
            title: "Error",
            description: "An unexpected error occurred while loading guidelines.",
        });
    } finally {
        setIsLoadingGuideline(false);
    }
  }

  const formatCurrency = (amount: number) => {
    return `Rs ${new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount)}`;
  }
  
  const handleAddToCart = (product: Fertilizer) => {
    const originalProduct = initialFertilizers.find(f => f.id === product.id) || product;
    addToCart({
      id: originalProduct.id,
      name: originalProduct.name,
      price: originalProduct.price,
      image: originalProduct.image,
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

  const showSkeletons = isTranslating && fertilizers.length > 0 && fertilizers[0].name === initialFertilizers[0].name;

  return (
    <>
    <div>
        <Card>
            <CardHeader>
                <CardTitle>{currentUiText.marketplaceTitle}</CardTitle>
                <CardDescription>{currentUiText.marketplaceDescription}</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {showSkeletons ? (
                    Array.from({length: 9}).map((_, i) => <Skeleton key={i} className="h-96 w-full" />)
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
    <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-3xl">
             <DialogHeader>
              {selectedFertilizer ? (
                <>
                    <DialogTitle>{selectedFertilizer.name}</DialogTitle>
                    <DialogDescription>{selectedFertilizer.description}</DialogDescription>
                </>
              ) : (
                <>
                    <DialogTitle><Skeleton className="h-8 w-3/4" /></DialogTitle>
                    <DialogDescription>
                        <div className="space-y-2 pt-1"><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-5/6" /></div>
                    </DialogDescription>
                </>
              )}
            </DialogHeader>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-4">
                <div className="relative w-full h-64 rounded-lg overflow-hidden bg-muted">
                    {selectedFertilizer ? (
                        <Image src={selectedFertilizer.image} alt={selectedFertilizer.name} fill className="object-cover" data-ai-hint={selectedFertilizer.dataAiHint} />
                    ) : (
                        <Skeleton className="h-full w-full" />
                    )}
                </div>
                <div className="space-y-4">
                    {(isLoadingGuideline || !guideline) ? (
                        <div className="space-y-4">
                            <h3 className="font-semibold text-lg mb-2"><Skeleton className="h-6 w-1/2" /></h3>
                            <div className="space-y-2">
                                <Skeleton className="h-4 w-full" />
                                <Skeleton className="h-4 w-3/4" />
                                <Skeleton className="h-4 w-full" />
                            </div>
                            <h3 className="font-semibold text-lg mb-2 mt-4"><Skeleton className="h-6 w-1/2" /></h3>
                             <div className="space-y-2">
                                <Skeleton className="h-4 w-full" />
                                <Skeleton className="h-4 w-3/4" />
                            </div>
                        </div>
                    ) : (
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
                    )}
                </div>
            </div>
        </DialogContent>
    </Dialog>
    </>
  );
}
