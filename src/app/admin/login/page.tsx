
'use client';

import { AdminLoginForm } from "@/components/admin-login-form";
import { useAuth } from "@/context/auth-context";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Loader2 } from "lucide-react";

export default function AdminLoginPage() {
    const { user, loading } = useAuth();
    const router = useRouter();

    useEffect(() => {
        // If the user is already logged in, redirect them away from the login page.
        if (!loading && user) {
            router.replace(user.role === 'admin' ? '/admin' : '/home');
        }
    }, [user, loading, router]);
    
    // While loading or if a redirect is imminent, don't render the form to prevent flashing.
    if (loading || user) {
        return (
             <div className="flex h-screen w-full items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }
    
    // Only show the login form if not loading and no user is logged in.
    return (
        <div className="relative flex flex-col flex-1 items-center justify-center min-h-screen p-4 bg-gray-100">
            <main className="w-full max-w-md bg-background p-8 rounded-2xl shadow-xl">
                <AdminLoginForm />
            </main>
            <footer className="text-center p-4 text-sm text-muted-foreground absolute bottom-0">
                Namma Raitha | Admin Portal
            </footer>
        </div>
    );
}
