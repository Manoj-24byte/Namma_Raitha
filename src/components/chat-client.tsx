'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Input } from './ui/input';
import { Button } from './ui/button';
import { Send, Loader2, User as UserIcon, Building, CheckCheck } from 'lucide-react';
import { ScrollArea } from './ui/scroll-area';
import { useLanguage } from '@/context/language-context';
import { useAuth } from '@/context/auth-context';
import type { User } from '@/lib/users-db';
import { Badge } from './ui/badge';
import { firestore } from '@/lib/firebase';
import { collection, addDoc, query, where, onSnapshot, orderBy, serverTimestamp, doc, getDocs, writeBatch, setDoc, getDoc } from 'firebase/firestore';
import { errorEmitter } from '@/lib/error-emitter';
import { FirestorePermissionError } from '@/lib/errors';
import { findUserById } from '@/lib/users-db';


type Message = {
    id: string;
    chatId: string;
    senderId: string;
    receiverId: string;
    content: string;
    timestamp: any;
    isRead: boolean;
}

type ChatParticipant = {
    id: string;
    name: string;
    avatarUrl?: string;
    role: 'farmer' | 'company';
}

type ChatSession = {
    id: string;
    participants: string[];
    participantDetails: ChatParticipant[];
    lastMessage?: {
        content: string;
        timestamp: any;
        senderId: string;
    },
    unreadCounts: { [userId: string]: number };
}


