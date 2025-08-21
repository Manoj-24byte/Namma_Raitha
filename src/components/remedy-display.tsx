
'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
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

type TranslatedContent = RemedyDisplayProps;

const uiText = {
    en: {
        diagnosisResult: 'Diagnosis Result',
        confidence: 'Confidence',
        remedies: 'Recommended Remedies',
        prevention: 'Prevention',
        fertilizer: 'Fertilizer Recommendation',
        vendor: 'Recommended Vendor',
        translationError: 'Failed to translate content.',
    },
    kn: {
        diagnosisResult: 'ರೋಗನಿರ್ಣಯದ ಫಲಿತಾಂಶ',
        confidence: 'ವಿಶ್ವಾಸ',
        remedies: 'ಶಿಫಾರಸು ಮಾಡಲಾದ ಪರಿಹಾರಗಳು',
        prevention: 'ತಡೆಗಟ್ಟುವಿಕೆ',
        fertilizer: 'ಗೊಬ್ಬರ ಶಿಫಾರಸು',
        vendor: 'ಶಿಫಾರಸು ಮಾರಾಟಗಾರ',
        translationError: 'ವಿಷಯವನ್ನು ಅನುವಾದಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.',
    },
};

export function RemedyDisplay(props: RemedyDisplayProps) {
  const [language, setLanguage] = useState<'en' | 'kn'>('en');
  const [isTranslating, setIsTranslating] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [currentContent, setCurrentContent] = useState<RemedyDisplayProps>(props);
  const { toast } = useToast();

  // Update content when props change
  useEffect(() => {
    setCurrentContent(props);
    setLanguage('en'); // Reset to English when new content arrives
  }, [props]);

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
  
  const handleTranslate = useCallback(async () => {
    const targetLanguage = language === 'en' ? 'kn' : 'en';

    if (targetLanguage === 'en') {
      setCurrentContent(props);
      setLanguage('en');
      return;
    }

    setIsTranslating(true);
    try {
      const translateField = async (text: string) => {
        if (!text) return '';
        const res = await translateTextAction({ text, targetLanguage: 'kn' });
        if (res.success) return res.data!.translatedText;
        console.warn(`Failed to translate: "${text}"`);
        return text; // Fallback to original text
      };

      const [diseaseName, remedies, prevention, fertilizerRecommendation, vendorInfo] = await Promise.all([
        translateField(props.diseaseName),
        translateField(props.remedies),
        translateField(props.prevention),
        translateField(props.fertilizerRecommendation),
        translateField(props.vendorInfo),
      ]);
      
      setCurrentContent({ ...props, diseaseName, remedies, prevention, fertilizerRecommendation, vendorInfo });
      setLanguage('kn');

    } catch (error) {
      console.error(error);
      toast({
        variant: 'destructive',
        title: 'Translation Error',
        description: uiText[language].translationError,
      });
    } finally {
      setIsTranslating(false);
    }
  }, [language, props, toast]);
  
  const confidencePercentage = Math.round(currentContent.confidence * 100);
  const currentUiText = uiText[language];

  const renderContent = (content: string) => {
    return <div className="prose prose-sm max-w-none text-foreground whitespace-pre-wrap">{content}</div>;
  };

  return (
    <Card className="bg-primary/5 border-primary/20">
      <CardHeader>
        <div className="flex justify-between items-start">
            <div>
                <CardTitle className="font-headline text-2xl text-primary">{currentContent.diseaseName}</CardTitle>
                <CardDescription>{currentUiText.diagnosisResult}</CardDescription>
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
