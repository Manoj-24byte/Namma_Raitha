
'use client';

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { format } from 'date-fns';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Input } from './ui/input';
import { Button } from './ui/button';
import { Send, Loader2, User as UserIcon, Building, MessageSquarePlus, Check, CheckCheck } from 'lucide-react';
import { ScrollArea } from './ui/scroll-area';
import { useLanguage } from '@/context/language-context';
import { useAuth } from '@/context/auth-context';
import type { User } from '@/lib/users-db';
import { Badge } from './ui/badge';
import { firestore } from '@/lib/firebase';
import { collection, addDoc, query, where, onSnapshot, orderBy, serverTimestamp, doc, getDocs, writeBatch, setDoc, getDoc, updateDoc, collectionGroup } from 'firebase/firestore';
import { errorEmitter } from '@/lib/error-emitter';
import { FirestorePermissionError } from '@/lib/errors';
import { fetchAllUsers, findUserById } from '@/lib/users-db';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from './ui/dialog';
import { Separator } from './ui/separator';
import { cn } from '@/lib/utils';
import type { ChatSession as DbChatSession, ChatMessage as DbChatMessage } from '@/lib/chat-db';
import { Card } from './ui/card';

type Message = DbChatMessage;

type ChatSession = DbChatSession & {
    participantDetails: { [key: string]: { name: string; avatarUrl?: string; role: 'farmer' | 'company' | 'seller' } };
};


