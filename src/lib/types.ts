
export interface VendorProduct {
  productId: string;
  sellerId: string;
  productName: string;
  description: string;
  category: 'Fertilizers' | 'Pesticides' | 'Tools' | 'Seeds';
  manufacturer: string;
  cost: number;
  photoUrls: string[];
  mfgDate?: string;
  expiryDate?: string;
  manualUrl?: string;
}
