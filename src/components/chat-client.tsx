
'use client';

import { useState } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Input } from './ui/input';
import { Button } from './ui/button';
import { Send } from 'lucide-react';
import { Card } from './ui/card';
import { ScrollArea } from './ui/scroll-area';
import { useLanguage } from '@/context/language-context';

const mockChats = [
  {
    channelId: 'chat-1',
    participants: [
      { uid: 'user-1', name: 'Ramesh', avatar: 'https://github.com/ramesh.png' },
      { uid: 'user-2', name: 'You', avatar: 'https://github.com/you.png' },
    ],
    lastMessage: 'Sure, I can give you a good price.',
    lastMessageTimestamp: new Date(Date.now() - 3600000), // 1 hour ago
  },
  {
    channelId: 'chat-2',
    participants: [
      { uid: 'user-3', name: 'Sita', avatar: 'https://github.com/sita.png' },
      { uid: 'user-2', name: 'You', avatar: 'https://github.com/you.png' },
    ],
    lastMessage: 'Is the sprayer still available?',
    lastMessageTimestamp: new Date(Date.now() - 86400000 * 2), // 2 days ago
  },
];

const mockMessages = {
  'chat-1': [
    { senderId: 'user-1', content: 'Hi, I am interested in your tomatoes.', timestamp: new Date(Date.now() - 7200000) },
    { senderId: 'user-2', content: 'Hello! I have 50kg available.', timestamp: new Date(Date.now() - 7100000) },
    { senderId: 'user-1', content: 'Great, what is the best price you can offer?', timestamp: new Date(Date.now() - 7000000) },
    { senderId: 'user-2', content: 'I can do ₹28/kg if you take the whole lot.', timestamp: new Date(Date.now() - 6900000) },
    { senderId: 'user-1', content: 'Sure, I can give you a good price.', timestamp: new Date(Date.now() - 3600000) },
  ],
  'chat-2': [
     { senderId: 'user-2', content: 'Is the sprayer still available?', timestamp: new Date(Date.now() - 86400000 * 2) },
  ]
};

type Message = {
    senderId: string;
    content: string;
    timestamp: Date;
}

export function ChatClient() {
  const [selectedChat, setSelectedChat] = useState(mockChats[0]);
  const [messages, setMessages] = useState<Message[]>(mockMessages[selectedChat.channelId]);
  const [newMessage, setNewMessage] = useState('');
  const currentUserId = 'user-2';
  const { getUiText } = useLanguage();
  const T = getUiText();

  const handleSelectChat = (chat) => {
    setSelectedChat(chat);
    setMessages(mockMessages[chat.channelId]);
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (newMessage.trim() === '') return;

    const message: Message = {
        senderId: currentUserId,
        content: newMessage,
        timestamp: new Date()
    };

    setMessages([...messages, message]);
    setNewMessage('');
  };

  const otherParticipant = selectedChat.participants.find(p => p.uid !== currentUserId);

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 h-full border rounded-lg">
      {/* Chat List */}
      <div className="col-span-1 border-r flex flex-col">
        <div className="p-4 border-b">
          <h2 className="text-xl font-bold">{T.chat.myChats}</h2>
        </div>
        <ScrollArea className="flex-1">
          {mockChats.map((chat) => (
            <div
              key={chat.channelId}
              className={`p-4 border-b cursor-pointer flex items-center gap-4 ${selectedChat.channelId === chat.channelId ? 'bg-muted' : 'hover:bg-muted/50'}`}
              onClick={() => handleSelectChat(chat)}
            >
              <Avatar>
                <AvatarImage src={chat.participants.find(p => p.uid !== currentUserId)?.avatar} />
                <AvatarFallback>{chat.participants.find(p => p.uid !== currentUserId)?.name.charAt(0)}</AvatarFallback>
              </Avatar>
              <div className="flex-1 overflow-hidden">
                <p className="font-semibold truncate">{chat.participants.find(p => p.uid !== currentUserId)?.name}</p>
                <p className="text-sm text-muted-foreground truncate">{chat.lastMessage}</p>
              </div>
            </div>
          ))}
        </ScrollArea>
      </div>

      {/* Message View */}
      <div className="col-span-2 flex flex-col h-full">
        {selectedChat && otherParticipant ? (
          <>
            <div className="p-4 border-b flex items-center gap-4">
              <Avatar>
                <AvatarImage src={otherParticipant.avatar} />
                <AvatarFallback>{otherParticipant.name.charAt(0)}</AvatarFallback>
              </Avatar>
              <h3 className="text-lg font-semibold">{otherParticipant.name}</h3>
            </div>
            <ScrollArea className="flex-1 bg-gray-50/20">
                <div className="p-4 space-y-4">
                    {messages.map((msg, index) => (
                    <div
                        key={index}
                        className={`flex ${msg.senderId === currentUserId ? 'justify-end' : 'justify-start'}`}
                    >
                        <div
                        className={`rounded-lg px-4 py-2 max-w-[80%] break-words ${
                            msg.senderId === currentUserId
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
            <p>{T.chat.select}</p>
          </div>
        )}
      </div>
    </div>
  );
}
