
'use client';

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import Image from 'next/image';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Contract, fetchContractsForUser, Company, fetchCompanies, Farmer, fetchFarmers, FarmerUpdate, fetchFarmerUpdates, CompanyGuideline, fetchCompanyGuidelines } from '@/lib/contracts-db';
import { Loader2, Send, Upload, Check, XIcon, PlusCircle, Trash2, MessageSquare, Briefcase, Reply, Building, User, Camera, MapPin } from 'lucide-react';
import { Badge } from './ui/badge';
import { Separator } from './ui/separator';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from './ui/input';
import { useToast } from '@/hooks/use-toast';
import { createContractAction, updateContractStatusAction, addFarmerUpdateAction, addCompanyGuidelineAction, deleteContractAction, acceptContractAction } from '@/app/actions';
import { Textarea } from './ui/textarea';
import { useLanguage } from '@/context/language-context';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { useAuth } from '@/context/auth-context';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from './ui/alert-dialog';
import { useRouter } from 'next/navigation';
import { Progress } from './ui/progress';
import { Skeleton } from './ui/skeleton';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { ScrollArea } from './ui/scroll-area';
import { cn } from '@/lib/utils';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';

const contractSchema = z.object({
    companyId: z.string(),
    companyName: z.string(),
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
  photoDataUri: z.string().optional(),
  location: z.string().optional(),
  captureTimestamp: z.string().optional(),
});
type FarmerUpdateFormData = z.infer<typeof farmerUpdateSchema>;

const companyGuidelineSchema = z.object({
  instructionType: z.enum(['Fertilizer Reminder', 'Pest Control', 'Harvest Notice', 'General', 'Reply to Update']),
  message: z.string().min(5, 'Guideline message is required'),
});
type CompanyGuidelineFormData = z.infer<typeof companyGuidelineSchema>;


interface ContractDashboardProps {
    userType: 'farmer' | 'company';
}

