

'use client';

import { useState, useEffect, useCallback } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Input } from './ui/input';
import { Button } from './ui/button';
import { Send, Loader2, User as UserIcon, Building } from 'lucide-react';
import { Card } from './ui/card';
import { ScrollArea } from './ui/scroll-area';
import { useLanguage } from '@/context/language-context';
import { getUsersAction } from '@/app/actions';
import { useAuth } from '@/context/auth-context';
import type { User } from '@/lib/users-db';
import { Badge } from './ui/badge';
import { firestore } from '@/lib/firebase';
import { collection, addDoc, query, where, onSnapshot, orderBy, serverTimestamp, doc, getDoc } from 'firebase/firestore';


type Message = {
    chatId: string;
    senderId: string;
    receiverId: string;
    content: string;
    timestamp: any;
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


  useEffect(() => {
    const fetchUsers = async () => {
        setIsLoading(true);
        const res = await getUsersAction();
        if (res.success && res.data) {
            const otherUsers = res.data.filter(u => u.id !== currentUser?.id);
            setUsers(otherUsers);
        }
        setIsLoading(false);
    }
    if (currentUser) {
        fetchUsers();
    }
  }, [currentUser]);

  useEffect(() => {
    if (!currentChatId) return;
    
    setIsChatLoading(true);
    const messagesRef = collection(firestore, 'chats', currentChatId, 'messages');
    const q = query(messagesRef, orderBy('timestamp'));

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
        const msgs = querySnapshot.docs.map(doc => doc.data() as Message);
        setMessages(msgs);
        setIsChatLoading(false);
    });

    return () => unsubscribe();
  }, [currentChatId]);

  const handleSelectChat = (user: User) => {
    if (!currentUser) return;
    setSelectedUser(user);
    // Create a consistent chat ID
    const chatId = [currentUser.id, user.id].sort().join('_');
    setCurrentChatId(chatId);
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (newMessage.trim() === '' || !currentUser || !selectedUser || !currentChatId) return;

    const messagesRef = collection(firestore, 'chats', currentChatId, 'messages');

    await addDoc(messagesRef, {
        chatId: currentChatId,
        senderId: currentUser.id,
        receiverId: selectedUser.id,
        content: newMessage,
        timestamp: serverTimestamp()
    });

    setNewMessage('');
  };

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
            users.map((user) => (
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
            </div>
          )))}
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
                    <div className="p-4 space-y-4">
                        {messages.map((msg, index) => (
                        <div
                            key={index}
                            className={`flex ${msg.senderId === currentUser.id ? 'justify-end' : 'justify-start'}`}
                        >
                            <div
                            className={`rounded-lg px-4 py-2 max-w-[80%] break-words ${
                                msg.senderId === currentUser.id
                                ? 'bg-primary text-primary-foreground'
                                : 'bg-muted'
                            }`}
                            >
                            {msg.content}
                            </div>
                        </div>
                        ))}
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

