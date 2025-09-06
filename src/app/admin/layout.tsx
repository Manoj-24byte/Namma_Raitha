
'use client';

import React from 'react';

// This is the root layout for the /admin section.
// It applies to all child routes, including the login page.
// We keep it minimal to avoid hydration errors on the login page.
export default function AdminRootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <>{children}</>;
}
