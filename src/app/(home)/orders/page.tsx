
'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/context/auth-context';
import { getUserOrdersAction } from '@/app/actions';
import type { Order } from '@/lib/orders-db';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, ShoppingCart, User } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import Image from 'next/image';
import { ProtectedRoute } from '@/components/protected-route';
import { usePathname } from 'next/navigation';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';


const formatCurrency = (amount: number) => {
    return `Rs ${new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount)}`;
}

function OrderHistoryClient() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const pathname = usePathname();

  useEffect(() => {
    if (user?.id) {
      setIsLoading(true);
      getUserOrdersAction(user.id)
        .then((res) => {
          if (res.success && res.data) {
            // If the user is a seller, filter orders to only show items they sold.
            if (user.role === 'seller') {
              const sellerOrders = res.data.map(order => {
                const sellerItems = order.items.filter(item => item.sellerId === user.id);
                // If there are items for this seller in the order, return the order with only those items
                if (sellerItems.length > 0) {
                  return { ...order, items: sellerItems };
                }
                return null;
              }).filter(Boolean) as Order[]; // filter out nulls
              setOrders(sellerOrders);
            } else {
              setOrders(res.data);
            }
          }
        })
        .finally(() => setIsLoading(false));
    }
  }, [user, pathname]);
  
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

  return (
    <div className="space-y-6">
        <Card>
            <CardHeader>
                <CardTitle>Your Orders</CardTitle>
                <CardDescription>View the history and status of your past orders.</CardDescription>
            </CardHeader>
        </Card>

        {orders.map((order) => {
            return (
                <Card key={order.orderId}>
                    <CardHeader>
                        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
                             <div>
                                <CardTitle className="text-lg">Order #{order.orderId.substring(0, 8)}</CardTitle>
                                <CardDescription>Placed on {new Date(order.createdAt).toLocaleDateString()}</CardDescription>
                             </div>
                             <Badge variant={order.status === 'Delivered' ? 'default' : 'secondary'}>{order.status}</Badge>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            {order.items.map(item => (
                                <div key={item.id} className="flex flex-col gap-4 border-b pb-4 last:border-b-0">
                                    <div className="flex items-center gap-4">
                                        <Image src={item.image} alt={item.name} width={64} height={64} className="rounded-md object-cover" />
                                        <div className="flex-1">
                                            <p className="font-semibold">{item.name}</p>
                                            <p className="text-sm text-muted-foreground">{item.quantity} x {formatCurrency(item.price)}</p>
                                        </div>
                                        <p className="font-semibold">{formatCurrency(item.quantity * item.price)}</p>
                                    </div>
                                    <div className="flex items-center gap-2 pl-4 text-sm text-muted-foreground">
                                        <Avatar className="h-6 w-6">
                                            <AvatarFallback><User className="h-4 w-4" /></AvatarFallback>
                                        </Avatar>
                                        <span>Sold by: <span className="font-medium text-foreground">{item.sellerName}</span></span>
                                    </div>
                                </div>
                            ))}
                        </div>
                         <Separator className="my-4" />
                         <div className="flex justify-end font-bold text-lg">
                            Total: {formatCurrency(order.totalAmount)}
                        </div>
                    </CardContent>
                </Card>
            )
        })}
    </div>
  )

}


export default function OrdersPage() {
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
