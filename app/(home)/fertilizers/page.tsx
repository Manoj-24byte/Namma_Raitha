
import { ProductMarketplace } from '@/components/product-marketplace';
import { ProtectedRoute } from '@/components/protected-route';

export default function FertilizersPage() {
  return (
    <ProtectedRoute allowedRoles={['farmer', 'company']} loginPath="/">
      <div className="flex flex-col flex-1">
        <main className="flex-grow container mx-auto p-4 md:p-8">
          <ProductMarketplace category="Fertilizers" />
        </main>
        <footer className="text-center p-4 text-sm text-muted-foreground">
          Namma Raitha | Fertilizers
        </footer>
      </div>
    </ProtectedRoute>
  );
}
