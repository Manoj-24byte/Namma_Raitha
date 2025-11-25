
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
    // Ensure existingRatings is always an array
    const existingRatings = (productData.ratings || []) as { userId: string; rating: number; comment?: string; ratedAt: any }[];

    const newRatingPayload = {
        userId,
        rating,
        comment: comment || '',
        ratedAt: serverTimestamp(),
    };

    const userRatingIndex = existingRatings.findIndex((r) => r.userId === userId);

    let updatedRatings;
    if (userRatingIndex > -1) {
        // User has rated before, update their rating
        updatedRatings = [...existingRatings];
        updatedRatings[userRatingIndex] = {
            ...updatedRatings[userRatingIndex],
            rating: newRatingPayload.rating,
            comment: newRatingPayload.comment,
            ratedAt: newRatingPayload.ratedAt,
        };
    } else {
        // New rating, add it to the array
        updatedRatings = [...existingRatings, newRatingPayload];
    }
    
    // Overwrite the entire array. This is the most reliable way.
    await updateDoc(productRef, {
        ratings: updatedRatings
    });
};


export { type VendorProduct };
