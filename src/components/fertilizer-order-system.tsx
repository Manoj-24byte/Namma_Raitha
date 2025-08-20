
'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { ShoppingCart, Plus, Minus, Languages, Loader2, Info, X } from 'lucide-react';
import { translateTextAction, getUsageGuidelinesAction } from '@/app/actions';
import { Badge } from './ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import type { Guideline } from '@/lib/guidelines-db';
import { Skeleton } from './ui/skeleton';

const initialFertilizers = [
  {
    name: 'Nitrogen-Rich Urea',
    description: 'Promotes leafy growth, ideal for vegetables and lawns. 46-0-0 NPK ratio.',
    price: 270,
    image: 'https://placehold.co/600x400.png',
    dataAiHint: 'fertilizer bag',
    vendor: 'CropMax Solutions',
    guidelineId: '1'
  },
  {
    name: 'Phosphorus Boost (DAP)',
    description: 'Essential for root development and flowering. Diammonium Phosphate.',
    price: 1350,
    image: 'https://placehold.co/600x400.png',
    dataAiHint: 'fertilizer pellets',
    vendor: 'AgriGrow Inc.',
    guidelineId: '4'
  },
  {
    name: 'Potassium Sulphate (SOP)',
    description: 'Improves overall plant health, fruit quality, and stress resistance.',
    price: 2500,
    image: 'https://placehold.co/600x400.png',
    dataAiHint: 'white powder',
    vendor: 'Harvest Yield Ltd.',
    guidelineId: '1' // Placeholder, assuming similar guidelines to Urea for now
  },
  {
    name: 'Balanced All-Purpose 10-10-10',
    description: 'A versatile fertilizer for gardens, flowers, and trees.',
    price: 1200,
    image: 'https://placehold.co/600x400.png',
    dataAiHint: 'garden fertilizer',
    vendor: 'SoilSavvy Co.',
    guidelineId: '1' // Placeholder
  },
  {
    name: 'Organic Compost Blend',
    description: 'Enriches soil with essential organic matter and micronutrients.',
    price: 950,
    image: 'https://placehold.co/600x400.png',
    dataAiHint: 'rich soil',
    vendor: 'GreenEarth Organics',
    guidelineId: '1' // Placeholder
  },
  {
    name: 'Micronutrient Mix',
    description: 'Contains Iron, Zinc, and Manganese to correct deficiencies.',
    price: 800,
    image: 'https://placehold.co/600x400.png',
    dataAiHint: 'gardening tools',
    vendor: 'AgriGrow Inc.',
    guidelineId: '1' // Placeholder
  }
];

type CartItem = {
  name: string;
  quantity: number;
  price: number;
};

type Fertilizer = typeof initialFertilizers[0];

const uiText = {
  en: {
    marketplaceTitle: 'Fertilizer Procurement from Vendors and Companies',
    marketplaceDescription: 'Browse our selection of high-quality fertilizers and place your order. Click on a product for more details.',
    addToCart: 'Add to Cart',
    orderTitle: 'Your Order',
    orderDescription: 'Review items and place your order.',
    emptyCart: 'Your cart is empty.',
    total: 'Total',
    placeOrder: 'Place Order',
    addedToCart: 'Added to Cart',
    addedToCartDesc: (name: string) => `${name} has been added to your cart.`,
    orderPlaced: 'Order Placed!',
    orderPlacedDesc: (count: number, total: string) => `Your order for ${count} item(s) has been successfully placed. Total: ${total}`,
    emptyCartError: 'Empty Cart',
    emptyCartErrorDesc: 'Please add items to your cart before placing an order.',
    vendor: 'Vendor',
    usageGuidelines: 'Usage Guidelines',
    safetyPrecautions: 'Safety Precautions',
    applicationRate: 'Application Rate',
  },
  kn: {
    marketplaceTitle: 'ಮಾರಾಟಗಾರರು ಮತ್ತು ಕಂಪನಿಗಳಿಂದ ಗೊಬ್ಬರ ಸಂಗ್ರಹಣೆ',
    marketplaceDescription: 'ನಮ್ಮ ಉತ್ತಮ-ಗುಣಮಟ್ಟದ ಗೊಬ್ಬರಗಳ ಆಯ್ಕೆಯನ್ನು ಬ್ರೌಸ್ ಮಾಡಿ ಮತ್ತು ನಿಮ್ಮ ಆರ್ಡರ್ ಮಾಡಿ. ಹೆಚ್ಚಿನ ವಿವರಗಳಿಗಾಗಿ ಉತ್ಪನ್ನದ ಮೇಲೆ ಕ್ಲಿಕ್ ಮಾಡಿ.',
    addToCart: 'ಕಾರ್ಟ್‌ಗೆ ಸೇರಿಸಿ',
    orderTitle: 'ನಿಮ್ಮ ಆರ್ಡರ್',
    orderDescription: 'ವಸ್ತುಗಳನ್ನು ಪರಿಶೀಲಿಸಿ ಮತ್ತು ನಿಮ್ಮ ಆರ್ಡರ್ ಮಾಡಿ.',
    emptyCart: 'ನಿಮ್ಮ ಕಾರ್ಟ್ ಖಾಲಿಯಾಗಿದೆ.',
    total: 'ಒಟ್ಟು',
    placeOrder: 'ಆರ್ಡರ್ ಮಾಡಿ',
    addedToCart: 'ಕಾರ್ಟ್‌ಗೆ ಸೇರಿಸಲಾಗಿದೆ',
    addedToCartDesc: (name: string) => `${name} ನಿಮ್ಮ ಕಾರ್ಟ್‌ಗೆ ಸೇರಿಸಲಾಗಿದೆ.`,
    orderPlaced: 'ಆರ್ಡರ್ ಆಗಿದೆ!',
    orderPlacedDesc: (count: number, total: string) => `ನಿಮ್ಮ ${count} ವಸ್ತು(ಗಳ) ಆರ್ಡರ್ ಯಶಸ್ವಿಯಾಗಿ ಮಾಡಲಾಗಿದೆ. ಒಟ್ಟು: ${total}`,
    emptyCartError: 'ಖಾಲಿ ಕಾರ್ಟ್',
    emptyCartErrorDesc: 'ಆರ್ಡರ್ ಮಾಡುವ ಮೊದಲು ದಯವಿಟ್ಟು ನಿಮ್ಮ ಕಾರ್ಟ್‌ಗೆ ವಸ್ತುಗಳನ್ನು ಸೇರಿಸಿ.',
    vendor: 'ಮಾರಾಟಗಾರ',
    usageGuidelines: 'ಬಳಕೆಯ ಮಾರ್ಗಸೂಚಿಗಳು',
    safetyPrecautions: 'ಸುರಕ್ಷತಾ ಮುನ್ನೆಚ್ಚರಿಕೆಗಳು',
    applicationRate: 'ಅಪ್ಲಿಕೇಶನ್ ದರ',
  }
};


