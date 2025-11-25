
import { collection, addDoc, getDocs, getDoc, query, orderBy, serverTimestamp, doc, where, updateDoc, deleteDoc, arrayUnion } from 'firebase/firestore';
import { firestore } from './firebase';
import type { VendorProduct } from './types';

const inventoryCollection = collection(firestore, 'vendor_inventory');

export const getVendorProducts = async (sellerId: string): Promise<VendorProduct[]> => {
    const q = query(inventoryCollection, where('sellerId', '==', sellerId));
    const snapshot = await getDocs(q);
    if (snapshot.empty) {
        return [];
    }
    const products = snapshot.docs.map(doc => ({ ...doc.data(), productId: doc.id }) as VendorProduct);
    // Sort products by name on the client-side to avoid composite index requirement
    products.sort((a, b) => a.productName.localeCompare(b.productName));
    return products;
};

export const getProductsByCategory = async (category: 'Fertilizers' | 'Pesticides' | 'Tools' | 'Seeds'): Promise<VendorProduct[]> => {
    const q = query(inventoryCollection, where('category', '==', category));
    const snapshot = await getDocs(q);
    if (snapshot.empty) {
        return [];
    }
    const products = snapshot.docs.map(doc => ({ ...doc.data(), productId: doc.id }) as VendorProduct);
    products.sort((a, b) => a.productName.localeCompare(b.productName));
    return products;
}

export const addVendorProduct = async (productData: Omit<VendorProduct, 'productId'>): Promise<VendorProduct> => {
    const docRef = await addDoc(inventoryCollection, productData);
    const newDoc = await getDoc(docRef);
    const data = newDoc.data();
    if (!data) {
        throw new Error("Could not create product.");
    }
    return { ...data, productId: docRef.id } as VendorProduct;
};

export const updateVendorProduct = async (productId: string, productData: Partial<Omit<VendorProduct, 'productId' | 'sellerId'>>): Promise<VendorProduct> => {
    const productRef = doc(firestore, 'vendor_inventory', productId);
    await updateDoc(productRef, productData);
    const updatedDoc = await getDoc(productRef);
    if (!updatedDoc.exists()) {
        throw new Error("Product not found after update.");
    }
    return { ...updatedDoc.data(), productId: updatedDoc.id } as VendorProduct;
};

export const deleteVendorProduct = async (productId: string): Promise<void> => {
    const productRef = doc(firestore, 'vendor_inventory', productId);
    await deleteDoc(productRef);
};

export const addProductRating = async (productId: string, userId: string, rating: number, comment?: string): Promise<void> => {
    const productRef = doc(inventoryCollection, productId);
    const productSnap = await getDoc(productRef);

    if (!productSnap.exists()) {
        throw new Error("Product not found");
    }

    const productData = productSnap.data();
    const existingRatings = productData.ratings || [];

    // Check if user has already rated
    const userRatingIndex = existingRatings.findIndex((r: any) => r.userId === userId);
    
    const newRatingPayload: { userId: string; rating: number; ratedAt: any; comment?: string } = {
        userId,
        rating,
        ratedAt: serverTimestamp(),
    };
    if (comment) {
        newRatingPayload.comment = comment;
    }


    if (userRatingIndex > -1) {
        // User has already rated, so we update their existing rating
        const newRatings = [...existingRatings];
        // Preserve old comment if new one is not provided, or overwrite
        newRatings[userRatingIndex] = { 
            ...newRatings[userRatingIndex], 
            rating: newRatingPayload.rating,
            comment: newRatingPayload.comment ?? newRatings[userRatingIndex].comment,
            ratedAt: newRatingPayload.ratedAt,
        };
         await updateDoc(productRef, {
            ratings: newRatings
        });
    } else {
        // New rating, add to the array
        await updateDoc(productRef, {
            ratings: arrayUnion(newRatingPayload)
        });
    }
};


export { type VendorProduct };

    