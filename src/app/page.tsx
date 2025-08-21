
import { FertilizerOrderSystem } from '@/components/fertilizer-order-system';

export default function Home() {
  return (
    <div className="flex flex-col flex-1">
      <main className="flex-grow container mx-auto p-4 md:p-8">
        <FertilizerOrderSystem />
      </main>
      <footer className="text-center p-4 text-sm text-muted-foreground">
        Namma Raitha | Built with Next.js for modern farming.
      </footer>
    </div>
  );
}