export function ContractDashboard({ userType }: ContractDashboardProps) {
  const { user } = useAuth();
  const router = useRouter();
  const [myContracts, setMyContracts] = useState<Contract[]>([]);
  const [openContracts, setOpenContracts] = useState<Contract[]>([]);
  const [isMyContractsLoading, setIsMyContractsLoading] = useState(true);
  const [isOpenContractsLoading, setIsOpenContractsLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [selectedContract, setSelectedContract] = useState<Contract | null>(null);
  const [farmerUpdates, setFarmerUpdates] = useState<FarmerUpdate[]>([]);
  const [companyGuidelines, setCompanyGuidelines] = useState<CompanyGuideline[]>([]);
  const [isDetailsLoading, setIsDetailsLoading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isCameraDialogOpen, setIsCameraDialogOpen] = useState(false);

  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const [gpsPosition, setGpsPosition] = useState<GeolocationPosition | null>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [locationName, setLocationName] = useState<string | null>('Acquiring GPS...');

  const { getUiText } = useLanguage();
  const T = getUiText().contracts;
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const companyGuidelineMessageRef = useRef<HTMLTextAreaElement>(null);


  const { toast } = useToast();

  const form = useForm<ContractFormData>({
    resolver: zodResolver(contractSchema),
  });

  const farmerUpdateForm = useForm<FarmerUpdateFormData>({
    resolver: zodResolver(farmerUpdateSchema),
    defaultValues: { fertilizerUsed: '', pesticideUsed: '', notes: '', photoDataUri: '', location: '', captureTimestamp: '' }
  });
  
  const companyGuidelineForm = useForm<CompanyGuidelineFormData>({
    resolver: zodResolver(companyGuidelineSchema),
    defaultValues: { instructionType: 'General', message: '' }
  });

  const loadDashboardData = useCallback(async () => {
    if (!user) return;

    const fetchMyContracts = async () => {
      setIsMyContractsLoading(true);
      try {
        const myContractsResult = await fetchContractsForUser(user.id, user.role as 'farmer' | 'company');
        setMyContracts(myContractsResult);
      } catch (error) {
        console.error("Failed to fetch active contracts:", error);
        toast({ variant: 'destructive', title: "Error", description: "Could not load your active contracts." });
      } finally {
        setIsMyContractsLoading(false);
      }
    };
    
    const fetchOpenContracts = async () => {
       setIsOpenContractsLoading(true);
        try {
            const openContractsResult = await fetchContractsForUser(user.id, user.role as 'farmer' | 'company', 'open');
            setOpenContracts(openContractsResult);
        } catch (error) {
            console.error("Failed to fetch open contracts:", error);
            toast({ variant: 'destructive', title: "Error", description: "Could not load open contracts." });
        } finally {
            setIsOpenContractsLoading(false);
        }
    };
    
    fetchMyContracts();
    fetchOpenContracts();
  }, [user, toast]);
  
  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const reverseGeocode = async (lat: number, lon: number) => {
    try {
      const response = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`);
      const data = await response.json();
      if (data && (data.locality || data.city)) {
        const locationParts = [
          data.locality,
          data.city,
          data.principalSubdivision,
          data.countryName,
        ].filter(Boolean);
        setLocationName(locationParts.join(', '));
      } else {
        setLocationName('Place name not found');
      }
    } catch (e) {
      console.error('Reverse geocoding failed', e);
      setLocationName('Place name lookup failed');
    }
  };

  useEffect(() => {
    if (isCameraDialogOpen) {
      const getCameraPermission = async () => {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
          setHasCameraPermission(true);
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }
        } catch (error) {
          console.error('Error accessing camera:', error);
          setHasCameraPermission(false);
          toast({
            variant: 'destructive',
            title: 'Camera Access Denied',
            description: 'Please enable camera permissions in your browser settings to use this feature.',
          });
        }
      };
      getCameraPermission();

      const getGpsPosition = () => {
        setLocationName('Acquiring GPS...');
        setGpsError(null);
        setGpsPosition(null);

        if (navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(
            (position) => {
              setGpsPosition(position);
              reverseGeocode(position.coords.latitude, position.coords.longitude);
              setGpsError(null);
            },
            (error) => {
              setGpsError(`GPS Error: ${error.message}. Please ensure location services are enabled and you have a clear view of the sky.`);
              setLocationName(null);
            },
            { enableHighAccuracy: true, timeout: 30000, maximumAge: 0 }
          );
        } else {
          setGpsError('Geolocation is not supported by this browser.');
        }
      };
      getGpsPosition();
    } else {
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
        videoRef.current.srcObject = null;
      }
    }
  }, [isCameraDialogOpen, toast]);

  const handlePostContract = async () => {
    if (!user || user.role !== 'company') return;
    
    form.reset({
        companyId: user.id,
        companyName: user.companyName,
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
        toast({ title: "Contract Posted", description: "Your open contract has been posted to the marketplace."});
        setIsDialogOpen(false);
        form.reset();
        await loadDashboardData();
    } else {
        toast({ variant: 'destructive', title: T.error, description: result.error });
    }
  }

  const handleAcceptContract = async (contractId: string) => {
    if (!user || user.role !== 'farmer') return;
    const result = await acceptContractAction(contractId, user.id, user.name);
     if (result.success) {
        toast({ title: "Contract Accepted", description: "The contract is now active."});
        await loadDashboardData();
    } else {
        toast({ variant: 'destructive', title: T.error, description: result.error });
    }
  }

  const handleDeleteContract = async (contractId: string) => {
    setIsDeleting(true);
    const result = await deleteContractAction(contractId);
    if (result.success) {
      toast({ title: "Contract Deleted", description: "The open contract has been deleted." });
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
    if (!selectedContract || !user) return;

    const result = await addFarmerUpdateAction(selectedContract.id, data);

    if (result.success) {
      toast({ title: "Update Added", description: "Your update has been logged." });
      farmerUpdateForm.reset({ fertilizerUsed: '', pesticideUsed: '', notes: '', photoDataUri: '', location: '', captureTimestamp: '' });
      await loadDetailsData(selectedContract.id);
    } else {
      toast({ variant: "destructive", title: "Error", description: result.error });
    }
  };

  const handleAddCompanyGuideline = async (data: CompanyGuidelineFormData) => {
    if (!selectedContract || !user) return;
    const result = await addCompanyGuidelineAction(selectedContract.id, data);
     if (result.success) {
      toast({ title: "Guideline Sent", description: "Your guideline has been sent to the farmer." });
      companyGuidelineForm.reset();
      await loadDetailsData(selectedContract.id);
    } else {
      toast({ variant: 'destructive', title: "Error", description: result.error });
    }
  }

  const handleCapturePhoto = () => {
    if (videoRef.current && canvasRef.current && hasCameraPermission) {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        const timestamp = new Date();

        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const context = canvas.getContext('2d');
        
        if (context) {
            context.drawImage(video, 0, 0, canvas.width, canvas.height);
            
            context.fillStyle = 'rgba(0, 0, 0, 0.6)';
            context.fillRect(0, canvas.height - 40, canvas.width, 40);
            context.fillStyle = 'white';
            context.font = '14px Arial';
            
            const timestampString = timestamp.toLocaleString();
            context.fillText(timestampString, 10, canvas.height - 15);

            let locationString = "GPS: Not available";
            if (gpsPosition) {
                const { latitude, longitude } = gpsPosition.coords;
                const lat = latitude.toFixed(5);
                const lon = longitude.toFixed(5);
                locationString = `GPS: ${lat}, ${lon}`;
                if (locationName && !locationName.includes('Acquiring')) {
                    locationString = `📍 ${locationName} (${lat}, ${lon})`;
                }
            }
            context.fillText(locationString, 10, canvas.height - 15);

            const dataUri = canvas.toDataURL('image/jpeg');

            farmerUpdateForm.setValue('photoDataUri', dataUri);
            farmerUpdateForm.setValue('captureTimestamp', timestampString);
            farmerUpdateForm.setValue('location', locationString);

            toast({ title: "Image Captured", description: "Geotagged image is ready." });
            setIsCameraDialogOpen(false);
        }
    }
  };
  
  const handleChatNavigation = (partnerId: string) => {
      setIsDetailsOpen(false);
      router.push(`/chats?userId=${partnerId}`);
  }

  const handleReplyToUpdate = (update: FarmerUpdate) => {
    companyGuidelineForm.setValue('instructionType', 'Reply to Update');
    const replyTag = `[reply_to_update_id:${update.id}]`;
    const quotedMessage = `> In response to your update on ${new Date(update.timestamp).toLocaleDateString()}:\n> "${update.notes || 'Fertilizer: ' + update.fertilizerUsed}"\n\n${replyTag}`;
    companyGuidelineForm.setValue('message', quotedMessage);

    if (companyGuidelineMessageRef.current) {
        companyGuidelineMessageRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTimeout(() => {
            companyGuidelineMessageRef.current?.focus();
            const len = companyGuidelineForm.getValues('message').length - replyTag.length;
            companyGuidelineMessageRef.current?.setSelectionRange(len, len);
        }, 300);
    }
  };

  const { replies, generalGuidelines } = useMemo(() => {
    const replies: CompanyGuideline[] = [];
    const generalGuidelines: CompanyGuideline[] = [];
    companyGuidelines.forEach(g => {
        if (g.instructionType === 'Reply to Update') {
            replies.push(g);
        } else {
            generalGuidelines.push(g);
        }
    });
    return { replies, generalGuidelines };
  }, [companyGuidelines]);
  
  const timelineEvents = useMemo(() => {
     return [...farmerUpdates].sort((a,b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  }, [farmerUpdates]);


  if (!user) {
    return <div className="flex justify-center items-center p-8"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  const renderContractCard = (contract: Contract) => (
       <Card key={contract.id}>
            <CardHeader>
                <div className="flex justify-between items-start">
                    <div>
                        <CardTitle className="text-lg">{contract.cropType}</CardTitle>
                        <CardDescription>{T.with} {user.role === 'farmer' ? contract.companyName : contract.farmerName || 'Any Farmer'}</CardDescription>
                    </div>
                    <Badge variant={contract.status === 'Active' ? 'default' : (contract.status === 'Open' ? 'outline' : 'secondary')}>{contract.status}</Badge>
                </div>
            </CardHeader>
            <CardContent className="space-y-2 text-sm pt-4">
                <p><strong>{T.seed}:</strong> {contract.seedType}</p>
                <p><strong>{T.rate}:</strong> Rs {contract.agreedRatePerKg}/kg</p>
                <p><strong>{T.expectedYield}:</strong> {contract.expectedYieldKg} kg</p>
                <p><strong>{T.period}:</strong> {new Date(contract.startDate).toLocaleDateString()} - {new Date(contract.endDate).toLocaleDateString()}</p>
            </CardContent>
            <CardFooter className="flex gap-2">
                {contract.status !== 'Open' ? (
                     <Button className="w-full mt-4" onClick={() => handleViewDetails(contract)}>{T.viewDetails}</Button>
                ) : (
                    user.role === 'farmer' ? (
                        <Button className="w-full" onClick={() => handleAcceptContract(contract.id)}>
                            <Check className="mr-2 h-4 w-4" /> Accept Contract
                        </Button>
                    ) : (
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button className="w-full" variant="destructive">
                                <Trash2 className="mr-2 h-4 w-4" /> Delete Listing
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                              <AlertDialogDescription>
                                This will permanently delete this open contract listing. This action cannot be undone.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Go Back</AlertDialogCancel>
                              <AlertDialogAction onClick={() => handleDeleteContract(contract.id)} disabled={isDeleting}>
                                {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Yes, Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                    )
                )}
            </CardFooter>
        </Card>
  );

  const renderContractsView = (title: string, contractList: Contract[], emptyMessage: string, viewIsLoading: boolean) => (
    <div className="space-y-4">
        <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold">{title}</h2>
        </div>
        
        {viewIsLoading ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {Array.from({length: 3}).map((_, i) => <Skeleton key={i} className="h-64 w-full" />)}
            </div>
        ) : contractList.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {contractList.map(c => renderContractCard(c))}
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
                         <Button onClick={handlePostContract}>
                            <PlusCircle className="mr-2 h-4 w-4"/>
                            Post New Contract
                        </Button>
                    )}
                </div>
            </CardHeader>
        </Card>
      
       {renderContractsView("Your Active Contracts", myContracts, "You have no active contracts.", isMyContractsLoading)}
       
       <Separator />
       
       {user.role === 'farmer' && renderContractsView("Open Contracts Available", openContracts, "No open contracts available right now.", isOpenContractsLoading)}
       {user.role === 'company' && renderContractsView("Your Open Contract Postings", openContracts, "You have not posted any open contracts.", isOpenContractsLoading)}


        {/* Create/Propose Contract Dialog */}
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Post New Open Contract</DialogTitle>
                    <DialogDescription>Fill in the details for an open contract that any farmer can accept.</DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(handleCreateContract)} className="space-y-4">
                        
                        <FormField control={form.control} name="cropType" render={({ field }) => (
                            <FormItem><FormLabel>{T.createDialog.cropType}</FormLabel><FormControl><Input {...field} placeholder={T.createDialog.cropPlaceholder} /></FormControl><FormMessage /></FormItem>
                        )} />
                         <FormField control={form.control} name="seedType" render={({ field }) => (
                            <FormItem><FormLabel>{T.createDialog.seedType}</FormLabel><FormControl><Input {...field} placeholder={T.createDialog.seedPlaceholder} /></FormControl><FormMessage /></FormItem>
                        )} />
                        <div className="grid grid-cols-2 gap-4">
                             <FormField control={form.control} name="agreedRatePerKg" render={({ field }) => (
                                <FormItem><FormLabel>{T.createDialog.rate}</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                            )} />
                            <FormField control={form.control} name="expectedYieldKg" render={({ field }) => (
                                <FormItem><FormLabel>{T.createDialog.yield}</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                            )} />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                             <FormField control={form.control} name="startDate" render={({ field }) => (
                                <FormItem><FormLabel>{T.createDialog.startDate}</FormLabel><FormControl><Input type="date" {...field} /></FormControl><FormMessage /></FormItem>
                            )} />
                            <FormField control={form.control} name="endDate" render={({ field }) => (
                                <FormItem><FormLabel>{T.createDialog.endDate}</FormLabel><FormControl><Input type="date" {...field} /></FormControl><FormMessage /></FormItem>
                            )} />
                        </div>
                        <DialogFooter>
                            <DialogClose asChild><Button type="button" variant="ghost">{T.cancel}</Button></DialogClose>
                            <Button type="submit" disabled={form.formState.isSubmitting}>
                                {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Post Contract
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
                                <DialogTitle>{T.detailsDialog.title}: {selectedContract.cropType}</DialogTitle>
                                <DialogDescription>
                                    {selectedContract.farmerName ? (user.role === 'farmer' ? T.detailsDialog.withPartner(selectedContract.companyName) : T.detailsDialog.withPartner(selectedContract.farmerName)) : T.detailsDialog.open}
                                </DialogDescription>
                            </div>
                            {selectedContract.status === 'Active' && (
                                <Button
                                    variant="outline"
                                    onClick={() => handleChatNavigation(user.role === 'farmer' ? selectedContract.companyId : selectedContract.farmerId!)}
                                >
                                    <MessageSquare className="mr-2 h-4 w-4" />
                                    {T.detailsDialog.chat}
                                </Button>
                            )}
                        </div>
                    </DialogHeader>
                    
                    <ScrollArea className="-mx-6 flex-1">
                      <div className="px-6 py-4">
                        {isDetailsLoading ? (
                            <div className="flex-1 flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>
                        ) : (
                        <div className="grid md:grid-cols-2 gap-x-8 gap-y-6">
                            {/* Left Pane */}
                            <div className="flex flex-col space-y-4">
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="text-base">{T.detailsDialog.terms}</CardTitle>
                                    </CardHeader>
                                    <CardContent className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                                        <div>
                                            <span className="font-semibold">{T.detailsDialog.status}:</span> 
                                            <Badge variant={selectedContract.status === 'Active' ? 'default' : (selectedContract.status === 'Open' ? 'outline' : 'secondary')}>{selectedContract.status}</Badge>
                                        </div>
                                        <div><span className="font-semibold">{T.seed}:</span> {selectedContract.seedType}</div>
                                        <div><span className="font-semibold">{T.rate}:</span> Rs {selectedContract.agreedRatePerKg}/kg</div>
                                        <div><span className="font-semibold">{T.expectedYield}:</span> {selectedContract.expectedYieldKg} kg</div>
                                        <div className="col-span-2"><span className="font-semibold">{T.period}:</span> {new Date(selectedContract.startDate).toLocaleDateString()} - {new Date(selectedContract.endDate).toLocaleDateString()}</div>
                                    </CardContent>
                                </Card>
                                
                                {user.role === 'farmer' && selectedContract.status === 'Active' && (
                                    <Card>
                                        <CardHeader>
                                            <CardTitle className="text-base">{T.detailsDialog.logUpdate}</CardTitle>
                                        </CardHeader>
                                        <CardContent>
                                            <Form {...farmerUpdateForm}>
                                                <form onSubmit={farmerUpdateForm.handleSubmit(handleAddFarmerUpdate)} className="space-y-4">
                                                     <FormField control={farmerUpdateForm.control} name="fertilizerUsed" render={({ field }) => (
                                                        <FormItem>
                                                            <FormLabel>Fertilizer Used</FormLabel>
                                                            <FormControl><Input {...field} placeholder={T.detailsDialog.fertilizerPlaceholder} /></FormControl>
                                                            <FormMessage/>
                                                        </FormItem>
                                                    )} />
                                                     <FormField control={farmerUpdateForm.control} name="pesticideUsed" render={({ field }) => (
                                                        <FormItem>
                                                            <FormLabel>Pesticide Used</FormLabel>
                                                            <FormControl><Input {...field} placeholder={T.detailsDialog.pesticidePlaceholder} /></FormControl>
                                                            <FormMessage/>
                                                        </FormItem>
                                                    )} />
                                                     <FormField control={farmerUpdateForm.control} name="notes" render={({ field }) => (
                                                        <FormItem>
                                                            <FormLabel>Notes</FormLabel>
                                                            <FormControl><Textarea {...field} placeholder={T.detailsDialog.notesPlaceholder} /></FormControl>
                                                            <FormMessage/>
                                                        </FormItem>
                                                    )} />
                                                    
                                                    {farmerUpdateForm.watch('photoDataUri') && (
                                                        <div className="relative h-24 w-24 border p-1 rounded-md">
                                                            <Image src={farmerUpdateForm.watch('photoDataUri')!} alt="Uploaded preview" fill className="rounded-md object-cover" />
                                                            <Button variant="destructive" size="icon" className="absolute -top-2 -right-2 h-6 w-6 rounded-full" onClick={() => farmerUpdateForm.setValue('photoDataUri', '')}>
                                                                <XIcon className="h-4 w-4" />
                                                            </Button>
                                                        </div>
                                                    )}
                                                    <div className="flex justify-between gap-2">
                                                        <Button type="button" variant="outline" onClick={() => setIsCameraDialogOpen(true)}>
                                                            <Camera className="mr-2 h-4 w-4" /> Capture Live Photo
                                                        </Button>
                                                        <Button type="submit" disabled={farmerUpdateForm.formState.isSubmitting}>
                                                            {farmerUpdateForm.formState.isSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin"/>}
                                                            {T.detailsDialog.submitUpdate}
                                                        </Button>
                                                    </div>
                                                </form>
                                            </Form>
                                        </CardContent>
                                    </Card>
                                )}

                                {user.role === 'company' && selectedContract.status === 'Active' && (
                                    <Card>
                                        <CardHeader>
                                            <CardTitle className="text-base">{T.detailsDialog.sendGuideline}</CardTitle>
                                        </CardHeader>
                                        <CardContent>
                                            <Form {...companyGuidelineForm}>
                                                <form onSubmit={companyGuidelineForm.handleSubmit(handleAddCompanyGuideline)} className="space-y-2">
                                                    <FormField control={companyGuidelineForm.control} name="instructionType" render={({ field }) => (
                                                        <FormItem>
                                                            <Select onValueChange={field.onChange} value={field.value}>
                                                                <FormControl><SelectTrigger><SelectValue placeholder={T.detailsDialog.selectInstruction} /></SelectTrigger></FormControl>
                                                                <SelectContent>
                                                                    <SelectItem value="General">General</SelectItem>
                                                                    <SelectItem value="Fertilizer Reminder">Fertilizer Reminder</SelectItem>
                                                                    <SelectItem value="Pest Control">Pest Control</SelectItem>
                                                                    <SelectItem value="Harvest Notice">Harvest Notice</SelectItem>
                                                                    <SelectItem value="Reply to Update">Reply to Update</SelectItem>
                                                                </SelectContent>
                                                            </Select>
                                                        </FormItem>
                                                    )} />
                                                    <FormField control={companyGuidelineForm.control} name="message" render={({ field }) => (
                                                        <FormItem>
                                                            <FormControl><Textarea {...field} ref={companyGuidelineMessageRef} placeholder={T.detailsDialog.guidelinePlaceholder} rows={4} /></FormControl>
                                                            <FormMessage/>
                                                        </FormItem>
                                                    )} />
                                                    <Button type="submit" disabled={companyGuidelineForm.formState.isSubmitting}>
                                                    {companyGuidelineForm.formState.isSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin"/>}
                                                    <Send className="h-4 w-4 mr-2" /> {T.detailsDialog.send}
                                                    </Button>
                                                </form>
                                            </Form>
                                        </CardContent>
                                    </Card>
                                )}

                                {generalGuidelines.length > 0 && (
                                    <div className="space-y-4">
                                        <h4 className="font-semibold">{T.detailsDialog.guidelines}</h4>
                                        <div className="space-y-2">
                                            {generalGuidelines.map(g => (
                                                <div key={g.id} className="text-sm p-3 rounded-md border bg-blue-50 border-blue-200 dark:bg-blue-900/20 dark:border-blue-700/40">
                                                    <p className="font-bold text-blue-800 dark:text-blue-300">{g.instructionType}</p>
                                                    <p className="text-sm text-blue-700 dark:text-blue-400 whitespace-pre-wrap">{g.message}</p>
                                                    <p className="text-xs text-muted-foreground mt-2">{new Date(g.guidelineTimestamp).toLocaleString()}</p>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Right Pane: Timeline */}
                            <div className="space-y-4">
                                <h4 className="font-semibold">{T.detailsDialog.timeline}</h4>
                                {timelineEvents.length > 0 ? timelineEvents.map(event => {
                                    const updateReplies = replies.filter(r => r.message.includes(`[reply_to_update_id:${event.id}]`));
                                    return (
                                        <div key={event.id} className="p-3 rounded-lg border bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-700/40 space-y-2">
                                            <div className="flex items-start gap-3">
                                                <Avatar className="h-8 w-8">
                                                    <AvatarFallback><User /></AvatarFallback>
                                                </Avatar>
                                                <div className="text-sm space-y-1 flex-1">
                                                    <p><strong>{T.detailsDialog.fertilizerUsed}:</strong> {event.fertilizerUsed}</p>
                                                    <p><strong>{T.detailsDialog.pesticideUsed}:</strong> {event.pesticideUsed}</p>
                                                    {event.notes && <p><strong>{T.detailsDialog.notes}:</strong> {event.notes}</p>}
                                                    {event.photoUrl && <a href={event.photoUrl} target="_blank" className="text-green-600 hover:underline" rel="noopener noreferrer">{T.detailsDialog.viewPhoto}</a>}
                                                </div>
                                            </div>
                                            <div className="flex justify-between items-center">
                                                <p className="text-xs text-muted-foreground">{new Date(event.timestamp).toLocaleString()}</p>
                                                {user.role === 'company' && (
                                                    <Button variant="ghost" size="sm" onClick={() => handleReplyToUpdate(event)}>
                                                        <Reply className="h-3 w-3 mr-1" />
                                                        {T.detailsDialog.reply}
                                                    </Button>
                                                )}
                                            </div>
                                            
                                            {/* Nested Replies */}
                                            {updateReplies.map(reply => (
                                                <div key={reply.id} className="ml-8 mt-2 p-3 rounded-lg border bg-blue-50 border-blue-200 dark:bg-blue-900/20 dark:border-blue-700/40 flex items-start gap-3">
                                                    <Avatar className="h-8 w-8">
                                                        <AvatarFallback><Building /></AvatarFallback>
                                                    </Avatar>
                                                    <div className="flex-1">
                                                        <p className="font-bold text-blue-800 dark:text-blue-300">{reply.instructionType}</p>
                                                        <p className="text-sm text-blue-700 dark:text-blue-400 whitespace-pre-wrap">{reply.message.split('[reply_to_update_id:')[0].trim()}</p>
                                                        <p className="text-xs text-muted-foreground mt-2">{new Date(reply.guidelineTimestamp).toLocaleString()}</p>
                                                    </div>
                                                </div>
                                            ))}

                                        </div>
                                    )
                                }) : (
                                    <p className="text-sm text-muted-foreground">{T.detailsDialog.noUpdates}</p>
                                )}
                            </div>
                        </div>
                        )}
                      </div>
                    </ScrollArea>
                    </>
                )}
            </DialogContent>
        </Dialog>

        {/* Live Camera Dialog for Contract Updates */}
        <Dialog open={isCameraDialogOpen} onOpenChange={setIsCameraDialogOpen}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Capture Live Photo</DialogTitle>
                    <DialogDescription>
                        Point your camera at the subject and press capture. The image will be stamped with GPS data.
                    </DialogDescription>
                </DialogHeader>
                <div className="relative my-4">
                    <video ref={videoRef} className="w-full aspect-video rounded-md bg-muted" autoPlay muted playsInline />
                    <canvas ref={canvasRef} className="hidden" />
                    {hasCameraPermission === false && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-md">
                        <Alert variant="destructive" className="max-w-sm">
                            <AlertTitle>Camera Access Denied</AlertTitle>
                            <AlertDescription>
                                Please allow camera access in your browser settings to use this feature.
                            </AlertDescription>
                        </Alert>
                        </div>
                    )}
                     <div className="absolute bottom-2 left-2 right-2">
                        {gpsError ? (
                             <Alert variant="destructive">
                                <MapPin className="h-4 w-4" />
                                <AlertTitle>GPS Error</AlertTitle>
                                <AlertDescription>{gpsError}</AlertDescription>
                            </Alert>
                        ) : (
                            <div className="bg-black/50 text-white text-xs p-2 rounded-md">
                                {locationName}
                            </div>
                        )}
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="ghost" onClick={() => setIsCameraDialogOpen(false)}>Cancel</Button>
                    <Button onClick={handleCapturePhoto} disabled={!hasCameraPermission || !!gpsError}>
                        <Camera className="mr-2 h-4 w-4" />
                        Capture
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    </div>
  );
}

