'use client';

import { useState, useEffect } from 'react';
import { Languages, Volume2, StopCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Separator } from './ui/separator';

interface RemedyDisplayProps {
  diseaseName: string;
  confidence: number;
  remedies: string;
}

export function RemedyDisplay({ diseaseName, confidence, remedies }: RemedyDisplayProps) {
  const [isTranslated, setIsTranslated] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [utterance, setUtterance] = useState<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    const synth = window.speechSynthesis;
    const u = new SpeechSynthesisUtterance(remedies);
    u.onstart = () => setIsSpeaking(true);
    u.onend = () => setIsSpeaking(false);
    setUtterance(u);

    return () => {
      synth.cancel();
    };
  }, [remedies]);

  const handleSpeak = () => {
    const synth = window.speechSynthesis;
    if (isSpeaking) {
      synth.cancel();
      setIsSpeaking(false);
    } else if (utterance) {
      synth.speak(utterance);
    }
  };
  
  const handleTranslate = () => {
    setIsTranslated(!isTranslated);
  };
  
  const confidencePercentage = Math.round(confidence * 100);

  return (
    <Card className="bg-primary/5 border-primary/20">
      <CardHeader>
        <div className="flex justify-between items-start">
            <div>
                <CardTitle className="font-headline text-2xl text-primary">{isTranslated ? `${diseaseName} (ಕನ್ನಡ)` : diseaseName}</CardTitle>
                <CardDescription>Diagnosis Result</CardDescription>
            </div>
            <div className="flex gap-2">
                <Button variant="outline" size="icon" onClick={handleTranslate} title={isTranslated ? "Switch to English" : "Switch to Kannada"}>
                    <Languages className="h-4 w-4" />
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
        <div>
          <h3 className="font-semibold text-lg mb-2">{isTranslated ? "ಶಿಫಾರಸು ಮಾಡಲಾದ ಪರಿಹಾರಗಳು" : "Recommended Remedies"}</h3>
          <div className="prose prose-sm max-w-none text-foreground whitespace-pre-wrap">
              {isTranslated ? `${remedies}\n\n(Translated to Kannada)` : remedies}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
