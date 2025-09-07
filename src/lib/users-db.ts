
import { collection, getDocs } from 'firebase/firestore';
import { firestore } from './firebase';

export interface User {
    id: string;
    role: 'farmer' | 'company' | 'admin';
    [key: string]: any;
}

export const fetchAllUsers = async (): Promise<User[]> => {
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
}
