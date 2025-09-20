

'use client';

import { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { ShoppingCart, Loader2 } from 'lucide-react';
import { getUsageGuidelinesAction, translateTextAction } from '@/app/actions';
import { Badge } from './ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import type { Guideline } from '@/lib/guidelines-db';
import { Skeleton } from './ui/skeleton';
import { useCart } from './cart-sheet';
import { useLanguage } from '@/context/language-context';

const allProducts = [
  // Fertilizers
  {
    id: 'fert-1',
    name: 'Nitrogen-Rich Urea',
    description: 'Promotes leafy growth, ideal for vegetables and lawns. 46-0-0 NPK ratio.',
    price: 270,
    image: 'https://picsum.photos/seed/urea/600/400',
    dataAiHint: 'fertilizer bag',
    vendor: 'CropMax Solutions',
    guidelineId: '1',
    category: 'Fertilizer',
  },
  {
    id: 'fert-2',
    name: 'Phosphorus Boost (DAP)',
    description: 'Essential for root development and flowering. Diammonium Phosphate.',
    price: 1350,
    image: 'https://picsum.photos/seed/dap/600/400',
    dataAiHint: 'phosphate fertilizer',
    vendor: 'AgriGrow Inc.',
    guidelineId: '4',
    category: 'Fertilizer',
  },
  {
    id: 'fert-3',
    name: 'Potassium Sulphate (SOP)',
    description: 'Improves overall plant health, fruit quality, and stress resistance.',
    price: 2500,
    image: 'https://picsum.photos/seed/potassium/600/400',
    dataAiHint: 'potassium fertilizer',
    vendor: 'Harvest Yield Ltd.',
    guidelineId: '1',
    category: 'Fertilizer',
  },
  {
    id: 'fert-4',
    name: 'Balanced All-Purpose 10-10-10',
    description: 'A versatile fertilizer for gardens, flowers, and trees.',
    price: 1200,
    image: 'https://picsum.photos/seed/balanced/600/400',
    dataAiHint: 'fertilizer granules',
    vendor: 'SoilSavvy Co.',
    guidelineId: '1',
    category: 'Fertilizer',
  },
  {
    id: 'fert-5',
    name: 'Organic Compost Blend',
    description: 'Enriches soil with essential organic matter and micronutrients.',
    price: 950,
    image: 'https://picsum.photos/seed/compost/600/400',
    dataAiHint: 'organic compost',
    vendor: 'GreenEarth Organics',
    guidelineId: '1',
    category: 'Fertilizer',
  },
  {
    id: 'fert-7',
    name: 'Calcium Nitrate Fertilizer',
    description: 'Provides soluble calcium and nitrogen. Prevents blossom end rot.',
    price: 900,
    image: 'https://picsum.photos/seed/calcium/600/400',
    dataAiHint: 'calcium nitrate fertilizer',
    vendor: 'AgriGrow Inc.',
    guidelineId: '1',
    category: 'Fertilizer',
  },
  {
    id: 'fert-8',
    name: 'Magnesium Sulphate',
    description: 'Corrects magnesium deficiency, improves photosynthesis.',
    price: 600,
    image: 'https://picsum.photos/seed/magnesium/600/400',
    dataAiHint: 'magnesium sulphate',
    vendor: 'SoilSavvy Co.',
    guidelineId: '1',
    category: 'Fertilizer',
  },
  // Pesticides
  {
    id: 'pest-1',
    name: 'Neem Oil Insecticide',
    description: 'Organic and effective against common pests like aphids and mites.',
    price: 750,
    image: 'https://picsum.photos/seed/neem/600/400',
    dataAiHint: 'neem oil bottle',
    vendor: 'GreenEarth Organics',
    guidelineId: '2',
    category: 'Pesticide',
  },
  {
    id: 'pest-2',
    name: 'Chlorpyrifos 20% EC',
    description: 'Broad-spectrum insecticide for various crops.',
    price: 1100,
    image: 'https://picsum.photos/seed/pesticide/600/400',
    dataAiHint: 'pesticide bottle',
    vendor: 'CropMax Solutions',
    guidelineId: '5',
    category: 'Pesticide',
  },
  {
    id: 'pest-3',
    name: 'Spinosad Insecticide',
    description: 'Organic insecticide derived from fermentation, effective on caterpillars.',
    price: 1800,
    image: 'https://picsum.photos/seed/spinosad/600/400',
    dataAiHint: 'organic insecticide',
    vendor: 'GreenEarth Organics',
    guidelineId: '2',
    category: 'Pesticide',
  },
  {
    id: 'pest-4',
    name: 'Mancozeb Fungicide',
    description: 'A broad-spectrum fungicide for controlling various fungal diseases.',
    price: 850,
    image: 'https://picsum.photos/seed/fungicide/600/400',
    dataAiHint: 'fungicide powder',
    vendor: 'CropMax Solutions',
    guidelineId: '5',
    category: 'Pesticide',
  },
  // Seeds (will not be displayed with this new structure for now)
  {
    id: 'seed-1',
    name: 'Hybrid Maize Seeds',
    description: 'High-yield hybrid maize seeds, resistant to common diseases.',
    price: 550,
    image: 'https://picsum.photos/seed/maize/600/400',
    dataAiHint: 'maize seeds',
    vendor: 'Harvest Yield Ltd.',
    guidelineId: '3',
    category: 'Seed',
  },
  // Tools
  {
    id: 'tool-1',
    name: 'Gardening Hand Trowel',
    description: 'Durable and ergonomic hand trowel for planting and weeding.',
    price: 450,
    image: 'https://picsum.photos/seed/trowel/600/400',
    dataAiHint: 'gardening trowel',
    vendor: 'FarmEasy Tools',
    guidelineId: '6', // Assuming a new guideline for tools
    category: 'Tool',
  },
  {
    id: 'tool-2',
    name: 'Heavy Duty Garden Hoe',
    description: 'For tilling soil and removing weeds with ease. Long wooden handle.',
    price: 900,
    image: 'https://picsum.photos/seed/hoe/600/400',
    dataAiHint: 'garden hoe',
    vendor: 'FarmEasy Tools',
    guidelineId: '6',
    category: 'Tool',
  },
  {
    id: 'tool-3',
    name: 'Manual Hand Sprayer',
    description: '2-liter capacity sprayer for pesticides and fertilizers.',
    price: 700,
    image: 'https://picsum.photos/seed/sprayer/600/400',
    dataAiHint: 'garden sprayer',
    vendor: 'CropMax Solutions',
    guidelineId: '6',
    category: 'Tool',
  }
];

type Product = typeof allProducts[0];
type ProductCategory = 'Fertilizer' | 'Pesticide' | 'Tool';

interface ProductMarketplaceProps {
    category: ProductCategory;
}

const categoryTitles = {
    Fertilizer: {
        title: 'Fertilizer Marketplace',
        description: 'Browse our selection of high-quality fertilizers and place your order.'
    },
    Pesticide: {
        title: 'Pesticide Marketplace',
        description: 'Find effective solutions to protect your crops from pests and diseases.'
    },
    Tool: {
        title: 'Farming Tools',
        description: 'Get the right tools for the job. High-quality and durable equipment.'
    }
}


export function ProductMarketplace({ category }: ProductMarketplaceProps) {
  const { addToCart, setOpen: setCartOpen } = useCart();
  const { language, getUiText, isTranslating } = useLanguage();
  
  const [initialProducts, setInitialProducts] = useState(() => allProducts.filter(p => p.category === category));
  const [products, setProducts] = useState<Product[]>(initialProducts);

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [guideline, setGuideline] = useState<Guideline | null>(null);
  const [isLoadingGuideline, setIsLoadingGuideline] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { toast } = useToast();

  const currentUiText = getUiText();
  
  const translateText = async (text: string, lang: string): Promise<string> => {
      if (lang === 'en' || !text) return text;
      const res = await translateTextAction({ text, targetLanguage: lang });
      return res.success ? res.data.translatedText : text;
  }

  const translateProduct = useCallback(async (p: Product, lang: string): Promise<Product> => {
      if (lang === 'en' || !p) return { ...p };
      const [name, description, vendor] = await Promise.all([
          translateText(p.name, lang),
          translateText(p.description, lang),
          translateText(p.vendor, lang),
      ]);
      return { ...p, name, description, vendor };
  }, []);

  const translateGuideline = useCallback(async (g: Guideline | null, lang: string): Promise<Guideline | null> => {
      if (lang === 'en' || !g) return g;
      const [productName, category, guidelines, safety, applicationRate] = await Promise.all([
          translateText(g.productName, lang),
          translateText(g.category, lang),
          Promise.all(g.guidelines.map(line => translateText(line, lang))),
          Promise.all(g.safety.map(line => translateText(line, lang))),
          translateText(g.applicationRate, lang)
      ]);
      return { ...g, productName, category: category as any, guidelines, safety, applicationRate };
  }, []);


  useEffect(() => {
    const translateAllProducts = async () => {
      const translated = await Promise.all(initialProducts.map(p => translateProduct(p, language)));
      setProducts(translated);
    };

    translateAllProducts();
  }, [language, translateProduct, initialProducts]);

  const handleProductClick = async (clickedProduct: Product) => {
    setIsDialogOpen(true);
    setIsLoadingGuideline(true);
    setGuideline(null);
    setSelectedProduct(null);

    try {
        const originalProduct = allProducts.find(f => f.id === clickedProduct.id) ?? clickedProduct;

        const translatedProductForDialog = await translateProduct(originalProduct, language);
        setSelectedProduct(translatedProductForDialog);

        const response = await getUsageGuidelinesAction(originalProduct.guidelineId, 'id');
        if (response.success && response.data && response.data.length > 0) {
            const guidelineData = response.data[0];
            const translatedGuideline = await translateGuideline(guidelineData, language);
            setGuideline(translatedGuideline);
        } else {
            console.error("Could not fetch guidelines:", response.error);
            setGuideline(null); // Explicitly set to null on failure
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
  
  const handleAddToCart = (product: Product) => {
    const originalProduct = allProducts.find(f => f.id === product.id) || product;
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

  const showSkeletons = isTranslating;
  
  const titles = categoryTitles[category];

  return (
    <>
    <div>
        <Card>
            <CardHeader>
                <CardTitle>{isTranslating ? <Skeleton className="h-8 w-1/2" /> : titles.title}</CardTitle>
                <CardDescription>{isTranslating ? <Skeleton className="h-4 w-3/4" /> : titles.description}</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {showSkeletons ? (
                    Array.from({length: 6}).map((_, i) => <Skeleton key={i} className="h-96 w-full" />)
                ) : (
                    products.map((product) => (
                        <Card key={product.id} className="flex flex-col">
                            <div className="cursor-pointer flex-grow" onClick={() => handleProductClick(product)}>
                              <CardHeader className="p-0">
                                  <div className="relative w-full h-48">
                                      <Image src={product.image} alt={product.name} fill className="object-cover rounded-t-lg" data-ai-hint={product.dataAiHint} />
                                  </div>
                                  <div className="p-4">
                                       <CardTitle className="text-lg">{product.name}</CardTitle>
                                       <Badge variant="secondary">{currentUiText.vendor}: {product.vendor}</Badge>
                                  </div>
                              </CardHeader>
                              <CardContent className="flex-grow p-4 pt-0">
                                  <p className="text-sm text-muted-foreground">{product.description}</p>
                              </CardContent>
                            </div>
                            <CardFooter className="p-4 pt-0 flex justify-between items-center mt-auto">
                                <p className="text-xl font-bold text-primary">{formatCurrency(product.price)}</p>
                                <Button onClick={() => handleAddToCart(product)}>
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
              {selectedProduct ? (
                <>
                    <DialogTitle>{selectedProduct.name}</DialogTitle>
                    <DialogDescription>{selectedProduct.description}</DialogDescription>
                </>
              ) : (
                <>
                    <DialogTitle><Skeleton className="h-8 w-3/4" /></DialogTitle>
                    <DialogDescription asChild>
                        <div className="space-y-2 pt-1"><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-5/6" /></div>
                    </DialogDescription>
                </>
              )}
            </DialogHeader>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-4">
                <div className="relative w-full h-64 rounded-lg overflow-hidden bg-muted">
                    {selectedProduct ? (
                        <Image src={selectedProduct.image} alt={selectedProduct.name} fill className="object-cover" data-ai-hint={selectedProduct.dataAiHint} />
                    ) : (
                        <Skeleton className="h-full w-full" />
                    )}
                </div>
                <div className="space-y-4">
                    {(isLoadingGuideline) ? (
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
                        <div className="text-sm text-muted-foreground">No usage guidelines available for this product.</div>
                    )}
                </div>
            </div>
        </DialogContent>
    </Dialog>
    </>
  );
}
