
import HomePageClient from '@/components/home-page-client';
import { ProtectedRoute } from '@/components/protected-route';

export default function HomePage() {
  return (
    <ProtectedRoute allowedRoles={['farmer', 'company']} loginPath="/">
      <HomePageClient />
    </ProtectedRoute>
  );
}
