
'use client';

import { ProtectedRoute } from '@/components/protected-route';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { useAuth } from '@/context/auth-context';
import { Button } from '@/components/ui/button';
import { PlusCircle, MoreVertical, Pencil, Trash2, Loader2, Image as ImageIcon, Camera, Upload, Check, ShoppingCart, AlertTriangle, Truck, Star } from 'lucide-react';
import { useEffect, useState, useMemo, useRef } from 'react';
import type { VendorProduct } from '@/lib/types';
import { getVendorProductsAction, addVendorProductAction, updateVendorProductAction, deleteVendorProductAction, getUserOrdersAction, updateOrderStatusAction } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ProductForm, type ProductFormData } from '@/components/product-form';
import Image from 'next/image';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Order } from '@/lib/orders-db';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { findUserById } from '@/lib/users-db';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';

const formatCurrency = (amount: number) => {
    return `Rs ${new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount)}`;
}

const renderStars = (rating: number) => {
    const fullStars = Math.floor(rating);
    const halfStar = rating % 1 !== 0;
    const emptyStars = 5 - fullStars - (halfStar ? 1 : 0);
    return (
        <div className="flex items-center">
            {[...Array(fullStars)].map((_, i) => <Star key={`full-${i}`} className="h-4 w-4 fill-yellow-400 text-yellow-400" />)}
            {/* Not implementing half-star logic for this view to keep it simple */}
            {[...Array(5 - fullStars)].map((_, i) => <Star key={`empty-${i}`} className="h-4 w-4 text-gray-300" />)}
        </div>
    );
};

