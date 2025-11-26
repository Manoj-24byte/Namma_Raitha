
'use client';

import { AuthForm } from '@/components/auth-form';
import Image from 'next/image';
import Link from 'next/link';

export function LoginClient() {
  return (
    <div className="relative flex flex-col flex-1 items-center justify-center min-h-screen p-4">
      <Image
        src="https://picsum.photos/seed/agriculture/1920/1080"
        alt="A vibrant agricultural landscape"
        fill
        className="object-cover -z-10"
        data-ai-hint="agriculture landscape"
      />
      <div className="absolute inset-0 bg-black/50 -z-10" />
      <main className="w-full max-w-md bg-background/80 backdrop-blur-sm p-6 rounded-2xl shadow-2xl">
        <AuthForm />
      </main>
      <footer className="text-center p-4 text-sm text-white absolute bottom-0">
        <p>Namma Raitha | Secure Login</p>
        <Link href="/admin/login" className="text-white hover:underline">
            Admin Login
        </Link>
      </footer>
    </div>
  );
}
