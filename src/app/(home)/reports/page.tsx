'use client';

import { AccuracyReportClient } from '@/components/accuracy-report-client';
import { ProtectedRoute } from '@/components/protected-route';

export default function ReportsPage() {
  return (
    <ProtectedRoute allowedRoles={['farmer']} loginPath="/">
      <div className="flex flex-col flex-1">
        <main className="flex-grow container mx-auto p-4 md:p-8">
            <AccuracyReportClient />
        </main>
        <footer className="text-center p-4 text-sm text-muted-foreground">
          Namma Raitha | AI Model Reports
        </footer>
      </div>
    </ProtectedRoute>
  );
}
