
'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import Image from 'next/image';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Contract, fetchContractsForUser, Company, fetchCompanies, Farmer, fetchFarmers, FarmerUpdate, fetchFarmerUpdates, CompanyGuideline, fetchCompanyGuidelines } from '@/lib/contracts-db';
import { Loader2, Send, Upload, Check, XIcon, PlusCircle, Trash2, MessageSquare } from 'lucide-react';
import { Badge } from './ui/badge';
import { Separator } from './ui/separator';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { createContractAction, updateContractStatusAction, addFarmerUpdateAction, addCompanyGuidelineAction, deleteContractAction } from '@/app/actions';
import { Textarea } from './ui/textarea';
import { useLanguage } from '@/context/language-context';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { useAuth } from '@/context/auth-context';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from './ui/alert-dialog';
import { useRouter } from 'next/navigation';
import { storage } from '@/lib/firebase';
import { ref, uploadBytesResumable, getDownloadURL } from "firebase/storage";
import { Progress } from './ui/progress';

const contractSchema = z.object({
    companyId: z.string(),
    companyName: z.string(),
    farmerId: z.string().min(1, "Please select a farmer"),
    farmerName: z.string(),
    cropType: z.string().min(1, "Crop type is required"),
    seedType: z.string().min(1, "Seed type is required"),
    agreedRatePerKg: z.coerce.number().min(1, "Rate must be positive"),
    expectedYieldKg: z.coerce.number().min(1, "Yield must be positive"),
    startDate: z.string().refine((val) => !isNaN(Date.parse(val)), { message: "Invalid start date" }),
    endDate: z.string().refine((val) => !isNaN(Date.parse(val)), { message: "Invalid end date" }),
});

type ContractFormData = z.infer<typeof contractSchema>;

const farmerUpdateSchema = z.object({
  fertilizerUsed: z.string().min(1, 'Please enter fertilizer details'),
  pesticideUsed: z.string().min(1, 'Please enter pesticide details'),
  notes: z.string().optional(),
  photoUrl: z.string().optional(),
});
type FarmerUpdateFormData = z.infer<typeof farmerUpdateSchema>;

const companyGuidelineSchema = z.object({
  instructionType: z.enum(['Fertilizer Reminder', 'Pest Control', 'Harvest Notice', 'General']),
  message: z.string().min(5, 'Guideline message is required'),
});
type CompanyGuidelineFormData = z.infer<typeof companyGuidelineSchema>;


interface ContractDashboardProps {
    userType: 'farmer' | 'company';
}

