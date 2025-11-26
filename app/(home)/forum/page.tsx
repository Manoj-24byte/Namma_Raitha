
import { ForumClient } from '@/components/forum-client';
import { ProtectedRoute } from '@/components/protected-route';

export default function ForumPage() {
  return (
    <ProtectedRoute allowedRoles={['farmer', 'company']} loginPath="/">
      <div className="flex flex-col flex-1">
        <main className="flex-grow container mx-auto p-4 md:p-8">
          <ForumClient />
        </main>
        <footer className="text-center p-4 text-sm text-muted-foreground">
          Namma Raitha | Community Forum
        </footer>
      </div>
    </ProtectedRoute>
  );
}
