
import { ChatClient } from "@/components/chat-client";

export default function ChatsPage() {
  return (
    <div className="flex flex-col flex-1 h-[calc(100vh-80px)]">
      <main className="flex-grow container mx-auto">
        <ChatClient />
      </main>
    </div>
  );
}
