

'use client';

import { useState, useEffect } from 'react';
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
import { PlusCircle, Loader2, Phone, MessageSquare, MoreVertical, Pencil, Trash2 } from 'lucide-react';
import { Textarea } from './ui/textarea';
import { useAuth } from '@/context/auth-context';
import { addListingToDb, getListings, type Listing } from '@/lib/listings-db';
import { Skeleton } from './ui/skeleton';
import { deleteListingAction, updateListingAction } from '@/app/actions';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/dropdown-menu';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from './ui/alert-dialog';
import { Separator } from './ui/separator';


const listingSchema = z.object({
    productName: z.string().min(3, "Product name is required"),
    productType: z.enum(['Crops', 'Seeds', 'Fertilizers', 'Equipment']),
    quantityAvailable: z.string().min(1, "Quantity is required"),
    unitPrice: z.string().min(1, "Price is required"),
    description: z.string().min(10, "Description must be at least 10 characters"),
    imageURL: z.string().optional(),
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

  // Data for dialogs
  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);
  const [listingToEdit, setListingToEdit] = useState<Listing | null>(null);
  const [listingToDelete, setListingToDelete] = useState<Listing | null>(null);

  const { getUiText } = useLanguage();
  const { toast } = useToast();
  const { user } = useAuth();
  const T = getUiText().marketplace;

  const form = useForm<ListingFormData>({
    resolver: zodResolver(listingSchema),
    defaultValues: {
        productName: '',
        productType: 'Crops',
        quantityAvailable: '',
        unitPrice: '',
        description: '',
        imageURL: '',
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

 const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>, aForm: typeof form | typeof editForm) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        aForm.setValue('imageURL', reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  }

  const openEditDialog = (listing: Listing) => {
    setListingToEdit(listing);
    editForm.reset(listing);
    setIsEditDialogOpen(true);
  }

  const openDeleteDialog = (listing: Listing) => {
    setListingToDelete(listing);
    setIsDeleteDialogOpen(true);
  }

  const renderListingCard = (listing: Listing) => (
      <Card key={listing.listingId} className="flex flex-col">
          <CardHeader className="p-0">
              <div className="relative w-full h-48">
                  <Image
                  src={listing.imageURL}
                  alt={listing.productName}
                  fill
                  className="object-cover rounded-t-lg"
                  data-ai-hint={listing.dataAiHint}
                  />
                  {user?.id === listing.sellerId && (
                      <div className="absolute top-2 right-2">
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
              <div className="p-4">
                  <CardTitle className="text-lg">{listing.productName}</CardTitle>
                  <Badge variant="secondary">{listing.productType}</Badge>
              </div>
          </CardHeader>
          <CardContent className="flex-grow p-4 pt-0">
          <p className="text-sm text-muted-foreground">{listing.description}</p>
          <div className="mt-2 text-sm">
              <strong>{T.available}:</strong> {listing.quantityAvailable}
          </div>
          </CardContent>
          <CardFooter className="p-4 pt-0 flex justify-between items-center mt-auto">
              <p className="text-xl font-bold text-primary">{listing.unitPrice}</p>
              {user?.id !== listing.sellerId && (
                  <Button onClick={() => handleContactSellerClick(listing)}>{T.contactSeller}</Button>
              )}
          </CardFooter>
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
                        <Form {...form}>
                            <form onSubmit={form.handleSubmit(handleAddListing)} className="space-y-4 py-4">
                                <FormField control={form.control} name="productName" render={({ field }) => (
                                    <FormItem><FormLabel>Product Name</FormLabel><FormControl><Input {...field} placeholder="e.g., Fresh Tomatoes" /></FormControl><FormMessage /></FormItem>
                                )} />
                                
                                <FormField control={form.control} name="productType" render={({ field }) => (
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
                                    <FormField control={form.control} name="quantityAvailable" render={({ field }) => (
                                        <FormItem><FormLabel>Quantity</FormLabel><FormControl><Input {...field} placeholder="e.g., 50 kg" /></FormControl><FormMessage /></FormItem>
                                    )} />
                                    <FormField control={form.control} name="unitPrice" render={({ field }) => (
                                        <FormItem><FormLabel>Price</FormLabel><FormControl><Input {...field} placeholder="e.g., ₹30/kg" /></FormControl><FormMessage /></FormItem>
                                    )} />
                                </div>
                                
                                <FormField control={form.control} name="description" render={({ field }) => (
                                    <FormItem><FormLabel>Description</FormLabel><FormControl><Textarea {...field} placeholder="Describe your product..." /></FormControl><FormMessage /></FormItem>
                                )} />
                                
                                <FormItem>
                                    <FormLabel>Product Image</FormLabel>
                                    <FormControl><Input type="file" accept="image/*" onChange={(e) => handleImageChange(e, form)} /></FormControl>
                                    <FormMessage />
                                </FormItem>
                                
                                <DialogFooter>
                                    <DialogClose asChild><Button type="button" variant="ghost">Cancel</Button></DialogClose>
                                    <Button type="submit" disabled={form.formState.isSubmitting}>
                                        {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                        Create Listing
                                    </Button>
                                </DialogFooter>
                            </form>
                        </Form>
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
  )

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
                <Form {...editForm}>
                    <form onSubmit={editForm.handleSubmit(handleEditListing)} className="space-y-4 py-4">
                       <FormField control={editForm.control} name="productName" render={({ field }) => (
                            <FormItem><FormLabel>Product Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                        )} />
                        <FormField control={editForm.control} name="productType" render={({ field }) => (
                            <FormItem>
                                <FormLabel>Product Type</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                    <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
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
                             <FormField control={editForm.control} name="quantityAvailable" render={({ field }) => (
                                <FormItem><FormLabel>Quantity</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                            )} />
                            <FormField control={editForm.control} name="unitPrice" render={({ field }) => (
                                <FormItem><FormLabel>Price</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                            )} />
                        </div>
                        <FormField control={editForm.control} name="description" render={({ field }) => (
                            <FormItem><FormLabel>Description</FormLabel><FormControl><Textarea {...field} /></FormControl><FormMessage /></FormItem>
                        )} />
                         <FormItem>
                            <FormLabel>Product Image</FormLabel>
                            <FormControl><Input type="file" accept="image/*" onChange={(e) => handleImageChange(e, editForm)} /></FormControl>
                             {editForm.getValues('imageURL') && (
                                <div className="relative h-24 w-24 mt-2">
                                <Image src={editForm.getValues('imageURL')!} alt="Current image" fill className="object-cover rounded-md" />
                                </div>
                            )}
                            <FormMessage />
                        </FormItem>
                        <DialogFooter>
                            <Button type="button" variant="ghost" onClick={() => setIsEditDialogOpen(false)}>Cancel</Button>
                            <Button type="submit" disabled={editForm.formState.isSubmitting}>
                                {editForm.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Save Changes
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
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

    </div>
  );
}
