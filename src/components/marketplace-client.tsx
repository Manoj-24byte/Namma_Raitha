

'use client';

import { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from './ui/card';
import { Input } from './ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Badge } from './ui/badge';
import { useLanguage } from '@/context/language-context';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose, DialogTrigger } from '@/components/ui/dialog';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import { PlusCircle, Loader2, Phone, MessageSquare, MoreVertical, Pencil, Trash2, Camera, MapPin, XIcon } from 'lucide-react';
import { Textarea } from './ui/textarea';
import { useAuth } from '@/context/auth-context';
import { addListingToDb, getListings, type Listing } from '@/lib/listings-db';
import { Skeleton } from './ui/skeleton';
import { deleteListingAction, updateListingAction } from '@/app/actions';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/dropdown-menu';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from './ui/alert-dialog';
import { Separator } from './ui/separator';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import { ScrollArea } from './ui/scroll-area';
import { useCart } from './cart-sheet';
import { ShoppingCart } from 'lucide-react';


const listingSchema = z.object({
    productName: z.string().min(3, "Product name is required"),
    productType: z.enum(['Crops', 'Seeds', 'Fertilizers', 'Equipment']),
    quantityAvailable: z.string().min(1, "Quantity is required"),
    unitPrice: z.string().min(1, "Price is required"),
    description: z.string().min(10, "Description must be at least 10 characters"),
    imageURL: z.string().optional(),
    location: z.string().optional(),
    captureTimestamp: z.string().optional(),
});

type ListingFormData = z.infer<typeof listingSchema>;

