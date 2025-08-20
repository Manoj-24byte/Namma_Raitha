
'use client';

import { useState, useEffect, useTransition } from 'react';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { getUsageGuidelinesAction } from '@/app/actions';
import { type Guideline } from '@/lib/guidelines-db';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertCircle, ChevronRight, Shield, SprayCan, Wheat } from 'lucide-react';
import { Badge } from './ui/badge';

const categories = ['All', 'Fertilizer', 'Pesticide', 'Seed'];

const categoryIcons = {
    'Fertilizer': <Wheat className="h-5 w-5 text-green-600" />,
    'Pesticide': <SprayCan className="h-5 w-5 text-red-600" />,
    'Seed': <ChevronRight className="h-5 w-5 text-yellow-600" />
};

export function UsageGuidelines() {
  const [guidelines, setGuidelines] = useState<Guideline[]>([]);
  const [filteredGuidelines, setFilteredGuidelines] = useState<Guideline[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    startTransition(async () => {
      const response = await getUsageGuidelinesAction('', 'All');
      if (response.success && response.data) {
        setGuidelines(response.data);
        setFilteredGuidelines(response.data);
      }
    });
  }, []);

  useEffect(() => {
    startTransition(() => {
        let results = guidelines;
        if (selectedCategory !== 'All') {
            results = results.filter(item => item.category === selectedCategory);
        }
        if (searchQuery) {
            results = results.filter(item =>
                item.productName.toLowerCase().includes(searchQuery.toLowerCase())
            );
        }
        setFilteredGuidelines(results);
    });
  }, [searchQuery, selectedCategory, guidelines]);

  const renderList = (items: string[]) => (
    <ul className="list-disc pl-5 space-y-1 text-sm">
        {items.map((item, index) => <li key={index}>{item}</li>)}
    </ul>
  );

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl font-headline">Usage Guidelines for Agricultural Products</CardTitle>
          <CardDescription>Find important information on how to use various agricultural products safely and effectively.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-4">
                <Input
                    placeholder="Search by product name..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="flex-grow"
                />
                <div className="flex items-center gap-2 overflow-x-auto pb-2">
                    {categories.map(category => (
                        <Button
                            key={category}
                            variant={selectedCategory === category ? 'default' : 'outline'}
                            onClick={() => setSelectedCategory(category)}
                            className="shrink-0"
                        >
                            {category}
                        </Button>
                    ))}
                </div>
            </div>
        </CardContent>
      </Card>
      
      <div className="grid gap-6">
        {isPending ? (
            Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-48 w-full" />)
        ) : (
          filteredGuidelines.length > 0 ? (
            filteredGuidelines.map(item => (
                <Card key={item.id}>
                    <CardHeader>
                        <div className="flex items-center gap-3">
                           {categoryIcons[item.category]}
                           <CardTitle className="text-xl">{item.productName}</CardTitle>
                           <Badge variant="secondary">{item.category}</Badge>
                        </div>
                    </CardHeader>
                    <CardContent className="grid md:grid-cols-2 gap-6">
                        <div className="space-y-3">
                            <h3 className="font-semibold">Usage Guidelines</h3>
                            {renderList(item.guidelines)}
                        </div>
                        <div className="space-y-3">
                            <h3 className="font-semibold text-amber-700 flex items-center gap-2"><AlertCircle className="h-5 w-5"/>Safety Precautions</h3>
                            {renderList(item.safety)}
                             <div className="pt-4">
                                <h3 className="font-semibold text-blue-700 flex items-center gap-2"><Shield className="h-5 w-5" />Application Rate</h3>
                                <p className="text-sm">{item.applicationRate}</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            ))
          ) : (
            <p className="text-center text-muted-foreground py-8">No guidelines found matching your criteria.</p>
          )
        )}
      </div>
    </div>
  );
}
