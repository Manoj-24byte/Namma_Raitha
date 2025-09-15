
'use server';

import { collection, addDoc, getDocs, query, orderBy, serverTimestamp, doc, where, updateDoc, deleteDoc, writeBatch, getDoc, Timestamp } from 'firebase/firestore';
import { getDownloadURL, ref, uploadString } from 'firebase/storage';
import { firestore, storage } from './firebase';
import { v4 as uuidv4 } from 'uuid';
import { summarizeHistory } from '@/ai/flows/summarize-history';

// TypeScript Interfaces
export interface ChatMessage {
    role: 'user' | 'bot';
    type: 'text' | 'image' | 'remedy';
    content: any; // string for text/image URL, object for remedy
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


// Main Functions

/**
 * Fetch all chat sessions for a given user.
 */
export const getChatSessionsForUser = async (userId: string): Promise<ChatSession[]> => {
    // Note: Removed orderBy('createdAt') because Firestore requires a composite index 
    // for queries with `where` and `orderBy` on different fields. 
    // We will sort on the client side instead.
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
            // Ensure createdAt is a serializable string
            createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString(),
        } as ChatSession;
    });

    // Sort sessions by date client-side
    sessions.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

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

    return { ...sessionData, id: newSessionRef.id, createdAt: new Date().toISOString() };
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

    // Handle image upload if message is of type image
    if (message.type === 'image' && typeof message.content === 'string' && message.content.startsWith('data:image')) {
        const imageUrl = await uploadImageToStorage(sessionId, message.content);
        finalMessage.content = imageUrl; // Replace data URI with storage URL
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


// Helper Functions

/**
 * Uploads a base64 data URI image to Firebase Storage.
 */
const uploadImageToStorage = async (sessionId: string, dataUri: string): Promise<string> => {
    const storageRef = ref(storage, `chat-images/${sessionId}/${uuidv4()}`);
    // The 'data_url' string is used by uploadString to correctly handle base64 data URIs
    const snapshot = await uploadString(storageRef, dataUri, 'data_url');
    return await getDownloadURL(snapshot.ref);
};
