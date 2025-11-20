
'use client';

import { ProtectedRoute } from '@/components/protected-route';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { useAuth } from '@/context/auth-context';
import { Button } from '@/components/ui/button';
import { PlusCircle } from 'lucide-react';

function SellerDashboardClient() {
    const { user } = useAuth();
    
    // This is a placeholder for where the product management UI will go.
    // We'll implement the tabs for "Fertilizers", "Pesticides", and "Tools" here.
    
    return (
        <div className="p-4 md:p-8 space-y-6">
            <Card>
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <div>
                            <CardTitle>Seller Dashboard</CardTitle>
                            <CardDescription>Manage your inventory and view sales.</CardDescription>
                        </div>
                        <Button>
                            <PlusCircle className="mr-2 h-4 w-4" />
                            Add New Product
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    <p className="text-muted-foreground">Product inventory management will be displayed here.</p>
                </CardContent>
            </Card>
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
