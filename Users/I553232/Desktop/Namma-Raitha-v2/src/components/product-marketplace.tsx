

'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import Image from 'next/image';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { ShoppingCart, Star } from 'lucide-react';
import { getUsageGuidelinesAction, translateTextAction, getProductsByCategoryAction } from '@/app/actions';
import { Badge } from './ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import type { Guideline } from '@/lib/guidelines-db';
import { Skeleton } from './ui/skeleton';
import { useCart } from './cart-sheet';
import { useLanguage } from '@/context/language-context';
import type { VendorProduct } from '@/lib/vendor-inventory-db';
import { findUserById, type User } from '@/lib/users-db';
import { ScrollArea } from './ui/scroll-area';
import { Separator } from './ui/separator';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';


type ProductCategory = 'Fertilizers' | 'Pesticides' | 'Tools' | 'Seeds';

interface ProductMarketplaceProps {
    category: ProductCategory;
}

interface EnrichedVendorProduct extends VendorProduct {
    seller?: User;
}

type EnrichedRating = NonNullable<VendorProduct['ratings']>[0] & { reviewerName?: string, reviewerAvatar?: string };


const renderStars = (rating: number) => {
    const fullStars = Math.floor(rating);
    const halfStar = rating % 1 >= 0.5; // Use 0.5 as the threshold for a half star
    const emptyStars = 5 - fullStars - (halfStar ? 1 : 0);
    
    return (
        <div className="flex items-center">
            {[...Array(fullStars)].map((_, i) => <Star key={`full-${i}`} className="h-4 w-4 fill-yellow-400 text-yellow-400" />)}
            {/* Simple half star not implemented to avoid complexity, showing full star instead */}
            {halfStar && <Star key="half" className="h-4 w-4 fill-yellow-400 text-yellow-400" />}
            {[...Array(emptyStars)].map((_, i) => <Star key={`empty-${i}`} className="h-4 w-4 text-gray-300" />)}
        </div>
    );
};


