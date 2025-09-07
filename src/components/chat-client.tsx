
'use client';

import { useState, useEffect } from 'react';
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

const mockMessages = {
  'user-1': [
    { senderId: 'user-1', content: 'Hi, I am interested in your tomatoes.', timestamp: new Date(Date.now() - 7200000) },
    { senderId: 'user-2', content: 'Hello! I have 50kg available.', timestamp: new Date(Date.now() - 7100000) },
  ],
  'user-3': [
     { senderId: 'user-2', content: 'Is the sprayer still available?', timestamp: new Date(Date.now() - 86400000 * 2) },
  ]
};

type Message = {
    senderId: string;
    content: string;
    timestamp: Date;
}

export function ChatClient() {
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const { user: currentUser } = useAuth();
  const { getUiText } = useLanguage();
  const T = getUiText();

  useEffect(() => {
    const fetchUsers = async () => {
        setIsLoading(true);
        const res = await getUsersAction();
        if (res.success && res.data) {
            const otherUsers = res.data.filter(u => u.id !== currentUser?.id);
            setUsers(otherUsers);
            if (otherUsers.length > 0) {
                handleSelectChat(otherUsers[0]);
            }
        }
        setIsLoading(false);
    }
    if (currentUser) {
        fetchUsers();
    }
  }, [currentUser]);

  const handleSelectChat = (user: User) => {
    setSelectedUser(user);
    // Use mock messages for now, or fetch real messages if implemented
    setMessages(mockMessages[user.id] || []);
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (newMessage.trim() === '' || !currentUser) return;

    const message: Message = {
        senderId: currentUser.id,
        content: newMessage,
        timestamp: new Date()
    };

    setMessages([...messages, message]);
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
