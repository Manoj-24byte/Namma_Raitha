
'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { Languages, Volume2, StopCircle, Loader2, ShieldCheck, TestTube2, ShoppingCart, SprayCan } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Separator } from './ui/separator';
import { useToast } from '@/hooks/use-toast';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from './ui/accordion';
import { useLanguage } from '@/context/language-context';
import { ScrollArea } from './ui/scroll-area';

export interface RemedyDisplayProps {
  diseaseName: string;
  confidence: number;
  remedies: string;
  prevention: string;
  fertilizerRecommendation: string;
  pesticideRecommendation: string;
  vendorInfo: string;
}

export function RemedyDisplay(props: RemedyDisplayProps) {
  const { language, translate, getUiText } = useLanguage();
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [translatedContent, setTranslatedContent] = useState<RemedyDisplayProps>(props);
  const [isContentTranslating, setIsContentTranslating] = useState(false);
  const { toast } = useToast();

  const currentUiText = getUiText();

  const translateContent = useCallback(async (content: RemedyDisplayProps) => {
    if (language === 'en') {
      setTranslatedContent(content);
      return;
    }
    
    setIsContentTranslating(true);
    try {
      // Use a unique key based on the English disease name to ensure consistent caching
      const uniqueKey = content.diseaseName.replace(/\s+/g, '_');
      const [diseaseName, remedies, prevention, fertilizerRecommendation, pesticideRecommendation, vendorInfo] = await Promise.all([
        translate(content.diseaseName, `remedy_disease_${uniqueKey}`),
        translate(content.remedies, `remedy_remedies_${uniqueKey}`),
        translate(content.prevention, `remedy_prevention_${uniqueKey}`),
        translate(content.fertilizerRecommendation, `remedy_fertilizer_${uniqueKey}`),
        translate(content.pesticideRecommendation, `remedy_pesticide_${uniqueKey}`),
        translate(content.vendorInfo, `remedy_vendor_${uniqueKey}`),
      ]);
      setTranslatedContent({ ...content, diseaseName, remedies, prevention, fertilizerRecommendation, pesticideRecommendation, vendorInfo });
    } catch (error) {
      console.error("Failed to translate remedy content", error);
      toast({
        variant: "destructive",
        title: currentUiText.translationErrorTitle,
        description: currentUiText.translationError
      });
      setTranslatedContent(content); // Fallback to original props on error
    } finally {
      setIsContentTranslating(false);
    }
  }, [language, translate, toast, currentUiText]);

  useEffect(() => {
    translateContent(props);
  }, [language, props, translateContent]);
  
  const fullTextToRead = useMemo(() => `
    Disease: ${translatedContent.diseaseName}.
    Remedies: ${translatedContent.remedies}.
    Prevention: ${translatedContent.prevention}.
    Fertilizer Recommendation: ${translatedContent.fertilizerRecommendation}.
    Pesticide Recommendation: ${translatedContent.pesticideRecommendation}.
    Vendor Information: ${translatedContent.vendorInfo}.
  `, [translatedContent]);

  useEffect(() => {
    const synth = window.speechSynthesis;
    return () => {
      if (synth.speaking) {
        synth.cancel();
      }
    };
  }, []);


  const handleSpeak = useCallback(() => {
    const synth = window.speechSynthesis;
    if (isSpeaking) {
        synth.cancel();
        setIsSpeaking(false);
    } else {
        if (synth.speaking) { // Cancel any previous utterance before starting a new one
            synth.cancel();
        }
        const utterance = new SpeechSynthesisUtterance(fullTextToRead);
        utterance.lang = language === 'kn' ? 'kn-IN' : 'en-US';
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = (e) => {
            console.error("Speech synthesis error", e);
            setIsSpeaking(false);
        };
        synth.speak(utterance);
        setIsSpeaking(true);
    }
  }, [isSpeaking, fullTextToRead, language]);
  
  const confidencePercentage = Math.round(translatedContent.confidence * 100);

  const renderContent = (content: string) => {
    return (
        <ScrollArea className="max-h-32 w-full pr-4">
            <div className="prose prose-sm max-w-none text-foreground whitespace-pre-wrap">{content}</div>
        </ScrollArea>
    );
  };

  if (isContentTranslating) {
    return (
        <Card className="bg-primary/5 border-primary/20">
            <CardHeader>
                <CardTitle><Loader2 className="h-6 w-6 animate-spin" /></CardTitle>
                <CardDescription>{currentUiText.translating || 'Translating...'}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="flex items-center justify-center p-8">
                    <Loader2 className="h-8 w-8 animate-spin" />
                </div>
            </CardContent>
        </Card>
    )
  }

  return (
    <Card className="bg-primary/5 border-primary/20">
      <CardHeader>
        <div className="flex justify-between items-start">
            <div>
                <CardTitle className="font-headline text-2xl text-primary">{translatedContent.diseaseName}</CardTitle>
                <CardDescription>{currentUiText.diagnosisResult}</CardDescription>
            </div>
            <div className="flex gap-2">
                <Button variant="outline" size="icon" onClick={handleSpeak} title={isSpeaking ? "Stop reading" : "Read aloud"}>
                    {isSpeaking ? <StopCircle className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </Button>
            </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <label className="text-sm font-medium">{currentUiText.confidence}</label>
          <div className="flex items-center gap-3">
            <Progress value={confidencePercentage} className="w-full h-3" />
            <span className="font-bold text-primary">{confidencePercentage}%</span>
          </div>
        </div>
        <Separator />

        <Accordion type="single" collapsible defaultValue="remedies" className="w-full">
            <AccordionItem value="remedies">
                <AccordionTrigger>
                  <h3 className="font-semibold text-lg">{currentUiText.remedies}</h3>
                </AccordionTrigger>
                <AccordionContent>
                  {renderContent(translatedContent.remedies)}
                </AccordionContent>
            </AccordionItem>
            
            <AccordionItem value="prevention">
                <AccordionTrigger>
                    <div className="flex items-center gap-2">
                        <ShieldCheck className="h-5 w-5 text-blue-500" />
                        <h3 className="font-semibold text-lg">{currentUiText.prevention}</h3>
                    </div>
                </AccordionTrigger>
                <AccordionContent>
                    {renderContent(translatedContent.prevention)}
                </AccordionContent>
            </AccordionItem>

            <AccordionItem value="pesticide">
                <AccordionTrigger>
                    <div className="flex items-center gap-2">
                        <SprayCan className="h-5 w-5 text-red-500" />
                        <h3 className="font-semibold text-lg">{currentUiText.pesticide}</h3>
                    </div>
                </AccordionTrigger>
                <AccordionContent>
                    {renderContent(translatedContent.pesticideRecommendation)}
                </AccordionContent>
            </AccordionItem>

            <AccordionItem value="fertilizer">
                <AccordionTrigger>
                    <div className="flex items-center gap-2">
                        <TestTube2 className="h-5 w-5 text-green-500" />
                        <h3 className="font-semibold text-lg">{currentUiText.fertilizer}</h3>
                    </div>
                </AccordionTrigger>
                <AccordionContent>
                    {renderContent(translatedContent.fertilizerRecommendation)}
                </AccordionContent>
            </AccordionItem>

            <AccordionItem value="vendor">
                <AccordionTrigger>
                    <div className="flex items-center gap-2">
                        <ShoppingCart className="h-5 w-5 text-orange-500" />
                        <h3 className="font-semibold text-lg">{currentUiText.vendor}</h3>
                    </div>
                </AccordionTrigger>
                <AccordionContent>
                    {renderContent(translatedContent.vendorInfo)}
                </AccordionContent>
            </AccordionItem>
        </Accordion>
      </CardContent>
    </Card>
  );
}
