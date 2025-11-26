

'use client';

import { useState, type ChangeEvent, type FormEvent, useEffect, useRef, useCallback, useMemo } from 'react';
import { UploadCloud, Mic, Loader2, Waves, Send, Leaf, MessageSquare, Plus, Trash2, PanelLeft, PanelLeftClose } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { getTextQueryAction, diagnoseImageAction, getChatSessionsAction, createNewChatAction, deleteChatAction } from '@/app/actions';
import { RemedyDisplay, type RemedyDisplayProps } from '@/components/remedy-display';
import { Textarea } from './ui/textarea';
import { ScrollArea } from './ui/scroll-area';
import { useLanguage } from '@/context/language-context';
import Image from 'next/image';
import { useAuth } from '@/context/auth-context';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { cn } from '@/lib/utils';
import type { ChatMessage, ChatSession } from '@/lib/chat-db';
import { onSnapshot, query, collection, orderBy } from 'firebase/firestore';
import { firestore } from '@/lib/firebase';
import { errorEmitter } from '@/lib/error-emitter';
import { FirestorePermissionError } from '@/lib/errors';
import { Card } from './ui/card';

export function AIAssistant() {
  const [isLoading, setIsLoading] = useState(false);
  const [isHistoryLoading, setIsHistoryLoading] = useState(true);
  const [isMessagesLoading, setIsMessagesLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [textQuery, setTextQuery] = useState('');
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sessionToDelete, setSessionToDelete] = useState<ChatSession | null>(null);
  const [isHistoryOpen, setIsHistoryOpen] = useState(true);

  const { toast } = useToast();
  const { language, getUiText } = useLanguage();
  const { user } = useAuth();
  
  const recognitionRef = useRef<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  
  const T = useMemo(() => getUiText().ai, [getUiText]);
  
  const fetchSessions = useCallback(async () => {
    if (!user) return;
    setIsHistoryLoading(true);
    const res = await getChatSessionsAction(user.id);
    if (res.success && res.data) {
        const sortedSessions = res.data.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        setSessions(sortedSessions);
        if (activeSessionId === null && sortedSessions.length > 0) {
            setActiveSessionId(sortedSessions[0].id);
        } else if (sortedSessions.length === 0) {
            setActiveSessionId(null);
        }
    } else {
        toast({ variant: 'destructive', title: T.error, description: res.error || T.errorLoadHistory});
    }
    setIsHistoryLoading(false);
  }, [user, toast, activeSessionId, T]);

  const createNewSession = useCallback(async () => {
    if (!user) return;
    setIsHistoryLoading(true); 
    const res = await createNewChatAction(user.id, T.untitledChat, T.welcome);
    if (res.success && res.data) {
        // Prepend the new session and set it as active
        setSessions(prev => [res.data as ChatSession, ...prev]);
        setActiveSessionId(res.data.id);
    } else {
         toast({ variant: 'destructive', title: T.error, description: T.errorCreateChat });
    }
    setIsHistoryLoading(false);
  }, [user, T, toast]);

  // Load sessions on user change, or clear them if user logs out
  useEffect(() => {
    if (user) {
        fetchSessions();
    } else {
        setSessions([]);
        setMessages([]);
        setActiveSessionId(null);
    }
  }, [user]);

  // Real-time listener for messages
  useEffect(() => {
    if (!activeSessionId) {
        setMessages([]);
        return;
    };

    setIsMessagesLoading(true);
    const messagesCollectionRef = collection(firestore, 'chatSessions', activeSessionId, 'messages');
    const q = query(messagesCollectionRef, orderBy('createdAt', 'asc'));

    const unsubscribe = onSnapshot(q, 
        (snapshot) => {
            const newMessages = snapshot.docs.map(doc => ({
                ...doc.data(),
                createdAt: doc.data().createdAt?.toDate()
            } as ChatMessage));
            setMessages(newMessages);
            setIsMessagesLoading(false);
        },
        async (error) => {
            console.error("Snapshot listener error:", error); // Keep original console log for general debugging
             if (error.code === 'permission-denied') {
                const permissionError = new FirestorePermissionError({
                    path: messagesCollectionRef.path,
                    operation: 'list', // Listening to a collection is a 'list' operation
                });
                errorEmitter.emit('permission-error', permissionError);
            } else {
                 toast({ variant: 'destructive', title: T.error, description: T.errorLoadMessages });
            }
            setIsMessagesLoading(false);
        }
    );

    return () => unsubscribe();
  }, [activeSessionId, toast, T]);


  useEffect(() => {
    if (viewportRef.current) {
        viewportRef.current.scrollTop = viewportRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const handleTextQuerySubmit = async (query: string) => {
    if (!query.trim() || !activeSessionId || !user) return;
    
    setIsLoading(true);
    setTextQuery('');
    
    try {
      const diagnosisResponse = await getTextQueryAction({ 
          query, 
          userLocation: 'Bengaluru, India', 
          sessionId: activeSessionId, 
          userId: user.id,
          languageCode: language,
        });
      
      if (!diagnosisResponse.success) {
        toast({ variant: 'destructive', title: T.error, description: diagnosisResponse.error });
      }
      
      await fetchSessions(); // Refetch to get updated session title and order

    } catch (e) {
      console.error(e);
      toast({ variant: 'destructive', title: T.unexpectedError });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (typeof window !== 'undefined' && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!recognitionRef.current) {
        const recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.lang = language === 'kn' ? 'kn-IN' : 'en-US';

        recognition.onresult = (event: any) => {
          const transcript = event.results[0][0].transcript;
          setTextQuery(transcript);
          setTimeout(() => handleTextQuerySubmit(transcript), 0);
        };

        recognition.onerror = (event: any) => {
          console.error('Speech recognition error', event.error);
          toast({ variant: "destructive", title: T.voiceError, description: T.voiceErrorDesc(event.error) });
          setIsListening(false);
        };

        recognition.onend = () => {
          setIsListening(false);
        };
        
        recognitionRef.current = recognition;
      }
    }
  }, [language, T, handleTextQuerySubmit, toast]);
  
  const handleVoiceQuery = useCallback(() => {
    if (recognitionRef.current) {
        if (isListening) {
            recognitionRef.current.stop();
        } else {
            setIsListening(true);
            recognitionRef.current.start();
        }
    } else {
      toast({
        variant: 'destructive',
        title: T.voiceNotSupported,
        description: T.voiceNotSupportedDesc,
      });
    }
  }, [isListening, toast, T]);

  const handleTextFormSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!textQuery.trim()) return;
    await handleTextQuerySubmit(textQuery);
  };

  const handleDiagnose = async (photoDataUri: string) => {
    if (!activeSessionId || !user) return;

    setIsLoading(true);

    try {
      const imageDiagnosisResponse = await diagnoseImageAction({
          photoDataUri, 
          sessionId: activeSessionId, 
          userId: user.id,
          languageCode: language,
        });
      
      if (!imageDiagnosisResponse.success) {
        toast({ variant: 'destructive', title: T.error, description: imageDiagnosisResponse.error });
      }
      
      await fetchSessions(); // Refetch to get updated session title and order

    } catch (e) {
        console.error(e);
        toast({ variant: 'destructive', title: T.unexpectedError });
    } finally {
        setIsLoading(false);
    }
  };

  const handleFileChange = useCallback(async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const dataUri = reader.result as string;
        await handleDiagnose(dataUri);
      };
      reader.readAsDataURL(file);
    }
     if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, [handleDiagnose]);

  const handleDeleteSession = async () => {
    if (!sessionToDelete) return;
    
    const res = await deleteChatAction(sessionToDelete.id);

    if (res.success) {
        setSessions(prev => {
            const newSessions = prev.filter(s => s.id !== sessionToDelete.id);
            if (activeSessionId === sessionToDelete.id) {
                if (newSessions.length > 0) {
                    setActiveSessionId(newSessions[0].id);
                } else {
                    setActiveSessionId(null);
                }
            }
            return newSessions;
        });
        toast({ title: T.chatDeleted });
    } else {
        toast({ variant: 'destructive', title: "Error", description: T.errorDeleteChat });
    }

    setSessionToDelete(null);
  }

  const welcomeScreen = (
    <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
      <Card className="p-8">
        <h2 className="text-xl font-semibold mb-2">Welcome to the AI Assistant</h2>
        <p className="text-muted-foreground mb-6">
            Start a new conversation to get help with crop diagnosis and more.
        </p>
        <Button onClick={createNewSession}>
            <Plus className="mr-2 h-4 w-4" />
            New Chat
        </Button>
      </Card>
    </div>
  );


  return (
    <div className="flex h-full bg-card text-card-foreground">
        {/* Session History Sidebar */}
        <div
          className={cn(
            'flex flex-col bg-muted/50 border-r transition-all duration-300 ease-in-out',
            isHistoryOpen ? 'w-1/3' : 'w-0 overflow-hidden'
          )}
        >
             <header className="p-2 border-b">
                <Button variant="outline" className="w-full" onClick={createNewSession}>
                    <Plus className="h-4 w-4 mr-2" />
                    {T.newChat}
                </Button>
            </header>
            <ScrollArea className="flex-1">
                <nav className="p-2 space-y-1">
                    {isHistoryLoading ? (
                         <div className="p-4 text-center text-sm text-muted-foreground space-y-2">
                            <Loader2 className="h-4 w-4 animate-spin mx-auto" />
                            <span>{T.loadingHistory}</span>
                        </div>
                    ) : sessions.length > 0 ? (
                        sessions.map(session => (
                            <div key={session.id} className="relative group">
                                <Button
                                    variant={activeSessionId === session.id ? 'secondary' : 'ghost'}
                                    className="w-full justify-start h-auto pr-8"
                                    onClick={() => setActiveSessionId(session.id)}
                                >
                                <MessageSquare className="h-4 w-4 mr-2 flex-shrink-0"/>
                                <span className="truncate">{session.title}</span>
                                </Button>
                                <div className="absolute right-1 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-7 w-7 text-muted-foreground hover:text-destructive"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setSessionToDelete(session);
                                        }}
                                    >
                                        <Trash2 className="h-4 w-4"/>
                                    </Button>
                                </div>
                            </div>
                        ))
                    ) : (
                         <div className="p-4 text-center text-sm text-muted-foreground">
                            {T.noHistory}
                        </div>
                    )}
                </nav>
            </ScrollArea>
        </div>

        {/* Main Chat Area */}
        <div className={cn(
            "flex flex-col transition-all duration-300 ease-in-out",
            isHistoryOpen ? 'w-2/3' : 'w-full'
        )}>
            <header className="p-2 border-b flex items-center justify-between sticky top-0 bg-card z-10">
                 <div className="flex items-center gap-2">
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setIsHistoryOpen(!isHistoryOpen)}
                        title={T.toggleHistory}
                    >
                        {isHistoryOpen ? <PanelLeftClose /> : <PanelLeft />}
                    </Button>
                    <h2 className="text-lg font-semibold flex items-center gap-2">
                        <Leaf className="text-primary"/>
                        {T.title}
                    </h2>
                </div>
            </header>

            {activeSessionId ? (
                <>
                <div className="flex-1 overflow-hidden">
                    <ScrollArea className="h-full" viewportRef={viewportRef}>
                        <div className="p-4 space-y-4">
                            {isMessagesLoading ? (
                                <div className="flex justify-center items-center h-full p-8">
                                    <div className="flex items-center gap-2 text-muted-foreground">
                                        <Loader2 className="h-5 w-5 animate-spin" />
                                        <span>{T.loadingChat}</span>
                                    </div>
                                </div>
                            ) : (
                                messages.map((msg, index) => (
                                    <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                        {msg.type === 'remedy' ? (
                                            <div className="w-full">
                                                <RemedyDisplay {...(msg.content as RemedyDisplayProps)} />
                                            </div>
                                        ) : (
                                            <div className={`rounded-lg px-4 py-2 max-w-[90%] break-words ${msg.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                                                {msg.type === 'image' && typeof msg.content === 'string' && (
                                                    <div className="mb-2">
                                                        <Image src={msg.content} alt="User upload" width={200} height={200} className="rounded-md" />
                                                    </div>
                                                )}
                                                {msg.type === 'text' && typeof msg.content === 'string' && msg.content}
                                            </div>
                                        )}
                                    </div>
                                ))
                            )}
                            {isLoading && (
                                <div className="flex justify-start">
                                    <div className="rounded-lg px-4 py-2 bg-muted flex items-center gap-2">
                                        <Loader2 className="h-4 w-4 animate-spin"/>
                                        <span>{T.thinking}</span>
                                    </div>
                                </div>
                            )}
                        </div>
                    </ScrollArea>
                </div>
                
                <div className="p-4 border-t bg-card mt-auto">
                    <form onSubmit={handleTextFormSubmit} className="relative">
                        <Textarea
                            placeholder={T.textareaPlaceholder}
                            value={textQuery}
                            onChange={(e) => setTextQuery(e.target.value)}
                            disabled={isLoading || isListening}
                            className="pr-24"
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    handleTextFormSubmit(e);
                                }
                            }}
                        />
                        <div className="absolute top-1/2 -translate-y-1/2 right-2 flex items-center gap-1">
                            <Input
                                id="file-upload-chat"
                                type="file"
                                ref={fileInputRef}
                                className="hidden"
                                onChange={handleFileChange}
                                accept="image/*"
                                disabled={isLoading || isListening}
                            />
                            <Button type="button" variant="ghost" size="icon" onClick={() => fileInputRef.current?.click()} disabled={isLoading || isListening} title={T.uploadTitle}>
                                <UploadCloud />
                            </Button>
                            <Button type="button" variant="ghost" size="icon" onClick={handleVoiceQuery} disabled={isLoading} title={T.voiceTitle}>
                            {isListening ? <Waves className="text-red-500 animate-pulse" /> : <Mic />}
                            </Button>
                            <Button type="submit" size="icon" disabled={isLoading || isListening || !textQuery.trim()} title={T.sendTitle}>
                                <Send />
                            </Button>
                        </div>
                    </form>
                </div>
                </>
            ) : (
                welcomeScreen
            )}
        </div>

         <AlertDialog open={!!sessionToDelete} onOpenChange={() => setSessionToDelete(null)}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>{T.deleteChatTitle}</AlertDialogTitle>

                    <AlertDialogDescription>
                        {T.deleteChatDesc}
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel onClick={() => setSessionToDelete(null)}>{getUiText().cancel}</AlertDialogCancel>
                    <AlertDialogAction onClick={handleDeleteSession}>
                        {getUiText().delete}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    </div>
  );
}
