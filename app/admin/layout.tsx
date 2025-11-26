
import React from 'react';

// This is the root layout for the /admin section.
// It does NOT provide any visual layout, it just passes children through.
// This is because /admin/login and /admin/dashboard have different layouts.
export default function AdminSectionLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <>{children}</>;
}
