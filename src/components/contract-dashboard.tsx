
'use client';

import { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Contract, fetchContractsForUser } from '@/lib/contracts-db';
import { Loader2 } from 'lucide-react';
import { Badge } from './ui/badge';
import { Separator } from './ui/separator';

// Mock user, this would come from an auth context in a real app
const MOCK_USER = {
  id: 'farmer-x', // or 'company-a'
  type: 'farmer' as 'farmer' | 'company'
};


export function ContractDashboard() {
  const [user, setUser] = useState(MOCK_USER);
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadContracts = async () => {
      setIsLoading(true);
      const userContracts = await fetchContractsForUser(user.id, user.type);
      setContracts(userContracts);
      setIsLoading(false);
    };
    loadContracts();
  }, [user]);

  const toggleUserType = () => {
    setUser(currentUser => ({
        ...currentUser,
        type: currentUser.type === 'farmer' ? 'company' : 'farmer',
        id: currentUser.type === 'farmer' ? 'company-a' : 'farmer-x'
    }));
  }

  return (
    <div className="space-y-6">
        <Card>
            <CardHeader>
                <div className="flex justify-between items-center">
                    <div>
                        <CardTitle className="text-2xl font-headline">Contract Farming Dashboard</CardTitle>
                        <CardDescription>
                            Viewing as a <span className="font-semibold text-primary">{user.type}</span>. Manage your active and pending contracts.
                        </CardDescription>
                    </div>
                    <Button onClick={toggleUserType} variant="outline">
                        Switch to {user.type === 'farmer' ? 'Company' : 'Farmer'} View
                    </Button>
                </div>
            </CardHeader>
             <CardContent>
                <p>This is a placeholder for the contract farming feature. More functionality will be added soon!</p>
            </CardContent>
        </Card>
      
        <div className="space-y-4">
            <h2 className="text-xl font-semibold">Your Contracts</h2>
            {isLoading ? (
                <div className="flex justify-center items-center p-8">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
            ) : contracts.length > 0 ? (
                <div className="grid gap-4 md:grid-cols-2">
                {contracts.map(contract => (
                    <Card key={contract.id}>
                        <CardHeader>
                            <div className="flex justify-between items-start">
                                <div>
                                    <CardTitle className="text-lg">{contract.cropType}</CardTitle>
                                    <CardDescription>
                                        {user.type === 'farmer' ? `with ${contract.companyName}` : `with ${contract.farmerName}`}
                                    </CardDescription>
                                </div>
                                <Badge variant={contract.status === 'Active' ? 'default' : 'secondary'}>
                                    {contract.status}
                                </Badge>
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-2 text-sm">
                           <Separator />
                           <div className="pt-2">
                             <p><strong>Seed Type:</strong> {contract.seedType}</p>
                             <p><strong>Rate:</strong> Rs {contract.agreedRatePerKg}/kg</p>
                             <p><strong>Expected Yield:</strong> {contract.expectedYieldKg} kg</p>
                             <p><strong>Period:</strong> {new Date(contract.startDate).toLocaleDateString()} - {new Date(contract.endDate).toLocaleDateString()}</p>
                           </div>
                           <Button className="w-full mt-2">View Details</Button>
                        </CardContent>
                    </Card>
                ))}
                </div>
            ) : (
                <p className="text-muted-foreground text-center py-8">No contracts found.</p>
            )}
        </div>
    </div>
  );
}

