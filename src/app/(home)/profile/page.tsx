

import { UserProfile } from "@/components/user-profile";
import { ProtectedRoute } from "@/components/protected-route";

export default function ProfilePage() {
  return (
    <ProtectedRoute allowedRoles={['farmer', 'company', 'admin', 'seller']} loginPath="/">
      <div className="flex flex-col flex-1">
        <main className="flex-grow container mx-auto p-4 md:p-8">
          <UserProfile />
        </main>
      </div>
    </ProtectedRoute>
  );
}
