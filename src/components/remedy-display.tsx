
'use client';

import { useState, useEffect, useMemo } from 'react';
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
        translationError: 'Failed to translate content.',
        partialTranslation: 'Some fields could not be translated.',
    },
    kn: {
        remedies: 'ಶಿಫಾರಸು ಮಾಡಲಾದ ಪರಿಹಾರಗಳು',
        prevention: 'ತಡೆಗಟ್ಟುವಿಕೆ',
        fertilizer: 'ಗೊಬ್ಬರ ಶಿಫಾರಸು',
        vendor: 'ಶಿಫಾರಸು ಮಾರಾಟಗಾರ',
        translationError: 'ವಿಷಯವನ್ನು ಅನುವಾದಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.',
        partialTranslation: 'ಕೆಲವು ಕ್ಷೇತ್ರಗಳನ್ನು ಅನುವಾದಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.',
    },
};

export function RemedyDisplay({ diseaseName, confidence, remedies, prevention, fertilizerRecommendation, vendorInfo }: RemedyDisplayProps) {
  const [language, setLanguage] = useState<'en' | 'kn'>('en');
  const [isTranslating, setIsTranslating] = useState(false);
  const [translatedContent, setTranslatedContent] = useState<TranslatedContent | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [utterance, setUtterance] = useState<SpeechSynthesisUtterance | null>(null);
  const { toast } = useToast();

  const currentUiText = uiText[language];
  const originalContent = useMemo(() => ({ diseaseName, remedies, prevention, fertilizerRecommendation, vendorInfo }), [diseaseName, remedies, prevention, fertilizerRecommendation, vendorInfo]);
  const currentContent = language === 'kn' && translatedContent ? translatedContent : originalContent;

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
    u.lang = language === 'kn' ? 'kn-IN' : 'en-US';
    u.onstart = () => setIsSpeaking(true);
    u.onend = () => setIsSpeaking(false);
    setUtterance(u);

    return () => {
      synth.cancel();
    };
  }, [fullTextToRead, language]);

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
    const newLang = language === 'en' ? 'kn' : 'en';
    
    if (newLang === 'en') {
      setLanguage('en');
      return;
    }

    if (translatedContent) {
      setLanguage('kn');
      return;
    }

    setIsTranslating(true);
    try {
      const translateField = async (text: string) => {
        const res = await translateTextAction({ text, targetLanguage: 'kn' });
        if (res.success) return res.data!.translatedText;
        console.warn(`Failed to translate: "${text}"`);
        return text; // Fallback to original text
      };

      const [diseaseNameRes, remediesRes, preventionRes, fertilizerRes, vendorRes] = await Promise.all([
        translateField(originalContent.diseaseName),
        translateField(originalContent.remedies),
        translateField(originalContent.prevention),
        translateField(originalContent.fertilizerRecommendation),
        translateField(originalContent.vendorInfo),
      ]);
      
      setTranslatedContent({
        diseaseName: diseaseNameRes,
        remedies: remediesRes,
        prevention: preventionRes,
        fertilizerRecommendation: fertilizerRes,
        vendorInfo: vendorRes,
      });

      setLanguage('kn');

    } catch (error) {
      console.error(error);
      toast({
        variant: 'destructive',
        title: 'Translation Error',
        description: currentUiText.translationError,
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
                <Button variant="outline" size="icon" onClick={handleTranslate} title={language === 'en' ? "Switch to Kannada" : "Switch to English"} disabled={isTranslating}>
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
