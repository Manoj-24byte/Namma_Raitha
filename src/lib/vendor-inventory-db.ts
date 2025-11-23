
import { collection, addDoc, getDocs, getDoc, query, orderBy, serverTimestamp, doc, where, updateDoc, deleteDoc } from 'firebase/firestore';
import { firestore } from './firebase';
import type { VendorProduct } from './types';

const inventoryCollection = collection(firestore, 'vendor_inventory');

export const getVendorProducts = async (sellerId: string): Promise<VendorProduct[]> => {
    const q = query(inventoryCollection, where('sellerId', '==', sellerId), orderBy('productName', 'asc'));
    const snapshot = await getDocs(q);
    if (snapshot.empty) {
        return [];
    }
    return snapshot.docs.map(doc => ({ ...doc.data(), productId: doc.id }) as VendorProduct);
};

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

export { type VendorProduct };
