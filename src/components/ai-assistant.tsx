
'use client';

import { useState, type ChangeEvent, type FormEvent, useEffect, useRef, useCallback, useMemo } from 'react';
import { UploadCloud, Mic, Loader2, Waves, Send, Leaf, MessageSquare, Plus, Trash2, PanelLeft, PanelLeftClose, AlertTriangle, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { diagnoseAction, createNewChatAction, deleteChatAction, getChatSessionsAction } from '@/app/actions';
import { RemedyDisplay } from '@/components/remedy-display';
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
import type { DiagnoseOutput } from '@/lib/types';
import { Badge } from './ui/badge';

const CROP_OPTIONS = ['Tomato', 'Potato', 'Pepper', 'Coconut', 'Other'];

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
  
  const [followUp, setFollowUp] = useState<any>(null);
  const [selectedCrop, setSelectedCrop] = useState<string | null>(null);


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
        setFollowUp(null); // Reset any follow-ups
        setSelectedCrop(null);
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
  }, [user, fetchSessions]);

  // Real-time listener for messages
  useEffect(() => {
    if (!activeSessionId) {
        setMessages([]);
        return;
    };
    
    setFollowUp(null); // Reset follow-up when changing chats
    setSelectedCrop(null);

    setIsMessagesLoading(true);
    const messagesCollectionRef = collection(firestore, 'chatSessions', activeSessionId, 'messages');
    const q = query(messagesCollectionRef, orderBy('createdAt', 'asc'));

    const unsubscribe = onSnapshot(q, 
        (snapshot) => {
            const newMessages = snapshot.docs.map(doc => ({
                ...doc.data(),
                id: doc.id,
                createdAt: doc.data().createdAt?.toDate()
            } as ChatMessage));
            setMessages(newMessages);
            setIsMessagesLoading(false);
        },
        async (error) => {
            console.error("Snapshot listener error:", error);
             if (error.code === 'permission-denied') {
                const permissionError = new FirestorePermissionError({
                    path: messagesCollectionRef.path,
                    operation: 'list',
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

  const handleDiagnose = async (params: { crop?: string; text?: string; imageUri?: string }) => {
    if (!activeSessionId || !user) return;
    
    setFollowUp(null);
    setIsLoading(true);
    if (params.text) setTextQuery('');
    
    try {
      const response = await diagnoseAction({ 
          userId: user.id,
          crop: params.crop,
          symptoms_text: params.text,
          image_uri: params.imageUri,
          language_pref: language as 'en' | 'kn',
          sessionId: activeSessionId,
        });
      
      if (response.success && response.data) {
        if ('followup_question' in response.data && response.data.followup_question) {
            setFollowUp(response.data.followup_question);
        }
      } else {
        toast({ variant: 'destructive', title: T.error, description: response.error });
      }
      
    } catch (e: any) {
      console.error(e);
      toast({ variant: 'destructive', title: T.unexpectedError, description: e.message });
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
  }, [language, T, toast]);
  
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

  const handleTextFormSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!textQuery.trim()) return;
    handleDiagnose({ crop: selectedCrop || undefined, text: textQuery });
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
        const img = document.createElement('img');
        img.onload = () => {
            const canvas = document.createElement('canvas');
            const MAX_WIDTH = 800;
            const MAX_HEIGHT = 800;
            let width = img.width;
            let height = img.height;

            if (width > height) {
                if (width > MAX_WIDTH) {
                    height *= MAX_WIDTH / width;
                    width = MAX_WIDTH;
                }
            } else {
                if (height > MAX_HEIGHT) {
                    width *= MAX_HEIGHT / height;
                    height = MAX_HEIGHT;
                }
            }
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx?.drawImage(img, 0, 0, width, height);

            const dataUri = canvas.toDataURL('image/jpeg', 0.8); // Compress to JPEG
            handleDiagnose({ crop: selectedCrop || undefined, imageUri: dataUri });
        };
        img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);

     if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };
  
  const handleCropSelect = (crop: string) => {
      setSelectedCrop(crop);
      // Immediately ask for symptoms
      handleDiagnose({ crop });
  }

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
  
  const renderFollowUp = () => {
    if (!followUp) return null;
    
    if (followUp.type === 'crop_select') {
        return (
            <div className="p-4 bg-muted/50 rounded-lg">
                <p className="text-sm font-medium mb-3">{followUp.text}</p>
                <div className="flex flex-wrap gap-2">
                    {CROP_OPTIONS.map(crop => (
                        <Button 
                            key={crop} 
                            variant={selectedCrop === crop ? 'default' : 'outline'}
                            onClick={() => handleCropSelect(crop)}
                        >
                            {selectedCrop === crop && <Check className="mr-2 h-4 w-4" />}
                            {crop}
                        </Button>
                    ))}
                </div>
            </div>
        )
    }

    return null; // For other follow-up types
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
                     <div className="flex items-center gap-2">
                        <Leaf className="text-primary"/>
                        <h2 className="text-lg font-semibold">{T.title}</h2>
                        {selectedCrop && <Badge variant="secondary">{selectedCrop}</Badge>}
                    </div>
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
                                    <div key={msg.id || index} className={`flex ${msg.senderId === user?.id ? 'justify-end' : 'justify-start'}`}>
                                        {msg.type === 'remedy' && typeof msg.content === 'object' ? (
                                            <div className="w-full">
                                                <RemedyDisplay {...(msg.content as DiagnoseOutput)} />
                                            </div>
                                        ) : msg.type === 'image' && typeof msg.content === 'string' ? (
                                            <div className={`rounded-lg p-2 max-w-[90%] bg-primary text-primary-foreground`}>
                                                 <Image src={msg.content} alt="User upload" width={200} height={200} className="rounded-md" />
                                            </div>
                                        ) : (
                                            <div className={`rounded-lg px-4 py-2 max-w-[90%] break-words ${msg.senderId === user?.id ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                                               {typeof msg.content === 'string' && msg.content}
                                            </div>
                                        )}
                                    </div>
                                ))
                            )}
                             {renderFollowUp()}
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

    