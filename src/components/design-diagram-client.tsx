
'use client';

import Image from 'next/image';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';

export function DesignDiagramClient() {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl font-headline">Low-Level System Design</CardTitle>
          <CardDescription>
            A visual overview of the Namma Raitha application architecture, showing the interaction between the frontend, backend, and AI layers.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="relative w-full aspect-video border rounded-lg overflow-hidden bg-muted">
            <Image
              src="https://picsum.photos/seed/archdiagram/1280/720"
              alt="A diagram showing the low-level system design of the Namma Raitha application."
              fill
              className="object-contain p-4"
              data-ai-hint="system architecture diagram"
            />
          </div>
        </CardContent>
      </Card>
      
      <div className="grid md:grid-cols-3 gap-6 text-sm">
          <Card>
            <CardHeader>
                <CardTitle>1. Frontend Layer</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
                <p>Built with <strong>Next.js and React</strong> using the App Router.</p>
                <ul className="list-disc pl-5 text-muted-foreground">
                    <li>Primarily uses Server Components for fast initial loads.</li>
                    <li>UI built with <strong>ShadCN components</strong> and styled with <strong>Tailwind CSS</strong>.</li>
                    <li>Global state is managed via React Context (Auth, Language, etc.).</li>
                </ul>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
                <CardTitle>2. Backend & Data Layer</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
                <p>A serverless backend powered by <strong>Firebase</strong>.</p>
                <ul className="list-disc pl-5 text-muted-foreground">
                    <li><strong>Firestore:</strong> NoSQL database for all dynamic data (users, contracts, posts).</li>
                    <li><strong>Server Actions:</strong> Secure server-side functions in Next.js that handle all business logic, eliminating the need for separate API endpoints.</li>
                </ul>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
                <CardTitle>3. Generative AI Layer</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
                <p>Orchestrated with <strong>Genkit</strong> to call Google's AI models.</p>
                 <ul className="list-disc pl-5 text-muted-foreground">
                    <li><strong>AI Flows:</strong> Self-contained, server-side functions for specific tasks (e.g., diagnosis, remedy generation).</li>
                    <li><strong>Structured I/O:</strong> Uses Zod schemas to ensure predictable JSON data from the AI.</li>
                    <li><strong>Flow Chaining:</strong> Automatically links flows, like passing a diagnosis result to the remedy generator.</li>
                </ul>
            </CardContent>
          </Card>
      </div>

    </div>
  );
}
