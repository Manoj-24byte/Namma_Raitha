'use client';

import { useState, type ChangeEvent, type FormEvent } from 'react';
import Image from 'next/image';
import { UploadCloud, Mic, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { getRemediesAction } from '@/app/actions';
import { RemedyDisplay } from '@/components/remedy-display';

interface DiseaseResult {
  diseaseName: string;
  confidence: number;
  remedies: string;
}

const mockDiseases = [
  { name: 'Tomato Late Blight', symptoms: 'Dark, water-soaked spots on leaves that enlarge rapidly. White mold may appear on the undersides of leaves.' },
  { name: 'Apple Scab', symptoms: 'Olive-green to brown spots on leaves, fruit, and twigs. Leaves may become twisted and puckered.' },
  { name: 'Corn Common Rust', symptoms: 'Small, cinnamon-brown, powdery pustules on both upper and lower leaf surfaces.' },
  { name: 'Potato Early Blight', symptoms: 'Small, dark brown to black spots on lower leaves, often with a "target" or "bulls-eye" appearance.' }
];

export function DiseaseDetector() {
  const [isLoading, setIsLoading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [result, setResult] = useState<DiseaseResult | null>(null);
  const { toast } = useToast();

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setResult(null);
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDiagnose = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedFile) {
      toast({
        variant: "destructive",
        title: "No file selected",
        description: "Please upload an image of the affected plant.",
      });
      return;
    }
    setIsLoading(true);
    setResult(null);

    // Simulate AI model processing time
    await new Promise(resolve => setTimeout(resolve, 1500));

    // Mock disease detection
    const randomDisease = mockDiseases[Math.floor(Math.random() * mockDiseases.length)];
    const confidence = parseFloat((Math.random() * (0.99 - 0.85) + 0.85).toFixed(2));
    
    // Fetch remedies
    const remedyResponse = await getRemediesAction({
      diseaseName: randomDisease.name,
      symptoms: randomDisease.symptoms,
      userLocation: 'Bengaluru, India'
    });

    if (remedyResponse.success && remedyResponse.data) {
      setResult({
        diseaseName: randomDisease.name,
        confidence: confidence,
        remedies: remedyResponse.data.remedies,
      });
    } else {
      toast({
        variant: "destructive",
        title: "Error",
        description: remedyResponse.error,
      });
    }

    setIsLoading(false);
  };
  
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>AI Disease Detection</CardTitle>
        <CardDescription>Upload a photo of an affected plant to get an AI-powered diagnosis and remedy recommendations.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleDiagnose} className="space-y-6">
          <div className="relative border-2 border-dashed border-border rounded-lg p-6 text-center hover:border-primary transition-colors cursor-pointer">
            <Input
              id="file-upload"
              type="file"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              onChange={handleFileChange}
              accept="image/*"
            />
            {previewUrl ? (
              <div className="relative w-full h-64">
                <Image src={previewUrl} alt="Plant preview" layout="fill" objectFit="contain" className="rounded-md" />
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center space-y-2 text-muted-foreground">
                <UploadCloud className="w-12 h-12" />
                <p className="font-semibold">Click to upload or drag and drop</p>
                <p className="text-sm">PNG, JPG, or WEBP</p>
              </div>
            )}
          </div>
          
          <div className="flex flex-col sm:flex-row gap-2">
            <Button type="submit" className="w-full sm:w-auto flex-grow" disabled={isLoading || !selectedFile} style={{backgroundColor: 'var(--accent)', color: 'var(--accent-foreground)'}}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Diagnosing...
                </>
              ) : (
                'Diagnose Crop'
              )}
            </Button>
            <Button type="button" variant="outline" className="w-full sm:w-auto">
              <Mic className="mr-2 h-4 w-4" />
              Use Voice Query
            </Button>
          </div>
        </form>
        {result && (
           <div className="mt-6">
             <RemedyDisplay {...result} />
           </div>
        )}
      </CardContent>
    </Card>
  );
}
