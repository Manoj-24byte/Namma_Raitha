'use client';

import { useState, type ChangeEvent, type FormEvent, useEffect, useRef } from 'react';
import Image from 'next/image';
import { UploadCloud, Mic, Loader2, Waves, Send } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { getRemediesAction, getTextQueryAction, diagnoseImageAction } from '@/app/actions';
import { RemedyDisplay, type RemedyDisplayProps } from '@/components/remedy-display';
import { Textarea } from './ui/textarea';

export function DiseaseDetector() {
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [textQuery, setTextQuery] = useState('');
  const [result, setResult] = useState<RemedyDisplayProps | null>(null);
  const { toast } = useToast();
  
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onstart = () => {
        setIsListening(true);
        toast({ title: "Listening...", description: "Please describe the plant's symptoms." });
      };

      recognitionRef.current.onresult = async (event: any) => {
        const transcript = event.results[0][0].transcript;
        setTextQuery(transcript);
        toast({ title: "Processing your query...", description: `"${transcript}"` });
        await handleTextQuerySubmit(transcript);
        setIsListening(false);
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error('Speech recognition error', event.error);
        toast({ variant: "destructive", title: "Voice Error", description: `An error occurred: ${event.error}` });
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }
  }, [toast]);
  
  const handleVoiceQuery = () => {
    if (recognitionRef.current) {
        if (isListening) {
            recognitionRef.current.stop();
        } else {
            recognitionRef.current.start();
        }
    } else {
      toast({
        variant: 'destructive',
        title: 'Voice Recognition Not Supported',
        description: 'Your browser does not support speech recognition.',
      });
    }
  };

  const handleTextQuerySubmit = async (query: string) => {
    if (!query.trim()) return;

    setIsLoading(true);
    setResult(null);
    setSelectedFile(null);
    setPreviewUrl(null);
    
    try {
      const response = await getTextQueryAction({ query, userLocation: 'Bengaluru, India' });
      if (response.success && response.data) {
        setResult({
          diseaseName: response.data.disease,
          confidence: 0.9, // Mock confidence for text queries
          remedies: response.data.remedies,
          prevention: response.data.prevention,
          fertilizerRecommendation: response.data.fertilizerRecommendation,
          vendorInfo: response.data.vendorInfo,
        });
      } else {
        toast({
          variant: "destructive",
          title: "Error",
          description: response.error,
        });
      }
    } catch (e) {
      console.error(e);
      toast({
        variant: "destructive",
        title: "Error",
        description: "An unexpected error occurred.",
      });
    } finally {
      setIsLoading(false);
    }
  }

  const handleTextFormSubmit = async (event: FormEvent) => {
    event.preventDefault();
    await handleTextQuerySubmit(textQuery);
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setResult(null);
      setTextQuery('');
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDiagnose = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedFile || !previewUrl) {
      toast({
        variant: "destructive",
        title: "No file selected",
        description: "Please upload an image of the affected plant.",
      });
      return;
    }
    setIsLoading(true);
    setResult(null);

    try {
      // Step 1: Get the initial diagnosis from the image
      const imageDiagnosisResponse = await diagnoseImageAction({ photoDataUri: previewUrl });
      
      if (!imageDiagnosisResponse.success || !imageDiagnosisResponse.data) {
        toast({ variant: "destructive", title: "Image Diagnosis Failed", description: imageDiagnosisResponse.error });
        setIsLoading(false);
        return;
      }

      const { disease, symptoms, confidence } = imageDiagnosisResponse.data;

      // Step 2: Get the remedies and other info based on the diagnosis
      const remedyResponse = await getRemediesAction({
        diseaseName: disease,
        symptoms: symptoms,
        userLocation: 'Bengaluru, India'
      });

      if (remedyResponse.success && remedyResponse.data) {
        setResult({
          diseaseName: disease,
          confidence: confidence,
          remedies: remedyResponse.data.remedies,
          prevention: remedyResponse.data.prevention,
          fertilizerRecommendation: remedyResponse.data.fertilizerRecommendation,
          vendorInfo: remedyResponse.data.vendorInfo,
        });
      } else {
        toast({
          variant: "destructive",
          title: "Error fetching remedies",
          description: remedyResponse.error,
        });
      }
    } catch (e) {
        console.error(e);
        toast({
            variant: "destructive",
            title: "Error",
            description: "An unexpected error occurred during diagnosis.",
        });
    } finally {
        setIsLoading(false);
    }
  };
  
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>AI Disease Detection</CardTitle>
        <CardDescription>Upload a photo of an affected plant, use your voice, or describe the symptoms to get an AI-powered diagnosis and remedy recommendations.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleDiagnose} className="space-y-6">
          <div className="relative border-2 border-dashed border-border rounded-lg p-6 text-center hover:border-primary transition-colors cursor-pointer">
            <Input
              id="file-upload"
              type="file"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              onChange={handleFileChange}
              accept="image/*"
              disabled={isLoading || isListening}
            />
            {previewUrl ? (
              <div className="relative w-full h-64">
                <Image src={previewUrl} alt="Plant preview" layout="fill" objectFit="contain" className="rounded-md" />
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center space-y-2 text-muted-foreground">
                <UploadCloud className="w-12 h-12" />
                <p className="font-semibold">Click to upload or drag and drop</p>
                <p className="text-sm">PNG, JPG, or WEBP</p>
              </div>
            )}
          </div>
          
          <div className="flex flex-col sm:flex-row gap-2">
            <Button type="submit" className="w-full sm:w-auto flex-grow" disabled={isLoading || !selectedFile || isListening} style={{backgroundColor: 'var(--accent)', color: 'var(--accent-foreground)'}}>
              {isLoading && selectedFile ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Diagnosing...
                </>
              ) : (
                'Diagnose Crop'
              )}
            </Button>
            <Button type="button" variant="outline" className="w-full sm:w-auto" onClick={handleVoiceQuery} disabled={isLoading}>
               {isListening ? (
                <>
                  <Waves className="mr-2 h-4 w-4 text-red-500 animate-pulse" />
                  Listening...
                </>
              ) : (
                <>
                  <Mic className="mr-2 h-4 w-4" />
                  Use Voice Query
                </>
              )}
            </Button>
          </div>
        </form>

        <div className="my-6">
            <div className="relative">
                <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-background px-2 text-muted-foreground">
                    Or describe with text
                    </span>
                </div>
            </div>
        </div>
        
        <form onSubmit={handleTextFormSubmit} className="space-y-4">
            <Textarea
                placeholder="e.g. My tomato plant's leaves are yellow with brown spots."
                value={textQuery}
                onChange={(e) => {
                  setTextQuery(e.target.value);
                  setResult(null);
                  if (e.target.value.trim() !== '') {
                    setSelectedFile(null);
                    setPreviewUrl(null);
                  }
                }}
                disabled={isLoading || isListening}
                rows={3}
            />
            <Button type="submit" className="w-full" disabled={isLoading || isListening || !textQuery.trim()}>
              {isLoading && !selectedFile ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                 <Send className="mr-2 h-4 w-4" />
                  Submit Description
                </>
              )}
            </Button>
        </form>

        {result && (
           <div className="mt-6">
             <RemedyDisplay {...result} />
           </div>
        )}
      </CardContent>
    </Card>
  );
}
