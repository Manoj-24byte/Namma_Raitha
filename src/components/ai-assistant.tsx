'use client';

import { useState, type ChangeEvent, type FormEvent, useEffect, useRef, useCallback } from 'react';
import { UploadCloud, Mic, Loader2, Waves, Send, Leaf } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { getRemediesAction, getTextQueryAction, diagnoseImageAction } from '@/app/actions';
import { RemedyDisplay, type RemedyDisplayProps } from '@/components/remedy-display';
import { Textarea } from './ui/textarea';
import { ScrollArea } from './ui/scroll-area';

interface Message {
    type: 'user' | 'bot' | 'remedy';
    content: string | RemedyDisplayProps;
}

export function AIAssistant() {
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [textQuery, setTextQuery] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    {
      type: 'bot',
      content: "Hello! I'm your AI Agri-Assistant. You can ask me about plant symptoms, or upload a photo for diagnosis."
    }
  ]);
  const { toast } = useToast();
  
  const recognitionRef = useRef<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollAreaRef.current) {
        const scrollable = scrollAreaRef.current.querySelector('div[data-radix-scroll-area-viewport]');
        if (scrollable) {
            scrollable.scrollTop = scrollable.scrollHeight;
        }
    }
  }, [messages]);

  const addMessage = useCallback((type: Message['type'], content: Message['content']) => {
    setMessages(prev => [...prev, { type, content }]);
  }, []);

  const handleTextQuerySubmit = useCallback(async (query: string) => {
    if (!query.trim()) return;

    setIsLoading(true);
    addMessage('user', query);
    setTextQuery('');
    
    try {
      const response = await getTextQueryAction({ query, userLocation: 'Bengaluru, India' });
      if (response.success && response.data) {
        addMessage('remedy', {
          diseaseName: response.data.disease,
          confidence: 0.9, // Mock confidence for text queries
          remedies: response.data.remedies,
          prevention: response.data.prevention,
          fertilizerRecommendation: response.data.fertilizerRecommendation,
          vendorInfo: response.data.vendorInfo,
        });
      } else {
        addMessage('bot', `I'm sorry, I encountered an error: ${response.error}`);
      }
    } catch (e) {
      console.error(e);
      addMessage('bot', 'An unexpected error occurred.');
    } finally {
      setIsLoading(false);
    }
  }, [addMessage]);

  useEffect(() => {
    if ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.lang = 'en-US';

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        handleTextQuerySubmit(transcript);
      };

      recognition.onerror = (event: any) => {
        console.error('Speech recognition error', event.error);
        toast({ variant: "destructive", title: "Voice Error", description: `An error occurred: ${event.error}` });
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };
      recognitionRef.current = recognition;
    }
  }, [toast, handleTextQuerySubmit]);

  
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
        title: 'Voice Recognition Not Supported',
        description: 'Your browser does not support speech recognition.',
      });
    }
  }, [isListening, toast]);

  const handleTextFormSubmit = useCallback(async (event: FormEvent) => {
    event.preventDefault();
    if (!textQuery.trim()) return;
    await handleTextQuerySubmit(textQuery);
  }, [textQuery, handleTextQuerySubmit]);

  const handleDiagnose = useCallback(async (photoDataUri: string) => {
    setIsLoading(true);
    addMessage('user', `Uploaded an image for diagnosis.`);

    try {
      const imageDiagnosisResponse = await diagnoseImageAction({ photoDataUri });
      
      if (!imageDiagnosisResponse.success || !imageDiagnosisResponse.data) {
        addMessage('bot', `Image analysis failed: ${imageDiagnosisResponse.error}`);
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
        addMessage('remedy', {
          diseaseName: disease,
          confidence: confidence,
          remedies: remedyResponse.data.remedies,
          prevention: remedyResponse.data.prevention,
          fertilizerRecommendation: remedyResponse.data.fertilizerRecommendation,
          vendorInfo: remedyResponse.data.vendorInfo,
        });
      } else {
         addMessage('bot', `I found the disease but could not get remedies: ${remedyResponse.error}`);
      }
    } catch (e) {
        console.error(e);
        addMessage('bot', 'An unexpected error occurred during diagnosis.');
    } finally {
        setIsLoading(false);
    }
  }, [addMessage]);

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

  return (
    <div className="flex flex-col h-full bg-card text-card-foreground">
        <header className="p-4 border-b flex items-center justify-between sticky top-0 bg-card z-10">
            <h2 className="text-lg font-semibold flex items-center gap-2">
                <Leaf className="text-primary"/>
                AI Assistant
            </h2>
        </header>

        <ScrollArea className="flex-1" ref={scrollAreaRef}>
             <div className="space-y-4 p-4">
                {messages.map((msg, index) => (
                    <div key={index} className={`flex ${msg.type === 'user' ? 'justify-end' : 'justify-start'}`}>
                        {msg.type === 'remedy' ? (
                            <div className="w-full">
                                <RemedyDisplay {...(msg.content as RemedyDisplayProps)} />
                            </div>
                        ) : (
                            <div className={`rounded-lg px-4 py-2 max-w-[90%] break-words ${msg.type === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                                {typeof msg.content === 'string' && msg.content}
                            </div>
                        )}
                    </div>
                ))}
                {isLoading && (
                    <div className="flex justify-start">
                         <div className="rounded-lg px-4 py-2 bg-muted flex items-center gap-2">
                            <Loader2 className="h-4 w-4 animate-spin"/>
                            <span>Thinking...</span>
                        </div>
                    </div>
                )}
            </div>
        </ScrollArea>
        
        <div className="p-2 border-t mt-auto sticky bottom-0 bg-card">
            <form onSubmit={handleTextFormSubmit} className="flex items-center gap-2">
                 <Input
                    id="file-upload-chat"
                    type="file"
                    ref={fileInputRef}
                    className="hidden"
                    onChange={handleFileChange}
                    accept="image/*"
                    disabled={isLoading || isListening}
                 />
                <Button type="button" variant="ghost" size="icon" onClick={() => fileInputRef.current?.click()} disabled={isLoading || isListening} title="Upload Image">
                    <UploadCloud />
                </Button>
                <Textarea
                    placeholder="Describe symptoms..."
                    value={textQuery}
                    onChange={(e) => setTextQuery(e.target.value)}
                    disabled={isLoading || isListening}
                    rows={1}
                    className="flex-1 resize-none max-h-24"
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleTextFormSubmit(e);
                        }
                    }}
                />
                <Button type="button" variant="ghost" size="icon" onClick={handleVoiceQuery} disabled={isLoading} title="Use Voice">
                   {isListening ? <Waves className="text-red-500 animate-pulse" /> : <Mic />}
                </Button>
                <Button type="submit" size="icon" disabled={isLoading || isListening || !textQuery.trim()} title="Send Message">
                    <Send />
                </Button>
            </form>
        </div>
    </div>
  );
}
