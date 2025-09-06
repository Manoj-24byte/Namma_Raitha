
'use client';

import { AdminLoginForm } from "@/components/admin-login-form";
import { ProtectedRoute } from "@/components/protected-route";
import { useAuth } from "@/context/auth-context";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function AdminLoginPage() {
    const { user, loading } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (!loading && user) {
            // If the user is logged in, redirect them away from the login page.
            if (user.role === 'admin') {
                router.replace('/admin/dashboard');
            } else {
                router.replace('/home');
            }
        }
    }, [user, loading, router]);
    
    // While loading, or if user exists (and redirect is imminent), show nothing or a loader.
    // This prevents the login form from flashing.
    if (loading || user) {
        return null; 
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
