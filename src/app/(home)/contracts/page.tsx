
import { ContractDashboard } from '@/components/contract-dashboard';

export default function ContractsPage() {
  return (
    <div className="flex flex-col flex-1">
      <main className="flex-grow container mx-auto p-4 md:p-8">
        <ContractDashboard />
      </main>
      <footer className="text-center p-4 text-sm text-muted-foreground">
        Namma Raitha | Contract Farming
      </footer>
    </div>
  );
}