function OrderTable({ orders, customerDetails, onUpdateStatus, isLoading, emptyMessage }: { orders: Order[], customerDetails: any, onUpdateStatus: (id: string, status: Order['status']) => void, isLoading: boolean, emptyMessage: string }) {
    if (isLoading) {
        return <div className="flex justify-center p-8"><Loader2 className="h-6 w-6 animate-spin" /><span>Loading orders...</span></div>
    }

    if (orders.length === 0) {
        return <p className="text-muted-foreground text-center py-8">{emptyMessage}</p>
    }
    
    const getStatusVariant = (status: Order['status']) => {
      switch (status) {
          case 'Delivered': return 'default';
          case 'Cancelled': return 'destructive';
          default: return 'secondary';
      }
    }

    return (
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>Order Info</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Items</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {orders.map(order => (
                    <TableRow key={order.orderId}>
                        <TableCell>
                            <div className="font-medium text-xs">#{order.orderId.substring(0,6)}</div>
                            <div className="text-xs text-muted-foreground">{new Date(order.createdAt).toLocaleDateString()}</div>
                        </TableCell>
                        <TableCell>
                             <div className="flex items-center gap-2">
                                <Avatar className="h-8 w-8">
                                    <AvatarFallback>{customerDetails[order.userId]?.name?.charAt(0) || 'U'}</AvatarFallback>
                                </Avatar>
                                <div>
                                    <div className="font-medium">{customerDetails[order.userId]?.name || 'Customer'}</div>
                                    <div className="text-xs text-muted-foreground">{customerDetails[order.userId]?.city}</div>
                                </div>
                            </div>
                        </TableCell>
                        <TableCell>
                            {order.items.map(item => (
                                <div key={item.id} className="text-sm">{item.name} &times; {item.quantity}</div>
                            ))}
                        </TableCell>
                        <TableCell className="font-semibold">{formatCurrency(order.totalAmount)}</TableCell>
                        <TableCell className="text-right">
                             {order.status === 'Order Placed' ? (
                                <Button size="sm" onClick={() => onUpdateStatus(order.orderId, 'Processing')}>
                                    <Check className="mr-2 h-4 w-4" /> Accept Order
                                </Button>
                             ) : order.status === 'Processing' ? (
                                <Button size="sm" variant="outline" onClick={() => onUpdateStatus(order.orderId, 'Delivered')}>
                                    <Truck className="mr-2 h-4 w-4" /> Mark Delivered
                                </Button>
                             ) : (
                                <Badge variant={getStatusVariant(order.status)}>{order.status}</Badge>
                             )}
                        </TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    );
}


function SellerDashboardClient() {
    const { user, loading: isAuthLoading } = useAuth();
    const { toast } = useToast();
    
    const [products, setProducts] = useState<VendorProduct[]>([]);
    const [allOrders, setAllOrders] = useState<Order[]>([]);
    const [customerDetails, setCustomerDetails] = useState<any>({});
    
    const [isLoadingProducts, setIsLoadingProducts] = useState(true);
    const [isLoadingOrders, setIsLoadingOrders] = useState(true);

    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const [isCameraDialogOpen, setIsCameraDialogOpen] = useState(false);

    const [productToEdit, setProductToEdit] = useState<VendorProduct | null>(null);
    const [productToDelete, setProductToDelete] = useState<VendorProduct | null>(null);
    
    const [photoUrls, setPhotoUrls] = useState<string[]>([]);

    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);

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

    const loadData = async () => {
        if (!user) return;
        setIsLoadingProducts(true);
        setIsLoadingOrders(true);

        const productsResult = await getVendorProductsAction(user.id);
        if (productsResult.success) {
            setProducts(productsResult.data || []);
        } else {
            toast({ variant: 'destructive', title: 'Error', description: productsResult.error });
        }
        setIsLoadingProducts(false);

        const ordersResult = await getUserOrdersAction(user.id);
        if (ordersResult.success && ordersResult.data) {
            const fetchedOrders = ordersResult.data;
            setAllOrders(fetchedOrders);
            // Fetch customer details for the orders
            const customerIds = new Set(fetchedOrders.map(o => o.userId));
            const customerPromises = Array.from(customerIds).map(id => findUserById(id, 'users'));
            const customers = await Promise.all(customerPromises);
            const customerMap = customers.reduce((acc, curr) => {
                if (curr) acc[curr.id] = curr;
                return acc;
            }, {} as any);
            setCustomerDetails(customerMap);
        } else {
             toast({ variant: 'destructive', title: 'Error loading orders', description: ordersResult.error });
        }
        setIsLoadingOrders(false);
    };

    useEffect(() => {
        if (user) {
            loadData();
        }
    }, [user]);
    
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
                }
            };
            getCameraPermission();
        } else {
             if (videoRef.current && videoRef.current.srcObject) {
                const stream = videoRef.current.srcObject as MediaStream;
                stream.getTracks().forEach(track => track.stop());
                videoRef.current.srcObject = null;
            }
        }
    }, [isCameraDialogOpen]);

    const handleFormSubmit = async (values: ProductFormData) => {
        if (!user) return;
        
        const action = productToEdit 
            ? updateVendorProductAction(productToEdit.productId, { ...values, sellerId: user.id })
            : addVendorProductAction({ ...values, sellerId: user.id });

        const result = await action;

        if (result.success) {
            toast({ title: productToEdit ? 'Product Updated' : 'Product Added' });
            setIsFormOpen(false);
            setProductToEdit(null);
            loadData();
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
            loadData();
        } else {
            toast({ variant: 'destructive', title: 'Error', description: result.error });
        }
    };

    const handleUpdateStatus = async (orderId: string, status: Order['status']) => {
        const result = await updateOrderStatusAction(orderId, status);
        if (result.success) {
            toast({ title: 'Order Updated', description: `Order status changed to ${status}.` });
            loadData(); // Refresh orders
        } else {
            toast({ variant: 'destructive', title: 'Error', description: result.error });
        }
    };

    const openFormForEdit = (product: VendorProduct) => {
        setProductToEdit(product);
        setPhotoUrls(product.photoUrls || []);
        setIsFormOpen(true);
    };
    
    const openFormForCreate = () => {
        setProductToEdit(null);
        setPhotoUrls([]);
        setIsFormOpen(true);
    }
    
    const openDeleteDialog = (product: VendorProduct) => {
        setProductToDelete(product);
        setIsDeleteDialogOpen(true);
    };

    const handleCapturePhoto = () => {
        if (videoRef.current && canvasRef.current && hasCameraPermission) {
            const video = videoRef.current;
            const canvas = canvasRef.current;
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height);
            const dataUri = canvas.toDataURL('image/jpeg');
            if (photoUrls.length < 5) {
                setPhotoUrls([...photoUrls, dataUri]);
            }
            setIsCameraDialogOpen(false);
        }
    };

    const { newOrders, processingOrders, completedOrders } = useMemo(() => {
        return {
            newOrders: allOrders.filter(o => o.status === 'Order Placed'),
            processingOrders: allOrders.filter(o => ['Processing', 'Shipped', 'Out for Delivery'].includes(o.status)),
            completedOrders: allOrders.filter(o => ['Delivered', 'Cancelled'].includes(o.status)),
        }
    }, [allOrders]);
    
    if (isAuthLoading) {
        return <div className="flex justify-center items-center h-full p-8"><Loader2 className="h-8 w-8 animate-spin"/></div>
    }

    if (user?.status === 'pending' || user?.status === 'needs_correction') {
        return (
            <div className="p-4 md:p-8">
                 <Alert variant="destructive">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertTitle>Account Under Review</AlertTitle>
                  <AlertDescription>
                    Your account is currently {user.status}. You cannot manage your dashboard until your account is approved.
                  </AlertDescription>
                </Alert>
            </div>
        )
    }

    return (
        <div className="p-4 md:p-8 space-y-6">
            <Card>
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <div>
                            <CardTitle>{T.title}</CardTitle>
                            <CardDescription>{T.description}</CardDescription>
                        </div>
                    </div>
                </CardHeader>
            </Card>

            <Separator />

             <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><ShoppingCart className="h-5 w-5"/> Sales</CardTitle>
                    <CardDescription>Review and manage all incoming and past orders.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Tabs defaultValue="new">
                        <TabsList className="grid w-full grid-cols-3">
                            <TabsTrigger value="new">New Orders <Badge className="ml-2">{newOrders.length}</Badge></TabsTrigger>
                            <TabsTrigger value="processing">In Progress <Badge className="ml-2">{processingOrders.length}</Badge></TabsTrigger>
                            <TabsTrigger value="history">History <Badge className="ml-2">{completedOrders.length}</Badge></TabsTrigger>
                        </TabsList>
                        <TabsContent value="new">
                           <OrderTable 
                             orders={newOrders}
                             customerDetails={customerDetails}
                             onUpdateStatus={handleUpdateStatus}
                             isLoading={isLoadingOrders}
                             emptyMessage="No new orders at the moment."
                           />
                        </TabsContent>
                        <TabsContent value="processing">
                           <OrderTable 
                             orders={processingOrders}
                             customerDetails={customerDetails}
                             onUpdateStatus={handleUpdateStatus}
                             isLoading={isLoadingOrders}
                             emptyMessage="No orders are currently being processed."
                           />
                        </TabsContent>
                        <TabsContent value="history">
                           <OrderTable 
                             orders={completedOrders}
                             customerDetails={customerDetails}
                             onUpdateStatus={handleUpdateStatus}
                             isLoading={isLoadingOrders}
                             emptyMessage="No completed or cancelled orders found."
                           />
                        </TabsContent>
                    </Tabs>
                </CardContent>
            </Card>

            <Separator />

            <Card>
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <div>
                            <CardTitle>My Product Inventory</CardTitle>
                            <CardDescription>Add, edit, or remove products you are selling.</CardDescription>
                        </div>
                        <Button onClick={openFormForCreate}>
                            <PlusCircle className="mr-2 h-4 w-4" />
                            {T.addNew}
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    {isLoadingProducts ? (
                         <div className="flex justify-center p-8"><Loader2 className="h-6 w-6 animate-spin" /><span>{T.loading}</span></div>
                    ) : products.length > 0 ? (
                       <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-[80px]">Image</TableHead>
                                    <TableHead>Product Name</TableHead>
                                    <TableHead>Category</TableHead>
                                    <TableHead>Cost</TableHead>
                                    <TableHead>Avg. Rating</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {products.map(product => {
                                    const totalRating = product.ratings?.reduce((acc, r) => acc + r.rating, 0) || 0;
                                    const averageRating = product.ratings?.length ? totalRating / product.ratings.length : 0;
                                    
                                    return (
                                        <TableRow key={product.productId}>
                                            <TableCell>
                                                <div className="relative h-12 w-12 rounded-md overflow-hidden bg-muted">
                                                    {product.photoUrls && product.photoUrls.length > 0 ? (
                                                        <Image src={product.photoUrls[0]} alt={product.productName} fill className="object-cover" />
                                                    ) : (
                                                        <div className="flex items-center justify-center h-full"><ImageIcon className="h-6 w-6 text-muted-foreground" /></div>
                                                    )}
                                                </div>
                                            </TableCell>
                                            <TableCell className="font-medium">{product.productName}</TableCell>
                                            <TableCell>{product.category}</TableCell>
                                            <TableCell>Rs {product.cost}</TableCell>
                                            <TableCell>
                                                {averageRating > 0 ? (
                                                    <div className="flex items-center gap-1">
                                                        {renderStars(averageRating)}
                                                        <span className="text-xs text-muted-foreground">({product.ratings.length})</span>
                                                    </div>
                                                ) : (
                                                    <span className="text-xs text-muted-foreground">No ratings</span>
                                                )}
                                            </TableCell>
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
                                    )
                                })}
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
                    <ScrollArea className="max-h-[70vh] -mx-6">
                        <div className="px-6">
                            <ProductForm
                                product={productToEdit}
                                onSubmit={handleFormSubmit}
                                onCancel={() => setIsFormOpen(false)}
                                onOpenCamera={() => setIsCameraDialogOpen(true)}
                                photoUrls={photoUrls}
                                setPhotoUrls={setPhotoUrls}
                            />
                        </div>
                    </ScrollArea>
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
                            <div className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-md p-4">
                                <Alert variant="destructive" className="max-w-sm">
                                    <AlertTitle>Camera Access Denied</AlertTitle>
                                    <AlertDescription>Please allow camera access in your browser settings to use this feature.</AlertDescription>
                                </Alert>
                            </div>
                        )}
                    </div>
                     <DialogFooter>
                        <Button variant="ghost" onClick={() => setIsCameraDialogOpen(false)}>Cancel</Button>
                        <Button
                            onClick={handleCapturePhoto}
                            disabled={!hasCameraPermission}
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