export function ProductMarketplace({ category }: ProductMarketplaceProps) {
  const { addToCart, setRefetchProducts } = useCart();
  const { language, getUiText, isTranslating } = useLanguage();
  
  const [products, setProducts] = useState<EnrichedVendorProduct[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [selectedProduct, setSelectedProduct] = useState<EnrichedVendorProduct | null>(null);
  const [guideline, setGuideline] = useState<Guideline | null>(null);
  const [isLoadingGuideline, setIsLoadingGuideline] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { toast } = useToast();
  
  const [enrichedRatings, setEnrichedRatings] = useState<EnrichedRating[]>([]);
  const [isRatingsLoading, setIsRatingsLoading] = useState(false);


  const currentUiText = getUiText();
  
  const fetchProductsAndSellers = useCallback(async () => {
    setIsLoading(true);
    const productRes = await getProductsByCategoryAction(category);
    if (productRes.success && productRes.data) {
        const sellersCache = new Map<string, User>();
        const enrichedProducts = await Promise.all(
            productRes.data.map(async (product) => {
                let seller = sellersCache.get(product.sellerId);
                if (!seller) {
                    // Try fetching from 'sellers' collection first, then 'users' as a fallback
                    const sellerDoc = await findUserById(product.sellerId, 'sellers') || await findUserById(product.sellerId, 'users');
                    if (sellerDoc) {
                        sellersCache.set(product.sellerId, sellerDoc);
                        seller = sellerDoc;
                    }
                }
                return { ...product, seller };
            })
        );
        setProducts(enrichedProducts);
    } else {
        toast({ variant: 'destructive', title: 'Error', description: 'Failed to load products.' });
    }
    setIsLoading(false);
  }, [category, toast]);

  useEffect(() => {
    fetchProductsAndSellers();
    setRefetchProducts(() => fetchProductsAndSellers);

    // Cleanup on unmount
    return () => setRefetchProducts(() => {});
  }, [fetchProductsAndSellers, setRefetchProducts]);


  const handleProductClick = async (clickedProduct: EnrichedVendorProduct) => {
    setIsDialogOpen(true);
    setSelectedProduct(clickedProduct);
    
    // Reset states
    setGuideline(null);
    setEnrichedRatings([]);
    setIsLoadingGuideline(true);
    setIsRatingsLoading(true);

    // Fetch Guidelines
    getUsageGuidelinesAction(clickedProduct.productName, 'All').then(response => {
        if (response.success && response.data && response.data.length > 0) {
            setGuideline(response.data[0]);
        } else {
            setGuideline(null);
        }
    }).catch(error => {
        console.error("Failed to fetch guidelines:", error);
    }).finally(() => {
        setIsLoadingGuideline(false);
    });

    // Fetch Reviewer Names
    if (clickedProduct.ratings && clickedProduct.ratings.length > 0) {
        Promise.all(clickedProduct.ratings.map(async (rating) => {
            try {
                const userDoc = await findUserById(rating.userId, 'users') || await findUserById(rating.userId, 'sellers');
                const reviewerName = userDoc?.name || userDoc?.businessName || 'Anonymous';
                const reviewerAvatar = userDoc?.avatarUrl;
                return { ...rating, reviewerName, reviewerAvatar };
            } catch {
                return { ...rating, reviewerName: 'Anonymous', reviewerAvatar: '' };
            }
        })).then(newEnrichedRatings => {
            setEnrichedRatings(newEnrichedRatings);
        }).finally(() => {
            setIsRatingsLoading(false);
        });
    } else {
        setIsRatingsLoading(false);
    }
  }

  const formatCurrency = (amount: number) => {
    return `Rs ${new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount)}`;
  }
  
  const handleAddToCart = (product: EnrichedVendorProduct) => {
    if (!product.seller) {
        toast({
          variant: 'destructive',
          title: "Error",
          description: "Cannot add product without seller information.",
        });
        return;
    }
    addToCart({
      id: product.productId,
      name: product.productName,
      price: product.cost,
      image: product.photoUrls[0],
      sellerId: product.sellerId,
      sellerName: product.seller.businessName || product.seller.name || 'Unknown Seller'
    });
     toast({
      title: currentUiText.addedToCart,
      description: currentUiText.addedToCartDesc(product.productName),
    });
  };
  
  const renderGuidelineList = (items: string[]) => (
    <ul className="list-disc pl-5 space-y-1 text-sm text-muted-foreground">
        {items.map((item, index) => <li key={index}>{item}</li>)}
    </ul>
  );

  const T = getUiText().productMarketplace;
  const titles = useMemo(() => ({
    Fertilizers: {
        title: T.titles.Fertilizer,
        description: T.descriptions.Fertilizer
    },
    Pesticides: {
        title: T.titles.Pesticide,
        description: T.descriptions.Pesticide
    },
    Tools: {
        title: T.titles.Tool,
        description: T.descriptions.Tool
    },
    Seeds: {
        title: "Seeds",
        description: "Browse our selection of high-quality seeds."
    }
  }[category]), [T, category]);

  return (
    <>
    <div>
        <Card>
            <CardHeader>
                <CardTitle>{isLoading ? <Skeleton className="h-8 w-1/2" /> : titles.title}</CardTitle>
                <CardDescription>{isLoading ? <Skeleton className="h-4 w-3/4" /> : titles.description}</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {isLoading ? (
                    Array.from({length: 6}).map((_, i) => <Skeleton key={i} className="h-96 w-full" />)
                ) : products.length > 0 ? (
                    products.map((product) => {
                        const totalRating = product.ratings?.reduce((acc, r) => acc + r.rating, 0) || 0;
                        const averageRating = product.ratings?.length ? totalRating / product.ratings.length : 0;

                        return (
                            <Card key={product.productId} className="flex flex-col">
                                <div className="cursor-pointer flex-grow" onClick={() => handleProductClick(product)}>
                                <CardHeader className="p-0">
                                    <div className="relative w-full h-48">
                                        <Image src={product.photoUrls[0]} alt={product.productName} fill className="object-cover rounded-t-lg" />
                                    </div>
                                    <div className="p-4">
                                        <CardTitle className="text-lg">{product.productName}</CardTitle>
                                        <Badge variant="secondary">{product.manufacturer}</Badge>
                                    </div>
                                </CardHeader>
                                <CardContent className="flex-grow p-4 pt-0">
                                    {averageRating > 0 && (
                                        <div className="flex items-center gap-2 mb-2">
                                            {renderStars(averageRating)}
                                            <span className="text-xs text-muted-foreground">({product.ratings.length} ratings)</span>
                                        </div>
                                    )}
                                    <p className="text-sm text-muted-foreground line-clamp-3">{product.description}</p>
                                </CardContent>
                                </div>
                                <CardFooter className="p-4 pt-0 flex justify-between items-center mt-auto">
                                    <p className="text-xl font-bold text-primary">{formatCurrency(product.cost)}</p>
                                    <Button onClick={() => handleAddToCart(product)}>
                                        <ShoppingCart className="mr-2 h-4 w-4"/>
                                        {currentUiText.addToCart}
                                    </Button>
                                </CardFooter>
                            </Card>
                        )
                    })
                ) : (
                    <p className="text-muted-foreground col-span-full text-center py-8">No products found in this category yet.</p>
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
                    <DialogTitle>{selectedProduct.productName}</DialogTitle>
                    <DialogDescription>{selectedProduct.description}</DialogDescription>
                    <div className="text-sm text-muted-foreground pt-2">Sold by: {selectedProduct.seller?.businessName || selectedProduct.seller?.name || 'Unknown Vendor'}</div>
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
            <ScrollArea className="max-h-[60vh] -mx-6">
            <div className="px-6 grid grid-cols-1 md:grid-cols-2 gap-6 py-4">
                <div className="relative w-full h-64 rounded-lg overflow-hidden bg-muted">
                    {selectedProduct ? (
                        <Image src={selectedProduct.photoUrls[0]} alt={selectedProduct.productName} fill className="object-cover" />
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
                        </div>
                    ) : guideline ? (
                        <div>
                            <h3 className="font-semibold text-lg mb-2">{currentUiText.guidelines.usage}</h3>
                            {renderGuidelineList(guideline.guidelines)}
                        </div>
                    ) : (
                        <div className="text-sm text-muted-foreground">{T.noGuideline}</div>
                    )}
                </div>

                <div className="md:col-span-2 space-y-4">
                  <Separator />
                  <h3 className="font-semibold text-lg">Ratings & Reviews</h3>
                  {isRatingsLoading ? (
                      <Skeleton className="h-24 w-full" />
                  ) : enrichedRatings.length > 0 ? (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-[150px]">Reviewer</TableHead>
                          <TableHead className="w-[120px]">Rating</TableHead>
                          <TableHead>Comment</TableHead>
                          <TableHead className="text-right">Date</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {enrichedRatings.map((rating, index) => {
                          let ratingDate = 'Recently';
                           if (rating.ratedAt) {
                                if (typeof rating.ratedAt.toDate === 'function') {
                                    ratingDate = rating.ratedAt.toDate().toLocaleDateString();
                                } else if (typeof rating.ratedAt === 'string') {
                                    ratingDate = new Date(rating.ratedAt).toLocaleDateString();
                                }
                            }
                          return (
                            <TableRow key={index}>
                              <TableCell>
                                <div className="flex items-center gap-2">
                                    <Avatar className="h-8 w-8">
                                        <AvatarImage src={rating.reviewerAvatar} />
                                        <AvatarFallback>{rating.reviewerName?.charAt(0) || 'A'}</AvatarFallback>
                                    </Avatar>
                                    <span className="font-medium">{rating.reviewerName}</span>
                                </div>
                              </TableCell>
                              <TableCell>{renderStars(rating.rating)}</TableCell>
                              <TableCell className="text-muted-foreground italic">"{rating.comment || 'No comment'}"</TableCell>
                              <TableCell className="text-right text-xs text-muted-foreground">{ratingDate}</TableCell>
                            </TableRow>
                          )
                        })}
                      </TableBody>
                    </Table>
                  ) : (
                    <p className="text-sm text-muted-foreground">No reviews yet for this product.</p>
                  )}
                </div>
            </div>
            </ScrollArea>
        </DialogContent>
    </Dialog>
    </>
  );
}

    