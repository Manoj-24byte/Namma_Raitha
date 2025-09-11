
'use client';

import { useAuth } from "@/context/auth-context";
import { Button } from "./ui/button";
import { MessageSquareText, X } from "lucide-react";
import { useForum } from "@/context/forum-context";
import { Card } from "./ui/card";
import { ForumClient } from "./forum-client";
import { useAIAssistant } from "@/context/ai-assistant-context";


export function ForumWidget() {
    const { user } = useAuth();
    const { isOpen, setOpen } = useForum();
    const { isOpen: isAIAssistantOpen } = useAIAssistant();

    if (!user) {
        return null;
    }
    
    if (isOpen) {
        return (
            <Card className="w-[500px] h-[70vh] shadow-2xl rounded-2xl overflow-hidden flex flex-col">
                 <div className="p-4 border-b flex items-center justify-between sticky top-0 bg-card z-10">
                    <h2 className="text-lg font-semibold flex items-center gap-2">
                        <MessageSquareText className="text-primary"/>
                        Community Forum
                    </h2>
                    <button onClick={() => setOpen(false)} className="p-1 bg-muted rounded-full hover:bg-muted/80 z-20">
                        <X className="h-5 w-5" />
                    </button>
                </div>
                <div className="flex-1 overflow-auto p-4">
                    <ForumClient />
                </div>
            </Card>
        )
    }

    if (isAIAssistantOpen) {
        return null;
    }

    return (
        <Button
            size="lg"
            variant="secondary"
            className="rounded-full h-16 w-16 shadow-lg"
            onClick={() => setOpen(true)}
        >
            <MessageSquareText className="h-8 w-8" />
            <span className="sr-only">Community Forum</span>
        </Button>
    );
}
