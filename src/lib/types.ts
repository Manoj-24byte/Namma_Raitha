
export interface VendorProduct {
  productId: string;
  sellerId: string;
  productName: string;
  description: string;
  category: 'Fertilizers' | 'Pesticides' | 'Tools' | 'Seeds';
  manufacturer: string;
  cost: number;
  mfgDate: string; 
  expiryDate: string;
  photoUrls: string[];
  manualUrl?: string;
}
