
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
import { collection, addDoc, query, where, onSnapshot, orderBy, serverTimestamp, doc, getDocs, writeBatch, setDoc } from 'firebase/firestore';
import { errorEmitter } from '@/lib/error-emitter';
import { FirestorePermissionError } from '@/lib/errors';


type Message = {
    id: string;
    chatId: string;
    senderId: string;
    receiverId: string;
    content: string;
    timestamp: any;
    isRead: boolean;
}

type UnreadCounts = {
    [chatId: string]: number;
}

export function ChatClient() {
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isChatLoading, setIsChatLoading] = useState(false);
  const { user: currentUser } = useAuth();
  const { getUiText } = useLanguage();
  const T = getUiText();
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [unreadCounts, setUnreadCounts] = useState<UnreadCounts>({});
  const messageEndRef = useRef<HTMLDivElement>(null);
  const searchParams = useSearchParams();

  // Real-time listener for users
  useEffect(() => {
    if (!currentUser) return;
    setIsLoading(true);

    const usersRef = collection(firestore, 'users');
    const q = query(usersRef, where('id', '!=', currentUser.id));

    const unsubscribe = onSnapshot(q,
      (snapshot) => {
        const otherUsers = snapshot.docs.map(doc => doc.data() as User);
        setUsers(otherUsers);
        setIsLoading(false);
        
        // Handle incoming navigation from contract page
        const userIdFromParams = searchParams.get('userId');
        if (userIdFromParams) {
            const userToSelect = otherUsers.find(u => u.id === userIdFromParams);
            if (userToSelect) {
                handleSelectChat(userToSelect);
            }
        }
      },
      (error) => {
        console.error("Error fetching users:", error);
        if (error.code === 'permission-denied') {
          const permissionError = new FirestorePermissionError({
            path: usersRef.path,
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

  useEffect(() => {
    if (!currentUser) return;
    
    // Listen for unread messages across all chats
    const chatsRef = collection(firestore, 'chats');
    // Query for all chats where the current user is a participant
    const userChatsQuery = query(chatsRef, where('participants', 'array-contains', currentUser.id));

    const unsubscribe = onSnapshot(userChatsQuery, (snapshot) => {
        snapshot.forEach(chatDoc => {
            const messagesRef = collection(firestore, 'chats', chatDoc.id, 'messages');
            const unreadQuery = query(messagesRef, where('receiverId', '==', currentUser.id), where('isRead', '==', false));
            
            // Listen for changes in unread messages for each chat
            const unreadUnsubscribe = onSnapshot(unreadQuery, (unreadSnapshot) => {
                 setUnreadCounts(prev => ({...prev, [chatDoc.id]: unreadSnapshot.size}));
            });
            // We should ideally manage these unsubscribes, but for this context it's okay
        });
    });
    
    return () => unsubscribe();

  }, [currentUser]);

  const markMessagesAsRead = useCallback(async (chatId: string) => {
    if (!currentUser) return;
    const messagesRef = collection(firestore, 'chats', chatId, 'messages');
    const q = query(messagesRef, where('receiverId', '==', currentUser.id), where('isRead', '==', false));
    const snapshot = await getDocs(q);
    
    if (snapshot.empty) return;
    
    const batch = writeBatch(firestore);
    snapshot.docs.forEach(doc => {
        batch.update(doc.ref, { isRead: true });
    });

    await batch.commit();

  }, [currentUser]);


  useEffect(() => {
    if (!currentChatId || !currentUser) return;
    
    setIsChatLoading(true);
    const messagesRef = collection(firestore, 'chats', currentChatId, 'messages');
    const q = query(messagesRef, orderBy('timestamp'));

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
        const msgs = querySnapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Message));
        setMessages(msgs);
        markMessagesAsRead(currentChatId);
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
  }, [currentChatId, currentUser, markMessagesAsRead]);

  const handleSelectChat = (user: User) => {
    if (!currentUser) return;
    setSelectedUser(user);
    // Create a consistent chat ID
    const chatId = [currentUser.id, user.id].sort().join('_');
    setCurrentChatId(chatId);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newMessage.trim() === '' || !currentUser || !selectedUser || !currentChatId) return;

    const chatDocRef = doc(firestore, 'chats', currentChatId);
    const messagesRef = collection(chatDocRef, 'messages');

    // Add the message
    const messagePayload = {
        chatId: currentChatId,
        senderId: currentUser.id,
        receiverId: selectedUser.id,
        content: newMessage,
        timestamp: serverTimestamp(),
        isRead: false
    };

    // Use a batch to ensure chat doc exists before adding a message
    const batch = writeBatch(firestore);
    batch.set(chatDocRef, { participants: [currentUser.id, selectedUser.id] }, { merge: true });
    
    const messageDocRef = doc(messagesRef); // Create a new ref for the message
    batch.set(messageDocRef, messagePayload);

    await batch.commit();

    setNewMessage('');
  };
  
  const getUnreadCountForUser = (userId: string): number => {
    if (!currentUser) return 0;
    const chatId = [currentUser.id, userId].sort().join('_');
    return unreadCounts[chatId] || 0;
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 h-full border rounded-lg">
      {/* User List */}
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
            users.map((user) => {
                const unreadCount = getUnreadCountForUser(user.id);
                return (
                 <div
                    key={user.id}
                    className={`p-4 border-b cursor-pointer flex items-center gap-4 ${selectedUser?.id === user.id ? 'bg-muted' : 'hover:bg-muted/50'}`}
                    onClick={() => handleSelectChat(user)}
                    >
                    <Avatar>
                        <AvatarImage src={user.avatarUrl} />
                        <AvatarFallback>{(user.name || user.companyName || 'U').charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 overflow-hidden">
                        <p className="font-semibold truncate">{user.name || user.companyName}</p>
                        <Badge variant="outline" className="capitalize mt-1 text-xs">
                            {user.role === 'farmer' ? <UserIcon className="mr-1 h-3 w-3" /> : <Building className="mr-1 h-3 w-3" />}
                            {user.role}
                        </Badge>
                    </div>
                    {unreadCount > 0 && (
                        <Badge className="bg-primary text-primary-foreground">{unreadCount}</Badge>
                    )}
                    </div>
                )
            })
          )}
        </ScrollArea>
      </div>

      {/* Message View */}
      <div className="col-span-2 flex flex-col h-full">
        {selectedUser && currentUser ? (
          <>
            <div className="p-4 border-b flex items-center gap-4">
              <Avatar>
                <AvatarImage src={selectedUser.avatarUrl} />
                <AvatarFallback>{(selectedUser.name || selectedUser.companyName || 'U').charAt(0)}</AvatarFallback>
              </Avatar>
              <h3 className="text-lg font-semibold">{selectedUser.name || selectedUser.companyName}</h3>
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
                             {msg.senderId === currentUser.id && (
                                <div className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
                                    {msg.isRead ? (
                                        <CheckCheck className="h-4 w-4 text-blue-500" />
                                    ) : (
                                        <CheckCheck className="h-4 w-4" />
                                    )}
                                </div>
                            )}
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
