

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
}

export interface Farmer {
    id: string;
    name: string;
    location: string;
}

export interface FarmerUpdate {
  id: string;
  contractId: string;
  timestamp: string;
  fertilizerUsed: string;
  pesticideUsed: string;
  notes: string;
  photoUrl?: string;
}

export interface CompanyGuideline {
    id: string;
    contractId: string;
    guidelineTimestamp: string;
    message: string;
    instructionType: 'Fertilizer Reminder' | 'Pest Control' | 'Harvest Notice' | 'General';
}

export interface Company {
    id: string;
    name: string;
    description: string;
    logoUrl: string;
}


// Mock Data
export const mockCompanies: Company[] = [
    {
        id: 'company-a',
        name: 'FreshProduce Inc.',
        description: 'Specializing in fresh vegetables and fruits for urban markets. We prioritize quality and sustainable farming practices.',
        logoUrl: 'https://picsum.photos/seed/logoA/200'
    },
    {
        id: 'company-b',
        name: 'AgriCorp',
        description: 'A leading supplier of grains and staples. We work with large-scale farms to ensure food security.',
        logoUrl: 'https://picsum.photos/seed/logoB/200'
    },
    {
        id: 'company-c',
        name: 'Organic Roots',
        description: 'Dedicated to 100% organic farming. We partner with farmers who share our passion for natural agriculture.',
        logoUrl: 'https://picsum.photos/seed/logoC/200'
    }
];

export const mockFarmers: Farmer[] = [];


export let mockContracts: Contract[] = [];


export const mockFarmerUpdates: FarmerUpdate[] = [];

export const mockCompanyGuidelines: CompanyGuideline[] = [];


// Mock API functions
export const fetchCompanies = async (): Promise<Company[]> => {
    await new Promise(resolve => setTimeout(resolve, 300));
    return mockCompanies;
}

export const fetchFarmers = async (): Promise<Farmer[]> => {
    await new Promise(resolve => setTimeout(resolve, 300));
    return mockFarmers;
}

export const fetchContractsForUser = async (userId: string, userType: 'farmer' | 'company'): Promise<Contract[]> => {
  await new Promise(resolve => setTimeout(resolve, 500));
  if (userType === 'farmer') {
    return mockContracts.filter(c => c.farmerId === userId);
  } else if (userType === 'company') {
    return mockContracts.filter(c => c.companyId === userId);
  }
  return [];
};

export const fetchFarmerUpdates = async (contractId: string): Promise<FarmerUpdate[]> => {
    await new Promise(resolve => setTimeout(resolve, 500));
    return mockFarmerUpdates.filter(u => u.contractId === contractId).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
};

export const fetchCompanyGuidelines = async (contractId: string): Promise<CompanyGuideline[]> => {
    await new Promise(resolve => setTimeout(resolve, 500));
    return mockCompanyGuidelines.filter(g => g.contractId === contractId).sort((a, b) => new Date(b.guidelineTimestamp).getTime() - new Date(a.guidelineTimestamp).getTime());
}

export const addFarmerUpdate = async (update: Omit<FarmerUpdate, 'id' | 'timestamp'>): Promise<FarmerUpdate> => {
    await new Promise(resolve => setTimeout(resolve, 500));
    const newUpdate: FarmerUpdate = {
        ...update,
        id: `update-${Date.now()}`,
        timestamp: new Date().toISOString(),
    };
    mockFarmerUpdates.push(newUpdate);
    return newUpdate;
};

export const addCompanyGuideline = async (guideline: Omit<CompanyGuideline, 'id' | 'guidelineTimestamp'>): Promise<CompanyGuideline> => {
    await new Promise(resolve => setTimeout(resolve, 500));
    const newGuideline: CompanyGuideline = {
        ...guideline,
        id: `guide-${Date.now()}`,
        guidelineTimestamp: new Date().toISOString(),
    };
    mockCompanyGuidelines.push(newGuideline);
    return newGuideline;
}

export const createContract = async (contract: Omit<Contract, 'id' | 'status'>): Promise<Contract> => {
    await new Promise(resolve => setTimeout(resolve, 500));
    const newContract: Contract = {
        ...contract,
        id: `contract-${Date.now()}`,
        status: 'Pending',
    };
    mockContracts.push(newContract);
    return newContract;
}

export const updateContractStatus = async (contractId: string, status: Contract['status']): Promise<Contract> => {
    await new Promise(resolve => setTimeout(resolve, 300));
    const contractIndex = mockContracts.findIndex(c => c.id === contractId);
    if (contractIndex === -1) {
        throw new Error("Contract not found");
    }
    mockContracts[contractIndex].status = status;
    return mockContracts[contractIndex];
}
