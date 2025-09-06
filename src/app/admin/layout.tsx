
'use client';

import React from 'react';
import { ProtectedRoute } from '@/components/protected-route';
import { AdminAreaLayout } from '@/components/admin-area-layout';

// This is the root layout for the protected /admin section.
// It applies to all child routes, including the dashboard page.
export default function AdminSectionLayout({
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
