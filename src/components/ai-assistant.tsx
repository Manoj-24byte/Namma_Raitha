

'use client';

import { useState, type ChangeEvent, type FormEvent, useEffect, useRef, useCallback } from 'react';
import { UploadCloud, Mic, Loader2, Waves, Send, Leaf, MessageSquare, Plus, Trash2, PanelLeft, PanelLeftClose } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { getRemediesAction, getTextQueryAction, diagnoseImageAction, getChatSessionsAction, getMessagesAction, createNewChatAction, deleteChatAction } from '@/app/actions';
import { RemedyDisplay, type RemedyDisplayProps } from '@/components/remedy-display';
import { Textarea } from './ui/textarea';
import { ScrollArea } from './ui/scroll-area';
import { useLanguage } from '@/context/language-context';
import Image from 'next/image';
import { useAuth } from '@/context/auth-context';
import { v4 as uuidv4 } from 'uuid';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { cn } from '@/lib/utils';
import type { ChatMessage, ChatSession } from '@/lib/chat-db';
import { Skeleton } from './ui/skeleton';

const uiText = {
  en: {
    title: "AI Assistant",
    welcome: "Hello! I'm your AI Agri-Assistant. You can ask me about plant symptoms, or upload a photo for diagnosis.",
    uploadTitle: "Upload Image",
    voiceTitle: "Use Voice",
    sendTitle: "Send Message",
    textareaPlaceholder: "Describe symptoms or upload an image...",
    thinking: "Thinking...",
    voiceError: "Voice Error",
    voiceErrorDesc: (error: string) => `An error occurred: ${error}`,
    voiceNotSupported: "Voice Recognition Not Supported",
    voiceNotSupportedDesc: "Your browser does not support speech recognition.",
    diagnosisError: (error: string | undefined) => `I'm sorry, I encountered an error: ${error}`,
    unexpectedError: "An unexpected error occurred.",
    userImageUpload: "Uploaded an image for diagnosis.",
    imageAnalysisFailed: (error: string | undefined) => `Image analysis failed: ${error}`,
    remedyError: (error: string | undefined) => `I found the disease but could not get remedies: ${error}`,
    newChat: "New Chat",
    chatHistory: "Chat History",
    untitledChat: "Untitled Chat",
    deleteChatTitle: "Are you sure?",
    deleteChatDesc: "This will permanently delete this chat session.",
    cancel: "Cancel",
    delete: "Delete",
    toggleHistory: "Toggle chat history",
    loadingHistory: "Loading chat history...",
    noHistory: "No past conversations.",
    loadingChat: "Loading chat...",
  },
  kn: {
    title: "ಎಐ ಸಹಾಯಕ",
    welcome: "ನಮಸ್ಕಾರ! ನಾನು ನಿಮ್ಮ ಎಐ ಕೃಷಿ-ಸಹಾಯಕ. ನೀವು ಸಸ್ಯದ ರೋಗಲಕ್ಷಣಗಳ ಬಗ್ಗೆ ಕೇಳಬಹುದು, ಅಥವಾ ರೋಗನಿರ್ಣಯಕ್ಕಾಗಿ ಫೋಟೋವನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಬಹುದು.",
    uploadTitle: "ಚಿತ್ರವನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಿ",
    voiceTitle: "ಧ್ವನಿ ಬಳಸಿ",
    sendTitle: "ಸಂದೇಶ ಕಳುಹಿಸಿ",
    textareaPlaceholder: "ರೋಗಲಕ್ಷಣಗಳನ್ನು ವಿವರಿಸಿ ಅಥವಾ ಚಿತ್ರವನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಿ...",
    thinking: "ಆಲೋಚಿಸುತ್ತಿದೆ...",
    voiceError: "ಧ್ವನಿ ದೋಷ",
    voiceErrorDesc: (error: string) => `ದೋಷವೊಂದು ಸಂಭವಿಸಿದೆ: ${error}`,
    voiceNotSupported: "ಧ್ವನಿ ಗುರುತಿಸುವಿಕೆ ಬೆಂಬಲಿತವಾಗಿಲ್ಲ",
    voiceNotSupportedDesc: "ನಿಮ್ಮ ಬ್ರೌಸರ್ ಧ್ವನಿ ಗುರುತಿಸುವಿಕೆಯನ್ನು ಬೆಂಬಲಿಸುವುದಿಲ್ಲ.",
    diagnosisError: (error: string | undefined) => `ಕ್ಷಮಿಸಿ, ದೋಷವೊಂದು ಎದುರಾಗಿದೆ: ${error}`,
    unexpectedError: "ಅನಿರೀಕ್ಷಿತ ದೋಷವೊಂದು ಸಂಭವಿಸಿದೆ.",
    userImageUpload: "ರೋಗನಿರ್ಣಯಕ್ಕಾಗಿ ಚಿತ್ರವನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಲಾಗಿದೆ.",
    imageAnalysisFailed: (error: string | undefined) => `ಚಿತ್ರ ವಿಶ್ಲೇಷಣೆ ವಿಫಲವಾಗಿದೆ: ${error}`,
    remedyError: (error: string | undefined) => `ನಾನು ರೋಗವನ್ನು ಕಂಡುಕೊಂಡಿದ್ದೇನೆ ಆದರೆ ಪರಿಹಾರಗಳನ್ನು ಪಡೆಯಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ: ${error}`,
    newChat: "ಹೊಸ ಚಾಟ್",
    chatHistory: "ಚಾಟ್ ಇತಿಹಾಸ",
    untitledChat: "ಶೀರ್ಷಿಕೆರಹಿತ ಚಾಟ್",
    deleteChatTitle: "ನೀವು ಖಚಿತವಾಗಿರುವಿರಾ?",
    deleteChatDesc: "ಇದು ಈ ಚಾಟ್ ಸೆಶನ್ ಅನ್ನು ಶಾಶ್ವತವಾಗಿ ಅಳಿಸುತ್ತದೆ.",
    cancel: "ರದ್ದುಮಾಡಿ",
    delete: "ಅಳಿಸಿ",
    toggleHistory: "ಚಾಟ್ ಇತಿಹಾಸವನ್ನು ಟಾಗಲ್ ಮಾಡಿ",
    loadingHistory: "ಚಾಟ್ ಇತಿಹಾಸವನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ...",
    noHistory: "ಹಿಂದಿನ ಸಂಭಾಷಣೆಗಳಿಲ್ಲ.",
    loadingChat: "ಚಾಟ್ ಲೋಡ್ ಆಗುತ್ತಿದೆ...",
  },
}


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
  const { language } = useLanguage();
  const { user } = useAuth();
  
  const recognitionRef = useRef<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  
  const currentUiText = uiText[language];
  
  const fetchSessions = useCallback(async () => {
    if (!user) return;
    setIsHistoryLoading(true);
    const res = await getChatSessionsAction(user.id);
    if (res.success && res.data) {
        setSessions(res.data);
        if (res.data.length > 0 && !activeSessionId) {
            setActiveSessionId(res.data[0].id);
        } else if (res.data.length === 0) {
            // If no sessions, create one
            createNewSession();
        }
    } else {
        toast({ variant: 'destructive', title: 'Error', description: 'Could not load chat history.'});
        // If loading fails, create a local fallback
        if (sessions.length === 0) createNewSession(true);
    }
    setIsHistoryLoading(false);
  }, [user, activeSessionId, sessions.length, toast]);

  // Load sessions on user change
  useEffect(() => {
    fetchSessions();
  }, [user, fetchSessions]);

  // Load messages when active session changes
  useEffect(() => {
    const fetchMessages = async () => {
        if (!activeSessionId) return;
        setIsMessagesLoading(true);
        setMessages([]); // Clear previous messages
        const res = await getMessagesAction(activeSessionId);
        if (res.success && res.data) {
            setMessages(res.data);
        } else {
            toast({ variant: 'destructive', title: 'Error', description: 'Could not load messages for this chat.' });
        }
        setIsMessagesLoading(false);
    };
    fetchMessages();
  }, [activeSessionId, toast]);


  useEffect(() => {
    if (viewportRef.current) {
        viewportRef.current.scrollTop = viewportRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const createNewSession = useCallback(async (localOnly = false) => {
    if (!user) return;
    if (localOnly) {
         const newSession: ChatSession = {
            id: uuidv4(),
            userId: user.id,
            title: currentUiText.untitledChat,
            createdAt: new Date().toISOString(),
            messages: [{ role: 'bot', content: currentUiText.welcome, type: 'text' }],
        };
        setSessions([newSession]);
        setActiveSessionId(newSession.id);
        setMessages(newSession.messages as ChatMessage[]);
        return;
    }

    const res = await createNewChatAction(user.id, currentUiText.untitledChat, currentUiText.welcome);
    if (res.success && res.data) {
        setSessions(prev => [res.data!, ...prev]);
        setActiveSessionId(res.data!.id);
    } else {
         toast({ variant: 'destructive', title: 'Error', description: 'Could not create a new chat.' });
    }
  }, [user, currentUiText.untitledChat, currentUiText.welcome, toast]);


  const addMessage = useCallback((message: ChatMessage) => {
      setMessages(prev => [...prev, message]);
  }, []);


  const handleTextQuerySubmit = useCallback(async (query: string) => {
    if (!query.trim() || !activeSessionId || !user) return;
    
    setIsLoading(true);
    
    const userMessage: ChatMessage = { role: 'user', content: query, type: 'text' };
    addMessage(userMessage);
    setTextQuery('');
    
    try {
      const diagnosisResponse = await getTextQueryAction({ query, userLocation: 'Bengaluru, India', sessionId: activeSessionId, userId: user.id });
      
      if (!diagnosisResponse.success || !diagnosisResponse.data) {
        const botMessage: ChatMessage = { role: 'bot', content: currentUiText.diagnosisError(diagnosisResponse.error), type: 'text' };
        addMessage(botMessage);
        setIsLoading(false);
        return;
      }
      
      const { disease, symptoms } = diagnosisResponse.data;

      const remedyResponse = await getRemediesAction({
        diseaseName: disease,
        symptoms: symptoms,
        userLocation: 'Bengaluru, India',
        sessionId: activeSessionId, 
        userId: user.id
      });

      if (remedyResponse.success && remedyResponse.data) {
        const remedyContent = {
          diseaseName: disease,
          confidence: 0.9, // Default confidence for text queries
          remedies: remedyResponse.data.remedies,
          prevention: remedyResponse.data.prevention,
          fertilizerRecommendation: remedyResponse.data.fertilizerRecommendation,
          pesticideRecommendation: remedyResponse.data.vendorInfo.includes('pesticide') ? remedyResponse.data.vendorInfo : "Please consult with a local expert for specific pesticide recommendations.",
          vendorInfo: remedyResponse.data.vendorInfo,
        };
         const botMessage: ChatMessage = { role: 'bot', content: remedyContent, type: 'remedy' };
         addMessage(botMessage);
         
         // After a successful flow, the backend actions will have created the messages in the DB.
         // Let's refetch sessions to get the updated title.
         fetchSessions();

      } else {
         const botMessage: ChatMessage = { role: 'bot', content: currentUiText.remedyError(remedyResponse.error), type: 'text'};
         addMessage(botMessage);
      }
    } catch (e) {
      console.error(e);
      const botMessage: ChatMessage = { role: 'bot', content: currentUiText.unexpectedError, type: 'text'};
      addMessage(botMessage);
    } finally {
      setIsLoading(false);
    }
  }, [addMessage, currentUiText, activeSessionId, user, fetchSessions]);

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
          toast({ variant: "destructive", title: currentUiText.voiceError, description: currentUiText.voiceErrorDesc(event.error) });
          setIsListening(false);
        };

        recognition.onend = () => {
          setIsListening(false);
        };
        
        recognitionRef.current = recognition;
      }
    }
  }, [language, currentUiText.voiceError, currentUiText.voiceErrorDesc, handleTextQuerySubmit, toast]);
  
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
        title: currentUiText.voiceNotSupported,
        description: currentUiText.voiceNotSupportedDesc,
      });
    }
  }, [isListening, toast, currentUiText]);

  const handleTextFormSubmit = useCallback(async (event: FormEvent) => {
    event.preventDefault();
    if (!textQuery.trim()) return;
    await handleTextQuerySubmit(textQuery);
  }, [textQuery, handleTextQuerySubmit]);

  const handleDiagnose = useCallback(async (photoDataUri: string) => {
    if (!activeSessionId || !user) return;

    setIsLoading(true);
    const userMessage: ChatMessage = { role: 'user', type: 'image', content: photoDataUri };
    addMessage(userMessage);

    try {
      const imageDiagnosisResponse = await diagnoseImageAction({ photoDataUri, sessionId: activeSessionId, userId: user.id });
      
      if (!imageDiagnosisResponse.success || !imageDiagnosisResponse.data) {
        const botMessage: ChatMessage = { role: 'bot', content: currentUiText.imageAnalysisFailed(imageDiagnosisResponse.error), type: 'text' };
        addMessage(botMessage);
        setIsLoading(false);
        return;
      }

      const { disease, symptoms, confidence } = imageDiagnosisResponse.data;

      const remedyResponse = await getRemediesAction({
        diseaseName: disease,
        symptoms: symptoms,
        userLocation: 'Bengaluru, India',
        sessionId: activeSessionId,
        userId: user.id,
      });

      if (remedyResponse.success && remedyResponse.data) {
        const remedyContent = {
          diseaseName: disease,
          confidence: confidence,
          remedies: remedyResponse.data.remedies,
          prevention: remedyResponse.data.prevention,
          fertilizerRecommendation: remedyResponse.data.fertilizerRecommendation,
          pesticideRecommendation: "Please consult with a local expert for specific pesticide recommendations.",
          vendorInfo: remedyResponse.data.vendorInfo,
        };
         const botMessage: ChatMessage = { role: 'bot', content: remedyContent, type: 'remedy' };
         addMessage(botMessage);
        // Refetch sessions to get updated title
        fetchSessions();
      } else {
         const botMessage: ChatMessage = { role: 'bot', content: currentUiText.remedyError(remedyResponse.error), type: 'text'};
         addMessage(botMessage);
      }
    } catch (e) {
        console.error(e);
        const botMessage: ChatMessage = { role: 'bot', content: currentUiText.unexpectedError, type: 'text'};
        addMessage(botMessage);
    } finally {
        setIsLoading(false);
    }
  }, [addMessage, currentUiText, activeSessionId, user, fetchSessions]);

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
                    createNewSession();
                }
            }
            return newSessions;
        });
        toast({ title: "Chat Deleted" });
    } else {
        toast({ variant: 'destructive', title: "Error", description: "Failed to delete chat." });
    }

    setSessionToDelete(null);
  }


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
                <Button variant="outline" className="w-full" onClick={() => createNewSession()}>
                    <Plus className="h-4 w-4 mr-2" />
                    {currentUiText.newChat}
                </Button>
            </header>
            <ScrollArea className="flex-1">
                <nav className="p-2 space-y-1">
                    {isHistoryLoading ? (
                         <div className="p-4 text-center text-sm text-muted-foreground space-y-2">
                            <Loader2 className="h-4 w-4 animate-spin mx-auto" />
                            <span>{currentUiText.loadingHistory}</span>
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
                            {currentUiText.noHistory}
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
                        title={currentUiText.toggleHistory}
                    >
                        {isHistoryOpen ? <PanelLeftClose /> : <PanelLeft />}
                    </Button>
                    <h2 className="text-lg font-semibold flex items-center gap-2">
                        <Leaf className="text-primary"/>
                        {currentUiText.title}
                    </h2>
                </div>
            </header>

            <div className="flex-1 overflow-hidden">
                <ScrollArea className="h-full" viewportRef={viewportRef}>
                    <div className="p-4 space-y-4">
                        {isMessagesLoading ? (
                             <div className="flex justify-center items-center h-full p-8">
                                <div className="flex items-center gap-2 text-muted-foreground">
                                    <Loader2 className="h-5 w-5 animate-spin" />
                                    <span>{currentUiText.loadingChat}</span>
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
                                    <span>{currentUiText.thinking}</span>
                                </div>
                            </div>
                        )}
                    </div>
                </ScrollArea>
            </div>
            
            <div className="p-4 border-t bg-card mt-auto">
                <form onSubmit={handleTextFormSubmit} className="relative">
                    <Textarea
                        placeholder={currentUiText.textareaPlaceholder}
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
                        <Button type="button" variant="ghost" size="icon" onClick={() => fileInputRef.current?.click()} disabled={isLoading || isListening} title={currentUiText.uploadTitle}>
                            <UploadCloud />
                        </Button>
                        <Button type="button" variant="ghost" size="icon" onClick={handleVoiceQuery} disabled={isLoading} title={currentUiText.voiceTitle}>
                        {isListening ? <Waves className="text-red-500 animate-pulse" /> : <Mic />}
                        </Button>
                        <Button type="submit" size="icon" disabled={isLoading || isListening || !textQuery.trim()} title={currentUiText.sendTitle}>
                            <Send />
                        </Button>
                    </div>
                </form>
            </div>
        </div>

         <AlertDialog open={!!sessionToDelete} onOpenChange={() => setSessionToDelete(null)}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>{currentUiText.deleteChatTitle}</AlertDialogTitle>
                    <AlertDialogDescription>
                        {currentUiText.deleteChatDesc}
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel onClick={() => setSessionToDelete(null)}>{currentUiText.cancel}</AlertDialogCancel>
                    <AlertDialogAction onClick={handleDeleteSession}>
                        {currentUiText.delete}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    </div>
  );
}
