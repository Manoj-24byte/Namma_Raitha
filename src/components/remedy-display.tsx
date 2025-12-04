
'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { Languages, Volume2, StopCircle, Loader2, ShieldCheck, TestTube2, ShoppingCart, SprayCan, AlertTriangle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Separator } from './ui/separator';
import { useToast } from '@/hooks/use-toast';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { useLanguage } from '@/context/language-context';
import type { DiagnoseOutput, RecommendedAction } from '@/ai/flows/v1/diagnose';

export function RemedyDisplay(props: DiagnoseOutput) {
  const { language, getUiText } = useLanguage();
  const [isSpeaking, setIsSpeaking] = useState(false);
  const { toast } = useToast();

  const currentUiText = getUiText().remedy;
  
  // The props are now bilingual, so we just select the right language
  const content = useMemo(() => {
    const lang = language as 'en' | 'kn';
    return {
        diseaseName: props.top_label[lang] || props.top_label.en,
        confidence: props.confidence,
        severity: props.severity[lang] || props.severity.en,
        recommended_actions: props.recommended_actions.map(action => ({
            ...action,
            title: action.title[lang] || action.title.en,
            details: action.details[lang] || action.details.en,
        }))
    }
  }, [props, language]);

  
  const fullTextToRead = useMemo(() => {
    return `
    Disease: ${content.diseaseName}.
    Severity: ${content.severity}.
    ${content.recommended_actions.map(a => `${a.title}: ${a.details}`).join('. ')}
  `}, [content]);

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
        if (synth.speaking) { 
            synth.cancel();
        }
        const utterance = new SpeechSynthesisUtterance(fullTextToRead);
        utterance.lang = language === 'kn' ? 'kn-IN' : 'en-US';
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = (e) => {
            console.error("Speech synthesis error", e);
            toast({
              variant: "destructive",
              title: "Speech Error",
              description: "Could not read the text aloud.",
            });
            setIsSpeaking(false);
        };
        synth.speak(utterance);
        setIsSpeaking(true);
    }
  }, [isSpeaking, fullTextToRead, language, toast]);
  
  const confidencePercentage = Math.round(content.confidence * 100);

  const renderContent = (content: string) => {
    return <div className="prose prose-sm max-w-none text-foreground whitespace-pre-wrap">{content}</div>
  };

  const getIconForAction = (title: string) => {
    const lowerTitle = title.toLowerCase();
    if (lowerTitle.includes('fertilizer')) return <TestTube2 className="h-5 w-5 text-green-500" />;
    if (lowerTitle.includes('pesticide') || lowerTitle.includes('fungicide')) return <SprayCan className="h-5 w-5 text-red-500" />;
    if (lowerTitle.includes('prevent') || lowerTitle.includes('prevention')) return <ShieldCheck className="h-5 w-5 text-blue-500" />;
    return <ShoppingCart className="h-5 w-5 text-orange-500" />;
  }

  return (
    <Card className="bg-primary/5 border-primary/20">
      <CardHeader>
        <div className="flex justify-between items-start">
            <div>
                <CardTitle className="font-headline text-2xl text-primary">{content.diseaseName}</CardTitle>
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
          <label className="text-sm font-medium">{currentUiText.confidence} ({content.severity})</label>
          <div className="flex items-center gap-3">
            <Progress value={confidencePercentage} className="w-full h-3" />
            <span className="font-bold text-primary">{confidencePercentage}%</span>
          </div>
        </div>
        <Separator />
        
        {props.escalate && (
          <div className="p-3 bg-amber-100 dark:bg-amber-900/30 rounded-md flex items-center gap-3 text-amber-800 dark:text-amber-200">
            <AlertTriangle className="h-5 w-5" />
            <p className="text-sm font-medium">A ticket has been created for an expert to review this diagnosis.</p>
          </div>
        )}

        <Accordion type="multiple" defaultValue={['action-0']} className="w-full">
           {content.recommended_actions.map((action, index) => (
             <AccordionItem value={`action-${index}`} key={index}>
                <AccordionTrigger>
                    <div className="flex items-center gap-2">
                        {getIconForAction(action.title)}
                        <h3 className="font-semibold text-lg text-left">{action.title}</h3>
                        {action.safety_critical && (
                           <AlertTriangle className="h-4 w-4 text-destructive" title="Safety Critical"/>
                        )}
                    </div>
                </AccordionTrigger>
                <AccordionContent>
                    {renderContent(action.details)}
                </AccordionContent>
            </AccordionItem>
           ))}
        </Accordion>
      </CardContent>
    </Card>
  );
}
