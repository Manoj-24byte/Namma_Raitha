
import { collection, getDocs, query, where, addDoc, doc, getDoc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import { firestore } from './firebase';

export interface User {
    id: string;
    role: 'farmer' | 'company' | 'admin' | 'seller';
    [key: string]: any;
}

export interface Seller {
    id: string;
    role: 'seller';
    businessName: string;
    email: string;
    phone: string;
    licenseNumber: string;
    licenseUrl: string;
    status: 'pending' | 'approved' | 'rejected' | 'needs_correction' | 'banned';
    verificationAttempts: number;
    rejectionReason?: string;
}


const usersCollection = collection(firestore, 'users');
const sellersCollection = collection(firestore, 'sellers');

// --- Functions that can run on client or server ---

export const fetchAllSellers = async (): Promise<Seller[]> => {
    try {
        const sellerSnapshot = await getDocs(sellersCollection);
        return sellerSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Seller));
    } catch (error) {
        console.error("Error fetching sellers from Firestore:", error);
        return [];
    }
}


export const fetchAllUsers = async (): Promise<User[]> => {
    try {
        const farmerSnapshot = await getDocs(query(usersCollection, where('role', '==', 'farmer')));
        const companySnapshot = await getDocs(query(usersCollection, where('role', '==', 'company')));
        const sellerSnapshot = await getDocs(sellersCollection);
        
        const farmers: User[] = farmerSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as User));
        const companies: User[] = companySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as User));
        const sellers: User[] = sellerSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as User));

        return [...farmers, ...companies, ...sellers];
    } catch (error) {
        console.error("Error fetching users from Firestore:", error);
        return [];
    }
}

export const findUserById = async (id: string, collectionName?: 'users' | 'sellers'): Promise<User | null> => {
    // If a specific collection is requested, search only there.
    if (collectionName) {
        const targetCollection = collectionName === 'sellers' ? sellersCollection : usersCollection;
        const userDocRef = doc(firestore, targetCollection.path, id);
        const userDoc = await getDoc(userDocRef);
        if (userDoc.exists()) {
            return { id: userDoc.id, ...userDoc.data() } as User;
        }
        return null;
    }

    // If no collection is specified, search both. This is the robust approach.
    const userRef = doc(firestore, 'users', id);
    const userSnap = await getDoc(userRef);
    if (userSnap.exists()) {
        return { id: userSnap.id, ...userSnap.data() } as User;
    }

    const sellerRef = doc(firestore, 'sellers', id);
    const sellerSnap = await getDoc(sellerRef);
    if (sellerSnap.exists()) {
        return { id: sellerSnap.id, ...sellerSnap.data() } as User;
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
    const lowercasedEmail = email.toLowerCase();
    
    // Check users collection
    const userQuery = query(usersCollection, where('email', '==', lowercasedEmail));
    const userSnapshot = await getDocs(userQuery);
    if (!userSnapshot.empty) {
        const userDoc = userSnapshot.docs[0];
        return { id: userDoc.id, ...userDoc.data() } as User;
    }

    // Check sellers collection
    const sellerQuery = query(sellersCollection, where('email', '==', lowercasedEmail));
    const sellerSnapshot = await getDocs(sellerQuery);
    if (!sellerSnapshot.empty) {
        const sellerDoc = sellerSnapshot.docs[0];
        return { id: sellerDoc.id, ...sellerDoc.data() } as User;
    }
    
    return null;
}

export const addUser = async (userData: Omit<User, 'id'> & { id?: string }, collectionName: 'users' | 'sellers' = 'users'): Promise<User> => {
    const targetCollection = collectionName === 'sellers' ? sellersCollection : usersCollection;

    if (userData.id) {
        const userRef = doc(firestore, targetCollection.path, userData.id);
        const { id, ...dataToSet } = userData;
        if (dataToSet.email) {
            (dataToSet as any).email = (dataToSet.email as string).toLowerCase();
        }
        
        await setDoc(userRef, dataToSet);
            
        return { id: userData.id, ...dataToSet } as User;
    } else {
        const docRef = await addDoc(targetCollection, userData);
        return { id: docRef.id, ...userData } as User;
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
    // Attempt to delete from both collections to be safe
    try {
        await deleteDoc(doc(firestore, 'users', userId));
    } catch (e) {
        console.log(`Could not delete user ${userId} from 'users' collection, it might not exist there.`);
    }
    try {
        await deleteDoc(doc(firestore, 'sellers', userId));
    } catch (e) {
        console.log(`Could not delete user ${userId} from 'sellers' collection, it might not exist there.`);
    }
};
