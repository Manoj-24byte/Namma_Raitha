

'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Contract, fetchContractsForUser, Company, fetchCompanies, FarmerUpdate, fetchFarmerUpdates, CompanyGuideline, fetchCompanyGuidelines } from '@/lib/contracts-db';
import { Loader2, MessageSquare, Send, Upload } from 'lucide-react';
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
import { useLanguage } from '@/context/language-context';

const MOCK_USER = {
  id: 'farmer-x',
  name: 'Raju Kumar',
  type: 'farmer' as 'farmer' | 'company'
};

const contractSchema = z.object({
    companyId: z.string(),
    companyName: z.string(),
    farmerId: z.string(),
    farmerName: z.string(),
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
  const [companies, setCompanies] = useState<Company[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [selectedContract, setSelectedContract] = useState<Contract | null>(null);
  const [farmerUpdates, setFarmerUpdates] = useState<FarmerUpdate[]>([]);
  const [companyGuidelines, setCompanyGuidelines] = useState<CompanyGuideline[]>([]);
  const [isDetailsLoading, setIsDetailsLoading] = useState(false);
  const { getUiText } = useLanguage();
  const T = getUiText().contracts;

  const { toast } = useToast();

  const form = useForm<ContractFormData>({
    resolver: zodResolver(contractSchema),
  });

  const loadDashboardData = async () => {
    setIsLoading(true);
    const userContracts = await fetchContractsForUser(user.id, user.type);
    setContracts(userContracts);
    if (user.type === 'farmer') {
        const availableCompanies = await fetchCompanies();
        setCompanies(availableCompanies);
    } else {
        setCompanies([]); // Clear companies if user is a company
    }
    setIsLoading(false);
  };
  
  useEffect(() => {
    loadDashboardData();
  }, [user]);

  const toggleUserType = () => {
    setUser(currentUser => {
        const isFarmer = currentUser.type === 'farmer';
        return {
            type: isFarmer ? 'company' : 'farmer',
            id: isFarmer ? 'company-a' : 'farmer-x',
            name: isFarmer ? 'FreshProduce Inc.' : 'Raju Kumar'
        }
    });
  }

  const handleProposeContract = (company: Company) => {
    setSelectedCompany(company);
    form.reset({
        companyId: company.id,
        companyName: company.name,
        farmerId: user.id,
        farmerName: user.name,
        cropType: '',
        seedType: '',
        agreedRatePerKg: 0,
        expectedYieldKg: 0,
        startDate: '',
        endDate: '',
    });
    setIsDialogOpen(true);
  }

  const handleCreateContract = async (data: ContractFormData) => {
    const result = await createContractAction(data);
    if (result.success) {
        toast({ title: T.proposalSent, description: T.proposalSentDesc(data.companyName)});
        setIsDialogOpen(false);
        form.reset();
        await loadDashboardData(); // Refresh the list
    } else {
        toast({ variant: 'destructive', title: T.error, description: result.error });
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

  const renderFarmerView = () => (
    <>
      {/* Existing Contracts */}
      <div className="space-y-4">
            <h2 className="text-xl font-semibold">{T.yourContracts}</h2>
            {isLoading ? (
                <div className="flex justify-center items-center p-8"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
            ) : contracts.length > 0 ? (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {contracts.map(contract => (
                        <Card key={contract.id}>
                            <CardHeader>
                                <div className="flex justify-between items-start">
                                    <div>
                                        <CardTitle className="text-lg">{contract.cropType}</CardTitle>
                                        <CardDescription>{T.with} {contract.companyName}</CardDescription>
                                    </div>
                                    <Badge variant={contract.status === 'Active' ? 'default' : 'secondary'}>{contract.status}</Badge>
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-2 text-sm pt-4">
                               <p><strong>{T.seed}:</strong> {contract.seedType}</p>
                               <p><strong>{T.rate}:</strong> Rs {contract.agreedRatePerKg}/kg</p>
                               <Button className="w-full mt-4" onClick={() => handleViewDetails(contract)}>{T.viewDetails}</Button>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            ) : (
                <p className="text-muted-foreground text-center py-4">{T.noContracts}</p>
            )}
        </div>
      <Separator className="my-8" />
      {/* Companies to Partner With */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold">{T.findPartner}</h2>
        <p className="text-muted-foreground">{T.findPartnerDesc}</p>
        {isLoading ? (
            <div className="flex justify-center items-center p-8"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
        ) : companies.length > 0 ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {companies.map(company => (
                    <Card key={company.id} className="flex flex-col">
                        <CardHeader className="flex-row items-center gap-4">
                           <Image src={company.logoUrl} alt={company.name} width={64} height={64} className="rounded-lg border" />
                           <div>
                                <CardTitle>{company.name}</CardTitle>
                           </div>
                        </CardHeader>
                        <CardContent className="flex-grow">
                            <p className="text-muted-foreground text-sm">{company.description}</p>
                        </CardContent>
                        <CardFooter>
                            <Button className="w-full" onClick={() => handleProposeContract(company)}>{T.proposeContract}</Button>
                        </CardFooter>
                    </Card>
                ))}
            </div>
        ) : (
            <p className="text-muted-foreground text-center py-8">{T.noCompanies}</p>
        )}
      </div>
    </>
  );

  const renderCompanyView = () => (
    <div className="space-y-4">
            <h2 className="text-xl font-semibold">{T.yourContracts}</h2>
            {isLoading ? (
                <div className="flex justify-center items-center p-8"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
            ) : contracts.length > 0 ? (
                <div className="grid gap-4 md:grid-cols-2">
                {contracts.map(contract => (
                    <Card key={contract.id}>
                        <CardHeader>
                            <div className="flex justify-between items-start">
                                <div>
                                    <CardTitle className="text-lg">{contract.cropType}</CardTitle>
                                    <CardDescription>{T.with} {contract.farmerName}</CardDescription>
                                </div>
                                <Badge variant={contract.status === 'Active' ? 'default' : 'secondary'}>{contract.status}</Badge>
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-2 text-sm pt-4">
                           <p><strong>{T.seedType}:</strong> {contract.seedType}</p>
                           <p><strong>{T.rate}:</strong> Rs {contract.agreedRatePerKg}/kg</p>
                           <p><strong>{T.expectedYield}:</strong> {contract.expectedYieldKg} kg</p>
                           <p><strong>{T.period}:</strong> {new Date(contract.startDate).toLocaleDateString()} - {new Date(contract.endDate).toLocaleDateString()}</p>
                           <Button className="w-full mt-2" onClick={() => handleViewDetails(contract)}>{T.viewDetails}</Button>
                        </CardContent>
                    </Card>
                ))}
                </div>
            ) : (
                <p className="text-muted-foreground text-center py-8">{T.noContractsFound}</p>
            )}
        </div>
  )

  return (
    <div className="space-y-6">
        <Card>
            <CardHeader>
                <div className="flex flex-wrap justify-between items-center gap-4">
                    <div>
                        <CardTitle className="text-2xl font-headline">{T.dashboardTitle}</CardTitle>
                        <CardDescription>
                           {T.viewingAs(user.type)} {T.manageDesc}
                        </CardDescription>
                    </div>
                     <div className="flex gap-2">
                        <Button onClick={toggleUserType} variant="outline">
                            {T.switchView(user.type === 'farmer' ? 'Company' : 'Farmer')}
                        </Button>
                    </div>
                </div>
            </CardHeader>
        </Card>
      
        {user.type === 'farmer' ? renderFarmerView() : renderCompanyView()}


        {/* Create/Propose Contract Dialog */}
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{T.proposeTo(selectedCompany?.name ?? '')}</DialogTitle>
                    <DialogDescription>{T.proposeDesc}</DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(handleCreateContract)} className="space-y-4">
                        <FormField control={form.control} name="cropType" render={({ field }) => (
                            <FormItem><FormLabel>{T.cropType}</FormLabel><FormControl><Input {...field} placeholder="e.g., Tomato" /></FormControl><FormMessage /></FormItem>
                        )} />
                         <FormField control={form.control} name="seedType" render={({ field }) => (
                            <FormItem><FormLabel>{T.seedType}</FormLabel><FormControl><Input {...field} placeholder="e.g., Hybrid Heirloom H-24" /></FormControl><FormMessage /></FormItem>
                        )} />
                        <div className="grid grid-cols-2 gap-4">
                             <FormField control={form.control} name="agreedRatePerKg" render={({ field }) => (
                                <FormItem><FormLabel>{T.proposedRate}</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                            )} />
                            <FormField control={form.control} name="expectedYieldKg" render={({ field }) => (
                                <FormItem><FormLabel>{T.expectedYieldKg}</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                            )} />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                             <FormField control={form.control} name="startDate" render={({ field }) => (
                                <FormItem><FormLabel>{T.startDate}</FormLabel><FormControl><Input type="date" {...field} /></FormControl><FormMessage /></FormItem>
                            )} />
                            <FormField control={form.control} name="endDate" render={({ field }) => (
                                <FormItem><FormLabel>{T.endDate}</FormLabel><FormControl><Input type="date" {...field} /></FormControl><FormMessage /></FormItem>
                            )} />
                        </div>
                        <DialogFooter>
                            <DialogClose asChild><Button type="button" variant="ghost">{T.cancel}</Button></DialogClose>
                            <Button type="submit" disabled={form.formState.isSubmitting}>
                                {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                {T.sendProposal}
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
                        <DialogTitle>{T.contractDetails}: {selectedContract.cropType}</DialogTitle>
                        <DialogDescription>
                            {user.type === 'farmer' ? `${T.with} ${selectedContract.companyName}` : `${T.with} ${selectedContract.farmerName}`}
                        </DialogDescription>
                    </DialogHeader>
                    {isDetailsLoading ? (
                        <div className="flex-1 flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>
                    ) : (
                    <div className="grid md:grid-cols-2 gap-6 flex-1 overflow-hidden">
                        {/* Left Pane */}
                        <div className="flex flex-col space-y-4 overflow-y-auto pr-2">
                           <div>
                                <h4 className="font-semibold mb-2">{T.contractTerms}</h4>
                                <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm p-3 rounded-md bg-muted/50">
                                    <div><span className="font-semibold">{T.status}:</span> <Badge variant={selectedContract.status === 'Active' ? 'default' : 'secondary'}>{selectedContract.status}</Badge></div>
                                    <div><span className="font-semibold">{T.seedType}:</span> {selectedContract.seedType}</div>
                                    <div><span className="font-semibold">{T.rate}:</span> Rs {selectedContract.agreedRatePerKg}/kg</div>
                                    <div><span className="font-semibold">{T.expectedYield}:</span> {selectedContract.expectedYieldKg} kg</div>
                                    <div className="col-span-2"><span className="font-semibold">{T.period}:</span> {new Date(selectedContract.startDate).toLocaleDateString()} - {new Date(selectedContract.endDate).toLocaleDateString()}</div>
                                </div>
                            </div>
                            <Separator />
                             <div>
                                <h4 className="font-semibold mb-2">{T.companyGuidelines}</h4>
                                <div className="space-y-3">
                                {companyGuidelines.map(g => (
                                    <div key={g.id} className="text-sm p-3 rounded-md border bg-blue-50 border-blue-200">
                                        <p className="font-bold text-blue-800">{g.instructionType}</p>
                                        <p className="text-blue-700">{g.message}</p>
                                        <p className="text-xs text-blue-500 mt-1">{new Date(g.guidelineTimestamp).toLocaleString()}</p>
                                    </div>
                                ))}
                                {companyGuidelines.length === 0 && <p className="text-sm text-muted-foreground">{T.noGuidelines}</p>}
                                </div>
                            </div>
                            {user.type === 'company' && (
                                <Card>
                                    <CardContent className="p-4">
                                         <h4 className="font-semibold mb-2 text-base">{T.sendGuideline}</h4>
                                        {/* Company Guideline Form */}
                                        <div className="flex gap-2">
                                            <Input placeholder={T.guidelinePlaceholder} />
                                            <Button><Send className="h-4 w-4" /></Button>
                                        </div>
                                    </CardContent>
                                </Card>
                            )}
                        </div>

                        {/* Right Pane */}
                        <div className="flex flex-col space-y-4 overflow-y-auto pr-2">
                            <div>
                                <h4 className="font-semibold mb-2">{T.farmerUpdates}</h4>
                                <div className="space-y-3">
                                {farmerUpdates.map(update => (
                                     <div key={update.id} className="text-sm p-3 rounded-md border bg-green-50 border-green-200">
                                        <p><strong>{T.fertilizerUsed}:</strong> {update.fertilizerUsed}</p>
                                        <p><strong>{T.pesticideUsed}:</strong> {update.pesticideUsed}</p>
                                        <p><strong>{T.notes}:</strong> {update.notes}</p>
                                        {update.photoUrl && <a href={update.photoUrl} target="_blank" className="text-green-600 hover:underline">{T.viewPhoto}</a>}
                                        <p className="text-xs text-green-500 mt-1">{new Date(update.timestamp).toLocaleString()}</p>
                                    </div>
                                ))}
                                {farmerUpdates.length === 0 && <p className="text-sm text-muted-foreground">{T.noFarmerUpdates}</p>}
                                </div>
                            </div>
                            {user.type === 'farmer' && (
                                <Card>
                                     <CardContent className="p-4">
                                        <h4 className="font-semibold mb-2 text-base">{T.logUpdate}</h4>
                                        {/* Farmer Update Form */}
                                         <div className="space-y-2">
                                             <Input placeholder={T.fertilizerPlaceholder} />
                                             <Input placeholder={T.pesticidePlaceholder} />
                                             <Textarea placeholder={T.notesPlaceholder} />
                                             <div className="flex justify-between gap-2">
                                                <Button variant="outline"><Upload className="mr-2 h-4 w-4" /> {T.uploadPhoto}</Button>
                                                <Button>{T.submitUpdate}</Button>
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
