
'use client';

import { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Contract, fetchContractsForUser, createContract, FarmerUpdate, fetchFarmerUpdates, CompanyGuideline, fetchCompanyGuidelines, addFarmerUpdate, addCompanyGuideline } from '@/lib/contracts-db';
import { Loader2, Plus, MessageSquare, Send, Upload } from 'lucide-react';
import { Badge } from './ui/badge';
import { Separator } from './ui/separator';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { createContractAction } from '@/app/actions';
import { Textarea } from './ui/textarea';

const MOCK_USER = {
  id: 'farmer-x',
  type: 'farmer' as 'farmer' | 'company'
};

const contractSchema = z.object({
    farmerName: z.string().min(1, "Farmer name is required"),
    cropType: z.string().min(1, "Crop type is required"),
    seedType: z.string().min(1, "Seed type is required"),
    agreedRatePerKg: z.coerce.number().min(1, "Rate must be positive"),
    expectedYieldKg: z.coerce.number().min(1, "Yield must be positive"),
    startDate: z.string().refine((val) => !isNaN(Date.parse(val)), { message: "Invalid start date" }),
    endDate: z.string().refine((val) => !isNaN(Date.parse(val)), { message: "Invalid end date" }),
});

type ContractFormData = z.infer<typeof contractSchema>;

