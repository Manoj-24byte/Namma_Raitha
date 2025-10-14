

'use server';

import { collection, addDoc, getDocs, query, orderBy, serverTimestamp, doc, updateDoc, deleteDoc, getDoc } from 'firebase/firestore';
import { firestore } from './firebase';

export type Listing = {
    listingId: string;
    sellerId: string;
    sellerName: string;
    contactNumber: string;
    dateAdded: any;
    productName: string;
    productType: 'Crops' | 'Seeds' | 'Fertilizers' | 'Equipment';
    quantityAvailable: string;
    unitPrice: string;
    description: string;
    imageURL: string;
    dataAiHint: string;
    location?: string;
    captureTimestamp?: string;
};

const listingsCollection = collection(firestore, 'listings');

export const getListings = async (): Promise<Listing[]> => {
    const q = query(listingsCollection, orderBy('dateAdded', 'desc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => {
        const data = doc.data();
        return { 
            ...data, 
            listingId: doc.id,
            dateAdded: data.dateAdded?.toDate ? data.dateAdded.toDate().toISOString() : new Date().toISOString(),
        } as Listing;
    });
};

export const addListingToDb = async (listingData: Omit<Listing, 'listingId' | 'dateAdded'>) => {
    const docRef = await addDoc(listingsCollection, {
        ...listingData,
        dateAdded: serverTimestamp(),
    });
    return docRef.id;
};

export const updateListingInDb = async (listingId: string, listingData: Partial<Listing>): Promise<Listing> => {
    const listingRef = doc(firestore, 'listings', listingId);
    await updateDoc(listingRef, listingData);
    const updatedDoc = await getDoc(listingRef);
    if (!updatedDoc.exists()) {
        throw new Error("Listing not found after update");
    }
    return { ...updatedDoc.data(), listingId: updatedDoc.id } as Listing;
};

export const deleteListingFromDb = async (listingId: string): Promise<void> => {
    const listingRef = doc(firestore, 'listings', listingId);
    await deleteDoc(listingRef);
};

    
