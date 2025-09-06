
'use client';

import { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { BookOpen, FileText, MessageSquareText, Store, Wheat, SprayCan, Wrench, Briefcase, Loader2, Bot } from "lucide-react";
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/context/auth-context';
import { WeatherWidget } from './weather-widget';

type UserType = 'farmer' | 'company';

export default function HomePageClient() {
  const router = useRouter();
  const { user, loading } = useAuth();
  
  const userType = user?.role as UserType;

  const farmerFeatures = [
    {
      title: "Marketplace",
      description: "Buy and sell agricultural products directly.",
      icon: <Store className="h-8 w-8 text-primary" />,
      path: "/marketplace",
    },
    {
      title: "Community Forum",
      description: "Connect with other farmers and share knowledge.",
      icon: <MessageSquareText className="h-8 w-8 text-primary" />,
      path: "/forum",
    },
    {
      title: "Contract Farming",
      description: "Manage your farming contracts with companies.",
      icon: <FileText className="h-8 w-8 text-primary" />,
      path: `/contracts`,
    },
    {
        title: "Fertilizers",
        description: "Order high-quality fertilizers for your crops.",
        icon: <Wheat className="h-8 w-8 text-primary" />,
        path: "/fertilizers",
    },
    {
        title: "Pesticides",
        description: "Protect your crops with effective pesticides.",
        icon: <SprayCan className="h-8 w-8 text-primary" />,
        path: "/pesticides",
    },
    {
        title: "Farming Tools",
        description: "Get the right tools and equipment for the job.",
        icon: <Wrench className="h-8 w-8 text-primary" />,
        path: "/tools",
    },
     {
      title: "Usage Guidelines",
      description: "Get best practices for products.",
      icon: <BookOpen className="h-8 w-8 text-primary" />,
      path: "/guidelines",
    },
  ];

  const companyFeatures = [
    {
      title: "Contract Dashboard",
      description: "Manage and propose farming contracts with farmers.",
      icon: <Briefcase className="h-8 w-8 text-primary" />,
      path: `/contracts`,
    },
    {
      title: "Marketplace",
      description: "Source products directly from farmers.",
      icon: <Store className="h-8 w-8 text-primary" />,
      path: "/marketplace",
    },
    {
      title: "Usage Guidelines",
      description: "Review best practices for products.",
      icon: <BookOpen className="h-8 w-8 text-primary" />,
      path: "/guidelines",
    },
  ];


  const features = userType === 'farmer' 
    ? farmerFeatures 
    : companyFeatures;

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
                <h1 className="text-3xl font-bold tracking-tight">Welcome to Namma Raitha</h1>
                <p className="text-muted-foreground">
                  You are logged in as a <span className="font-bold text-primary">{userType}</span>. Select a feature to get started.
                </p>
            </div>
        </div>
        
        {userType === 'farmer' && (
          <div className="mb-8">
            <WeatherWidget />
          </div>
        )}

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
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
                            Go to {feature.title}
                        </Button>
                    </CardContent>
                </Card>
            ))}
        </div>
      </main>
      
       {userType === 'farmer' && (
        <div className="fixed bottom-6 right-6 z-50">
            <Button
                size="lg"
                className="rounded-full h-16 w-16 shadow-lg"
                onClick={() => handleNavigate('/chats')}
            >
                <Bot className="h-8 w-8" />
                <span className="sr-only">AI Assistant</span>
            </Button>
        </div>
      )}

      <footer className="text-center p-4 text-sm text-muted-foreground mt-auto">
        Namma Raitha | Built with Next.js for modern farming.
      </footer>
    </div>
  );
}