export function ContractDashboard() {
  const [user, setUser] = useState(MOCK_USER);
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [selectedContract, setSelectedContract] = useState<Contract | null>(null);
  const [farmerUpdates, setFarmerUpdates] = useState<FarmerUpdate[]>([]);
  const [companyGuidelines, setCompanyGuidelines] = useState<CompanyGuideline[]>([]);
  const [isDetailsLoading, setIsDetailsLoading] = useState(false);

  const { toast } = useToast();

  const form = useForm<ContractFormData>({
    resolver: zodResolver(contractSchema),
    defaultValues: {
        farmerName: '',
        cropType: '',
        seedType: '',
        agreedRatePerKg: 0,
        expectedYieldKg: 0,
        startDate: '',
        endDate: '',
    },
  });

  const loadContracts = async () => {
    setIsLoading(true);
    const userContracts = await fetchContractsForUser(user.id, user.type);
    setContracts(userContracts);
    setIsLoading(false);
  };
  
  useEffect(() => {
    loadContracts();
  }, [user]);

  const toggleUserType = () => {
    setUser(currentUser => ({
        ...currentUser,
        type: currentUser.type === 'farmer' ? 'company' : 'farmer',
        id: currentUser.type === 'farmer' ? 'company-a' : 'farmer-x'
    }));
  }

  const handleCreateContract = async (data: ContractFormData) => {
    const newContractData = {
        ...data,
        companyId: 'company-a',
        companyName: 'FreshProduce Inc.',
        farmerId: 'farmer-z', // Mocking a new farmer for now
    }
    const result = await createContractAction(newContractData);
    if (result.success) {
        toast({ title: "Contract Created", description: `New contract for ${data.cropType} has been created.`});
        setIsDialogOpen(false);
        form.reset();
        await loadContracts(); // Refresh the list
    } else {
        toast({ variant: 'destructive', title: "Error", description: result.error });
    }
  }
  
  const handleViewDetails = async (contract: Contract) => {
    setSelectedContract(contract);
    setIsDetailsOpen(true);
    setIsDetailsLoading(true);
    const [updates, guidelines] = await Promise.all([
        fetchFarmerUpdates(contract.id),
        fetchCompanyGuidelines(contract.id)
    ]);
    setFarmerUpdates(updates);
    setCompanyGuidelines(guidelines);
    setIsDetailsLoading(false);
  }

  return (
    <div className="space-y-6">
        <Card>
            <CardHeader>
                <div className="flex flex-wrap justify-between items-center gap-4">
                    <div>
                        <CardTitle className="text-2xl font-headline">Contract Farming Dashboard</CardTitle>
                        <CardDescription>
                            Viewing as a <span className="font-semibold text-primary">{user.type}</span>. Manage your active and pending contracts.
                        </CardDescription>
                    </div>
                     <div className="flex gap-2">
                        {user.type === 'company' && (
                            <Button onClick={() => setIsDialogOpen(true)}>Create New Contract</Button>
                        )}
                        <Button onClick={toggleUserType} variant="outline">
                            Switch to {user.type === 'farmer' ? 'Company' : 'Farmer'} View
                        </Button>
                    </div>
                </div>
            </CardHeader>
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
                           <Button className="w-full mt-2" onClick={() => handleViewDetails(contract)}>View Details</Button>
                        </CardContent>
                    </Card>
                ))}
                </div>
            ) : (
                <p className="text-muted-foreground text-center py-8">No contracts found.</p>
            )}
        </div>

        {/* Create Contract Dialog */}
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Create New Contract</DialogTitle>
                    <DialogDescription>Fill in the details to create a new farming contract.</DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(handleCreateContract)} className="space-y-4">
                        <FormField control={form.control} name="farmerName" render={({ field }) => (
                            <FormItem><FormLabel>Farmer Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                        )} />
                        <FormField control={form.control} name="cropType" render={({ field }) => (
                            <FormItem><FormLabel>Crop Type</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                        )} />
                         <FormField control={form.control} name="seedType" render={({ field }) => (
                            <FormItem><FormLabel>Seed Type</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                        )} />
                        <div className="grid grid-cols-2 gap-4">
                             <FormField control={form.control} name="agreedRatePerKg" render={({ field }) => (
                                <FormItem><FormLabel>Rate (Rs/kg)</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                            )} />
                            <FormField control={form.control} name="expectedYieldKg" render={({ field }) => (
                                <FormItem><FormLabel>Expected Yield (kg)</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                            )} />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                             <FormField control={form.control} name="startDate" render={({ field }) => (
                                <FormItem><FormLabel>Start Date</FormLabel><FormControl><Input type="date" {...field} /></FormControl><FormMessage /></FormItem>
                            )} />
                            <FormField control={form.control} name="endDate" render={({ field }) => (
                                <FormItem><FormLabel>End Date</FormLabel><FormControl><Input type="date" {...field} /></FormControl><FormMessage /></FormItem>
                            )} />
                        </div>
                        <DialogFooter>
                            <DialogClose asChild><Button type="button" variant="ghost">Cancel</Button></DialogClose>
                            <Button type="submit" disabled={form.formState.isSubmitting}>
                                {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Create Contract
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>

        {/* View Contract Details Dialog */}
        <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
            <DialogContent className="max-w-4xl h-[90vh] flex flex-col">
                {selectedContract && (
                    <>
                    <DialogHeader>
                        <DialogTitle>Contract Details: {selectedContract.cropType}</DialogTitle>
                        <DialogDescription>
                            {user.type === 'farmer' ? `with ${selectedContract.companyName}` : `with ${selectedContract.farmerName}`}
                        </DialogDescription>
                    </DialogHeader>
                    {isDetailsLoading ? (
                        <div className="flex-1 flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>
                    ) : (
                    <div className="grid md:grid-cols-2 gap-6 flex-1 overflow-hidden">
                        {/* Left Pane */}
                        <div className="flex flex-col space-y-4 overflow-y-auto pr-2">
                           <div>
                                <h4 className="font-semibold mb-2">Contract Terms</h4>
                                <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm p-3 rounded-md bg-muted/50">
                                    <div><span className="font-semibold">Status:</span> <Badge variant={selectedContract.status === 'Active' ? 'default' : 'secondary'}>{selectedContract.status}</Badge></div>
                                    <div><span className="font-semibold">Seed Type:</span> {selectedContract.seedType}</div>
                                    <div><span className="font-semibold">Rate:</span> Rs {selectedContract.agreedRatePerKg}/kg</div>
                                    <div><span className="font-semibold">Expected Yield:</span> {selectedContract.expectedYieldKg} kg</div>
                                    <div className="col-span-2"><span className="font-semibold">Contract Period:</span> {new Date(selectedContract.startDate).toLocaleDateString()} - {new Date(selectedContract.endDate).toLocaleDateString()}</div>
                                </div>
                            </div>
                            <Separator />
                             <div>
                                <h4 className="font-semibold mb-2">Company Guidelines</h4>
                                <div className="space-y-3">
                                {companyGuidelines.map(g => (
                                    <div key={g.id} className="text-sm p-3 rounded-md border bg-blue-50 border-blue-200">
                                        <p className="font-bold text-blue-800">{g.instructionType}</p>
                                        <p className="text-blue-700">{g.message}</p>
                                        <p className="text-xs text-blue-500 mt-1">{new Date(g.guidelineTimestamp).toLocaleString()}</p>
                                    </div>
                                ))}
                                {companyGuidelines.length === 0 && <p className="text-sm text-muted-foreground">No guidelines yet.</p>}
                                </div>
                            </div>
                            {user.type === 'company' && (
                                <Card>
                                    <CardContent className="p-4">
                                         <h4 className="font-semibold mb-2 text-base">Send New Guideline</h4>
                                        {/* Company Guideline Form */}
                                        <div className="flex gap-2">
                                            <Input placeholder="Type a message..." />
                                            <Button><Send className="h-4 w-4" /></Button>
                                        </div>
                                    </CardContent>
                                </Card>
                            )}
                        </div>

                        {/* Right Pane */}
                        <div className="flex flex-col space-y-4 overflow-y-auto pr-2">
                            <div>
                                <h4 className="font-semibold mb-2">Farmer Updates</h4>
                                <div className="space-y-3">
                                {farmerUpdates.map(update => (
                                     <div key={update.id} className="text-sm p-3 rounded-md border bg-green-50 border-green-200">
                                        <p><strong>Fertilizer:</strong> {update.fertilizerUsed}</p>
                                        <p><strong>Pesticide:</strong> {update.pesticideUsed}</p>
                                        <p><strong>Notes:</strong> {update.notes}</p>
                                        {update.photoUrl && <a href={update.photoUrl} target="_blank" className="text-green-600 hover:underline">View Photo</a>}
                                        <p className="text-xs text-green-500 mt-1">{new Date(update.timestamp).toLocaleString()}</p>
                                    </div>
                                ))}
                                {farmerUpdates.length === 0 && <p className="text-sm text-muted-foreground">No updates from farmer yet.</p>}
                                </div>
                            </div>
                            {user.type === 'farmer' && (
                                <Card>
                                     <CardContent className="p-4">
                                        <h4 className="font-semibold mb-2 text-base">Log New Update</h4>
                                        {/* Farmer Update Form */}
                                         <div className="space-y-2">
                                             <Input placeholder="Fertilizer used (e.g., Urea 25kg)" />
                                             <Input placeholder="Pesticide used (e.g., Neem Oil)" />
                                             <Textarea placeholder="Notes..." />
                                             <div className="flex justify-between gap-2">
                                                <Button variant="outline"><Upload className="mr-2 h-4 w-4" /> Upload Photo</Button>
                                                <Button>Submit Update</Button>
                                             </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            )}
                        </div>
                    </div>
                    )}
                    </>
                )}
            </DialogContent>
        </Dialog>
    </div>
  );
}
