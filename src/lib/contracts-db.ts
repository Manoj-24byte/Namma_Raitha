
'use server';

import { collection, getDocs, query, where, addDoc, doc, updateDoc, orderBy, serverTimestamp, Timestamp, deleteDoc, getDoc } from 'firebase/firestore';
import { firestore } from './firebase';
import { adminStorage } from './firebase-admin';
import { v4 as uuidv4 } from 'uuid';

// Interfaces remain the same
export interface Contract {
  id: string;
  companyId: string;
  companyName: string;
  farmerId?: string; // Now optional
  farmerName?: string; // Now optional
  cropType: string;
  seedType: string;
  startDate: string;
  endDate: string;
  agreedRatePerKg: number;
  expectedYieldKg: number;
  status: 'Open' | 'Active' | 'Completed' | 'Rejected' | 'Pending'; // 'Pending' can be deprecated or used for direct proposals in future
  createdAt: any;
}

export interface Farmer {
    id: string;
    name: string;
    location: string;
}

export interface FarmerUpdate {
  id: string;
  contractId: string;
  timestamp: any;
  fertilizerUsed: string;
  pesticideUsed: string;
  notes?: string;
  photoUrl?: string;
}

export interface CompanyGuideline {
    id: string;
    contractId: string;
    guidelineTimestamp: any;
    message: string;
    instructionType: 'Fertilizer Reminder' | 'Pest Control' | 'Harvest Notice' | 'General';
}

export interface Company {
    id: string;
    name: string;
    description: string;
    logoUrl: string;
}

// Collection references
const contractsCollection = collection(firestore, 'contracts');
const usersCollection = collection(firestore, 'users');

// Firestore-backed API functions
export const fetchCompanies = async (): Promise<Company[]> => {
    try {
        const q = query(usersCollection, where('role', '==', 'company'));
        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => ({
            id: doc.id,
            name: doc.data().companyName,
            description: doc.data().description || 'A leading agricultural company.',
            logoUrl: doc.data().avatarUrl || `https://picsum.photos/seed/${doc.id}/200`,
        }));
    } catch (error) {
        console.error("Error fetching companies:", error);
        return [];
    }
};

export const fetchFarmers = async (): Promise<Farmer[]> => {
    try {
        const q = query(usersCollection, where('role', '==', 'farmer'));
        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => ({
            id: doc.id,
            name: doc.data().name,
            location: `${doc.data().city}, ${doc.data().state}`,
        }));
    } catch (error) {
        console.error("Error fetching farmers:", error);
        return [];
    }
};

export const fetchContractsForUser = async (userId: string, userRole: 'farmer' | 'company', type: 'active' | 'open'): Promise<Contract[]> => {
    try {
        let contracts: Contract[] = [];
        if (type === 'active') {
            const participantField = userRole === 'farmer' ? 'farmerId' : 'companyId';
            const q = query(contractsCollection, where(participantField, '==', userId));
            const snapshot = await getDocs(q);
            contracts = snapshot.docs
                .map(doc => ({
                    id: doc.id,
                    ...doc.data(),
                    createdAt: doc.data().createdAt?.toDate().toISOString()
                } as Contract))
                .filter(contract => contract.status !== 'Open');

        } else { // type === 'open'
            if (userRole === 'farmer') {
                const q = query(contractsCollection, where('status', '==', 'Open'));
                 const snapshot = await getDocs(q);
                 contracts = snapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data(),
                    createdAt: doc.data().createdAt?.toDate().toISOString()
                } as Contract));
            } else { 
                const q = query(contractsCollection, where('companyId', '==', userId), where('status', '==', 'Open'));
                 const snapshot = await getDocs(q);
                 contracts = snapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data(),
                    createdAt: doc.data().createdAt?.toDate().toISOString()
                } as Contract));
            }
        }
        
        contracts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

        return contracts;

    } catch (error) {
        console.error("Error fetching contracts for user:", error);
        return [];
    }
};

export const fetchFarmerUpdates = async (contractId: string): Promise<FarmerUpdate[]> => {
    try {
        const updatesCollection = collection(firestore, 'contracts', contractId, 'farmerUpdates');
        const q = query(updatesCollection, orderBy('timestamp', 'desc'));
        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => {
            const data = doc.data();
             if (data.timestamp instanceof Timestamp) {
                data.timestamp = data.timestamp.toDate().toISOString();
            }
            return { id: doc.id, ...data } as FarmerUpdate
        });
    } catch (error) {
        console.error("Error fetching farmer updates:", error);
        return [];
    }
};

