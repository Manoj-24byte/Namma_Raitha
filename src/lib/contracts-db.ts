
'use server';

import { collection, getDocs, query, where, addDoc, doc, updateDoc, orderBy, serverTimestamp, Timestamp, or } from 'firebase/firestore';
import { firestore } from './firebase';

// Interfaces remain the same
export interface Contract {
  id: string;
  companyId: string;
  companyName: string;
  farmerId: string;
  farmerName: string;
  cropType: string;
  seedType: string;
  startDate: string;
  endDate: string;
  agreedRatePerKg: number;
  expectedYieldKg: number;
  status: 'Pending' | 'Active' | 'Completed' | 'Rejected';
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
  notes: string;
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

export const fetchContractsForUser = async (userId: string): Promise<Contract[]> => {
  try {
    const asFarmerQuery = query(contractsCollection, where('farmerId', '==', userId));
    const asCompanyQuery = query(contractsCollection, where('companyId', '==', userId));
    
    const [farmerSnapshot, companySnapshot] = await Promise.all([
        getDocs(asFarmerQuery),
        getDocs(asCompanyQuery)
    ]);

    let contracts: Contract[] = [];
    const contractIds = new Set<string>();

    const processSnapshot = (snapshot: any) => {
         snapshot.docs.forEach((doc: any) => {
            if (!contractIds.has(doc.id)) {
                const data = doc.data();
                const contract: Contract = {
                    id: doc.id,
                    ...data,
                    createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate().toISOString() : data.createdAt
                } as Contract;
                contracts.push(contract);
                contractIds.add(doc.id);
            }
        });
    }

    processSnapshot(farmerSnapshot);
    processSnapshot(companySnapshot);

    // Sort by creation date descending
    contracts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return contracts;

  } catch(error) {
      console.error("Error fetching contracts:", error);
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

export const createContract = async (contractData: Omit<Contract, 'id' | 'status' | 'createdAt'>): Promise<Contract> => {
    const newContract = {
      ...contractData,
      status: 'Pending' as const,
      createdAt: serverTimestamp(),
    };
    const docRef = await addDoc(contractsCollection, newContract);
    return { id: docRef.id, ...newContract } as Contract;
}

export const updateContractStatus = async (contractId: string, status: Contract['status']): Promise<Contract> => {
    const contractRef = doc(firestore, 'contracts', contractId);
    await updateDoc(contractRef, { status });
    return { id: contractId, status } as Partial<Contract> as Contract;
}