export function ChatClient() {
  const [chatSessions, setChatSessions] = useState<ChatSession[]>([]);
  const [selectedSession, setSelectedSession] = useState<ChatSession | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isChatLoading, setIsChatLoading] = useState(false);
  const { user: currentUser } = useAuth();
  const { getUiText } = useLanguage();
  const T = getUiText();
  const messageEndRef = useRef<HTMLDivElement>(null);
  const searchParams = useSearchParams();

  // Real-time listener for user's chat sessions
  useEffect(() => {
    if (!currentUser) return;

    setIsLoading(true);
    const chatsRef = collection(firestore, 'chatSessions');
    const q = query(chatsRef, where('participants', 'array-contains', currentUser.id));

    const unsubscribe = onSnapshot(q,
      async (snapshot) => {
        const sessionsPromises = snapshot.docs.map(async (doc) => {
            const data = doc.data();
            const participantIds = data.participants as string[];
            
            const participantDetailsPromises = participantIds.map(async (id) => {
                const userDoc = await findUserById(id);
                return {
                    id: userDoc?.id || id,
                    name: userDoc?.name || userDoc?.companyName || 'Unknown User',
                    avatarUrl: userDoc?.avatarUrl,
                    role: userDoc?.role as 'farmer' | 'company',
                };
            });
            const participantDetails = await Promise.all(participantDetailsPromises);
            
            return {
                id: doc.id,
                ...data,
                participantDetails,
            } as ChatSession;
        });

        const resolvedSessions = await Promise.all(sessionsPromises);
        
        // Sort sessions by the timestamp of the last message
        resolvedSessions.sort((a, b) => {
            const timeA = a.lastMessage?.timestamp?.toDate() || new Date(0);
            const timeB = b.lastMessage?.timestamp?.toDate() || new Date(0);
            return timeB.getTime() - timeA.getTime();
        });

        setChatSessions(resolvedSessions);
        setIsLoading(false);

        const userIdFromParams = searchParams.get('userId');
        if (userIdFromParams) {
          const sessionToSelect = resolvedSessions.find(s => s.participants.includes(userIdFromParams));
          if (sessionToSelect) {
            handleSelectChat(sessionToSelect);
          }
        }
      },
      (error) => {
        console.error("Error fetching chat sessions:", error);
        if (error.code === 'permission-denied') {
          const permissionError = new FirestorePermissionError({
            path: chatsRef.path,
            operation: 'list',
          });
          errorEmitter.emit('permission-error', permissionError);
        }
        setIsLoading(false);
      }
    );

    return () => unsubscribe();
  }, [currentUser, searchParams]);
  
  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);


  const markMessagesAsRead = useCallback(async (chatId: string) => {
    if (!currentUser || !chatId) return;

    const chatRef = doc(firestore, 'chatSessions', chatId);
    // Reset the unread count for the current user in the main chat document
    await updateDoc(chatRef, {
      [`unreadCounts.${currentUser.id}`]: 0
    }).catch(error => {
        if (error.code === 'permission-denied') {
            const permissionError = new FirestorePermissionError({
                path: chatRef.path,
                operation: 'update',
                requestResourceData: { [`unreadCounts.${currentUser.id}`]: 0 }
            });
            errorEmitter.emit('permission-error', permissionError);
        }
        console.error("Error marking chat as read:", error);
    });

  }, [currentUser]);


  // Listener for messages in the selected chat
  useEffect(() => {
    if (!selectedSession?.id || !currentUser) {
        setMessages([]);
        return;
    };
    
    setIsChatLoading(true);
    const messagesRef = collection(firestore, 'chatSessions', selectedSession.id, 'messages');
    const q = query(messagesRef, orderBy('timestamp'));

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
        const msgs = querySnapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Message));
        setMessages(msgs);
        markMessagesAsRead(selectedSession.id);
        setIsChatLoading(false);
    }, (error) => {
        console.error("Error fetching messages:", error);
         if (error.code === 'permission-denied') {
          const permissionError = new FirestorePermissionError({
            path: messagesRef.path,
            operation: 'list',
          });
          errorEmitter.emit('permission-error', permissionError);
        }
        setIsChatLoading(false);
    });

    return () => unsubscribe();
  }, [selectedSession, currentUser, markMessagesAsRead]);

  const handleSelectChat = (session: ChatSession) => {
    setSelectedSession(session);
    markMessagesAsRead(session.id);
  };
  
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newMessage.trim() === '' || !currentUser || !selectedSession) return;

    const otherParticipant = selectedSession.participantDetails.find(p => p.id !== currentUser.id);
    if (!otherParticipant) return;

    const chatDocRef = doc(firestore, 'chatSessions', selectedSession.id);
    const messagesRef = collection(chatDocRef, 'messages');

    const messagePayload = {
        chatId: selectedSession.id,
        senderId: currentUser.id,
        receiverId: otherParticipant.id,
        content: newMessage,
        timestamp: serverTimestamp(),
    };

    const batch = writeBatch(firestore);
    
    const messageDocRef = doc(messagesRef);
    batch.set(messageDocRef, messagePayload);

    // Update the last message and unread count on the parent chat document
    const unreadCountUpdateField = `unreadCounts.${otherParticipant.id}`;
    const currentUnread = selectedSession.unreadCounts?.[otherParticipant.id] || 0;
    
    batch.update(chatDocRef, {
        lastMessage: {
            content: newMessage,
            timestamp: serverTimestamp(),
            senderId: currentUser.id
        },
        [unreadCountUpdateField]: currentUnread + 1
    });

    await batch.commit().catch(error => {
        if (error.code === 'permission-denied') {
            const permissionError = new FirestorePermissionError({
                path: chatDocRef.path,
                operation: 'write', // Covers both set and update
                requestResourceData: { message: messagePayload, unreadUpdate: true }
            });
            errorEmitter.emit('permission-error', permissionError);
        }
        console.error("Error sending message:", error);
    });

    setNewMessage('');
  };
  
  const getOtherParticipant = (session: ChatSession) => {
      return session.participantDetails.find(p => p.id !== currentUser?.id);
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 h-full border rounded-lg">
      {/* Chat Session List */}
      <div className="col-span-1 border-r flex flex-col">
        <div className="p-4 border-b">
          <h2 className="text-xl font-bold">{T.chat.myChats}</h2>
        </div>
        <ScrollArea className="flex-1">
          {isLoading ? (
             <div className="flex justify-center items-center h-full p-8">
                <Loader2 className="h-6 w-6 animate-spin" />
             </div>
          ) : (
            chatSessions.map((session) => {
                const otherParticipant = getOtherParticipant(session);
                const unreadCount = session.unreadCounts?.[currentUser?.id || ''] || 0;
                if (!otherParticipant) return null;

                return (
                 <div
                    key={session.id}
                    className={`p-4 border-b cursor-pointer flex items-center gap-4 ${selectedSession?.id === session.id ? 'bg-muted' : 'hover:bg-muted/50'}`}
                    onClick={() => handleSelectChat(session)}
                    >
                    <Avatar>
                        <AvatarImage src={otherParticipant.avatarUrl} />
                        <AvatarFallback>{(otherParticipant.name || 'U').charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 overflow-hidden">
                        <p className="font-semibold truncate">{otherParticipant.name}</p>
                        <p className="text-xs text-muted-foreground truncate">
                            {session.lastMessage?.content || "No messages yet"}
                        </p>
                    </div>
                    {unreadCount > 0 && (
                        <Badge className="bg-primary text-primary-foreground">{unreadCount}</Badge>
                    )}
                    </div>
                )
            })
          )}
           {!isLoading && chatSessions.length === 0 && (
                <div className="text-center p-8 text-muted-foreground">
                    <p>No active chats. Start a conversation from a contract or marketplace listing.</p>
                </div>
            )}
        </ScrollArea>
      </div>

      {/* Message View */}
      <div className="col-span-2 flex flex-col h-full">
        {selectedSession && currentUser ? (
          <>
            <div className="p-4 border-b flex items-center gap-4">
              <Avatar>
                <AvatarImage src={getOtherParticipant(selectedSession)?.avatarUrl} />
                <AvatarFallback>{(getOtherParticipant(selectedSession)?.name || 'U').charAt(0)}</AvatarFallback>
              </Avatar>
              <h3 className="text-lg font-semibold">{getOtherParticipant(selectedSession)?.name}</h3>
            </div>
            <ScrollArea className="flex-1 bg-gray-50/20">
                {isChatLoading ? (
                    <div className="flex justify-center items-center h-full p-8">
                        <Loader2 className="h-6 w-6 animate-spin" />
                    </div>
                ) : (
                    <div className="p-4 space-y-1">
                        {messages.map((msg) => (
                        <div
                            key={msg.id}
                            className={`flex flex-col ${msg.senderId === currentUser.id ? 'items-end' : 'items-start'}`}
                        >
                            <div
                            className={`rounded-lg px-3 py-2 max-w-[80%] break-words ${
                                msg.senderId === currentUser.id
                                ? 'bg-primary text-primary-foreground'
                                : 'bg-muted'
                            }`}
                            >
                            {msg.content}
                            </div>
                        </div>
                        ))}
                         <div ref={messageEndRef} />
                    </div>
                )}
            </ScrollArea>
            <div className="p-4 border-t mt-auto bg-background">
              <form onSubmit={handleSendMessage} className="flex items-center gap-2">
                <Input
                  placeholder={T.chat.placeholder}
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                />
                <Button type="submit" size="icon">
                  <Send />
                </Button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-muted-foreground">
            {isLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : <p>{T.chat.select}</p>}
          </div>
        )}
      </div>
    </div>
  );
}
