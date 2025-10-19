
'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/context/auth-context';
import { getCropAdvisoryAction } from '@/app/actions';
import type { CropAdvisoryOutput } from '@/ai/flows/get-crop-advisory';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from './ui/card';
import { Skeleton } from './ui/skeleton';
import { AlertTriangle, Info } from 'lucide-react';
import { useLanguage } from '@/context/language-context';

export function CropAdvisoryCard() {
  const { user } = useAuth();
  const [advisory, setAdvisory] = useState<CropAdvisoryOutput | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { language } = useLanguage();

  useEffect(() => {
    if (user?.city) {
      setIsLoading(true);
      getCropAdvisoryAction({ city: user.city })
        .then(response => {
          if (response.success && response.data) {
            setAdvisory(response.data);
          }
        })
        .finally(() => {
          setIsLoading(false);
        });
    } else {
        setIsLoading(false);
    }
  }, [user, language]); // Re-fetch if user or language changes

  if (isLoading) {
    return (
      <Card className="mb-8">
        <CardHeader>
          <div className="flex items-center gap-3">
             <Skeleton className="h-6 w-6 rounded-full" />
             <Skeleton className="h-6 w-48" />
          </div>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-4 w-full" />
           <Skeleton className="h-4 w-3/4 mt-2" />
        </CardContent>
      </Card>
    );
  }

  // Render nothing if there is no high risk or if data fetching failed
  if (!advisory || !advisory.isHighRisk) {
    return null;
  }

  return (
    <Card className="mb-8 border-amber-500 bg-amber-50 dark:bg-amber-900/20">
      <CardHeader>
         <div className="flex items-center gap-3">
             <AlertTriangle className="h-6 w-6 text-amber-600" />
            <CardTitle className="text-amber-700 dark:text-amber-400">{advisory.riskTitle}</CardTitle>
        </div>
        <CardDescription className="text-amber-600 dark:text-amber-500 pl-9">
            {advisory.riskDescription}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-start gap-3 p-3 rounded-lg bg-primary/10 text-primary">
            <Info className="h-5 w-5 flex-shrink-0 mt-0.5" />
            <div>
                <h4 className="font-semibold">Preventative Tip</h4>
                <p className="text-sm">{advisory.preventativeTip}</p>
            </div>
        </div>
      </CardContent>
    </Card>
  );
}
