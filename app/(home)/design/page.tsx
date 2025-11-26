
import { DesignDiagramClient } from "@/components/design-diagram-client";
import { ProtectedRoute } from "@/components/protected-route";

export default function DesignDiagramPage() {
  return (
    <ProtectedRoute allowedRoles={['farmer', 'company', 'admin']} loginPath="/">
      <div className="flex flex-col flex-1">
        <main className="flex-grow container mx-auto p-4 md:p-8">
            <DesignDiagramClient />
        </main>
         <footer className="text-center p-4 text-sm text-muted-foreground">
          Namma Raitha | System Design
        </footer>
      </div>
    </ProtectedRoute>
  );
}
