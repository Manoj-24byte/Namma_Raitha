
'use client';

import { ProtectedRoute } from '@/components/protected-route';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { useAuth } from '@/context/auth-context';
import { Button } from '@/components/ui/button';
import { PlusCircle, MoreVertical, Pencil, Trash2, Loader2, Image as ImageIcon, Camera, MapPin, XIcon } from 'lucide-react';
import { useEffect, useState, useMemo, useRef } from 'react';
import type { VendorProduct } from '@/lib/types';
import { getVendorProductsAction, addVendorProductAction, updateVendorProductAction, deleteVendorProductAction } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ProductForm } from '@/components/product-form';
import Image from 'next/image';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

function SellerDashboardClient() {
    const { user } = useAuth();
    const { toast } = useToast();
    const [products, setProducts] = useState<VendorProduct[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const [isCameraDialogOpen, setIsCameraDialogOpen] = useState(false);

    const [productToEdit, setProductToEdit] = useState<VendorProduct | null>(null);
    const [productToDelete, setProductToDelete] = useState<VendorProduct | null>(null);

    // Camera and GPS state
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
    const [gpsPosition, setGpsPosition] = useState<GeolocationPosition | null>(null);
    const [gpsError, setGpsError] = useState<string | null>(null);
    const [locationName, setLocationName] = useState<string | null>('Acquiring GPS...');

    const T = useMemo(() => ({
        title: "Seller Dashboard",
        description: "Manage your product inventory and view sales.",
        addNew: "Add New Product",
        loading: "Loading products...",
        noProducts: "You have not added any products yet. Click 'Add New Product' to get started.",
        deleteTitle: "Are you sure?",
        deleteDesc: "This will permanently delete the product from your inventory.",
        deleteConfirm: "Delete",
        cancel: "Cancel",
    }), []);

    const loadProducts = async () => {
        if (!user) return;
        setIsLoading(true);
        const result = await getVendorProductsAction(user.id);
        if (result.success) {
            setProducts(result.data || []);
        } else {
            toast({ variant: 'destructive', title: 'Error', description: result.error });
        }
        setIsLoading(false);
    };

    useEffect(() => {
        loadProducts();
    }, [user]);
    
    const reverseGeocode = async (lat: number, lon: number) => {
        try {
            const response = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`);
            const data = await response.json();
            if (data && (data.locality || data.city)) {
                const locationParts = [ data.locality, data.city, data.principalSubdivision, data.countryName ].filter(Boolean);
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
                    if (videoRef.current) videoRef.current.srcObject = stream;
                } catch (error) {
                    console.error('Error accessing camera:', error);
                    setHasCameraPermission(false);
                    toast({ variant: 'destructive', title: 'Camera Access Denied', description: 'Please enable camera permissions in your browser settings.' });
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
                            setGpsError(`GPS Error: ${error.message}. Please ensure location services are enabled.`);
                            setLocationName(null);
                        },
                        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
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

    const handleFormSubmit = async (values: Omit<VendorProduct, 'productId' | 'sellerId'> & { photoDataUri?: string }) => {
        if (!user) return;
        
        const action = productToEdit 
            ? updateVendorProductAction(productToEdit.productId, { ...values, sellerId: user.id })
            : addVendorProductAction({ ...values, sellerId: user.id });

        const result = await action;

        if (result.success) {
            toast({ title: productToEdit ? 'Product Updated' : 'Product Added' });
            setIsFormOpen(false);
            setProductToEdit(null);
            loadProducts();
        } else {
            toast({ variant: 'destructive', title: 'Error', description: result.error });
        }
    };

    const handleDelete = async () => {
        if (!productToDelete) return;
        const result = await deleteVendorProductAction(productToDelete.productId);
        if (result.success) {
            toast({ title: 'Product Deleted' });
            setIsDeleteDialogOpen(false);
            setProductToDelete(null);
            loadProducts();
        } else {
            toast({ variant: 'destructive', title: 'Error', description: result.error });
        }
    };

    const openFormForEdit = (product: VendorProduct) => {
        setProductToEdit(product);
        setIsFormOpen(true);
    };
    
    const openFormForCreate = () => {
        setProductToEdit(null);
        setIsFormOpen(true);
    }
    
    const openDeleteDialog = (product: VendorProduct) => {
        setProductToDelete(product);
        setIsDeleteDialogOpen(true);
    };

    return (
        <div className="p-4 md:p-8 space-y-6">
            <Card>
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <div>
                            <CardTitle>{T.title}</CardTitle>
                            <CardDescription>{T.description}</CardDescription>
                        </div>
                        <Button onClick={openFormForCreate}>
                            <PlusCircle className="mr-2 h-4 w-4" />
                            {T.addNew}
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    {isLoading ? (
                         <div className="flex justify-center p-8"><Loader2 className="h-6 w-6 animate-spin" /><span>{T.loading}</span></div>
                    ) : products.length > 0 ? (
                       <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-[80px]">Image</TableHead>
                                    <TableHead>Product Name</TableHead>
                                    <TableHead>Category</TableHead>
                                    <TableHead>Cost</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {products.map(product => (
                                    <TableRow key={product.productId}>
                                        <TableCell>
                                            <div className="relative h-12 w-12 rounded-md overflow-hidden bg-muted">
                                                {product.photoUrl ? (
                                                    <Image src={product.photoUrl} alt={product.productName} fill className="object-cover" />
                                                ) : (
                                                    <div className="flex items-center justify-center h-full"><ImageIcon className="h-6 w-6 text-muted-foreground" /></div>
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell className="font-medium">{product.productName}</TableCell>
                                        <TableCell>{product.category}</TableCell>
                                        <TableCell>Rs {product.cost}</TableCell>
                                        <TableCell className="text-right">
                                             <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" size="icon">
                                                        <MoreVertical className="h-5 w-5" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                    <DropdownMenuItem onClick={() => openFormForEdit(product)}>
                                                        <Pencil className="mr-2 h-4 w-4" />
                                                        Edit
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem onClick={() => openDeleteDialog(product)} className="text-destructive">
                                                        <Trash2 className="mr-2 h-4 w-4" />
                                                        Delete
                                                    </DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    ) : (
                        <p className="text-muted-foreground text-center py-8">{T.noProducts}</p>
                    )}
                </CardContent>
            </Card>

            <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{productToEdit ? 'Edit Product' : 'Add New Product'}</DialogTitle>
                    </DialogHeader>
                    <ProductForm
                        product={productToEdit}
                        onSubmit={handleFormSubmit}
                        onCancel={() => setIsFormOpen(false)}
                        onOpenCamera={() => setIsCameraDialogOpen(true)}
                    />
                </DialogContent>
            </Dialog>

            <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>{T.deleteTitle}</AlertDialogTitle>
                        <AlertDialogDescription>{T.deleteDesc}</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel onClick={() => setProductToDelete(null)}>{T.cancel}</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDelete}>{T.deleteConfirm}</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            <Dialog open={isCameraDialogOpen} onOpenChange={setIsCameraDialogOpen}>
                <DialogContent>
                     <DialogHeader>
                        <DialogTitle>Capture Live Photo</DialogTitle>
                        <DialogDescription>Point your camera at the product and press capture.</DialogDescription>
                    </DialogHeader>
                    <div className="relative my-4">
                        <video ref={videoRef} className="w-full aspect-video rounded-md bg-muted" autoPlay muted playsInline />
                        <canvas ref={canvasRef} className="hidden" />
                         {hasCameraPermission === false && (
                            <div className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-md">
                                <Alert variant="destructive" className="max-w-sm">
                                    <AlertTitle>Camera Access Denied</AlertTitle>
                                    <AlertDescription>Please allow camera access in your browser settings.</AlertDescription>
                                </Alert>
                            </div>
                        )}
                         <div className="absolute bottom-2 left-2 right-2">
                            {gpsError && (
                                 <Alert variant="destructive">
                                    <MapPin className="h-4 w-4" />
                                    <AlertTitle>GPS Error</AlertTitle>
                                    <AlertDescription>{gpsError}</AlertDescription>
                                </Alert>
                            )}
                        </div>
                    </div>
                     <DialogFooter>
                        <Button variant="ghost" onClick={() => setIsCameraDialogOpen(false)}>Cancel</Button>
                        <Button
                            onClick={() => {
                                if (videoRef.current && canvasRef.current && hasCameraPermission) {
                                    const video = videoRef.current;
                                    const canvas = canvasRef.current;
                                    canvas.width = video.videoWidth;
                                    canvas.height = video.videoHeight;
                                    canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height);
                                    const dataUri = canvas.toDataURL('image/jpeg');
                                    // This is a bit of a hack, assumes the form is still mounted
                                    // A better solution would use a shared state manager (e.g., zustand or context)
                                    document.dispatchEvent(new CustomEvent('photo-captured', { detail: dataUri }));
                                    setIsCameraDialogOpen(false);
                                }
                            }}
                            disabled={!hasCameraPermission || !!gpsError}
                        >
                            <Camera className="mr-2 h-4 w-4" />
                            Capture
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

        </div>
    );
}

export default function SellerDashboardPage() {
    return (
        <ProtectedRoute allowedRoles={['seller']} loginPath="/">
            <SellerDashboardClient />
        </ProtectedRoute>
    );
}

    