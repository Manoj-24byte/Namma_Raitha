
import { AIAssistant } from "@/components/ai-assistant";
import { ProtectedRoute } from "@/components/protected-route";

export default function ChatsPage() {
  return (
    <ProtectedRoute allowedRoles={['farmer', 'company']} loginPath="/">
      <div className="flex flex-col flex-1 h-[calc(100vh-80px)]">
        <main className="flex-grow container mx-auto">
          <AIAssistant />
        </main>
      </div>
    </ProtectedRoute>
  );
}
