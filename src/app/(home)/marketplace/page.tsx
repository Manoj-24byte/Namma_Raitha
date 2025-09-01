
import { MarketplaceClient } from "@/components/marketplace-client";

export default function MarketplacePage() {
  return (
    <div className="flex flex-col flex-1">
      <main className="flex-grow container mx-auto p-4 md:p-8">
        <MarketplaceClient />
      </main>
      <footer className="text-center p-4 text-sm text-muted-foreground">
        Namma Raitha | Agricultural Marketplace
      </footer>
    </div>
  );
}
