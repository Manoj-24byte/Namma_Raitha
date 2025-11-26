
import { UsageGuidelines } from '@/components/usage-guidelines';
import { ProtectedRoute } from '@/components/protected-route';

export default function GuidelinesPage() {
  return (
    <ProtectedRoute allowedRoles={['farmer', 'company']} loginPath="/">
      <div className="flex flex-col flex-1">
        <main className="flex-grow container mx-auto p-4 md:p-8">
          <UsageGuidelines />
        </main>
        <footer className="text-center p-4 text-sm text-muted-foreground">
          Namma Raitha | Usage Guidelines
        </footer>
      </div>
    </ProtectedRoute>
  );
}
