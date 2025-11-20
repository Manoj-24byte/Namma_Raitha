
'use client';

import { collection, getDocs, query, where, addDoc, doc, getDoc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import { firestore } from './firebase';
import { errorEmitter } from './error-emitter';
import { FirestorePermissionError, type SecurityRuleContext } from './errors';

export interface User {
    id: string;
    role: 'farmer' | 'company' | 'admin' | 'seller';
    [key: string]: any;
}

const usersCollection = collection(firestore, 'users');
const sellersCollection = collection(firestore, 'sellers');


// --- Client-side functions ---

export const fetchAllUsers = async (): Promise<User[]> => {
    try {
        const snapshot = await getDocs(usersCollection);
        if (snapshot.empty) {
            return [];
        }
        const users: User[] = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        } as User));
        return users;
    } catch (error) {
        console.error("Error fetching users from Firestore:", error);
        return [];
    }
}

export const findUserById = async (id: string, collectionName: 'users' | 'sellers' = 'users'): Promise<User | null> => {
    const targetCollection = collectionName === 'sellers' ? sellersCollection : usersCollection;
    const userDocRef = doc(firestore, targetCollection.path, id);
    const userDoc = await getDoc(userDocRef);
    if (userDoc.exists()) {
        return { id: userDoc.id, ...userDoc.data() } as User;
    }
    return null;
}


export const findUserByPhone = async (phoneNumber: string): Promise<User | null> => {
    const q = query(usersCollection, where('phoneNumber', '==', phoneNumber));
    const snapshot = await getDocs(q);
    if (snapshot.empty) {
        return null;
    }
    const userDoc = snapshot.docs[0];
    return { id: userDoc.id, ...userDoc.data() } as User;
}

export const findUserByAadhaar = async (aadhaarNumber: string): Promise<User | null> => {
     const q = query(usersCollection, where('aadhaarNumber', '==', aadhaarNumber));
    const snapshot = await getDocs(q);
    if (snapshot.empty) {
        return null;
    }
    const userDoc = snapshot.docs[0];
    return { id: userDoc.id, ...userDoc.data() } as User;
}

export const findUserByEmail = async (email: string): Promise<User | null> => {
    // Firebase queries are case-sensitive. It's good practice to store and query emails in a consistent case.
    const q = query(usersCollection, where('email', '==', email.toLowerCase()));
    const snapshot = await getDocs(q);
    if (snapshot.empty) {
        return null;
    }
    const userDoc = snapshot.docs[0];
    return { id: userDoc.id, ...userDoc.data() } as User;
}

export const addUser = async (userData: Omit<User, 'id'> & { id?: string }): Promise<User> => {
    try {
        if (userData.id) {
            // If an ID is provided (from Firebase Auth), use it to set the document ID
            const userRef = doc(firestore, 'users', userData.id);
            const { id, ...dataToSet } = userData;
            if (dataToSet.email) {
                (dataToSet as any).email = (dataToSet.email as string).toLowerCase();
            }
            
            await setDoc(userRef, dataToSet);
                
            return { id: userData.id, ...dataToSet } as User;
        } else {
            // Otherwise, let Firestore generate the ID
            const docRef = await addDoc(usersCollection, userData);
            return { id: docRef.id, ...userData } as User;
        }
    } catch (serverError: any) {
        if (serverError.code === 'permission-denied') {
             const permissionError = new FirestorePermissionError({
                path: userData.id ? `users/${userData.id}` : usersCollection.path,
                operation: 'create',
                requestResourceData: userData,
            } satisfies SecurityRuleContext);
            errorEmitter.emit('permission-error', permissionError);
        }
        // Re-throw the original error to ensure the calling function's catch block is triggered
        throw serverError;
    }
}

export const updateUserInDb = async (userId: string, userData: Partial<User>): Promise<User> => {
    const userRef = doc(firestore, 'users', userId);
    await updateDoc(userRef, userData);
    const updatedDoc = await getDoc(userRef);
    const data = updatedDoc.data();
    if (!data) {
        throw new Error("User not found after update.");
    }
    return { id: updatedDoc.id, ...data } as User;
};

export const deleteUserFromDb = async (userId: string): Promise<void> => {
    const userRef = doc(firestore, 'users', userId);
    await deleteDoc(userRef);
};
