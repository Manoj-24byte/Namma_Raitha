
'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from './ui/card';
import { Input } from './ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Badge } from './ui/badge';
import { useLanguage } from '@/context/language-context';

// Mock data for marketplace listings
const mockListings = [
  {
    listingId: '1',
    sellerId: 'farmer-1',
    productName: 'Fresh Tomatoes',
    productType: 'Crops',
    quantityAvailable: '50 kg',
    unitPrice: '₹30/kg',
    description: 'Organically grown, juicy tomatoes.',
    imageURL: 'https://picsum.photos/seed/tomato/600/400',
    dataAiHint: 'fresh tomatoes',
  },
  {
    listingId: '2',
    sellerId: 'farmer-2',
    productName: 'Hybrid Maize Seeds',
    productType: 'Seeds',
    quantityAvailable: '100 kg',
    unitPrice: '₹550/kg',
    description: 'High-yield hybrid maize seeds, resistant to common diseases.',
    imageURL: 'https://picsum.photos/seed/maize/600/400',
    dataAiHint: 'maize seeds',
  },
  {
    listingId: '3',
    sellerId: 'farmer-3',
    productName: 'Organic Compost',
    productType: 'Fertilizers',
    quantityAvailable: '500 kg',
    unitPrice: '₹10/kg',
    description: 'Rich organic compost to boost your soil health.',
    imageURL: 'https://picsum.photos/seed/compost/600/400',
    dataAiHint: 'organic compost',
  },
  {
    listingId: '4',
    sellerId: 'farmer-4',
    productName: 'Manual Power Sprayer',
    productType: 'Equipment',
    quantityAvailable: '5 units',
    unitPrice: '₹2500/unit',
    description: 'Durable 16L manual sprayer for all your farming needs.',
    imageURL: 'https://picsum.photos/seed/sprayer/600/400',
    dataAiHint: 'farming sprayer',
  }
];

export function MarketplaceClient() {
  const [listings, setListings] = useState(mockListings);
  const [searchQuery, setSearchQuery] = useState('');
  const [productType, setProductType] = useState('All');
  const { getUiText } = useLanguage();
  const T = getUiText().marketplace;

  const filteredListings = listings
    .filter(listing => productType === 'All' || listing.productType === productType)
    .filter(listing => listing.productName.toLowerCase().includes(searchQuery.toLowerCase()));

  const handleContactSeller = (sellerId: string) => {
    // This would navigate to the chat page, e.g., router.push(`/chats/${sellerId}`)
    alert(`Contacting seller: ${sellerId}. Navigation to chat not implemented yet.`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">{T.title}</h1>
        <p className="text-muted-foreground">{T.description}</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <Input
          placeholder={T.searchPlaceholder}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="flex-grow"
        />
        <Select value={productType} onValueChange={setProductType}>
          <SelectTrigger className="w-full sm:w-[180px]">
            <SelectValue placeholder={T.filterPlaceholder} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">{T.types.all}</SelectItem>
            <SelectItem value="Crops">{T.types.crops}</SelectItem>
            <SelectItem value="Seeds">{T.types.seeds}</SelectItem>
            <SelectItem value="Fertilizers">{T.types.fertilizers}</SelectItem>
            <SelectItem value="Equipment">{T.types.equipment}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredListings.map((listing) => (
          <Card key={listing.listingId} className="flex flex-col">
            <CardHeader className="p-0">
              <div className="relative w-full h-48">
                <Image
                  src={listing.imageURL}
                  alt={listing.productName}
                  fill
                  className="object-cover rounded-t-lg"
                  data-ai-hint={listing.dataAiHint}
                />
              </div>
              <div className="p-4">
                <CardTitle className="text-lg">{listing.productName}</CardTitle>
                <Badge variant="secondary">{listing.productType}</Badge>
              </div>
            </CardHeader>
            <CardContent className="flex-grow p-4 pt-0">
              <p className="text-sm text-muted-foreground">{listing.description}</p>
              <div className="mt-2 text-sm">
                <strong>{T.available}:</strong> {listing.quantityAvailable}
              </div>
            </CardContent>
            <CardFooter className="p-4 pt-0 flex justify-between items-center mt-auto">
              <p className="text-xl font-bold text-primary">{listing.unitPrice}</p>
              <Button onClick={() => handleContactSeller(listing.sellerId)}>{T.contactSeller}</Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}
