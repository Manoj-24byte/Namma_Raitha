
'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { Languages, Volume2, StopCircle, Loader2, ShieldCheck, TestTube2, ShoppingCart } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Separator } from './ui/separator';
import { useToast } from '@/hooks/use-toast';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from './ui/accordion';
import { useLanguage } from '@/context/language-context';

export interface RemedyDisplayProps {
  diseaseName: string;
  confidence: number;
  remedies: string;
  prevention: string;
  fertilizerRecommendation: string;
  vendorInfo: string;
}

export function RemedyDisplay(props: RemedyDisplayProps) {
  const { language, translate, getUiText, isTranslating } = useLanguage();
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [currentContent, setCurrentContent] = useState<RemedyDisplayProps>(props);
  const [isContentTranslating, setIsContentTranslating] = useState(false);
  const { toast } = useToast();

  const currentUiText = getUiText();

  useEffect(() => {
    const translateContent = async () => {
      if (language === 'en') {
        setCurrentContent(props);
        return;
      }
      
      setIsContentTranslating(true);
      try {
        const [diseaseName, remedies, prevention, fertilizerRecommendation, vendorInfo] = await Promise.all([
          translate(props.diseaseName, `remedy_disease_${props.diseaseName}`),
          translate(props.remedies, `remedy_remedies_${props.diseaseName}`),
          translate(props.prevention, `remedy_prevention_${props.diseaseName}`),
          translate(props.fertilizerRecommendation, `remedy_fertilizer_${props.diseaseName}`),
          translate(props.vendorInfo, `remedy_vendor_${props.diseaseName}`),
        ]);
        setCurrentContent({ ...props, diseaseName, remedies, prevention, fertilizerRecommendation, vendorInfo });
      } catch (error) {
        console.error("Failed to translate remedy content", error);
        toast({
          variant: "destructive",
          title: "Translation Error",
          description: currentUiText.translationError
        });
        setCurrentContent(props); // Fallback to original props on error
      } finally {
        setIsContentTranslating(false);
      }
    };
    translateContent();
  }, [language, props, translate, currentUiText.translationError, toast]);
  
  const fullTextToRead = useMemo(() => `
    Disease: ${currentContent.diseaseName}.
    Remedies: ${currentContent.remedies}.
    Prevention: ${currentContent.prevention}.
    Fertilizer Recommendation: ${currentContent.fertilizerRecommendation}.
    Vendor Information: ${currentContent.vendorInfo}.
  `, [currentContent]);

  useEffect(() => {
    const synth = window.speechSynthesis;
    const utterance = new SpeechSynthesisUtterance(fullTextToRead);
    utterance.lang = language === 'kn' ? 'kn-IN' : 'en-US';
    utterance.onend = () => setIsSpeaking(false);
    
    // Clean up previous speech
    synth.cancel();

    if (isSpeaking) {
      synth.speak(utterance);
    }
    
    return () => {
      synth.cancel();
    };
  }, [fullTextToRead, language, isSpeaking]);

  const handleSpeak = useCallback(() => {
    setIsSpeaking(prev => !prev);
  }, []);
  
  const confidencePercentage = Math.round(currentContent.confidence * 100);

  const renderContent = (content: string) => {
    return <div className="prose prose-sm max-w-none text-foreground whitespace-pre-wrap">{content}</div>;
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
                <CardTitle className="font-headline text-2xl text-primary">{currentContent.diseaseName}</CardTitle>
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
                  {renderContent(currentContent.remedies)}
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
                    {renderContent(currentContent.prevention)}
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
                    {renderContent(currentContent.fertilizerRecommendation)}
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
                    {renderContent(currentContent.vendorInfo)}
                </AccordionContent>
            </AccordionItem>
        </Accordion>
      </CardContent>
    </Card>
  );
}

    