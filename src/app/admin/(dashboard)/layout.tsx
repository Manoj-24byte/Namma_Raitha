
'use client';

import { AdminAreaLayout } from '@/components/admin-area-layout';
import { ProtectedRoute } from '@/components/protected-route';

export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ProtectedRoute allowedRoles={['admin']}>
      <AdminAreaLayout>{children}</AdminAreaLayout>
    </ProtectedRoute>
  );
}
