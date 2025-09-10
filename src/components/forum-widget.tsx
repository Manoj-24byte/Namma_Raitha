
'use client';

import { useAuth } from "@/context/auth-context";
import { Button } from "./ui/button";
import { MessageSquareText } from "lucide-react";
import { useRouter } from "next/navigation";

export function ForumWidget() {
    const { user } = useAuth();
    const router = useRouter();

    if (!user) {
        return null;
    }
    
    const handleNavigate = () => {
        router.push('/forum');
    }

    return (
        <Button
            size="lg"
            variant="secondary"
            className="rounded-full h-16 w-16 shadow-lg"
            onClick={handleNavigate}
        >
            <MessageSquareText className="h-8 w-8" />
            <span className="sr-only">Community Forum</span>
        </Button>
    );
}
