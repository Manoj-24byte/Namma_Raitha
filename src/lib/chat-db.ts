

'use server';

import { collection, addDoc, getDocs, query, orderBy, serverTimestamp, doc, where, updateDoc, deleteDoc, writeBatch, getDoc, Timestamp } from 'firebase/firestore';
import { firestore } from './firebase';
import { summarizeHistory } from '@/ai/flows/summarize-history';
import { v4 as uuidv4 } from 'uuid';
import { Readable } from 'stream';

// TypeScript Interfaces
export interface ChatMessage {
    role: 'user' | 'bot';
    type: 'text' | 'image' | 'remedy';
    content: any; // string for text/image URL, object for remedy
    createdAt?: any;
}

export interface ChatSession {
    id: string;
    userId: string;
    title: string;
    createdAt: any;
    messages?: ChatMessage[]; // Optional, for local use
}

// Collection References
const getSessionsCollection = () => collection(firestore, 'chatSessions');
const getMessagesCollection = (sessionId: string) => collection(firestore, 'chatSessions', sessionId, 'messages');


/**
 * Uploads a base64 data URI image to Firebase Storage using the Admin SDK.
 * This function is isolated here to ensure server-only code is not bundled on the client.
 */
export async function uploadImageToStorage(sessionId: string, dataUri: string): Promise<string> {
    // Dynamically import server-only modules
    const admin = await import('firebase-admin');
    const { firebaseConfig } = await import('@/lib/firebase-config');

    // Ensure Firebase Admin is initialized
    if (!admin.apps.length) {
        admin.initializeApp({
            credential: admin.credential.applicationDefault(),
            storageBucket: firebaseConfig.storageBucket,
        });
    }

    const adminStorage = admin.storage();
    const bucket = adminStorage.bucket();
    const filePath = `chat-images/${sessionId}/${uuidv4()}`;
    const file = bucket.file(filePath);

    const match = dataUri.match(/^data:(image\/[a-z]+);base64,(.*)$/);
    if (!match) {
        throw new Error('Invalid data URI format');
    }
    const contentType = match[1];
    const base64Data = match[2];
    const buffer = Buffer.from(base64Data, 'base64');
    
    const stream = new Readable();
    stream.push(buffer);
    stream.push(null);

    return new Promise((resolve, reject) => {
        const writeStream = file.createWriteStream({
            metadata: {
                contentType: contentType,
            },
        });

        writeStream.on('error', (err) => {
            console.error('Error uploading to Firebase Storage:', err);
            reject(err);
        });

        writeStream.on('finish', async () => {
            await file.makePublic();
            const publicUrl = `https://storage.googleapis.com/${bucket.name}/${filePath}`;
            resolve(publicUrl);
        });

        stream.pipe(writeStream);
    });
};


// Main Functions

/**
 * Fetch all chat sessions for a given user.
 */
export const getChatSessionsForUser = async (userId: string): Promise<ChatSession[]> => {
    // Note: Removed orderBy('createdAt', 'desc') to prevent index-related query failures.
    // Sorting will be handled client-side.
    const q = query(getSessionsCollection(), where('userId', '==', userId));
    const snapshot = await getDocs(q);
    if (snapshot.empty) {
        return [];
    }

    const sessions = snapshot.docs.map(doc => {
         const data = doc.data();
         return {
            id: doc.id,
            ...data,
        } as ChatSession;
    });

    return sessions;
};

/**
 * Fetch all messages for a given chat session.
 */
export const getMessagesForSession = async (sessionId: string): Promise<ChatMessage[]> => {
    const q = query(getMessagesCollection(sessionId), orderBy('createdAt', 'asc'));
    const snapshot = await getDocs(q);
    if (snapshot.empty) {
        return [];
    }
    return snapshot.docs.map(doc => doc.data() as ChatMessage);
}

/**
 * Create a new chat session.
 */
export const createNewChatSession = async (userId: string, title: string, welcomeMessage: string): Promise<ChatSession> => {
    const newSessionRef = doc(getSessionsCollection());
    
    const sessionData: Omit<ChatSession, 'id'> = {
        userId,
        title,
        createdAt: serverTimestamp(),
    };
    
    const welcomeMessageData: ChatMessage & { createdAt: any } = {
        role: 'bot',
        type: 'text',
        content: welcomeMessage,
        createdAt: serverTimestamp(),
    };

    const batch = writeBatch(firestore);
    batch.set(newSessionRef, sessionData);
    const messageRef = doc(getMessagesCollection(newSessionRef.id));
    batch.set(messageRef, welcomeMessageData);

    await batch.commit();

    const createdSessionDoc = await getDoc(newSessionRef);
    const docData = createdSessionDoc.data();
    
     // Re-fetch to get a serializable timestamp
    const sessionSnapshot = await getDoc(newSessionRef);
    if (!sessionSnapshot.exists()) {
        throw new Error("Failed to create and fetch new session.");
    }
    
    return { 
        id: sessionSnapshot.id,
        ...sessionSnapshot.data()
    } as ChatSession;
}

/**
 * Save a message to a chat session. Handles image uploads.
 * Optionally generates and updates the session title.
 */
export const saveMessage = async (sessionId: string, message: ChatMessage, userId: string): Promise<{ updatedTitle?: string }> => {
    let finalMessage = { ...message };
    let shouldUpdateTitle = false;

    // Check if this is the first user message to trigger title generation
    const messagesSnap = await getDocs(query(getMessagesCollection(sessionId), where('role', '==', 'user')));
    if (messagesSnap.empty && message.role === 'user') {
        shouldUpdateTitle = true;
    }

    // Add message to the database
    await addDoc(getMessagesCollection(sessionId), {
        ...finalMessage,
        createdAt: serverTimestamp(),
    });

    let updatedTitle: string | undefined = undefined;
    if (shouldUpdateTitle) {
        const historyForTitle = [{
            role: 'user' as const,
            content: [{ text: message.type === 'image' ? 'Image Upload' : message.content as string }]
        }];
        const newTitle = await summarizeHistory(historyForTitle);
        if (newTitle) {
            await updateDoc(doc(getSessionsCollection(), sessionId), { title: newTitle });
            updatedTitle = newTitle;
        }
    }
    
    // Update the parent session's timestamp to mark it as recent
    await updateDoc(doc(getSessionsCollection(), sessionId), { createdAt: serverTimestamp() });

    return { updatedTitle };
}


/**
 * Deletes a chat session and all its messages.
 */
export const deleteChatSession = async (sessionId: string): Promise<void> => {
    const sessionRef = doc(getSessionsCollection(), sessionId);
    const messagesCollection = getMessagesCollection(sessionId);
    
    // Delete all messages in a batch
    const messagesSnapshot = await getDocs(messagesCollection);
    const batch = writeBatch(firestore);
    messagesSnapshot.forEach(doc => {
        batch.delete(doc.ref);
    });
    await batch.commit();

    // Delete the session document
    await deleteDoc(sessionRef);
}
