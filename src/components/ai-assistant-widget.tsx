
'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useAIAssistant } from "@/context/ai-assistant-context";
import { useAuth } from "@/context/auth-context";
import { Button } from "./ui/button";
import { Bot, X, Grip } from "lucide-react";
import { AIAssistant } from "./ai-assistant";
import { Card } from "./ui/card";

const MIN_WIDTH = 350;
const MIN_HEIGHT = 400;

export function AIAssistantWidget() {
    const { user } = useAuth();
    const { isOpen: isAIAssistantOpen, setOpen: setAIAssistantOpen } = useAIAssistant();

    const [size, setSize] = useState({ width: 500, height: 600 });
    const isResizing = useRef(false);
    const widgetRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        try {
            const savedSize = localStorage.getItem('ai-widget-size');
            if (savedSize) {
                const { width, height } = JSON.parse(savedSize);
                setSize({ 
                    width: Math.max(MIN_WIDTH, width),
                    height: Math.max(MIN_HEIGHT, height),
                });
            } else {
                 setSize({
                    width: 500,
                    height: Math.min(window.innerHeight * 0.8, 800)
                });
            }
        } catch (error) {
            console.error("Failed to load widget size from localStorage", error);
        }
    }, []);

    const handleResizeStart = useCallback((e: React.MouseEvent) => {
        isResizing.current = true;
        
        const startX = e.clientX;
        const startY = e.clientY;
        const startWidth = size.width;
        const startHeight = size.height;

        const handleMouseMove = (moveEvent: MouseEvent) => {
            if (!isResizing.current) return;

            const deltaX = startX - moveEvent.clientX; // Inverted for top-left handle
            const deltaY = startY - moveEvent.clientY; // Inverted for top-left handle
            
            const newWidth = Math.max(MIN_WIDTH, startWidth + deltaX);
            const newHeight = Math.max(MIN_HEIGHT, startHeight + deltaY);
            
            setSize({ width: newWidth, height: newHeight });
        };

        const handleMouseUp = () => {
            isResizing.current = false;
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
            // Save the final size
            setSize(currentSize => {
                 try {
                    localStorage.setItem('ai-widget-size', JSON.stringify(currentSize));
                } catch (error) {
                    console.error("Failed to save widget size to localStorage", error);
                }
                return currentSize;
            })
        };

        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);
    }, [size.width, size.height]);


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
            <Card
                ref={widgetRef}
                style={{ width: `${size.width}px`, height: `${size.height}px` }}
                className="shadow-2xl rounded-2xl overflow-hidden flex flex-col relative"
            >
                <div 
                    onMouseDown={handleResizeStart}
                    className="absolute top-0 left-0 p-2 cursor-nwse-resize z-30 text-muted-foreground/50 hover:text-muted-foreground"
                >
                    <Grip className="h-4 w-4" />
                </div>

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
