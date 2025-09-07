
import { AIAssistant } from "@/components/ai-assistant";

export default function ChatsPage() {
  return (
    <div className="flex flex-col flex-1 h-[calc(100vh-80px)]">
      <main className="flex-grow container mx-auto">
        <AIAssistant />
      </main>
    </div>
  );
}
