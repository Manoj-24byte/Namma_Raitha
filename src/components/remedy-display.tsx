'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import type { DiagnoseOutput } from '@/lib/types';

export function RemedyDisplay(props: DiagnoseOutput) {
  
  const content = props.diagnosis || "No diagnosis provided.";

  return (
    <Card className="bg-primary/5 border-primary/20">
      <CardHeader>
        <CardTitle className="font-headline text-2xl text-primary">AI Diagnosis</CardTitle>
        <CardDescription>Here is the analysis from the AI assistant.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="prose prose-sm max-w-none text-foreground whitespace-pre-wrap">
          {content}
        </div>
      </CardContent>
    </Card>
  );
}
