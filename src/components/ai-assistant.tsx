

'use client';

import { useState, type ChangeEvent, type FormEvent, useEffect, useRef, useCallback } from 'react';
import { UploadCloud, Mic, Loader2, Waves, Send, Leaf, MessageSquare, Plus, Trash2, PanelLeft, PanelLeftClose } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { getRemediesAction, getTextQueryAction, diagnoseImageAction, summarizeHistoryAction } from '@/app/actions';
import { RemedyDisplay, type RemedyDisplayProps } from '@/components/remedy-display';
import { Textarea } from './ui/textarea';
import { ScrollArea } from './ui/scroll-area';
import { useLanguage } from '@/context/language-context';
import Image from 'next/image';
import { useAuth } from '@/context/auth-context';
import { v4 as uuidv4 } from 'uuid';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { cn } from '@/lib/utils';

interface Message {
    type: 'user' | 'bot' | 'remedy';
    content: string | RemedyDisplayProps;
    imageUrl?: string;
}

interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  timestamp: number;
}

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
  },
}


export function AIAssistant() {
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [textQuery, setTextQuery] = useState('');
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [sessionToDelete, setSessionToDelete] = useState<ChatSession | null>(null);
  const [isHistoryOpen, setIsHistoryOpen] = useState(true);

  const { toast } = useToast();
  const { language } = useLanguage();
  const { user } = useAuth();
  
  const recognitionRef = useRef<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const lastUserId = useRef(user?.id);

  const currentUiText = uiText[language];
  const activeSession = sessions.find(s => s.id === activeSessionId);
  const messages = activeSession?.messages || [];

  // This effect now handles clearing state when the user logs out or changes.
  useEffect(() => {
    if (user && user.id !== lastUserId.current) {
        // User has changed, so clear all existing sessions from state
        setSessions([]);
        setActiveSessionId(null);
    }
    lastUserId.current = user?.id;
  }, [user]);

  
  // Load sessions from localStorage
  useEffect(() => {
    if (!user) return;
    try {
      const storedSessions = localStorage.getItem(`ai-chat-sessions-${user.id}`);
      if (storedSessions) {
        const parsedSessions: ChatSession[] = JSON.parse(storedSessions);
        setSessions(parsedSessions);
        // Set the most recent session as active, if it exists
        if (parsedSessions.length > 0) {
            const sortedSessions = parsedSessions.sort((a,b) => b.timestamp - a.timestamp);
            setActiveSessionId(sortedSessions[0].id);
        } else {
           // If storage is empty (e.g. all chats were deleted), create a new one.
           createNewSession();
        }
      } else {
          // If no history exists at all, create a new one.
          createNewSession();
      }
    } catch (e) {
      console.error("Failed to load sessions from localStorage", e);
      createNewSession();
    }
  // createNewSession is wrapped in useCallback, but ESLint can't see that.
  // Adding it to dependency array would cause an infinite loop.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // Save sessions to localStorage
  useEffect(() => {
    if (!user || sessions.length === 0) return;
    try {
        localStorage.setItem(`ai-chat-sessions-${user.id}`, JSON.stringify(sessions));
    } catch (e) {
      console.error("Failed to save sessions to localStorage", e);
    }
  }, [sessions, user]);


  useEffect(() => {
    if (viewportRef.current) {
        viewportRef.current.scrollTop = viewportRef.current.scrollHeight;
    }
  }, [messages]);

  const createNewSession = useCallback(() => {
    const newSession: ChatSession = {
      id: uuidv4(),
      title: currentUiText.untitledChat,
      messages: [{ type: 'bot', content: currentUiText.welcome }],
      timestamp: Date.now(),
    };
    setSessions(prev => [newSession, ...prev]);
    setActiveSessionId(newSession.id);
  }, [currentUiText.untitledChat, currentUiText.welcome]);


  const updateMessages = (newMessages: Message[]) => {
      setSessions(prev => prev.map(s => 
          s.id === activeSessionId ? { ...s, messages: newMessages, timestamp: Date.now() } : s
      ));
  };

  const addMessage = useCallback((type: Message['type'], content: Message['content'], imageUrl?: string) => {
      // If there are no messages, it's a new empty chat, so replace instead of add
      const newMessages = messages.length === 0 
        ? [{ type: 'bot', content: currentUiText.welcome }, { type, content, imageUrl }]
        : [...messages, { type, content, imageUrl }];

      updateMessages(newMessages);
  }, [messages, currentUiText.welcome]);


  const generateTitleForSession = async (sessionId: string, relevantMessages: Message[]) => {
    const history = relevantMessages.slice(0, 2).map(m => {
        let textContent = '';
        if (typeof m.content === 'string') {
            textContent = m.content;
        } else if ('diseaseName' in m.content) {
            textContent = `Diagnosis: ${m.content.diseaseName}`;
        }
        return {
            role: m.type === 'user' ? 'user' : 'model',
            content: [{ text: textContent }],
        };
    }).filter(m => m.content[0].text);
    
    if (history.length > 0) {
        const res = await summarizeHistoryAction(history as any);
        if (res.success && res.data) {
             setSessions(prev => prev.map(s => 
                s.id === sessionId ? { ...s, title: res.data! } : s
            ));
        }
    }
  };


  const handleTextQuerySubmit = useCallback(async (query: string) => {
    if (!query.trim() || !activeSessionId) return;

    const isFirstUserMessage = messages.filter(m => m.type === 'user').length === 0;

    setIsLoading(true);
    addMessage('user', query);
    setTextQuery('');
    
    try {
      const diagnosisResponse = await getTextQueryAction({ query, userLocation: 'Bengaluru, India' });
      
      if (!diagnosisResponse.success || !diagnosisResponse.data) {
        addMessage('bot', currentUiText.diagnosisError(diagnosisResponse.error));
        setIsLoading(false);
        return;
      }
      
      const { disease, symptoms } = diagnosisResponse.data;

      const remedyResponse = await getRemediesAction({
        diseaseName: disease,
        symptoms: symptoms,
        userLocation: 'Bengaluru, India'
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
        addMessage('remedy', remedyContent);

        if (isFirstUserMessage) {
            generateTitleForSession(activeSessionId, [
                { type: 'user', content: query },
                { type: 'remedy', content: remedyContent }
            ]);
        }
      } else {
         addMessage('bot', currentUiText.remedyError(remedyResponse.error));
      }
    } catch (e) {
      console.error(e);
      addMessage('bot', currentUiText.unexpectedError);
    } finally {
      setIsLoading(false);
    }
  }, [addMessage, currentUiText, activeSessionId, messages]);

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
    if (!activeSessionId) return;

    const isFirstUserMessage = messages.filter(m => m.type === 'user').length === 0;

    setIsLoading(true);
    addMessage('user', currentUiText.userImageUpload, photoDataUri);

    try {
      const imageDiagnosisResponse = await diagnoseImageAction({ photoDataUri });
      
      if (!imageDiagnosisResponse.success || !imageDiagnosisResponse.data) {
        addMessage('bot', currentUiText.imageAnalysisFailed(imageDiagnosisResponse.error));
        setIsLoading(false);
        return;
      }

      const { disease, symptoms, confidence } = imageDiagnosisResponse.data;

      const remedyResponse = await getRemediesAction({
        diseaseName: disease,
        symptoms: symptoms,
        userLocation: 'Bengaluru, India'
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
        addMessage('remedy', remedyContent);

        if (isFirstUserMessage) {
             generateTitleForSession(activeSessionId, [
                { type: 'user', content: `Image: ${disease}` },
                { type: 'remedy', content: remedyContent }
            ]);
        }
      } else {
         addMessage('bot', currentUiText.remedyError(remedyResponse.error));
      }
    } catch (e) {
        console.error(e);
        addMessage('bot', currentUiText.unexpectedError);
    } finally {
        setIsLoading(false);
    }
  }, [addMessage, currentUiText, activeSessionId, messages]);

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

  const handleDeleteSession = () => {
    if (!sessionToDelete) return;
    
    setSessions(prev => {
        const newSessions = prev.filter(s => s.id !== sessionToDelete.id);
        
        // If the deleted session was the active one, find a new active session
        if (activeSessionId === sessionToDelete.id) {
            if (newSessions.length > 0) {
                // Find the most recent session to make active
                const sorted = [...newSessions].sort((a,b) => b.timestamp - a.timestamp);
                setActiveSessionId(sorted[0].id);
            } else {
                // No sessions left, so set active to null and create a new one
                setActiveSessionId(null);
                createNewSession();
            }
        }
        
        return newSessions;
    });

    setSessionToDelete(null); // Close the dialog
  }

  const sortedSessions = [...sessions].sort((a,b) => b.timestamp - a.timestamp);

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
                    {currentUiText.newChat}
                </Button>
            </header>
            <ScrollArea className="flex-1">
                <nav className="p-2 space-y-1">
                    {sortedSessions.map(session => (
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
                    ))}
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
                <ScrollArea className="h-full p-4" viewportRef={viewportRef}>
                    <div className="space-y-4">
                        {messages.map((msg, index) => (
                            <div key={index} className={`flex ${msg.type === 'user' ? 'justify-end' : 'justify-start'}`}>
                                {msg.type === 'remedy' ? (
                                    <div className="w-full">
                                        <RemedyDisplay {...(msg.content as RemedyDisplayProps)} />
                                    </div>
                                ) : (
                                    <div className={`rounded-lg px-4 py-2 max-w-[90%] break-words ${msg.type === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                                        {msg.imageUrl && (
                                            <div className="mb-2">
                                                <Image src={msg.imageUrl} alt="User upload" width={200} height={200} className="rounded-md" />
                                            </div>
                                        )}
                                        {typeof msg.content === 'string' && msg.content}
                                    </div>
                                )}
                            </div>
                        ))}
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

    