export function FertilizerOrderSystem() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [language, setLanguage] = useState<'en' | 'kn'>('en');
  const [isTranslating, setIsTranslating] = useState(false);
  const [translatedFertilizers, setTranslatedFertilizers] = useState<Fertilizer[] | null>(null);
  const [selectedFertilizer, setSelectedFertilizer] = useState<Fertilizer | null>(null);
  const [guideline, setGuideline] = useState<Guideline | null>(null);
  const [isLoadingGuideline, setIsLoadingGuideline] = useState(false);

  const { toast } = useToast();

  const handleLanguageToggle = async () => {
    if (language === 'en') {
      if (!translatedFertilizers) {
        setIsTranslating(true);
        try {
          const translations = await Promise.all(
            initialFertilizers.map(async (f) => {
              const [nameRes, descRes, vendorRes] = await Promise.all([
                translateTextAction({ text: f.name, targetLanguage: 'kn' }),
                translateTextAction({ text: f.description, targetLanguage: 'kn' }),
                translateTextAction({ text: f.vendor, targetLanguage: 'kn' })
              ]);
              
              if (!nameRes.success) console.error(`Failed to translate name: ${f.name}`);
              if (!descRes.success) console.error(`Failed to translate description for: ${f.name}`);
              if (!vendorRes.success) console.error(`Failed to translate vendor for: ${f.name}`);

              return {
                ...f,
                name: nameRes.success ? nameRes.data!.translatedText : f.name,
                description: descRes.success ? descRes.data!.translatedText : f.description,
                vendor: vendorRes.success ? vendorRes.data!.translatedText : f.vendor,
              };
            })
          );
          setTranslatedFertilizers(translations);
        } catch (error) {
          console.error("Translation failed", error);
          toast({ variant: 'destructive', title: "Translation Error", description: "Could not translate all content."});
        } finally {
            setIsTranslating(false);
        }
      }
      setLanguage('kn');
    } else {
      setLanguage('en');
    }
  };

  const handleProductClick = async (fertilizer: Fertilizer) => {
    setSelectedFertilizer(fertilizer);
    setIsLoadingGuideline(true);
    setGuideline(null);

    const response = await getUsageGuidelinesAction(fertilizer.guidelineId, 'id');
    if (response.success && response.data && response.data.length > 0) {
        setGuideline(response.data[0]);
    } else {
        console.error("Could not fetch guidelines");
    }
    setIsLoadingGuideline(false);
  }

  const currentFertilizers = language === 'kn' && translatedFertilizers ? translatedFertilizers : initialFertilizers;
  const currentUiText = uiText[language];
  const formatCurrency = (amount: number) => {
    return `Rs ${new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount)}`;
  }

  const addToCart = (productName: string, price: number) => {
    setCart(prevCart => {
      const existingItem = prevCart.find(item => item.name === productName);
      if (existingItem) {
        return prevCart.map(item =>
          item.name === productName ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prevCart, { name: productName, quantity: 1, price }];
    });
     toast({
      title: currentUiText.addedToCart,
      description: currentUiText.addedToCartDesc(productName),
    });
  };
  
  const updateQuantity = (productName: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      setCart(prevCart => prevCart.filter(item => item.name !== productName));
    } else {
      setCart(prevCart =>
        prevCart.map(item =>
          item.name === productName ? { ...item, quantity: newQuantity } : item
        )
      );
    }
  };

  const getTotal = () => {
    const total = cart.reduce((total, item) => total + item.price * item.quantity, 0);
    return formatCurrency(total);
  };
  
  const handlePlaceOrder = () => {
    if (cart.length === 0) {
         toast({
            variant: "destructive",
            title: currentUiText.emptyCartError,
            description: currentUiText.emptyCartErrorDesc,
        });
        return;
    }
    const total = getTotal();
    toast({
        title: currentUiText.orderPlaced,
        description: currentUiText.orderPlacedDesc(cart.length, total),
    });
    setCart([]);
  }
  
  const renderGuidelineList = (items: string[]) => (
    <ul className="list-disc pl-5 space-y-1 text-sm text-muted-foreground">
        {items.map((item, index) => <li key={index}>{item}</li>)}
    </ul>
  );

  return (
    <>
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        <div className="lg:col-span-2">
            <Card>
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <div>
                            <CardTitle>{currentUiText.marketplaceTitle}</CardTitle>
                            <CardDescription>{currentUiText.marketplaceDescription}</CardDescription>
                        </div>
                        <Button variant="outline" size="icon" onClick={handleLanguageToggle} disabled={isTranslating} title={language === 'en' ? "Switch to Kannada" : "Switch to English"}>
                            {isTranslating ? <Loader2 className="animate-spin" /> : <Languages />}
                        </Button>
                    </div>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {currentFertilizers.map((fertilizer) => (
                        <Card key={fertilizer.name} className="flex flex-col cursor-pointer hover:shadow-lg transition-shadow" onClick={() => handleProductClick(fertilizer)}>
                            <CardHeader className="p-0">
                                <div className="relative w-full h-48">
                                    <Image src={fertilizer.image} alt={fertilizer.name} layout="fill" objectFit="cover" className="rounded-t-lg" data-ai-hint={fertilizer.dataAiHint} />
                                </div>
                                <div className="p-4">
                                     <CardTitle className="text-lg">{fertilizer.name}</CardTitle>
                                     <Badge variant="secondary">{currentUiText.vendor}: {fertilizer.vendor}</Badge>
                                </div>
                            </CardHeader>
                            <CardContent className="flex-grow p-4 pt-0">
                                <p className="text-sm text-muted-foreground">{fertilizer.description}</p>
                            </CardContent>
                            <CardFooter className="p-4 pt-0 flex justify-between items-center">
                                <p className="text-xl font-bold text-primary">{formatCurrency(fertilizer.price)}</p>
                                <Button onClick={(e) => { e.stopPropagation(); addToCart(fertilizer.name, fertilizer.price); }}>
                                    <ShoppingCart className="mr-2 h-4 w-4"/>
                                    {currentUiText.addToCart}
                                </Button>
                            </CardFooter>
                        </Card>
                    ))}
                </CardContent>
            </Card>
        </div>
        <div className="lg:col-span-1 sticky top-24">
            <Card>
                <CardHeader>
                    <CardTitle>{currentUiText.orderTitle}</CardTitle>
                    <CardDescription>{currentUiText.orderDescription}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    {cart.length === 0 ? (
                        <p className="text-muted-foreground text-center py-8">{currentUiText.emptyCart}</p>
                    ) : (
                        <div className="space-y-2">
                            {cart.map(item => (
                                <div key={item.name} className="flex justify-between items-center">
                                    <div>
                                        <p className="font-semibold">{item.name}</p>
                                        <p className="text-sm text-muted-foreground">{formatCurrency(item.price)}</p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Button variant="outline" size="icon" className="h-6 w-6" onClick={() => updateQuantity(item.name, item.quantity - 1)}><Minus className="h-3 w-3"/></Button>
                                        <span>{item.quantity}</span>
                                        <Button variant="outline" size="icon" className="h-6 w-6" onClick={() => updateQuantity(item.name, item.quantity + 1)}><Plus className="h-3 w-3"/></Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
                <CardFooter className="flex flex-col gap-4">
                    <div className="w-full flex justify-between font-bold text-lg">
                        <span>{currentUiText.total}</span>
                        <span>{getTotal()}</span>
                    </div>
                    <Button className="w-full" size="lg" style={{backgroundColor: 'var(--accent)', color: 'var(--accent-foreground)'}} onClick={handlePlaceOrder}>
                        {currentUiText.placeOrder}
                    </Button>
                </CardFooter>
            </Card>
        </div>
    </div>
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
                    <Image src={selectedFertilizer.image} alt={selectedFertilizer.name} layout="fill" objectFit="cover" data-ai-hint={selectedFertilizer.dataAiHint} />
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
 