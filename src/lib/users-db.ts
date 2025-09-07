

import { collection, getDocs, query, where, addDoc } from 'firebase/firestore';
import { firestore } from './firebase';

export interface User {
    id: string;
    role: 'farmer' | 'company' | 'admin';
    [key: string]: any;
}


export let mockDbUsers: User[] = [
    {
        id: 'company-a',
        role: 'company',
        companyName: 'FreshProduce Inc.',
        name: 'FreshProduce Inc.',
        email: 'contact@freshproduce.com',
        city: 'Pune',
        state: 'Maharashtra',
    },
     {
        id: 'company-b',
        role: 'company',
        companyName: 'AgriCorp',
        name: 'AgriCorp',
        email: 'info@agricorp.com',
        city: 'Bengaluru',
        state: 'Karnataka',
    }
]


export const fetchAllUsers = async (): Promise<User[]> => {
    // NOTE: This is now using mock data for stability.
    // To re-enable Firestore, uncomment the code below and comment out the mock return.
    await new Promise(resolve => setTimeout(resolve, 100));
    return mockDbUsers;

    /*
    try {
        const usersCollection = collection(firestore, 'users');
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
        return []; // Return empty array on error
    }
    */
}

export const findUserByPhone = async (phoneNumber: string): Promise<User | null> => {
     await new Promise(resolve => setTimeout(resolve, 100));
     const user = mockDbUsers.find(u => u.phoneNumber === phoneNumber);
     return user || null;
}

export const findUserByAadhaar = async (aadhaarNumber: string): Promise<User | null> => {
    await new Promise(resolve => setTimeout(resolve, 100));
    const user = mockDbUsers.find(u => u.aadhaarNumber === aadhaarNumber);
    return user || null;
}

export const findUserByEmail = async (email: string): Promise<User | null> => {
    await new Promise(resolve => setTimeout(resolve, 100));
    const user = mockDbUsers.find(u => u.email === email);
    return user || null;
}

export const addUser = async (userData: Omit<User, 'id'>): Promise<User> => {
    await new Promise(resolve => setTimeout(resolve, 100));
    const newUser: User = { ...userData, id: `user-${Date.now()}` };
    mockDbUsers.push(newUser);
    return newUser;
}
