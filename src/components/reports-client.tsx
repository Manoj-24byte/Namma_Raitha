'use client';

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { fetchContractsForUser, type Contract } from '@/lib/contracts-db';
import { useAuth } from '@/context/auth-context';
import { useEffect, useMemo, useState } from 'react';
import { Loader2, TrendingUp, Sprout, ShoppingBag } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';

interface ReportsClientProps {
  userType: 'farmer' | 'company';
}

type ChartData = {
  cropType: string;
  totalEarnings: number;
}

export function ReportsClient({ userType }: ReportsClientProps) {
  const { user } = useAuth();
  const [completedContracts, setCompletedContracts] = useState<Contract[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadContracts = async () => {
      if (!user) return;
      setIsLoading(true);
      const allContracts = await fetchContractsForUser(user.id, user.role as 'farmer' | 'company');
      const completed = allContracts.filter(c => c.status === 'Completed');
      setCompletedContracts(completed);
      setIsLoading(false);
    }
    loadContracts();
  }, [user]);

  const { totalEarnings, totalYield, avgRate, chartData } = useMemo(() => {
    let totalEarnings = 0;
    let totalYield = 0;
    const cropData: { [key: string]: { earnings: number, yield: number } } = {};

    completedContracts.forEach(contract => {
        const earnings = contract.agreedRatePerKg * contract.expectedYieldKg;
        totalEarnings += earnings;
        totalYield += contract.expectedYieldKg;

        if (cropData[contract.cropType]) {
            cropData[contract.cropType].earnings += earnings;
            cropData[contract.cropType].yield += contract.expectedYieldKg;
        } else {
            cropData[contract.cropType] = { earnings, yield: contract.expectedYieldKg };
        }
    });

    const avgRate = totalYield > 0 ? totalEarnings / totalYield : 0;
    
    const chartData: ChartData[] = Object.entries(cropData).map(([cropType, data]) => ({
      cropType,
      totalEarnings: data.earnings
    }));

    return { totalEarnings, totalYield, avgRate, chartData };
  }, [completedContracts]);
  
  const formatCurrency = (amount: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(amount);

  if (isLoading) {
    return <div className="flex justify-center items-center h-64"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  }

  if (userType === 'company') {
      return (
          <div className="text-center py-10">
              <h2 className="text-xl font-semibold">Reporting is available for farmers.</h2>
              <p className="text-muted-foreground">Company-specific reports will be available in a future update.</p>
          </div>
      )
  }

  return (
    <div className="space-y-8">
      <Card>
          <CardHeader>
              <CardTitle className="text-2xl">Project Datasets &amp; Preprocessing</CardTitle>
              <CardDescription>An overview of the data sources and processing steps used in this application.</CardDescription>
          </CardHeader>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Datasets</CardTitle>
          <CardDescription>The system leverages several sources of data to support its features.</CardDescription>
        </CardHeader>
        <CardContent className="prose prose-sm max-w-none dark:prose-invert">
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>User and Application Data (Live in Firebase):</strong> The core of the application runs on a live database (Firebase Firestore). This is where all dynamic, user-generated content is stored, including user profiles, contract details, marketplace listings, forum posts, and AI chat histories. This data is generated as users interact with the app.
            </li>
            <li>
              <strong>Pre-defined Product &amp; Guideline Data:</strong> For marketplaces like "Fertilizers," "Pesticides," and "Tools," a pre-defined catalog of products is hardcoded within the application. Similarly, the detailed usage instructions in the "Usage Guidelines" page come from a static, hardcoded dataset.
            </li>
            <li>
              <strong>AI Model Knowledge &amp; Grounding:</strong> For features like plant disease diagnosis, the application uses Google's large language models. Prompts instruct the AI to act as an expert (e.g., a botanist) and reference specific public datasets like <strong>PlantVillage</strong> as a knowledge base to ground its answers in a relevant, scientific context.
            </li>
            <li>
                <strong>Real-time External APIs:</strong> The weather widget is the only feature that connects to a live, external third-party API (`weatherapi_com` on RapidAPI) to fetch real-time, factual data from the outside world.
            </li>
          </ul>
        </CardContent>
      </Card>
      
       <Card>
        <CardHeader>
          <CardTitle>Preprocessing Steps</CardTitle>
          <CardDescription>To ensure consistent and high-quality inputs, the system employs several preprocessing steps.</CardDescription>
        </CardHeader>
        <CardContent className="prose prose-sm max-w-none dark:prose-invert">
            <ol className="list-decimal pl-5 space-y-4">
                <li>
                    <strong>Data Cleaning &amp; Validation:</strong>
                    <ul className='list-disc pl-5 mt-2'>
                        <li>User inputs (e.g., registration forms, contract details) are validated against a schema to ensure data integrity and correct formatting.</li>
                        <li>For AI text queries, language is detected. If it's not English, it is automatically translated to ensure the core models receive a consistent input language.</li>
                    </ul>
                </li>
                 <li>
                    <strong>Image Normalization:</strong>
                    <ul className='list-disc pl-5 mt-2'>
                        <li>Images uploaded for diagnosis are converted into a Base64-encoded Data URI. This standard format ensures they can be consistently transmitted and processed by the AI model, regardless of the original file type (JPEG, PNG, etc.).</li>
                    </ul>
                </li>
                 <li>
                    <strong>Data Structuring for AI:</strong>
                    <ul className='list-disc pl-5 mt-2'>
                        <li>Both user queries and the AI's responses are structured into a predefined JSON format using Zod schemas. This forces the AI to return predictable, clean data (e.g., separate fields for `disease`, `remedies`, `prevention`) that can be reliably parsed and displayed in the user interface.</li>
                    </ul>
                </li>
            </ol>
        </CardContent>
      </Card>
    </div>
  );
}
