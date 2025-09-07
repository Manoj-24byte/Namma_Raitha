

import { collection, getDocs } from 'firebase/firestore';
import { firestore } from './firebase';

export interface User {
    id: string;
    role: 'farmer' | 'company' | 'admin';
    [key: string]: any;
}


export const mockDbUsers: User[] = [
    {
        id: 'farmer-x',
        role: 'farmer',
        name: 'Raju Kumar',
        phoneNumber: '9876543210',
        aadhaarNumber: '123456789012',
        address: '123, Main Road',
        city: 'Mysuru',
        state: 'Karnataka',
        pincode: '570001',
        landSizeAcres: 5,
    },
    {
        id: 'farmer-y',
        role: 'farmer',
        name: 'Sunita Devi',
        phoneNumber: '9876543211',
        aadhaarNumber: '234567890123',
        address: '456, Cross Road',
        city: 'Mandya',
        state: 'Karnataka',
        pincode: '571401',
        landSizeAcres: 10,
    },
    {
        id: 'company-a',
        role: 'company',
        companyName: 'FreshProduce Inc.',
        name: 'FreshProduce Inc.',
        email: 'contact@freshproduce.com',
        password: 'password123',
    },
     {
        id: 'company-b',
        role: 'company',
        companyName: 'AgriCorp',
        name: 'AgriCorp',
        email: 'info@agricorp.com',
        password: 'password123',
    }
]


export const fetchAllUsers = async (): Promise<User[]> => {
    // try {
    //     const usersCollection = collection(firestore, 'users');
    //     const snapshot = await getDocs(usersCollection);
        
    //     if (snapshot.empty) {
    //         return [];
    //     }
        
    //     const users: User[] = snapshot.docs.map(doc => ({
    //         id: doc.id,
    //         ...doc.data()
    //     } as User));

    //     return users;
    // } catch (error) {
    //     console.error("Error fetching users from Firestore:", error);
    //     return []; // Return empty array on error
    // }
    
    // Using mock data for now
    await new Promise(resolve => setTimeout(resolve, 300));
    return mockDbUsers;
}