export const fetchCompanyGuidelines = async (contractId: string): Promise<CompanyGuideline[]> => {
    try {
        const guidelinesCollection = collection(firestore, 'contracts', contractId, 'companyGuidelines');
        const q = query(guidelinesCollection, orderBy('guidelineTimestamp', 'desc'));
        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => {
            const data = doc.data();
            if (data.guidelineTimestamp instanceof Timestamp) {
                data.guidelineTimestamp = data.guidelineTimestamp.toDate().toISOString();
            }
            return { id: doc.id, ...data } as CompanyGuideline
        });
    } catch (error) {
        console.error("Error fetching company guidelines:", error);
        return [];
    }
}

async function uploadImageFromDataUri(dataUri: string, path: string): Promise<string> {
    const bucket = adminStorage.bucket();
    
    const matches = dataUri.match(/^data:(.+);base64,(.+)$/);
    if (!matches || matches.length !== 3) {
        throw new Error('Invalid data URI string');
    }
    const mimeType = matches[1];
    const base64Data = matches[2];
    const buffer = Buffer.from(base64Data, 'base64');
    
    const file = bucket.file(path);
    
    await file.save(buffer, {
        metadata: {
            contentType: mimeType,
        },
        // public: true is deprecated. Make the object public to get a public URL.
    });

    // Make the file public
    await file.makePublic();
    
    // Return the public URL
    return file.publicUrl();
}

export const addFarmerUpdate = async (
  contractId: string,
  update: Omit<FarmerUpdate, 'id' | 'timestamp' | 'contractId' | 'photoUrl'> & { photoDataUri?: string }
): Promise<FarmerUpdate> => {
    const { photoDataUri, ...updateData } = update;
    let photoUrl: string | undefined;

    if (photoDataUri) {
        const imagePath = `contract-updates/${contractId}/${uuidv4()}.jpg`;
        photoUrl = await uploadImageFromDataUri(photoDataUri, imagePath);
    }
    
    const updatesCollection = collection(firestore, 'contracts', contractId, 'farmerUpdates');
    const newUpdate = {
        ...updateData,
        photoUrl,
        contractId,
        timestamp: serverTimestamp(),
    }
    const docRef = await addDoc(updatesCollection, newUpdate);
    const newDoc = await getDoc(docRef);
    const data = newDoc.data();
    return { ...data, id: newDoc.id, timestamp: data?.timestamp?.toDate().toISOString() } as FarmerUpdate;
};

export const addCompanyGuideline = async (contractId: string, guideline: Omit<CompanyGuideline, 'id' | 'guidelineTimestamp' | 'contractId'>): Promise<CompanyGuideline> => {
    const guidelinesCollection = collection(firestore, 'contracts', contractId, 'companyGuidelines');
     const newGuideline = {
        ...guideline,
        contractId,
        guidelineTimestamp: serverTimestamp(),
    }
    const docRef = await addDoc(guidelinesCollection, newGuideline);
    const newDoc = await getDoc(docRef);
    const data = newDoc.data();
    return { ...data, id: newDoc.id, guidelineTimestamp: data?.guidelineTimestamp.toDate().toISOString() } as CompanyGuideline;
}

export const createContract = async (contractData: Omit<Contract, 'id' | 'status' | 'createdAt' | 'farmerId' | 'farmerName'>): Promise<Contract> => {
    const newContract = {
      ...contractData,
      status: 'Open' as const,
      createdAt: serverTimestamp(),
    };
    const docRef = await addDoc(contractsCollection, newContract);
    const newDoc = await getDoc(docRef);
    const data = newDoc.data();
    return { ...data, id: newDoc.id, createdAt: data?.createdAt?.toDate().toISOString() } as Contract;
}

export const acceptContract = async (contractId: string, farmerId: string, farmerName: string): Promise<Contract> => {
    const contractRef = doc(firestore, 'contracts', contractId);
    const updateData = { 
        status: 'Active' as const,
        farmerId,
        farmerName
    };
    await updateDoc(contractRef, updateData);
    const updatedDoc = await getDoc(contractRef);
    const data = updatedDoc.data();
     if (!data) {
        throw new Error("Failed to accept contract: document not found after update.");
    }
    return { ...data, id: updatedDoc.id, createdAt: data.createdAt?.toDate().toISOString() } as Contract;
}


export const updateContractStatus = async (contractId: string, status: Contract['status']): Promise<Contract> => {
    const contractRef = doc(firestore, 'contracts', contractId);
    await updateDoc(contractRef, { status });
    const updatedDoc = await getDoc(contractRef);
    const data = updatedDoc.data();
    return { ...data, id: updatedDoc.id, createdAt: data?.createdAt?.toDate().toISOString() } as Contract;
}

export const deleteContract = async (contractId: string): Promise<void> => {
    const contractRef = doc(firestore, 'contracts', contractId);
    await deleteDoc(contractRef);
};