export function MarketplaceClient() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [productType, setProductType] = useState('All');
  
  // Dialog states
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isContactDialogOpen, setIsContactDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isCameraDialogOpen, setIsCameraDialogOpen] = useState(false);
  const [isImageViewerOpen, setIsImageViewerOpen] = useState(false);
  const [activeForm, setActiveForm] = useState<'create' | 'edit' | null>(null);

  // Data for dialogs
  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);
  const [listingToEdit, setListingToEdit] = useState<Listing | null>(null);
  const [listingToDelete, setListingToDelete] = useState<Listing | null>(null);
  const [selectedImageUrl, setSelectedImageUrl] = useState<string | null>(null);
  const [selectedImageLocation, setSelectedImageLocation] = useState<string | null>(null);
  const [selectedImageTimestamp, setSelectedImageTimestamp] = useState<string | null>(null);


  const { getUiText } = useLanguage();
  const { toast } = useToast();
  const { user } = useAuth();
  const { addToCart } = useCart();
  const T = getUiText().marketplace;

  // Camera and GPS state
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const [gpsPosition, setGpsPosition] = useState<GeolocationPosition | null>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [locationName, setLocationName] = useState<string | null>('Acquiring GPS...');


  const form = useForm<ListingFormData>({
    resolver: zodResolver(listingSchema),
    defaultValues: {
        productName: '',
        productType: 'Crops',
        quantityAvailable: '',
        unitPrice: '',
        description: '',
        imageURL: '',
        location: '',
        captureTimestamp: '',
    }
  });
  
  const editForm = useForm<ListingFormData>({
    resolver: zodResolver(listingSchema)
  });

  const fetchListings = async () => {
    setIsLoading(true);
    const dbListings = await getListings();
    setListings(dbListings);
    setIsLoading(false);
  }

  useEffect(() => {
    fetchListings();
  }, []);
  
    const reverseGeocode = async (lat: number, lon: number) => {
    try {
      const apiKey = process.env.NEXT_PUBLIC_WEATHER_API_KEY || '8a3637651834479998f121402242109';
      const url = `https://api.weatherapi.com/v1/search.json?key=${apiKey}&q=${lat},${lon}`;
      const response = await fetch(url);
      const data = await response.json();

      if (data && data.length > 0) {
        // The API returns an array, the first item is usually the most relevant
        const location = data[0];
        const locationParts = [
          location.name,
          location.region,
          location.country
        ].filter(Boolean); // Filter out any empty parts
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


  const otherListings = listings
    .filter(listing => listing.sellerId !== user?.id)
    .filter(listing => productType === 'All' || listing.productType === productType)
    .filter(listing => listing.productName.toLowerCase().includes(searchQuery.toLowerCase()));

  const myListings = listings.filter(listing => listing.sellerId === user?.id);

  const handleContactSellerClick = (listing: Listing) => {
    setSelectedListing(listing);
    setIsContactDialogOpen(true);
  };
  
  const handleAddListing = async (data: ListingFormData) => {
    if (!user) {
        toast({ variant: 'destructive', title: 'Error', description: 'You must be logged in to create a listing.'});
        return;
    }
    const newListingData = {
        sellerId: user.id,
        sellerName: user.name || user.companyName,
        contactNumber: user.phoneNumber || user.email,
        productName: data.productName,
        productType: data.productType,
        quantityAvailable: data.quantityAvailable,
        unitPrice: data.unitPrice,
        description: data.description,
        imageURL: data.imageURL || `https://picsum.photos/seed/${data.productName.replace(/\s+/g, '')}/600/400`,
        dataAiHint: data.productName.toLowerCase(),
        location: data.location,
        captureTimestamp: data.captureTimestamp,
    };

    try {
        await addListingToDb(newListingData as any);
        toast({
            title: "Listing Created!",
            description: `${data.productName} has been successfully listed in the marketplace.`,
        });
        form.reset();
        setIsCreateDialogOpen(false);
        fetchListings(); // Refresh listings
    } catch(e) {
         toast({
            variant: 'destructive',
            title: 'Error',
            description: 'Could not create the listing. Please try again.',
        });
    }
  }
  
  const handleEditListing = async (data: ListingFormData) => {
    if (!listingToEdit) return;
    const result = await updateListingAction(listingToEdit.listingId, data);
    if (result.success) {
        toast({ title: 'Listing Updated', description: 'Your listing has been successfully updated.' });
        setIsEditDialogOpen(false);
        setListingToEdit(null);
        fetchListings();
    } else {
         toast({ variant: 'destructive', title: 'Error', description: result.error });
    }
  }
  
  const handleDeleteListing = async () => {
    if (!listingToDelete) return;
    setIsDeleting(true);
    const result = await deleteListingAction(listingToDelete.listingId);
    if (result.success) {
        toast({ title: 'Listing Deleted', description: 'Your listing has been removed.' });
        fetchListings();
    } else {
         toast({ variant: 'destructive', title: 'Error', description: result.error });
    }
    setIsDeleting(false);
    setIsDeleteDialogOpen(false);
    setListingToDelete(null);
  }

  const openCameraDialog = (formType: 'create' | 'edit') => {
      setActiveForm(formType);
      setIsCameraDialogOpen(true);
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
            const targetForm = activeForm === 'create' ? form : editForm;
            targetForm.setValue('imageURL', dataUri);
            targetForm.setValue('captureTimestamp', timestampString);
            targetForm.setValue('location', locationString);

            toast({ title: "Image Captured", description: "Geotagged image is ready." });
            setIsCameraDialogOpen(false);
        }
    }
  };


  const openEditDialog = (listing: Listing) => {
    setListingToEdit(listing);
    editForm.reset(listing);
    setIsEditDialogOpen(true);
  }

  const openDeleteDialog = (listing: Listing) => {
    setListingToDelete(listing);
    setIsDeleteDialogOpen(true);
  }
  
  const handleViewImage = (listing: Listing) => {
      setSelectedImageUrl(listing.imageURL);
      setSelectedImageLocation(listing.location || null);
      setSelectedImageTimestamp(listing.captureTimestamp || null);
      setIsImageViewerOpen(true);
  }
  
  const handleAddToCart = (listing: Listing) => {
    addToCart({
      id: listing.listingId,
      name: listing.productName,
      price: parseFloat(listing.unitPrice.replace(/[^0-9.-]+/g,"")), // Extract number from price string
      image: listing.imageURL,
    });
    toast({
        title: getUiText().addedToCart,
        description: getUiText().addedToCartDesc(listing.productName),
    });
  }

  const renderListingCard = (listing: Listing) => (
      <Card key={listing.listingId} className="flex flex-col overflow-hidden">
          <div className="relative w-full h-48 cursor-pointer group" onClick={() => handleViewImage(listing)}>
              <Image
                  src={listing.imageURL}
                  alt={listing.productName}
                  fill
                  className="object-cover"
                  data-ai-hint={listing.dataAiHint}
              />
              <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <p className="text-white font-bold">View Image</p>
              </div>
              {user?.id === listing.sellerId && (
                  <div className="absolute top-2 right-2 z-10">
                      <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                              <Button variant="secondary" size="icon" className="rounded-full h-8 w-8">
                                  <MoreVertical className="h-4 w-4" />
                              </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => openEditDialog(listing)}>
                                  <Pencil className="mr-2 h-4 w-4" />
                                  Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => openDeleteDialog(listing)} className="text-destructive">
                                  <Trash2 className="mr-2 h-4 w-4" />
                                  Delete
                              </DropdownMenuItem>
                          </DropdownMenuContent>
                      </DropdownMenu>
                  </div>
              )}
          </div>
          <CardContent className="p-4 flex-grow flex flex-col">
            <h3 className="font-semibold text-lg truncate">{listing.productName}</h3>
            <div className="text-sm text-muted-foreground my-1">
                <p>by {listing.sellerName}</p>
            </div>
            <p className="text-xl font-bold text-primary my-1">{listing.unitPrice}</p>
            <p className="text-sm text-muted-foreground line-clamp-2 mt-2 flex-grow">{listing.description}</p>
            <div className="flex gap-2 mt-auto pt-4">
               {user?.id !== listing.sellerId ? (
                 <>
                    <Button variant="outline" className="flex-1" onClick={() => handleContactSellerClick(listing)}>
                        <Phone className="mr-2 h-4 w-4" />
                        Contact
                    </Button>
                    <Button className="flex-1" onClick={() => handleAddToCart(listing)}>
                        <ShoppingCart className="mr-2 h-4 w-4" />
                        Add to Cart
                    </Button>
                 </>
               ) : (
                    <p className="text-xs text-muted-foreground w-full text-center">This is your listing.</p>
               )}
            </div>
          </CardContent>
      </Card>
  )

  const renderCompanyView = () => (
    <div className="space-y-6">
        <div>
            <h1 className="text-3xl font-bold">{T.title}</h1>
            <p className="text-muted-foreground">{T.description}</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-4">
            <Input
            placeholder={T.searchPlaceholder}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex-grow"
            />
            <Select value={productType} onValueChange={setProductType}>
            <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder={T.filterPlaceholder} />
            </SelectTrigger>
            <SelectContent>
                <SelectItem value="All">{T.types.all}</SelectItem>
                <SelectItem value="Crops">{T.types.crops}</SelectItem>
                <SelectItem value="Seeds">{T.types.seeds}</SelectItem>
                <SelectItem value="Fertilizers">{T.types.fertilizers}</SelectItem>
                <SelectItem value="Equipment">{T.types.equipment}</SelectItem>
            </SelectContent>
            </Select>
        </div>
        
        {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {Array.from({length: 3}).map((_, i) => <Skeleton key={i} className="h-96 w-full" />)}
            </div>
        ) : (
            <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {otherListings.map(renderListingCard)}
                </div>
                {otherListings.length === 0 && !isLoading && (
                    <div className="text-center text-muted-foreground py-8 col-span-full">
                        <p>No products found matching your criteria.</p>
                    </div>
                )}
            </>
        )}
    </div>
  )

  const renderListingForm = (aForm: typeof form | typeof editForm, onSubmit: (data: ListingFormData) => void, formType: 'create' | 'edit') => (
     <Form {...aForm}>
        <form onSubmit={aForm.handleSubmit(onSubmit)} className="space-y-4">
            <FormField control={aForm.control} name="productName" render={({ field }) => (
                <FormItem><FormLabel>Product Name</FormLabel><FormControl><Input {...field} placeholder="e.g., Fresh Tomatoes" /></FormControl><FormMessage /></FormItem>
            )} />
            
            <FormField control={aForm.control} name="productType" render={({ field }) => (
                <FormItem>
                    <FormLabel>Product Type</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Select a product type" /></SelectTrigger></FormControl>
                        <SelectContent>
                            <SelectItem value="Crops">Crops</SelectItem>
                            <SelectItem value="Seeds">Seeds</SelectItem>
                            <SelectItem value="Fertilizers">Fertilizers</SelectItem>
                            <SelectItem value="Equipment">Equipment</SelectItem>
                        </SelectContent>
                    </Select>
                    <FormMessage />
                </FormItem>
            )} />

            <div className="grid grid-cols-2 gap-4">
                <FormField control={aForm.control} name="quantityAvailable" render={({ field }) => (
                    <FormItem><FormLabel>Quantity</FormLabel><FormControl><Input {...field} placeholder="e.g., 50 kg" /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={aForm.control} name="unitPrice" render={({ field }) => (
                    <FormItem><FormLabel>Price</FormLabel><FormControl><Input {...field} placeholder="e.g., ₹30/kg" /></FormControl><FormMessage /></FormItem>
                )} />
            </div>
            
            <FormField control={aForm.control} name="description" render={({ field }) => (
                <FormItem><FormLabel>Description</FormLabel><FormControl><Textarea {...field} placeholder="Describe your product..." /></FormControl><FormMessage /></FormItem>
            )} />
            
            <FormItem>
                <FormLabel>Product Image</FormLabel>
                <div>
                    <Button type="button" variant="outline" onClick={() => openCameraDialog(formType)} className="w-full">
                        <Camera className="mr-2 h-4 w-4" /> Capture Product Image with GPS
                    </Button>
                </div>
                {aForm.watch('imageURL') && (
                    <div className="relative h-24 w-24 mt-2 border p-1 rounded-md">
                        <Image src={aForm.watch('imageURL')!} alt="Product preview" fill className="object-cover rounded-md" />
                         <Button
                            variant="destructive"
                            size="icon"
                            className="absolute -top-2 -right-2 h-6 w-6 rounded-full"
                            onClick={() => aForm.setValue('imageURL', '')}
                        >
                            <XIcon className="h-4 w-4" />
                        </Button>
                    </div>
                )}
                <FormMessage />
            </FormItem>
            
            <DialogFooter>
                <DialogClose asChild><Button type="button" variant="ghost">Cancel</Button></DialogClose>
                <Button type="submit" disabled={aForm.formState.isSubmitting}>
                    {aForm.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {formType === 'create' ? 'Create Listing' : 'Save Changes'}
                </Button>
            </DialogFooter>
        </form>
    </Form>
  )

  const renderFarmerView = () => (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        {/* My Listings */}
        <div className="space-y-4">
            <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold">Your Listings</h2>
                <Dialog open={isCreateDialogOpen} onOpenChange={(open) => {
                    setIsCreateDialogOpen(open);
                    if (!open) {
                        form.reset();
                    }
                }}>
                    <DialogTrigger asChild>
                        <Button size="sm">
                            <PlusCircle className="mr-2 h-4 w-4" />
                            Sell Product
                        </Button>
                    </DialogTrigger>
                     <DialogContent className="sm:max-w-[425px]">
                        <DialogHeader>
                            <DialogTitle>Create New Listing</DialogTitle>
                            <DialogDescription>
                                Fill out the form below to sell your product in the marketplace.
                            </DialogDescription>
                        </DialogHeader>
                        <ScrollArea className="max-h-[70vh] p-4 -mx-4">
                            <div className="px-4">
                              {renderListingForm(form, handleAddListing, 'create')}
                            </div>
                        </ScrollArea>
                    </DialogContent>
                </Dialog>
            </div>
            <Separator />
             {isLoading ? (
                <div className="space-y-4">
                    <Skeleton className="h-80 w-full" />
                    <Skeleton className="h-80 w-full" />
                </div>
            ) : myListings.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 gap-4">
                    {myListings.map(renderListingCard)}
                </div>
            ) : (
                <div className="text-center text-muted-foreground py-8">
                    <p>You haven't listed any products yet.</p>
                </div>
            )}
        </div>

        {/* Browse Others */}
        <div className="space-y-4">
             <div>
                <h2 className="text-2xl font-bold">Marketplace</h2>
                <p className="text-muted-foreground">Browse products from other sellers</p>
            </div>
            <Separator />
            <div className="flex flex-col sm:flex-row gap-4">
                <Input
                    placeholder={T.searchPlaceholder}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="flex-grow"
                />
                <Select value={productType} onValueChange={setProductType}>
                    <SelectTrigger className="w-full sm:w-[180px]">
                        <SelectValue placeholder={T.filterPlaceholder} />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="All">{T.types.all}</SelectItem>
                        <SelectItem value="Crops">{T.types.crops}</SelectItem>
                        <SelectItem value="Seeds">{T.types.seeds}</SelectItem>
                        <SelectItem value="Fertilizers">{T.types.fertilizers}</SelectItem>
                        <SelectItem value="Equipment">{T.types.equipment}</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            {isLoading ? (
                <div className="space-y-4">
                    <Skeleton className="h-80 w-full" />
                    <Skeleton className="h-80 w-full" />
                </div>
            ) : (
                <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 gap-4">
                    {otherListings.map(renderListingCard)}
                </div>
                {otherListings.length === 0 && !isLoading && (
                    <div className="text-center text-muted-foreground py-8">
                        <p>No products found matching your criteria.</p>
                    </div>
                )}
                </>
            )}
        </div>
    </div>
  );

  return (
    <div className="space-y-6">
        {user?.role === 'farmer' ? renderFarmerView() : renderCompanyView()}
      
        <Dialog open={isContactDialogOpen} onOpenChange={setIsContactDialogOpen}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Contact Seller</DialogTitle>
                    <DialogDescription>
                        Information about the seller for '{selectedListing?.productName}'.
                    </DialogDescription>
                </DialogHeader>
                {selectedListing && (
                    <div className="space-y-4 py-4 text-sm">
                        <div>
                            <p className="font-semibold">Seller Name</p>
                            <p className="text-muted-foreground">{selectedListing.sellerName}</p>
                        </div>
                        <div>
                            <p className="font-semibold">Contact</p>
                            <p className="text-muted-foreground">{selectedListing.contactNumber}</p>
                        </div>
                        <div>
                            <p className="font-semibold">Listing Date</p>
                            <p className="text-muted-foreground">{new Date(selectedListing.dateAdded).toLocaleDateString()}</p>
                        </div>
                        <div className="flex gap-4 pt-4">
                             <Button asChild className="w-full" disabled={!/^\d+$/.test(selectedListing.contactNumber)}>
                                <a href={`tel:${selectedListing.contactNumber}`}>
                                    <Phone className="mr-2" /> Call Seller
                                </a>
                            </Button>
                            <Button asChild variant="secondary" className="w-full" disabled={!/^\d+$/.test(selectedListing.contactNumber)}>
                                <a href={`https://wa.me/91${selectedListing.contactNumber.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer">
                                    <MessageSquare className="mr-2" /> Message on WhatsApp
                                </a>
                            </Button>
                        </div>
                    </div>
                )}
                <DialogFooter>
                    <DialogClose asChild>
                        <Button variant="outline" className="w-full">Close</Button>
                    </DialogClose>
                </DialogFooter>
            </DialogContent>
        </Dialog>

        {/* Edit Listing Dialog */}
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
             <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Edit Listing</DialogTitle>
                    <DialogDescription>
                        Update the details for your product listing.
                    </DialogDescription>
                </DialogHeader>
                <ScrollArea className="max-h-[70vh] p-4 -mx-4">
                   <div className="px-4">
                     {renderListingForm(editForm, handleEditListing, 'edit')}
                   </div>
                </ScrollArea>
            </DialogContent>
        </Dialog>
        
        {/* Delete Confirmation Dialog */}
        <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                    <AlertDialogDescription>
                        This action cannot be undone. This will permanently delete your listing for <span className="font-bold">{listingToDelete?.productName}</span>.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleDeleteListing} disabled={isDeleting}>
                        {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Delete Listing
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>

         <Dialog open={isImageViewerOpen} onOpenChange={setIsImageViewerOpen}>
            <DialogContent className="max-w-4xl h-auto p-2">
                 <DialogHeader>
                    <DialogTitle className="sr-only">Full-size product image</DialogTitle>
                </DialogHeader>
                {selectedImageUrl && (
                    <div className="relative w-full aspect-video">
                        <Image src={selectedImageUrl} alt="Full screen product view" layout="fill" objectFit="contain" unoptimized />
                         {(selectedImageLocation || selectedImageTimestamp) && (
                            <div className="absolute bottom-0 left-0 right-0 p-2 bg-black/60 text-white text-xs flex items-center justify-between gap-4">
                               {selectedImageLocation && <span className="flex items-center gap-2"><MapPin className="h-4 w-4" /> {selectedImageLocation}</span>}
                               {selectedImageTimestamp && <span>{selectedImageTimestamp}</span>}
                            </div>
                        )}
                    </div>
                )}
            </DialogContent>
        </Dialog>
        
        {/* Live Camera Dialog for Marketplace Listings */}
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