export function ChatClient() {
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [chatSessions, setChatSessions] = useState<ChatSession[]>([]);
  const [selectedSession, setSelectedSession] = useState<ChatSession | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  
  const [isLoading, setIsLoading] = useState(true);
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isNewChatDialogOpen, setIsNewChatDialogOpen] = useState(false);

  const { user: currentUser } = useAuth();
  const { getUiText } = useLanguage();
  const T = getUiText();
  const messageEndRef = useRef<HTMLDivElement>(null);

  // Fetch all users for starting new chats
  useEffect(() => {
    if (!currentUser) return;
    const loadAllUsers = async () => {
        setIsLoading(true);
        try {
            const usersAndSellers = await fetchAllUsers();
            setAllUsers(usersAndSellers.filter(u => u.id !== currentUser.id && u.role !== 'admin'));
        } catch (error) {
            console.error("Failed to fetch users", error);
        } finally {
            setIsLoading(false);
        }
    };
    loadAllUsers();
  }, [currentUser]);

  // Real-time listener for user's existing chat sessions
  useEffect(() => {
    if (!currentUser) return;

    const chatsRef = collection(firestore, 'chatSessions');
    const q = query(chatsRef, where('participants', 'array-contains', currentUser.id));

    const unsubscribe = onSnapshot(q, async (snapshot) => {
        const participantCache = new Map<string, User>();

        const sessionsPromises = snapshot.docs.map(async (docSnap) => {
            const data = docSnap.data();
            const participantDetails: ChatSession['participantDetails'] = {};

            for (const id of data.participants) {
                if (participantCache.has(id)) {
                    const user = participantCache.get(id)!;
                    participantDetails[id] = { name: user.name || user.companyName || user.businessName, avatarUrl: user.avatarUrl, role: user.role };
                } else {
                    const user = await findUserById(id);
                    if (user) {
                        participantCache.set(id, user);
                        participantDetails[id] = { name: user.name || user.companyName || user.businessName, avatarUrl: user.avatarUrl, role: user.role };
                    }
                }
            }
            
            return {
                id: docSnap.id,
                ...data,
                participantDetails,
            } as ChatSession;
        });

        const resolvedSessions = (await Promise.all(sessionsPromises))
          .sort((a, b) => {
              const timeA = a.lastMessage?.timestamp?.toDate() || new Date(0);
              const timeB = b.lastMessage?.timestamp?.toDate() || new Date(0);
              return timeB.getTime() - timeA.getTime();
          });

        setChatSessions(resolvedSessions);
      },
      (error) => {
        console.error("Error fetching chat sessions:", error);
        if (error.code === 'permission-denied') {
          const permissionError = new FirestorePermissionError({ path: chatsRef.path, operation: 'list' });
          errorEmitter.emit('permission-error', permissionError);
        }
      }
    );

    return () => unsubscribe();
  }, [currentUser]);
  
  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isChatLoading]);

  const markMessagesAsRead = useCallback(async (chatId: string) => {
    if (!currentUser || !chatId || !selectedSession) return;
    
    // Find messages sent by the other user that are unread
    const messagesRef = collection(firestore, 'chatSessions', chatId, 'messages');
    const otherParticipantId = selectedSession?.participants.find(p => p !== currentUser.id);

    const q = query(messagesRef, where('senderId', '==', otherParticipantId), where('isRead', '==', false));
    
    const unreadMessagesSnap = await getDocs(q);
    if (unreadMessagesSnap.empty) return;
    
    // Mark them as read in a batch
    const batch = writeBatch(firestore);
    unreadMessagesSnap.forEach(doc => {
        batch.update(doc.ref, { isRead: true });
    });

    // Also reset the unread count on the chat session doc
    const chatRef = doc(firestore, 'chatSessions', chatId);
    batch.update(chatRef, { [`unreadCounts.${currentUser.id}`]: 0 });
    
    try {
        await batch.commit();
    } catch(error: any) {
         if (error.code === 'permission-denied') {
            const permissionError = new FirestorePermissionError({
                path: messagesRef.path, operation: 'update', requestResourceData: { isRead: true }
            });
            errorEmitter.emit('permission-error', permissionError);
        }
    }
  }, [currentUser, selectedSession]);


  // Listener for messages in the selected chat
  useEffect(() => {
    if (!selectedSession?.id || !currentUser) {
        setMessages([]);
        return;
    };
    
    setIsChatLoading(true);
    const messagesRef = collection(firestore, 'chatSessions', selectedSession.id, 'messages');
    const q = query(messagesRef, orderBy('timestamp', 'asc'));

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
        const msgs = querySnapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Message));
        setMessages(msgs);
        
        // Mark messages as read when the chat is open
        markMessagesAsRead(selectedSession.id);

        setIsChatLoading(false);
    }, (error) => {
        console.error("Error fetching messages:", error);
         if (error.code === 'permission-denied') {
          const permissionError = new FirestorePermissionError({ path: messagesRef.path, operation: 'list' });
          errorEmitter.emit('permission-error', permissionError);
        }
        setIsChatLoading(false);
    });

    return () => unsubscribe();
  }, [selectedSession, currentUser, markMessagesAsRead]);

  const getOtherParticipant = (session: ChatSession) => {
      if (!session.participantDetails || !currentUser) return null;
      const otherId = session.participants.find(p => p !== currentUser?.id);
      return otherId ? session.participantDetails[otherId] : null;
  }

  const handleSelectChat = (session: ChatSession) => {
    setSelectedSession(session);
  };
  
  const handleStartNewChat = async (otherUser: User) => {
    if (!currentUser) return;

    setIsNewChatDialogOpen(false);
    
    // Check if a chat session already exists
    const existingSession = chatSessions.find(s => s.participants.includes(otherUser.id));
    if (existingSession) {
        setSelectedSession(existingSession);
        return;
    }

    // Create a new session object to display optimistically
    const chatId = [currentUser.id, otherUser.id].sort().join('_');
    const newSession: ChatSession = {
        id: chatId,
        participants: [currentUser.id, otherUser.id],
        participantDetails: {
            [currentUser.id]: { name: currentUser.name || currentUser.companyName || currentUser.businessName, avatarUrl: currentUser.avatarUrl || '', role: currentUser.role },
            [otherUser.id]: { name: otherUser.name || otherUser.companyName || otherUser.businessName, avatarUrl: otherUser.avatarUrl || '', role: otherUser.role }
        },
        unreadCounts: { [currentUser.id]: 0, [otherUser.id]: 0 },
        createdAt: new Date(),
    };
    setSelectedSession(newSession);
    setMessages([]); // Clear messages for the new chat
  }

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newMessage.trim() === '' || !currentUser || !selectedSession) return;
    
    setIsSending(true);
    const otherParticipantId = selectedSession.participants.find(p => p !== currentUser.id);
    if (!otherParticipantId) return;
    
    const chatDocRef = doc(firestore, 'chatSessions', selectedSession.id);
    const messagesRef = collection(chatDocRef, 'messages');

    try {
        const batch = writeBatch(firestore);

        // Check if the chat session document exists. If not, create it.
        const chatDocSnap = await getDoc(chatDocRef);
        if (!chatDocSnap.exists()) {
             batch.set(chatDocRef, {
                participants: selectedSession.participants,
                participantDetails: selectedSession.participantDetails, // This might not be fully populated
                unreadCounts: { [currentUser.id]: 0, [otherParticipantId]: 0 },
                createdAt: serverTimestamp()
            });
        }
        
        const messagePayload = {
            senderId: currentUser.id,
            content: newMessage,
            timestamp: serverTimestamp(),
            isRead: false, // Messages start as unread
        };

        const messageDocRef = doc(messagesRef);
        batch.set(messageDocRef, messagePayload);

        const currentUnread = chatDocSnap.exists() ? chatDocSnap.data().unreadCounts[otherParticipantId] || 0 : 0;
        
        const updateData: any = {
            lastMessage: { content: newMessage, timestamp: serverTimestamp(), senderId: currentUser.id },
            [`unreadCounts.${otherParticipantId}`]: currentUnread + 1
        };

        if(chatDocSnap.exists()) {
            batch.update(chatDocRef, updateData);
        } else {
            batch.set(chatDocRef, updateData, { merge: true });
        }
        
        await batch.commit();
        setNewMessage('');
    } catch(error: any) {
        if (error.code === 'permission-denied') {
            const permissionError = new FirestorePermissionError({
                path: chatDocRef.path, operation: 'write', requestResourceData: { message: newMessage }
            });
            errorEmitter.emit('permission-error', permissionError);
        }
        console.error("Error sending message:", error);
    } finally {
        setIsSending(false);
    }
  };
  
  const otherUsers = useMemo(() => allUsers.filter(u => u.id !== currentUser?.id), [allUsers, currentUser]);

  const welcomeScreen = (
    <div className="flex flex-col items-center justify-center h-full text-center p-8">
      <div className="flex items-center gap-4 mb-4">
        <UserIcon className="h-10 w-10 text-primary" />
        <Building className="h-10 w-10 text-primary" />
      </div>
      <h2 className="text-2xl font-semibold">Your Private Chats</h2>
      <p className="text-muted-foreground mt-2">
        Select a conversation from the list or start a new one to begin messaging.
      </p>
      <div className="mt-8 w-full max-w-sm space-y-4">
        <h3 className="font-semibold text-muted-foreground">Example uses</h3>
        <Card className="p-4 text-left hover:bg-muted/50 cursor-pointer" onClick={() => setIsNewChatDialogOpen(true)}>
          <p className="font-semibold">Negotiate contract terms</p>
          <p className="text-sm text-muted-foreground">Discuss rates and timelines with a company.</p>
        </Card>
        <Card className="p-4 text-left hover:bg-muted/50 cursor-pointer" onClick={() => setIsNewChatDialogOpen(true)}>
          <p className="font-semibold">Coordinate logistics</p>
          <p className="text-sm text-muted-foreground">Arrange pickup or delivery of produce.</p>
        </Card>
      </div>
    </div>
  );

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 h-full border rounded-lg">
      {/* Sidebar with existing chats and new chat button */}
      <div className="col-span-1 border-r flex flex-col">
        <div className="p-4 border-b flex justify-between items-center">
          <h2 className="text-xl font-bold">{T.chat.myChats}</h2>
          <Dialog open={isNewChatDialogOpen} onOpenChange={setIsNewChatDialogOpen}>
            <DialogTrigger asChild>
                <Button variant="ghost" size="icon">
                    <MessageSquarePlus />
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Start a New Chat</DialogTitle>
                    <DialogDescription>Select a user to start a conversation.</DialogDescription>
                </DialogHeader>
                <ScrollArea className="max-h-[60vh]">
                <div className="pr-4">
                 {isLoading ? <Loader2 className="mx-auto animate-spin" /> :
                    otherUsers.map(user => (
                        <div key={user.id} className="flex items-center gap-4 p-2 rounded-lg hover:bg-muted cursor-pointer" onClick={() => handleStartNewChat(user)}>
                             <Avatar>
                                <AvatarImage src={user.avatarUrl} />
                                <AvatarFallback>{(user.name || user.companyName || user.businessName || 'U').charAt(0)}</AvatarFallback>
                            </Avatar>
                            <div className="flex-1">
                                <p className="font-semibold">{user.name || user.companyName || user.businessName}</p>
                                <p className="text-xs text-muted-foreground capitalize">{user.role}</p>
                            </div>
                        </div>
                    ))
                 }
                 </div>
                </ScrollArea>
            </DialogContent>
          </Dialog>
        </div>
        <ScrollArea className="flex-1">
          {isLoading ? (
             <div className="flex justify-center items-center h-full p-8"> <Loader2 className="h-6 w-6 animate-spin" /> </div>
          ) : chatSessions.length > 0 ? (
            chatSessions.map((session) => {
                const otherParticipant = getOtherParticipant(session);
                const unreadCount = session.unreadCounts?.[currentUser?.id || ''] || 0;
                
                return (
                 <div key={session.id} className={`p-4 border-b cursor-pointer flex items-center gap-4 ${selectedSession?.id === session.id ? 'bg-muted' : 'hover:bg-muted/50'}`} onClick={() => handleSelectChat(session)}>
                    <Avatar>
                        <AvatarImage src={otherParticipant?.avatarUrl} />
                        <AvatarFallback>{(otherParticipant?.name || 'U').charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 overflow-hidden">
                        <p className="font-semibold truncate">{otherParticipant?.name || "..."}</p>
                        <p className={`text-xs truncate ${unreadCount > 0 ? 'text-primary font-bold' : 'text-muted-foreground'}`}>
                            {session.lastMessage?.content || "No messages yet"}
                        </p>
                    </div>
                    {unreadCount > 0 && (
                        <Badge className="bg-primary text-primary-foreground">{unreadCount}</Badge>
                    )}
                    </div>
                )
            })
          ) : (
             <div className="text-center p-8 text-muted-foreground">
                <p>No active chats. Start a new conversation.</p>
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
                <div className="p-4 space-y-2">
                    {isChatLoading ? (
                        <div className="flex justify-center items-center h-full p-8"><Loader2 className="h-6 w-6 animate-spin" /></div>
                    ) : messages.length > 0 ? (
                        messages.map((msg) => (
                        <div key={msg.id} className={`flex flex-col ${msg.senderId === currentUser.id ? 'items-end' : 'items-start'}`}>
                            <div className={cn(
                                'rounded-lg px-3 py-2 max-w-[80%] break-words',
                                msg.senderId === currentUser.id ? 'bg-primary text-primary-foreground' : 'bg-muted'
                            )}>
                                {msg.content}
                            </div>
                            <div className="flex items-center gap-1 px-1">
                                <p className="text-xs text-muted-foreground">{msg.timestamp?.toDate ? format(msg.timestamp.toDate(), 'p') : ''}</p>
                                {msg.senderId === currentUser.id && (
                                    msg.isRead 
                                    ? <CheckCheck className="h-4 w-4 text-blue-500" />
                                    : <Check className="h-4 w-4 text-muted-foreground" />
                                )}
                            </div>
                        </div>
                        ))
                    ) : (
                         <div className="text-center p-8 text-muted-foreground">
                            <p>No messages yet. Send the first message!</p>
                        </div>
                    )}
                    <div ref={messageEndRef} />
                </div>
            </ScrollArea>
            <div className="p-4 border-t mt-auto bg-background">
              <form onSubmit={handleSendMessage} className="flex items-center gap-2">
                <Input placeholder={T.chat.placeholder} value={newMessage} onChange={(e) => setNewMessage(e.target.value)} disabled={isSending}/>
                <Button type="submit" size="icon" disabled={isSending || !newMessage.trim()}>
                  {isSending ? <Loader2 className="animate-spin" /> : <Send />}
                </Button>
              </form>
            </div>
          </>
        ) : (
          welcomeScreen
        )}
      </div>
    </div>
  );
}
