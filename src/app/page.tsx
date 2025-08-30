
import { AuthForm } from '@/components/auth-form';

export default function LoginPage() {
  return (
    <div className="flex flex-col flex-1 items-center justify-center p-4">
      <main className="w-full max-w-md">
        <AuthForm />
      </main>
      <footer className="text-center p-4 text-sm text-muted-foreground mt-auto">
        Namma Raitha | Secure Login
      </footer>
    </div>
  );
}
