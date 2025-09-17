
'use server';

import { collection, getDocs, query, where, addDoc, doc, updateDoc, orderBy, serverTimestamp, Timestamp, or, deleteDoc } from 'firebase/firestore';
import { firestore } from './firebase';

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

export const fetchContractsForUser = async (userId: string, userRole: 'farmer' | 'company'): Promise<{ myContracts: Contract[], openContracts: Contract[] }> => {
  try {
    // Query for contracts that are NOT open and involve the user either as farmer or company. These are "active" contracts.
    const myContractsQuery = query(contractsCollection, 
        or(where('farmerId', '==', userId), where('companyId', '==', userId)),
        where('status', '!=', 'Open')
    );
    
    // For "open" contracts:
    // Farmers see all open contracts from all companies.
    // Companies see only their own open contracts.
    const openContractsQuery = userRole === 'farmer' 
        ? query(contractsCollection, where('status', '==', 'Open'))
        : query(contractsCollection, where('status', '==', 'Open'), where('companyId', '==', userId));


    const [myContractsSnapshot, openContractsSnapshot] = await Promise.all([
        getDocs(myContractsQuery),
        getDocs(openContractsQuery)
    ]);

    const serializeContract = (doc: any): Contract => {
        const data = doc.data();
        return {
            id: doc.id,
            ...data,
            createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate().toISOString() : data.createdAt
        } as Contract;
    };
    
    let myContracts: Contract[] = myContractsSnapshot.docs.map(serializeContract);
    let openContracts: Contract[] = openContractsSnapshot.docs.map(serializeContract);

    // Sort by creation date descending
    const sortByDate = (a: Contract, b: Contract) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    myContracts.sort(sortByDate);
    openContracts.sort(sortByDate);

    return { myContracts, openContracts };

  } catch(error) {
      console.error("Error fetching contracts:", error);
      return { myContracts: [], openContracts: [] };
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

export const addFarmerUpdate = async (contractId: string, update: Omit<FarmerUpdate, 'id' | 'timestamp' | 'contractId'>): Promise<FarmerUpdate> => {
    const updatesCollection = collection(firestore, 'contracts', contractId, 'farmerUpdates');
    const newUpdate = {
        ...update,
        contractId,
        timestamp: serverTimestamp(),
    }
    const docRef = await addDoc(updatesCollection, newUpdate);
    return { ...newUpdate, id: docRef.id } as FarmerUpdate;
};

export const addCompanyGuideline = async (contractId: string, guideline: Omit<CompanyGuideline, 'id' | 'guidelineTimestamp' | 'contractId'>): Promise<CompanyGuideline> => {
    const guidelinesCollection = collection(firestore, 'contracts', contractId, 'companyGuidelines');
     const newGuideline = {
        ...guideline,
        contractId,
        guidelineTimestamp: serverTimestamp(),
    }
    const docRef = await addDoc(guidelinesCollection, newGuideline);
    return { ...newGuideline, id: docRef.id } as CompanyGuideline;
}

export const createContract = async (contractData: Omit<Contract, 'id' | 'status' | 'createdAt' | 'farmerId' | 'farmerName'>): Promise<Contract> => {
    const newContract = {
      ...contractData,
      status: 'Open' as const,
      createdAt: serverTimestamp(),
    };
    const docRef = await addDoc(contractsCollection, newContract);
    return { id: docRef.id, ...newContract } as Contract;
}

export const acceptContract = async (contractId: string, farmerId: string, farmerName: string): Promise<Contract> => {
    const contractRef = doc(firestore, 'contracts', contractId);
    const updateData = { 
        status: 'Active' as const,
        farmerId,
        farmerName
    };
    await updateDoc(contractRef, updateData);
    return { id: contractId, ...updateData } as Partial<Contract> as Contract;
}


export const updateContractStatus = async (contractId: string, status: Contract['status']): Promise<Contract> => {
    const contractRef = doc(firestore, 'contracts', contractId);
    await updateDoc(contractRef, { status });
    return { id: contractId, status } as Partial<Contract> as Contract;
}

export const deleteContract = async (contractId: string): Promise<void> => {
    const contractRef = doc(firestore, 'contracts', contractId);
    await deleteDoc(contractRef);
};
