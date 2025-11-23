
export interface VendorProduct {
  productId: string;
  sellerId: string;
  productName: string;
  category: 'Fertilizers' | 'Pesticides' | 'Tools' | 'Seeds';
  manufacturer: string;
  cost: number;
  mfgDate: string; 
  expiryDate: string;
  photoUrl?: string;
  manualUrl?: string;
}
