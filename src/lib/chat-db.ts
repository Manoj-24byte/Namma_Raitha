
import { collection, addDoc, getDocs, query, orderBy, serverTimestamp, doc, where, updateDoc, deleteDoc, writeBatch, getDoc, Timestamp } from 'firebase/firestore';
import { firestore } from './firebase';

// TypeScript Interfaces
export interface ChatMessage {
    id: string;
    senderId: string;
    content: string | object;
    timestamp: any;
    isRead?: boolean;
    type?: 'text' | 'image' | 'remedy';
}

export interface ChatSession {
    id: string;
    participants: string[];
    lastMessage?: {
        content: string;
        senderId: string;
        timestamp: any;
    };
    unreadCounts?: { [userId: string]: number };
    createdAt: any;
    title?: string;
}

// Collection References
const getSessionsCollection = () => collection(firestore, 'chatSessions');
const getMessagesCollection = (sessionId: string) => collection(firestore, 'chatSessions', sessionId, 'messages');


// Main Functions

/**
 * Fetch all chat sessions for a given user.
 */
export const getChatSessionsForUser = async (userId: string): Promise<ChatSession[]> => {
    const q = query(getSessionsCollection(), where('participants', 'array-contains', userId));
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
    
    // Sort by last message timestamp client-side
    sessions.sort((a, b) => {
        const timeA = a.lastMessage?.timestamp?.toDate() || a.createdAt?.toDate() || new Date(0);
        const timeB = b.lastMessage?.timestamp?.toDate() || b.createdAt?.toDate() || new Date(0);
        return timeB.getTime() - timeA.getTime();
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
    return snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }) as ChatMessage);
}

/**
 * Create a new chat session.
 */
export const createNewChatSession = async (userId: string, title: string, welcomeMessage: string): Promise<ChatSession> => {
    const newSessionRef = doc(getSessionsCollection());
    
    const sessionData: Partial<ChatSession> = {
        participants: [userId, 'ai-assistant'], // AI assistant is a participant
        unreadCounts: { [userId]: 0 },
        createdAt: serverTimestamp(),
        title: title,
    };
    
    const welcomeMessageData: Omit<ChatMessage, 'id'> & { createdAt: any } = {
        senderId: 'ai-assistant',
        type: 'text',
        content: welcomeMessage,
        isRead: false,
        createdAt: serverTimestamp(),
    };

    const batch = writeBatch(firestore);
    batch.set(newSessionRef, sessionData);
    const messageRef = doc(getMessagesCollection(newSessionRef.id));
    batch.set(messageRef, welcomeMessageData);

    await batch.commit();

    const createdSessionDoc = await getDoc(newSessionRef);
    if (!createdSessionDoc.exists()) {
        throw new Error("Failed to create and fetch new session.");
    }
    
    return { 
        id: createdSessionDoc.id,
        ...createdSessionDoc.data()
    } as ChatSession;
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
