
'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import type { DiagnoseOutput } from '@/lib/types';
import { Bot } from 'lucide-react';

export function RemedyDisplay(props: DiagnoseOutput) {
  
  const content = props.diagnosis || "No diagnosis provided.";

  return (
    <Card className="bg-muted/50">
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/10 rounded-full">
             <Bot className="h-6 w-6 text-primary" />
          </div>
          <div>
            <CardTitle className="text-xl">AI Diagnosis</CardTitle>
            <CardDescription>Here is the analysis from the AI assistant.</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="prose prose-sm max-w-none text-foreground whitespace-pre-wrap rounded-md border p-4">
          {content}
        </div>
      </CardContent>
    </Card>
  );
}
