
'use client';

import React from 'react';
import { ProtectedRoute } from '@/components/protected-route';
import { AdminAreaLayout } from '@/components/admin-area-layout';

// This layout protects all routes under /admin/dashboard
export default function AdminDashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ProtectedRoute allowedRoles={['admin']} loginPath="/admin/login">
      <AdminAreaLayout>
        {children}
      </AdminAreaLayout>
    </ProtectedRoute>
  );
}
