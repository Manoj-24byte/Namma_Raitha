
'use client';

import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { BookOpen, FileText, MessageSquareText, Store, Wheat, SprayCan, Wrench, Briefcase, Bot } from "lucide-react";
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/context/auth-context';
import { useAIAssistant } from '@/context/ai-assistant-context';
import { useLanguage } from "@/context/language-context";
import { CropAdvisoryCard } from "./crop-advisory-card";
import { useMemo } from "react";

type UserType = 'farmer' | 'company';

export default function HomePageClient() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const { setOpen: openAIAssistant } = useAIAssistant();
  const { getUiText } = useLanguage();
  
  const userType = user?.role as UserType;

  const featuresData = useMemo(() => {
    const T = getUiText().home;
    return {
      farmer: [
        { title: T.features.marketplace, description: T.features.marketplaceDesc, icon: <Store className="h-8 w-8 text-primary" />, path: "/marketplace" },
        { title: T.features.forum, description: T.features.forumDesc, icon: <MessageSquareText className="h-8 w-8 text-primary" />, path: "/forum" },
        { title: T.features.contracts, description: T.features.contractsDesc, icon: <FileText className="h-8 w-8 text-primary" />, path: `/contracts` },
        { title: T.features.fertilizers, description: T.features.fertilizersDesc, icon: <Wheat className="h-8 w-8 text-primary" />, path: "/fertilizers" },
        { title: T.features.pesticides, description: T.features.pesticidesDesc, icon: <SprayCan className="h-8 w-8 text-primary" />, path: "/pesticides" },
        { title: T.features.tools, description: T.features.toolsDesc, icon: <Wrench className="h-8 w-8 text-primary" />, path: "/tools" },
        { title: T.features.guidelines, description: T.features.guidelinesDesc, icon: <BookOpen className="h-8 w-8 text-primary" />, path: "/guidelines" },
      ],
      company: [
        { title: T.features.contractDashboard, description: T.features.contractDashboardDesc, icon: <Briefcase className="h-8 w-8 text-primary" />, path: `/contracts` },
        { title: T.features.marketplace, description: T.features.marketplaceCompanyDesc, icon: <Store className="h-8 w-8 text-primary" />, path: "/marketplace" },
        { title: T.features.guidelines, description: T.features.guidelinesCompanyDesc, icon: <BookOpen className="h-8 w-8 text-primary" />, path: "/guidelines" },
      ]
    };
  }, [getUiText, userType]);

  const features = userType ? featuresData[userType] : [];
  const T = getUiText().home;

  const handleNavigate = (path: string) => {
    router.push(path);
  }

  if (loading || !user) {
    return (
        <div className="flex flex-col flex-1">
            <main className="flex-grow container mx-auto p-4 md:p-8">
                 <div className="space-y-2 mb-8">
                    <Skeleton className="h-10 w-1/2" />
                    <Skeleton className="h-6 w-1/3" />
                </div>
                 <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {Array.from({length: 6}).map((_, i) => <Skeleton key={i} className="h-56 w-full" />)}
                 </div>
            </main>
        </div>
    )
  }


  return (
    <div className="flex flex-col flex-1 relative">
      <main className="flex-grow container mx-auto p-4 md:p-8">
        <div className="flex flex-wrap justify-between items-start gap-4 mb-8">
            <div className="space-y-2">
                <h1 className="text-3xl font-bold tracking-tight">{T.welcome}</h1>
                <p className="text-muted-foreground">
                  {T.subheading(userType)}
                </p>
            </div>
             {user.role === 'farmer' && (
              <Button onClick={() => openAIAssistant(true)} size="lg">
                  <Bot className="mr-2 h-5 w-5" />
                  Ask AI Assistant
              </Button>
            )}
        </div>

        {user.role === 'farmer' && <CropAdvisoryCard />}

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 mt-8">
            {features.map((feature) => (
                <Card key={feature.path} className="flex flex-col">
                    <CardHeader>
                        <div className="flex items-start gap-4">
                            {feature.icon}
                            <div>
                                <CardTitle>{feature.title}</CardTitle>
                                <CardDescription>{feature.description}</CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="flex-grow flex items-end">
                        <Button className="w-full" onClick={() => handleNavigate(feature.path)}>
                            {T.goTo(feature.title)}
                        </Button>
                    </CardContent>
                </Card>
            ))}
        </div>
      </main>
      
      <footer className="text-center p-4 text-sm text-muted-foreground mt-auto">
        {T.footer}
      </footer>
    </div>
  );
}
