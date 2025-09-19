

'use server';

import { collection, getDocs, query, where, addDoc, doc, getDoc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import { firestore } from './firebase';

export interface User {
    id: string;
    role: 'farmer' | 'company' | 'admin';
    [key: string]: any;
}

const usersCollection = collection(firestore, 'users');

// Re-enabled Firestore for a persistent backend.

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

export const findUserById = async (id: string): Promise<User | null> => {
    const userDocRef = doc(firestore, 'users', id);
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
    const q = query(usersCollection, where('email', '==', email));
    const snapshot = await getDocs(q);
    if (snapshot.empty) {
        return null;
    }
    const userDoc = snapshot.docs[0];
    return { id: userDoc.id, ...userDoc.data() } as User;
}

export const addUser = async (userData: Omit<User, 'id'>): Promise<User> => {
    const docRef = await addDoc(usersCollection, userData);
    return { id: docRef.id, ...userData } as User;
}

export const updateUserInDb = async (userId: string, userData: Partial<User>): Promise<User> => {
    const userRef = doc(firestore, 'users', userId);
    await updateDoc(userRef, userData);
    const updatedDoc = await getDoc(userRef);
    return { id: updatedDoc.id, ...updatedDoc.data() } as User;
};

export const deleteUserFromDb = async (userId: string): Promise<void> => {
    const userRef = doc(firestore, 'users', userId);
    await deleteDoc(userRef);
};
