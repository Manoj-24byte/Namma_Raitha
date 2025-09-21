
'use client';

import { ProtectedRoute } from '@/components/protected-route';

// This page has been removed.
export default function DesignDiagramPage() {
  return (
    <ProtectedRoute allowedRoles={['farmer', 'company', 'admin']} loginPath="/">
       <div className="p-8 text-center">
        <h1 className="text-2xl font-bold">Page Not Found</h1>
        <p className="text-muted-foreground">This page has been removed.</p>
      </div>
    </ProtectedRoute>
  );
}
