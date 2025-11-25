
'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/context/auth-context';
import { getUserOrdersAction } from '@/app/actions';
import type { Order } from '@/lib/orders-db';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, ShoppingCart } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import Image from 'next/image';
import { ProtectedRoute } from '@/components/protected-route';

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

  useEffect(() => {
    if (user?.id) {
      setIsLoading(true);
      getUserOrdersAction(user.id)
        .then((res) => {
          if (res.success && res.data) {
            // Sort orders by date client-side to ensure consistency
            const sortedOrders = res.data.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
            setOrders(sortedOrders);
          }
        })
        .finally(() => setIsLoading(false));
    }
  }, [user]);
  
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

        {orders.map((order) => (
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
                        <p className="font-bold text-lg">{formatCurrency(order.totalAmount)}</p>
                    </div>
                </CardFooter>
            </Card>
        ))}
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
