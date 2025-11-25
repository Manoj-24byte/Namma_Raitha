
export interface VendorProduct {
  productId: string;
  sellerId: string;
  productName: string;
  description: string;
  category: 'Fertilizers' | 'Pesticides' | 'Tools' | 'Seeds';
  manufacturer: string;
  cost: number;
  photoUrls: string[];
  ratings?: { userId: string; rating: number; comment?: string; ratedAt: any }[];
  mfgDate?: string;
  expiryDate?: string;
  manualUrl?: string;
}

    