export function ContractDashboard({ userType }: ContractDashboardProps) {
  const { user } = useAuth();
  const router = useRouter();
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [dialogFarmers, setDialogFarmers] = useState<Farmer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [selectedContract, setSelectedContract] = useState<Contract | null>(null);
  const [farmerUpdates, setFarmerUpdates] = useState<FarmerUpdate[]>([]);
  const [companyGuidelines, setCompanyGuidelines] = useState<CompanyGuideline[]>([]);
  const [isDetailsLoading, setIsDetailsLoading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const { getUiText } = useLanguage();
  const T = getUiText().contracts;
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { toast } = useToast();

  const form = useForm<ContractFormData>({
    resolver: zodResolver(contractSchema),
  });

  const farmerUpdateForm = useForm<FarmerUpdateFormData>({
    resolver: zodResolver(farmerUpdateSchema),
    defaultValues: { fertilizerUsed: '', pesticideUsed: '', notes: '', photoUrl: '' }
  });
  
  const companyGuidelineForm = useForm<CompanyGuidelineFormData>({
    resolver: zodResolver(companyGuidelineSchema),
    defaultValues: { instructionType: 'General', message: '' }
  });

  const loadDashboardData = useCallback(async () => {
    if (!user) return;
    setIsLoading(true);
    const userContracts = await fetchContractsForUser(user.id);
    setContracts(userContracts);
    setIsLoading(false);
  }, [user]);
  
  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const handleProposeContract = async () => {
    if (!user || user.role !== 'company') return;
    
    const availableFarmers = await fetchFarmers();
    setDialogFarmers(availableFarmers);

    form.reset({
        companyId: user.id,
        companyName: user.companyName,
        farmerId: '',
        farmerName: '',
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
    const selectedFarmer = dialogFarmers.find(f => f.id === data.farmerId);
    if (!selectedFarmer) return;

    const result = await createContractAction({...data, farmerName: selectedFarmer.name});
    if (result.success) {
        toast({ title: T.proposalSent, description: T.proposalSentDesc(data.farmerName)});
        setIsDialogOpen(false);
        form.reset();
        await loadDashboardData();
    } else {
        toast({ variant: 'destructive', title: T.error, description: result.error });
    }
  }

  const handleUpdateStatus = async (contractId: string, status: Contract['status']) => {
    const result = await updateContractStatusAction(contractId, status);
     if (result.success) {
        toast({ title: "Contract Updated", description: `Contract has been ${status}.`});
        await loadDashboardData();
        if (selectedContract?.id === contractId) {
            setSelectedContract(prev => prev ? { ...prev, status } : null);
        }
    } else {
        toast({ variant: 'destructive', title: T.error, description: result.error });
    }
  }

  const handleDeleteContract = async (contractId: string) => {
    setIsDeleting(true);
    const result = await deleteContractAction(contractId);
    if (result.success) {
      toast({ title: "Contract Deleted", description: "The pending proposal has been deleted." });
      await loadDashboardData();
    } else {
      toast({ variant: 'destructive', title: T.error, description: result.error });
    }
    setIsDeleting(false);
  }

  const loadDetailsData = useCallback(async (contractId: string) => {
      setIsDetailsLoading(true);
      const [updates, guidelines] = await Promise.all([
          fetchFarmerUpdates(contractId),
          fetchCompanyGuidelines(contractId)
      ]);
      setFarmerUpdates(updates);
      setCompanyGuidelines(guidelines);
      setIsDetailsLoading(false);
  }, []);
  
  const handleViewDetails = async (contract: Contract) => {
    setSelectedContract(contract);
    setIsDetailsOpen(true);
    await loadDetailsData(contract.id);
  }

  const handleAddFarmerUpdate = async (data: FarmerUpdateFormData) => {
    if (!selectedContract) return;
    const result = await addFarmerUpdateAction(selectedContract.id, data);
    if (result.success) {
      toast({ title: "Update Added", description: "Your update has been logged." });
      farmerUpdateForm.reset({ fertilizerUsed: '', pesticideUsed: '', notes: '', photoUrl: '' });
      await loadDetailsData(selectedContract.id);
    } else {
      toast({ variant: 'destructive', title: "Error", description: result.error });
    }
  }

  const handleAddCompanyGuideline = async (data: CompanyGuidelineFormData) => {
    if (!selectedContract) return;
    const result = await addCompanyGuidelineAction(selectedContract.id, data);
     if (result.success) {
      toast({ title: "Guideline Sent", description: "Your guideline has been sent to the farmer." });
      companyGuidelineForm.reset();
      await loadDetailsData(selectedContract.id);
    } else {
      toast({ variant: 'destructive', title: "Error", description: result.error });
    }
  }

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !selectedContract || !user) return;

    setIsUploading(true);
    setUploadProgress(0);
    
    const storageRef = ref(storage, `contract-updates/${selectedContract.id}/${user.id}/${Date.now()}_${file.name}`);
    const uploadTask = uploadBytesResumable(storageRef, file);

    uploadTask.on('state_changed',
      (snapshot) => {
        const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
        setUploadProgress(progress);
      },
      (error) => {
        console.error("Error uploading image:", error);
        toast({ variant: 'destructive', title: "Upload Failed", description: "Could not upload the image. Please try again." });
        setIsUploading(false);
      },
      async () => {
        const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
        farmerUpdateForm.setValue('photoUrl', downloadURL);
        toast({ title: "Image Uploaded", description: "Image is ready to be submitted with your update." });
        setIsUploading(false);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
      }
    );
  };
  
  const handleChatNavigation = (partnerId: string) => {
      setIsDetailsOpen(false);
      router.push(`/chats?userId=${partnerId}`);
  }

  if (!user || isLoading) {
    return <div className="flex justify-center items-center p-8"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }
  
  const pendingContracts = contracts.filter(c => c.status === 'Pending');
  const otherContracts = contracts.filter(c => c.status !== 'Pending');

  const renderContractCard = (contract: Contract) => (
       <Card key={contract.id}>
            <CardHeader>
                <div className="flex justify-between items-start">
                    <div>
                        <CardTitle className="text-lg">{contract.cropType}</CardTitle>
                        <CardDescription>{T.with} {user.role === 'farmer' ? contract.companyName : contract.farmerName}</CardDescription>
                    </div>
                    <Badge variant={contract.status === 'Active' ? 'default' : (contract.status === 'Rejected' ? 'destructive' : 'secondary')}>{contract.status}</Badge>
                </div>
            </CardHeader>
            <CardContent className="space-y-2 text-sm pt-4">
                <p><strong>{T.seed}:</strong> {contract.seedType}</p>
                <p><strong>{T.rate}:</strong> Rs {contract.agreedRatePerKg}/kg</p>
                {user.role === 'company' && <p><strong>{T.expectedYield}:</strong> {contract.expectedYieldKg} kg</p>}
                {user.role === 'company' && <p><strong>{T.period}:</strong> {new Date(contract.startDate).toLocaleDateString()} - {new Date(contract.endDate).toLocaleDateString()}</p>}
                <Button className="w-full mt-4" onClick={() => handleViewDetails(contract)}>{T.viewDetails}</Button>
            </CardContent>
            <CardFooter className="flex gap-2">
                {contract.status === 'Pending' && user.role === 'farmer' && (
                    <>
                        <Button className="w-full" variant="destructive" onClick={() => handleUpdateStatus(contract.id, 'Rejected')}>
                            <XIcon className="mr-2 h-4 w-4" /> Reject
                        </Button>
                        <Button className="w-full" onClick={() => handleUpdateStatus(contract.id, 'Active')}>
                            <Check className="mr-2 h-4 w-4" /> Accept
                        </Button>
                    </>
                )}
                 {contract.status === 'Pending' && user.role === 'company' && (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button className="w-full" variant="destructive">
                            <Trash2 className="mr-2 h-4 w-4" /> Cancel Proposal
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This will permanently delete the contract proposal for {contract.farmerName}. This action cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Go Back</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleDeleteContract(contract.id)} disabled={isDeleting}>
                            {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Yes, Cancel Proposal
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                )}
            </CardFooter>
        </Card>
  );

  const renderContractsView = (title: string, contractList: Contract[], emptyMessage: string) => (
    <div className="space-y-4">
        <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold">{title}</h2>
        </div>
        
        {isLoading ? (
             <div className="flex justify-center items-center p-8"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
        ) : contractList.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {contractList.map(renderContractCard)}
            </div>
        ) : (
             <p className="text-muted-foreground text-center py-4">{emptyMessage}</p>
        )}
    </div>
  );

  return (
    <div className="space-y-6">
        <Card>
            <CardHeader>
                <div className="flex flex-wrap justify-between items-center gap-4">
                    <div>
                        <CardTitle className="text-2xl font-headline">{T.dashboardTitle}</CardTitle>
                        <CardDescription>
                           {T.viewingAs(user.role)} {T.manageDesc}
                        </CardDescription>
                    </div>
                     {user.role === 'company' && (
                         <Button onClick={handleProposeContract}>
                            <PlusCircle className="mr-2 h-4 w-4"/>
                            {T.proposeNewContract}
                        </Button>
                    )}
                </div>
            </CardHeader>
        </Card>
      
       {renderContractsView("Pending Contracts", pendingContracts, "No pending contracts found.")}
       
       <Separator />
       
       {renderContractsView("Your Contracts", otherContracts, "No your contracts found.")}


        {/* Create/Propose Contract Dialog */}
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{T.proposeNewContract}</DialogTitle>
                    <DialogDescription>{T.proposeDesc}</DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(handleCreateContract)} className="space-y-4">
                        
                        <FormField control={form.control} name="farmerId" render={({ field }) => (
                            <FormItem>
                                <FormLabel>Farmer</FormLabel>
                                <Select onValueChange={(value) => {
                                    field.onChange(value);
                                    const farmer = dialogFarmers.find(f => f.id === value);
                                    if (farmer) {
                                        form.setValue('farmerName', farmer.name);
                                    }
                                }} defaultValue={field.value}>
                                    <FormControl>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select a farmer" />
                                        </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                        {dialogFarmers.map(farmer => (
                                            <SelectItem key={farmer.id} value={farmer.id}>{farmer.name} ({farmer.location})</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <FormMessage />
                            </FormItem>
                        )} />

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
                        <div className="flex justify-between items-center">
                            <div>
                                <DialogTitle>{T.contractDetails}: {selectedContract.cropType}</DialogTitle>
                                <DialogDescription>
                                    {user.role === 'farmer' ? `${T.with} ${selectedContract.companyName}` : `${T.with} ${selectedContract.farmerName}`}
                                </DialogDescription>
                            </div>
                            <Button
                                variant="outline"
                                onClick={() => handleChatNavigation(user.role === 'farmer' ? selectedContract.companyId : selectedContract.farmerId)}
                            >
                                <MessageSquare className="mr-2 h-4 w-4" />
                                Chat with Partner
                            </Button>
                        </div>
                    </DialogHeader>
                    {isDetailsLoading ? (
                        <div className="flex-1 flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>
                    ) : (
                    <div className="grid md:grid-cols-2 gap-6 flex-1 overflow-y-auto pr-2">
                        {/* Left Pane */}
                        <div className="flex flex-col space-y-4">
                           <div>
                                <h4 className="font-semibold mb-2">{T.contractTerms}</h4>
                                <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm p-3 rounded-md bg-muted/50">
                                    <div>
                                        <span className="font-semibold">{T.status}:</span> 
                                        <Badge variant={selectedContract.status === 'Active' ? 'default' : (selectedContract.status === 'Rejected' ? 'destructive' : 'secondary')}>{selectedContract.status}</Badge>
                                    </div>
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
                                    <div key={g.id} className="text-sm p-3 rounded-md border bg-blue-50 border-blue-200 dark:bg-blue-900/20 dark:border-blue-700/40">
                                        <p className="font-bold text-blue-800 dark:text-blue-300">{g.instructionType}</p>
                                        <p className="text-blue-700 dark:text-blue-400">{g.message}</p>
                                        <p className="text-xs text-blue-500 mt-1">{new Date(g.guidelineTimestamp).toLocaleString()}</p>
                                    </div>
                                ))}
                                {companyGuidelines.length === 0 && <p className="text-sm text-muted-foreground">{T.noGuidelines}</p>}
                                </div>
                            </div>
                            {user.role === 'company' && selectedContract.status === 'Active' && (
                                <Card>
                                    <CardContent className="p-4">
                                         <h4 className="font-semibold mb-2 text-base">{T.sendGuideline}</h4>
                                        <Form {...companyGuidelineForm}>
                                            <form onSubmit={companyGuidelineForm.handleSubmit(handleAddCompanyGuideline)} className="space-y-2">
                                                <FormField control={companyGuidelineForm.control} name="instructionType" render={({ field }) => (
                                                    <FormItem>
                                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                            <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                                                            <SelectContent>
                                                                <SelectItem value="General">General</SelectItem>
                                                                <SelectItem value="Fertilizer Reminder">Fertilizer Reminder</SelectItem>
                                                                <SelectItem value="Pest Control">Pest Control</SelectItem>
                                                                <SelectItem value="Harvest Notice">Harvest Notice</SelectItem>
                                                            </SelectContent>
                                                        </Select>
                                                    </FormItem>
                                                )} />
                                                <FormField control={companyGuidelineForm.control} name="message" render={({ field }) => (
                                                    <FormItem>
                                                        <FormControl><Textarea {...field} placeholder={T.guidelinePlaceholder} /></FormControl>
                                                        <FormMessage/>
                                                    </FormItem>
                                                )} />
                                                <Button type="submit" disabled={companyGuidelineForm.formState.isSubmitting}>
                                                  {companyGuidelineForm.formState.isSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin"/>}
                                                  <Send className="h-4 w-4 mr-2" /> Send
                                                </Button>
                                            </form>
                                        </Form>
                                    </CardContent>
                                </Card>
                            )}
                        </div>

                        {/* Right Pane */}
                        <div className="flex flex-col space-y-4">
                            <div>
                                <h4 className="font-semibold mb-2">{T.farmerUpdates}</h4>
                                <div className="space-y-3">
                                {farmerUpdates.map(update => (
                                     <div key={update.id} className="text-sm p-3 rounded-md border bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-700/40">
                                        <p><strong>{T.fertilizerUsed}:</strong> {update.fertilizerUsed}</p>
                                        <p><strong>{T.pesticideUsed}:</strong> {update.pesticideUsed}</p>
                                        {update.notes && <p><strong>{T.notes}:</strong> {update.notes}</p>}
                                        {update.photoUrl && <a href={update.photoUrl} target="_blank" className="text-green-600 hover:underline" rel="noopener noreferrer">{T.viewPhoto}</a>}
                                        <p className="text-xs text-green-500 mt-1">{new Date(update.timestamp).toLocaleString()}</p>
                                    </div>
                                ))}
                                {farmerUpdates.length === 0 && <p className="text-sm text-muted-foreground">{T.noFarmerUpdates}</p>}
                                </div>
                            </div>
                            {user.role === 'farmer' && selectedContract.status === 'Active' && (
                                <Card>
                                     <CardContent className="p-4">
                                        <h4 className="font-semibold mb-2 text-base">{T.logUpdate}</h4>
                                        <Form {...farmerUpdateForm}>
                                            <form onSubmit={farmerUpdateForm.handleSubmit(handleAddFarmerUpdate)} className="space-y-2">
                                                <FormField control={farmerUpdateForm.control} name="fertilizerUsed" render={({ field }) => (
                                                    <FormItem><FormControl><Input {...field} placeholder={T.fertilizerPlaceholder} /></FormControl><FormMessage/></FormItem>
                                                )} />
                                                <FormField control={farmerUpdateForm.control} name="pesticideUsed" render={({ field }) => (
                                                    <FormItem><FormControl><Input {...field} placeholder={T.pesticidePlaceholder} /></FormControl><FormMessage/></FormItem>
                                                )} />
                                                <FormField control={farmerUpdateForm.control} name="notes" render={({ field }) => (
                                                    <FormItem><FormControl><Textarea {...field} placeholder={T.notesPlaceholder} /></FormControl><FormMessage/></FormItem>
                                                )} />
                                                
                                                {isUploading && (
                                                    <div className="space-y-1">
                                                        <Progress value={uploadProgress} />
                                                        <p className="text-xs text-muted-foreground text-center">Uploading... {Math.round(uploadProgress)}%</p>
                                                    </div>
                                                )}

                                                {farmerUpdateForm.watch('photoUrl') && !isUploading && (
                                                    <div className="relative h-24 w-24">
                                                        <Image src={farmerUpdateForm.watch('photoUrl')!} alt="Uploaded preview" fill className="rounded-md object-cover" />
                                                    </div>
                                                )}
                                                <div className="flex justify-between gap-2">
                                                    <Input type="file" accept="image/*" className="hidden" ref={fileInputRef} onChange={handleFileChange} />
                                                    <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()} disabled={isUploading}>
                                                        <Upload className="mr-2 h-4 w-4" />
                                                        {T.uploadPhoto}
                                                    </Button>
                                                    <Button type="submit" disabled={farmerUpdateForm.formState.isSubmitting || isUploading}>
                                                        {farmerUpdateForm.formState.isSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin"/>}
                                                        {T.submitUpdate}
                                                    </Button>
                                                </div>
                                            </form>
                                        </Form>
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
    

    

    