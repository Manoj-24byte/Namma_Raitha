
'use client';

import { useState, useEffect } from 'react';
import { Languages, Volume2, StopCircle, Loader2, ShieldCheck, TestTube2, ShoppingCart } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Separator } from './ui/separator';
import { translateTextAction } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from './ui/accordion';

export interface RemedyDisplayProps {
  diseaseName: string;
  confidence: number;
  remedies: string;
  prevention: string;
  fertilizerRecommendation: string;
  vendorInfo: string;
}

interface TranslatedContent {
  diseaseName: string;
  remedies: string;
  prevention: string;
  fertilizerRecommendation: string;
  vendorInfo: string;
}

const uiText = {
    en: {
        remedies: 'Recommended Remedies',
        prevention: 'Prevention',
        fertilizer: 'Fertilizer Recommendation',
        vendor: 'Recommended Vendor',
    },
    kn: {
        remedies: 'ಶಿಫಾರಸು ಮಾಡಲಾದ ಪರಿಹಾರಗಳು',
        prevention: 'ತಡೆಗಟ್ಟುವಿಕೆ',
        fertilizer: 'ಗೊಬ್ಬರ ಶಿಫಾರಸು',
        vendor: 'ಶಿಫಾರಸು ಮಾರಾಟಗಾರ',
    },
};

export function RemedyDisplay({ diseaseName, confidence, remedies, prevention, fertilizerRecommendation, vendorInfo }: RemedyDisplayProps) {
  const [isTranslated, setIsTranslated] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);
  const [translatedContent, setTranslatedContent] = useState<TranslatedContent | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [utterance, setUtterance] = useState<SpeechSynthesisUtterance | null>(null);
  const { toast } = useToast();

  const currentContent = isTranslated && translatedContent ? translatedContent : { diseaseName, remedies, prevention, fertilizerRecommendation, vendorInfo };
  const currentUiText = isTranslated ? uiText.kn : uiText.en;

  const fullTextToRead = `
    Disease: ${currentContent.diseaseName}.
    Remedies: ${currentContent.remedies}.
    Prevention: ${currentContent.prevention}.
    Fertilizer Recommendation: ${currentContent.fertilizerRecommendation}.
    Vendor Information: ${currentContent.vendorInfo}.
  `;

  useEffect(() => {
    const synth = window.speechSynthesis;
    const u = new SpeechSynthesisUtterance(fullTextToRead);
    u.lang = isTranslated ? 'kn-IN' : 'en-US';
    u.onstart = () => setIsSpeaking(true);
    u.onend = () => setIsSpeaking(false);
    setUtterance(u);

    return () => {
      synth.cancel();
    };
  }, [fullTextToRead, isTranslated]);

  const handleSpeak = () => {
    const synth = window.speechSynthesis;
    if (isSpeaking) {
      synth.cancel();
      setIsSpeaking(false);
    } else if (utterance) {
      synth.speak(utterance);
    }
  };
  
  const handleTranslate = async () => {
    if (isTranslated) {
      setIsTranslated(false);
      return;
    }

    if (translatedContent) {
      setIsTranslated(true);
      return;
    }

    setIsTranslating(true);
    try {
      const [diseaseNameRes, remediesRes, preventionRes, fertilizerRes, vendorRes] = await Promise.all([
        translateTextAction({ text: diseaseName, targetLanguage: 'kn' }),
        translateTextAction({ text: remedies, targetLanguage: 'kn' }),
        translateTextAction({ text: prevention, targetLanguage: 'kn' }),
        translateTextAction({ text: fertilizerRecommendation, targetLanguage: 'kn' }),
        translateTextAction({ text: vendorInfo, targetLanguage: 'kn' })
      ]);

      const newTranslatedContent = {
        diseaseName: diseaseNameRes.success ? diseaseNameRes.data!.translatedText : diseaseName,
        remedies: remediesRes.success ? remediesRes.data!.translatedText : remedies,
        prevention: preventionRes.success ? preventionRes.data!.translatedText : prevention,
        fertilizerRecommendation: fertilizerRes.success ? fertilizerRes.data!.translatedText : fertilizerRecommendation,
        vendorInfo: vendorRes.success ? vendorRes.data!.translatedText : vendorInfo,
      };
      
      setTranslatedContent(newTranslatedContent);
      setIsTranslated(true);
      
      const allSucceeded = diseaseNameRes.success && remediesRes.success && preventionRes.success && fertilizerRes.success && vendorRes.success;
      if (!allSucceeded) {
        toast({
            variant: 'destructive',
            title: 'Partial Translation',
            description: 'Some fields could not be translated. Displaying original text for failed fields.',
        });
      }

    } catch (error) {
      console.error(error);
      toast({
        variant: 'destructive',
        title: 'Translation Error',
        description: 'An unexpected error occurred during translation. Please try again.',
      });
    } finally {
      setIsTranslating(false);
    }
  };
  
  const confidencePercentage = Math.round(confidence * 100);

  const renderContent = (content: string) => {
    return <div className="prose prose-sm max-w-none text-foreground whitespace-pre-wrap">{content}</div>;
  };

  return (
    <Card className="bg-primary/5 border-primary/20">
      <CardHeader>
        <div className="flex justify-between items-start">
            <div>
                <CardTitle className="font-headline text-2xl text-primary">{currentContent.diseaseName}</CardTitle>
                <CardDescription>Diagnosis Result</CardDescription>
            </div>
            <div className="flex gap-2">
                <Button variant="outline" size="icon" onClick={handleTranslate} title={isTranslated ? "Switch to English" : "Switch to Kannada"} disabled={isTranslating}>
                    {isTranslating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Languages className="h-4 w-4" />}
                </Button>
                <Button variant="outline" size="icon" onClick={handleSpeak} title={isSpeaking ? "Stop reading" : "Read aloud"}>
                    {isSpeaking ? <StopCircle className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </Button>
            </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <label className="text-sm font-medium">Confidence</label>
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
