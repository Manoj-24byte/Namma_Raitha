
'use client';

import { useAIAssistant } from "@/context/ai-assistant-context";
import { useAuth } from "@/context/auth-context";
import { Button } from "./ui/button";
import { Bot, X } from "lucide-react";
import { AIAssistant } from "./ai-assistant";
import { Card } from "./ui/card";

export function AIAssistantWidget() {
    const { user } = useAuth();
    const { isOpen: isAIAssistantOpen, setOpen: setAIAssistantOpen } = useAIAssistant();

    const handleOpen = () => {
      setAIAssistantOpen(true);
    }
    
    const handleClose = () => {
      setAIAssistantOpen(false);
    }

    if (user?.role !== 'farmer') {
        return null;
    }
    
    if (isAIAssistantOpen) {
        return (
            <Card className="w-[500px] h-[80vh] shadow-2xl rounded-2xl overflow-hidden flex flex-col">
                <button onClick={handleClose} className="absolute top-2 right-2 p-1 bg-muted rounded-full hover:bg-muted/80 z-20">
                    <X className="h-5 w-5" />
                </button>
                <AIAssistant />
            </Card>
        )
    }

    return (
        <Button
            size="lg"
            className="rounded-full h-16 w-16 shadow-lg"
            onClick={handleOpen}
        >
            <Bot className="h-8 w-8" />
            <span className="sr-only">AI Assistant</span>
        </Button>
    );
}
