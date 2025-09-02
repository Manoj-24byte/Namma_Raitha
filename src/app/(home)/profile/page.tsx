import { UserProfile } from "@/components/user-profile";

export default function ProfilePage() {
  return (
    <div className="flex flex-col flex-1">
      <main className="flex-grow container mx-auto p-4 md:p-8">
        <UserProfile />
      </main>
    </div>
  );
}
