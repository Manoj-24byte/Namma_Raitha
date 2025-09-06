

import { AdminLoginForm } from "@/components/admin-login-form";
import Image from "next/image";

export default function AdminLoginPage() {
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

