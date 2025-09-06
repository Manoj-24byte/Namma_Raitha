
'use client';

import { useState } from 'react';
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
import { PlusCircle, Loader2, Phone, MessageSquare } from 'lucide-react';
import { Textarea } from './ui/textarea';
import { useAuth } from '@/context/auth-context';


// Mock data for marketplace listings
const mockListings = [
  {
    listingId: '1',
    sellerId: 'farmer-1',
    sellerName: 'Ramesh Kumar',
    contactNumber: '+919876543210',
    dateAdded: '2024-07-28',
    productName: 'Fresh Tomatoes',
    productType: 'Crops',
    quantityAvailable: '50 kg',
    unitPrice: '₹30/kg',
    description: 'Organically grown, juicy tomatoes.',
    imageURL: 'https://picsum.photos/seed/tomato/600/400',
    dataAiHint: 'fresh tomatoes',
  },
  {
    listingId: '2',
    sellerId: 'farmer-2',
    sellerName: 'Sita Devi',
    contactNumber: '+919876543211',
    dateAdded: '2024-07-27',
    productName: 'Hybrid Maize Seeds',
    productType: 'Seeds',
    quantityAvailable: '100 kg',
    unitPrice: '₹550/kg',
    description: 'High-yield hybrid maize seeds, resistant to common diseases.',
    imageURL: 'https://picsum.photos/seed/maize/600/400',
    dataAiHint: 'maize seeds',
  },
  {
    listingId: '3',
    sellerId: 'farmer-3',
    sellerName: 'Anand Patel',
    contactNumber: '+919876543212',
    dateAdded: '2024-07-26',
    productName: 'Organic Compost',
    productType: 'Fertilizers',
    quantityAvailable: '500 kg',
    unitPrice: '₹10/kg',
    description: 'Rich organic compost to boost your soil health.',
    imageURL: 'https://picsum.photos/seed/compost/600/400',
    dataAiHint: 'organic compost',
  },
  {
    listingId: '4',
    sellerId: 'farmer-4',
    sellerName: 'Priya Singh',
    contactNumber: '+919876543213',
    dateAdded: '2024-07-25',
    productName: 'Manual Power Sprayer',
    productType: 'Equipment',
    quantityAvailable: '5 units',
    unitPrice: '₹2500/unit',
    description: 'Durable 16L manual sprayer for all your farming needs.',
    imageURL: 'https://picsum.photos/seed/sprayer/600/400',
    dataAiHint: 'farming sprayer',
  }
];

type Listing = typeof mockListings[0];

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
  const [listings, setListings] = useState(mockListings);
  const [searchQuery, setSearchQuery] = useState('');
  const [productType, setProductType] = useState('All');
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isContactDialogOpen, setIsContactDialogOpen] = useState(false);
  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);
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

  const filteredListings = listings
    .filter(listing => productType === 'All' || listing.productType === productType)
    .filter(listing => listing.productName.toLowerCase().includes(searchQuery.toLowerCase()));

  const handleContactSellerClick = (listing: Listing) => {
    setSelectedListing(listing);
    setIsContactDialogOpen(true);
  };
  
  const handleAddListing = (data: ListingFormData) => {
    if (!user) {
        toast({ variant: 'destructive', title: 'Error', description: 'You must be logged in to create a listing.'});
        return;
    }
    const newListing = {
        ...data,
        listingId: `listing-${Date.now()}`,
        sellerId: user.id,
        sellerName: user.name,
        contactNumber: user.phoneNumber,
        dateAdded: new Date().toISOString().split('T')[0],
        imageURL: data.imageURL || 'https://picsum.photos/seed/placeholder/600/400',
        dataAiHint: data.productName.toLowerCase(),
    };
    setListings(prev => [newListing, ...prev]);
    toast({
        title: "Listing Created!",
        description: `${data.productName} has been successfully listed in the marketplace.`,
    });
    form.reset();
    setIsCreateDialogOpen(false);
  }

 const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        form.setValue('imageURL', reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  }

  return (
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
        <Dialog open={isCreateDialogOpen} onOpenChange={(open) => {
            setIsCreateDialogOpen(open);
            if (!open) {
                form.reset();
            }
        }}>
            <DialogTrigger asChild>
                <Button>
                    <PlusCircle className="mr-2" />
                    Sell Your Product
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
                            <FormControl><Input type="file" accept="image/*" onChange={handleImageChange} /></FormControl>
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

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredListings.map((listing) => (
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
              <Button onClick={() => handleContactSellerClick(listing)}>{T.contactSeller}</Button>
            </CardFooter>
          </Card>
        ))}
      </div>
       {filteredListings.length === 0 && (
          <div className="text-center text-muted-foreground py-8 col-span-full">
            <p>No products found matching your criteria.</p>
          </div>
        )}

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
                            <p className="font-semibold">Contact Number</p>
                            <p className="text-muted-foreground">{selectedListing.contactNumber}</p>
                        </div>
                        <div>
                            <p className="font-semibold">Listing Date</p>
                            <p className="text-muted-foreground">{new Date(selectedListing.dateAdded).toLocaleDateString()}</p>
                        </div>
                        <div className="flex gap-4 pt-4">
                            <Button asChild className="w-full">
                                <a href={`tel:${selectedListing.contactNumber}`}>
                                    <Phone className="mr-2" /> Call Farmer
                                </a>
                            </Button>
                            <Button asChild variant="secondary" className="w-full">
                                <a href={`https://wa.me/${selectedListing.contactNumber.replace('+', '')}`} target="_blank" rel="noopener noreferrer">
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
    </div>
  );
}
