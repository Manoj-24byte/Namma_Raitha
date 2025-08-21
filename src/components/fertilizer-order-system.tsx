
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

const uiText = {
  en: {
    marketplaceTitle: 'Fertilizer Procurement from Vendors and Companies',
    marketplaceDescription: 'Browse our selection of high-quality fertilizers and place your order. Click on a product for more details.',
    addToCart: 'Add to Cart',
    addedToCart: 'Added to Cart',
    addedToCartDesc: (name: string) => `${name} has been added to your cart.`,
    vendor: 'Vendor',
    usageGuidelines: 'Usage Guidelines',
    safetyPrecautions: 'Safety Precautions',
    applicationRate: 'Application Rate',
  },
  kn: {
    marketplaceTitle: 'ಮಾರಾಟಗಾರರು ಮತ್ತು ಕಂಪನಿಗಳಿಂದ ಗೊಬ್ಬರ ಸಂಗ್ರಹಣೆ',
    marketplaceDescription: 'ನಮ್ಮ ಉತ್ತಮ-ಗುಣಮಟ್ಟದ ಗೊಬ್ಬರಗಳ ಆಯ್ಕೆಯನ್ನು ಬ್ರೌಸ್ ಮಾಡಿ ಮತ್ತು ನಿಮ್ಮ ಆರ್ಡರ್ ಮಾಡಿ. ಹೆಚ್ಚಿನ ವಿವರಗಳಿಗಾಗಿ ಉತ್ಪನ್ನದ ಮೇಲೆ ಕ್ಲಿಕ್ ಮಾಡಿ.',
    addToCart: 'ಕಾರ್ಟ್‌ಗೆ ಸೇರಿಸಿ',
    addedToCart: 'ಕಾರ್ಟ್‌ಗೆ ಸೇರಿಸಲಾಗಿದೆ',
    addedToCartDesc: (name: string) => `${name} ನಿಮ್ಮ ಕಾರ್ಟ್‌ಗೆ ಸೇರಿಸಲಾಗಿದೆ.`,
    vendor: 'ಮಾರಾಟಗಾರ',
    usageGuidelines: 'ಬಳಕೆಯ ಮಾರ್ಗಸೂಚಿಗಳು',
    safetyPrecautions: 'ಸುರಕ್ಷತಾ ಮುನ್ನೆಚ್ಚರಿಕೆಗಳು',
    applicationRate: 'ಅಪ್ಲಿಕೇಶನ್ ದರ',
  }
};


export function FertilizerOrderSystem() {
  const { addToCart } = useCart();
  const { language, translate, getTranslation, isTranslating } = useLanguage();
  const [fertilizers, setFertilizers] = useState<Fertilizer[]>(initialFertilizers);
  const [selectedFertilizer, setSelectedFertilizer] = useState<Fertilizer | null>(null);
  const [guideline, setGuideline] = useState<Guideline | null>(null);
  const [isLoadingGuideline, setIsLoadingGuideline] = useState(false);
  const { toast } = useToast();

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
    setIsLoadingGuideline(true);
    setGuideline(null);

    const response = await getUsageGuidelinesAction(fertilizer.guidelineId, 'id');
    if (response.success && response.data && response.data.length > 0) {
        let guidelineData = response.data[0];
        if (language === 'kn') {
            const translatedProductName = await translate(guidelineData.productName, `guideline_name_${guidelineData.id}`);
            const translatedCategory = await translate(guidelineData.category, `guideline_cat_${guidelineData.id}`);
            const translatedGuidelines = await Promise.all(guidelineData.guidelines.map((g, i) => translate(g, `guideline_g_${guidelineData.id}_${i}`)));
            const translatedSafety = await Promise.all(guidelineData.safety.map((s, i) => translate(s, `guideline_s_${guidelineData.id}_${i}`)));
            const translatedRate = await translate(guidelineData.applicationRate, `guideline_rate_${guidelineData.id}`);
            guidelineData = {
                ...guidelineData,
                productName: translatedProductName,
                category: translatedCategory,
                guidelines: translatedGuidelines,
                safety: translatedSafety,
                applicationRate: translatedRate,
            };
        }
        setGuideline(guidelineData);
    } else {
        console.error("Could not fetch guidelines");
    }
    setIsLoadingGuideline(false);
  }

  const currentUiText = uiText[language];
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

  return (
    <>
    <div>
        <Card>
            <CardHeader>
                <CardTitle>{getTranslation('marketplaceTitle', currentUiText.marketplaceTitle)}</CardTitle>
                <CardDescription>{getTranslation('marketplaceDescription', currentUiText.marketplaceDescription)}</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {(isTranslating && language === 'kn') ? (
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
          {selectedFertilizer && (
            <>
            <DialogHeader>
              <DialogTitle className="text-2xl">{selectedFertilizer.name}</DialogTitle>
              <DialogDescription>{selectedFertilizer.description}</DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-4">
                <div className="relative w-full h-64 rounded-lg overflow-hidden">
                    <Image src={selectedFertilizer.image} alt={selectedFertilizer.name} fill className="object-cover" data-ai-hint={selectedFertilizer.dataAiHint} />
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
                       <p className="text-muted-foreground">No guidelines available for this product.</p>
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
