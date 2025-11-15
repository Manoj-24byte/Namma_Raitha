
'use client';

import { useEffect } from 'react';
import { errorEmitter } from '@/lib/error-emitter';
import { FirestorePermissionError } from '@/lib/errors';
import { useToast } from '@/hooks/use-toast';


// This is a client component that can be placed in your layout to listen for errors.
export function FirebaseErrorListener() {
    const { toast } = useToast();

    useEffect(() => {
        const handlePermissionError = (error: FirestorePermissionError) => {
            console.error(error); // Log the full contextual error to the console for debugging
            
            // Display a user-friendly toast notification
            toast({
                variant: 'destructive',
                title: 'Permission Denied',
                description: 'You do not have permission to perform this action. Check the developer console for details.',
                duration: 9000,
            });

            // In a development environment, you could throw the error to show the Next.js overlay
            if (process.env.NODE_ENV === 'development') {
               // We throw the error to make it visible in the Next.js error overlay
               throw error;
            }
        };

        errorEmitter.on('permission-error', handlePermissionError);

        return () => {
            errorEmitter.off('permission-error', handlePermissionError);
        };
    }, [toast]);

    return null; // This component doesn't render anything
}
