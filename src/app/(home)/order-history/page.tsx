
'use client';
import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/context/auth-context';
import { getUserOrdersAction, cancelOrderAction, addProductRatingAction } from '@/app/actions';
import type { Order, OrderItem } from '@/lib/orders-db';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, ShoppingCart, Star, ThumbsUp } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import Image from 'next/image';
import { ProtectedRoute } from '@/components/protected-route';
import { Button } from '@/components/ui/button';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { useCart } from '@/components/cart-sheet';

const formatCurrency = (amount: number) => {
    return `Rs ${new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount)}`;
}

type ProductRatingState = {
    rating: number;
    comment: string;
};

function RatingDialog({ order, onRatingSubmit, onOpenChange }: { order: Order; onRatingSubmit: (orderId: string) => void, onOpenChange: (open: boolean) => void }) {
    const [ratings, setRatings] = useState<Record<string, ProductRatingState>>({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const { toast } = useToast();
    const { user } = useAuth();
    const { refetchProducts } = useCart();

    const handleSetRating = (productId: string, rating: number) => {
        setRatings(prev => ({ 
            ...prev, 
            [productId]: { ...(prev[productId] || { comment: '' }), rating }
        }));
    };
    
    const handleSetComment = (productId: string, comment: string) => {
        setRatings(prev => ({ 
            ...prev,
            [productId]: { rating: prev[productId]?.rating || 0, comment }
        }));
    };
    
    const handleSubmitRatings = async () => {
        if (!user) return;
        setIsSubmitting(true);
        try {
            await addProductRatingAction({
                orderId: order.orderId,
                ratings: Object.entries(ratings).map(([productId, { rating, comment }]) => ({
                    productId,
                    userId: user.id,
                    rating,
                    comment,
                }))
            });

            toast({ title: 'Ratings Submitted', description: 'Thank you for your feedback!' });
            refetchProducts(); // Trigger refetch
            onRatingSubmit(order.orderId);
        } catch (error: any) {
            toast({ variant: 'destructive', title: 'Error', description: error.message || 'Failed to submit ratings.' });
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <DialogContent>
            <DialogHeader>
                <DialogTitle>Rate Products</DialogTitle>
                <DialogDescription>Your feedback helps other farmers.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4 max-h-[60vh] overflow-y-auto">
                {order.items.map(item => (
                    <div key={item.id} className="flex flex-col gap-4 p-4 border rounded-md">
                        <p className="font-semibold">{item.name}</p>
                         <div className="flex items-center gap-1">
                            {[1, 2, 3, 4, 5].map((star) => (
                                <Star
                                    key={star}
                                    className={cn(
                                        'h-6 w-6 cursor-pointer',
                                        (ratings[item.id]?.rating || 0) >= star ? 'text-yellow-400 fill-yellow-400' : 'text-muted-foreground'
                                    )}
                                    onClick={() => handleSetRating(item.id, star)}
                                />
                            ))}
                        </div>
                        <Textarea 
                            placeholder="Write a review (optional)..."
                            value={ratings[item.id]?.comment || ''}
                            onChange={(e) => handleSetComment(item.id, e.target.value)}
                        />
                    </div>
                ))}
            </div>
            <DialogFooter>
                <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
                <Button onClick={handleSubmitRatings} disabled={isSubmitting || Object.keys(ratings).length === 0}>
                    {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Submit Ratings
                </Button>
            </DialogFooter>
        </DialogContent>
    );
}

function OrderHistoryClient() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [orderToCancel, setOrderToCancel] = useState<Order | null>(null);
  const [orderToRate, setOrderToRate] = useState<Order | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);

  const fetchOrders = useCallback(() => {
    if (user?.id) {
      setIsLoading(true);
      getUserOrdersAction(user.id)
        .then((res) => {
          if (res.success && res.data) {
            setOrders(res.data);
          } else {
            console.error("Failed to fetch orders:", res.error);
            toast({ variant: 'destructive', title: 'Error', description: 'Failed to fetch your order history.' });
          }
        })
        .finally(() => setIsLoading(false));
    }
  }, [user, toast]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);
  
  const handleCancelOrder = async () => {
    if (!orderToCancel || !user) return;

    setIsCancelling(true);
    const result = await cancelOrderAction(orderToCancel.orderId, user.id);
    if (result.success) {
        toast({ title: 'Order Cancelled', description: `Order #${orderToCancel.orderId.substring(0, 8)} has been cancelled.`});
        fetchOrders(); // Refresh the list
    } else {
        toast({ variant: 'destructive', title: 'Cancellation Failed', description: result.error });
    }

    setIsCancelling(false);
    setOrderToCancel(null);
  }

  const handleRatingSubmitted = (orderId: string) => {
      setOrderToRate(null);
      // Immediately update the local state to hide the button, ensuring it doesn't reappear on its own.
      setOrders(prevOrders => 
          prevOrders.map(o => 
              o.orderId === orderId ? { ...o, isRated: true } : o
          )
      );
  }

  if (isLoading) {
    return (
        <div className="flex justify-center items-center h-full p-8">
            <Loader2 className="h-8 w-8 animate-spin" />
        </div>
    );
  }

  if (orders.length === 0) {
    return (
         <div className="flex flex-col items-center justify-center h-full p-8 text-center bg-muted/50 rounded-lg">
            <ShoppingCart className="h-16 w-16 text-muted-foreground mb-4" />
            <h2 className="text-xl font-semibold">No Orders Yet</h2>
            <p className="text-muted-foreground">You haven't placed or received any orders yet.</p>
        </div>
    )
  }
  
  const getStatusVariant = (status: Order['status']) => {
      switch (status) {
          case 'Delivered': return 'default';
          case 'Cancelled': return 'destructive';
          default: return 'secondary';
      }
  }

  return (
    <Dialog open={!!orderToRate} onOpenChange={(open) => !open && setOrderToRate(null)}>
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>Your Order History</CardTitle>
                    <CardDescription>View the history and status of your past orders.</CardDescription>
                </CardHeader>
            </Card>

            {orders.map((order) => {
                const isCancellable = order.status === 'Order Placed' && (Date.now() - new Date(order.createdAt).getTime()) < 24 * 60 * 60 * 1000;
                const isRateable = user?.role === 'farmer' && order.status === 'Delivered' && !order.isRated;
                
                return (
                    <Card key={order.orderId} className={cn(order.status === 'Cancelled' && 'bg-muted/50')}>
                        <CardHeader>
                            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
                                <div>
                                    <CardTitle className="text-lg">Order #{order.orderId.substring(0, 8)}</CardTitle>
                                    <CardDescription>Placed on {new Date(order.createdAt).toLocaleDateString()}</CardDescription>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Badge variant={getStatusVariant(order.status)}>{order.status}</Badge>
                                    {isCancellable && user?.role === 'farmer' && (
                                        <Button size="sm" variant="destructive" onClick={() => setOrderToCancel(order)}>
                                            Cancel Order
                                        </Button>
                                    )}
                                    {isRateable && (
                                        <Button size="sm" variant="outline" onClick={() => setOrderToRate(order)}>
                                            <Star className="mr-2 h-4 w-4" /> Rate Products
                                        </Button>
                                    )}
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent className={cn(order.status === 'Cancelled' && 'opacity-60')}>
                            <div className="space-y-4">
                                {order.items.map(item => (
                                    <div key={item.id} className="flex items-center gap-4 border-b pb-4 last:border-b-0">
                                        <div className="relative h-16 w-16 rounded-md overflow-hidden bg-muted">
                                            <Image src={item.image} alt={item.name} fill className="object-cover" />
                                        </div>
                                        <div className="flex-1">
                                            <p className="font-semibold">{item.name}</p>
                                            <p className="text-sm text-muted-foreground">Qty: {item.quantity} &times; {formatCurrency(item.price)}</p>
                                            {user?.role === 'farmer' && <p className="text-xs text-muted-foreground">Sold by: {item.sellerName}</p>}
                                        </div>
                                        <p className="font-semibold">{formatCurrency(item.quantity * item.price)}</p>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                        <CardFooter className="bg-muted/50 p-4 flex justify-end">
                            <div className="text-right">
                                <p className="text-sm text-muted-foreground">{user?.role === 'seller' ? 'Your Subtotal' : 'Order Total'}</p>
                                <p className={cn("font-bold text-lg", order.status === 'Cancelled' && 'line-through')}>{formatCurrency(order.totalAmount)}</p>
                            </div>
                        </CardFooter>
                    </Card>
                );
            })}

            <AlertDialog open={!!orderToCancel} onOpenChange={() => setOrderToCancel(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This will cancel your order. This action cannot be undone. You will need to place a new order if you still want the items.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Go Back</AlertDialogCancel>
                        <AlertDialogAction onClick={handleCancelOrder} disabled={isCancelling}>
                            {isCancelling && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Yes, Cancel Order
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
            
            {orderToRate && <RatingDialog order={orderToRate} onRatingSubmit={handleRatingSubmitted} onOpenChange={(open) => !open && setOrderToRate(null)} />}
        </div>
    </Dialog>
  )
}

export default function OrderHistoryPage() {
    return (
        <ProtectedRoute allowedRoles={['farmer', 'company', 'seller']} loginPath="/">
            <div className="flex flex-col flex-1">
                <main className="flex-grow container mx-auto p-4 md:p-8">
                    <OrderHistoryClient />
                </main>
                <footer className="text-center p-4 text-sm text-muted-foreground">
                Namma Raitha | Order History
                </footer>
            </div>
        </ProtectedRoute>
    )
}
