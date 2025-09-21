
'use client';

import Image from 'next/image';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Download } from 'lucide-react';

export function DesignDiagramClient() {
  const imageUrl = "https://storage.googleapis.com/gen-studio-dev-prod-0a8a65b3/78a0a9e7-57ad-4560-a292-62a265ae7a08/documents/assets/agriassist-lld.png";

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle className="text-2xl font-headline">Low-Level Design (LLD): AI Diagnosis Flow</CardTitle>
              <CardDescription>
                This diagram illustrates the step-by-step process the system follows when a user submits an image for plant disease diagnosis.
              </CardDescription>
            </div>
            <a href={imageUrl} download="agriassist-lld.png">
              <Button>
                <Download className="mr-2 h-4 w-4" />
                Download Diagram
              </Button>
            </a>
          </div>
        </CardHeader>
        <CardContent>
          <div className="relative w-full aspect-video border rounded-lg overflow-hidden bg-white p-4">
            <Image
              src={imageUrl}
              alt="A flowchart of the AI Diagnosis Low-Level Design"
              layout="fill"
              objectFit="contain"
              unoptimized
            />
          </div>
        </CardContent>
      </Card>
      
      <div className="space-y-4">
          <h3 className="text-xl font-semibold">Process Breakdown</h3>
          <ol className="list-decimal list-inside space-y-4 text-muted-foreground">
            <li>
                <strong>Image Validator:</strong>
                <ul className="list-disc pl-8 mt-1 text-sm">
                    <li>Ensures the user's input image is in a valid format (e.g., PNG, JPG) and not corrupted.</li>
                    <li>Converts the image file into a Base64-encoded Data URI. This standardizes the input for the AI model.</li>
                    <li>Prevents invalid or empty data from entering the AI pipeline.</li>
                </ul>
            </li>
            <li>
                <strong>Feature Extractor & AI Model:</strong>
                <ul className="list-disc pl-8 mt-1 text-sm">
                    <li>A multi-modal Genkit flow receives the image data.</li>
                    <li>The underlying AI model (e.g., Gemini) processes the image, extracting visual features like leaf spots, discoloration, and wilting patterns.</li>
                    <li>The model is prompted to act as an expert botanist and references its knowledge of the PlantVillage dataset to identify the most likely disease.</li>
                </ul>
            </li>
             <li>
                <strong>Prediction Analyzer:</strong>
                <ul className="list-disc pl-8 mt-1 text-sm">
                    <li>The AI model's raw output is analyzed and structured into a clean JSON object.</li>
                    <li>This step extracts key information: the disease name, a summary of observed symptoms, and a confidence score for the prediction.</li>
                    <li>This structured data is then passed to the next stage in the chain.</li>
                </ul>
            </li>
             <li>
                <strong>Remedy Generator:</strong>
                <ul className="list-disc pl-8 mt-1 text-sm">
                    <li>A second AI flow is automatically triggered, receiving the diagnosis data from the previous step.</li>
                    <li>This model is prompted to act as an agronomist, using the disease name to generate a comprehensive action plan.</li>
                    <li>It outputs another structured JSON object containing remedies, prevention tips, and fertilizer recommendations.</li>
                </ul>
            </li>
             <li>
                <strong>Result Visualization:</strong>
                <ul className="list-disc pl-8 mt-1 text-sm">
                    <li>The final structured data from both AI flows is sent to the frontend.</li>
                    <li>The data is rendered in a user-friendly, interactive UI card (`RemedyDisplay` component).</li>
                    <li>The accordion-style layout clearly separates the diagnosis, remedies, prevention, and other recommendations, making the information easy for the farmer to understand and act upon.</li>
                </ul>
            </li>
          </ol>
      </div>

    </div>
  );
}
