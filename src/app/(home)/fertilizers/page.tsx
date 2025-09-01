
import { ProductMarketplace } from '@/components/product-marketplace';

export default function FertilizersPage() {
  return (
    <div className="flex flex-col flex-1">
      <main className="flex-grow container mx-auto p-4 md:p-8">
        <ProductMarketplace category="Fertilizer" />
      </main>
      <footer className="text-center p-4 text-sm text-muted-foreground">
        Namma Raitha | Fertilizers
      </footer>
    </div>
  );
}
