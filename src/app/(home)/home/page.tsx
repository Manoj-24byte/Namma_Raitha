
'use client';

import { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { BookOpen, FileText, MessageSquareText, Store, Wheat, SprayCan, Wrench, Briefcase } from "lucide-react";
import { Skeleton } from '@/components/ui/skeleton';

type UserType = 'farmer' | 'company';

export default function HomePage() {
  const router = useRouter();
  const [userType, setUserType] = useState<UserType | null>(null);
  
  useEffect(() => {
    const storedUser = localStorage.getItem('loggedInUser');
    if (storedUser) {
      const user = JSON.parse(storedUser);
      setUserType(user.role || 'farmer');
    } else {
        // Fallback or redirect if no user is found
        setUserType('farmer');
    }
  }, []);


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
    // Ensure userType is persisted in navigation to other pages if needed
    const url = new URL(path, window.location.origin);
    if (userType && !url.searchParams.has('userType')) {
      url.searchParams.set('userType', userType);
    }
    router.push(url.pathname + url.search);
  }

  if (!userType) {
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
    <div className="flex flex-col flex-1">
      <main className="flex-grow container mx-auto p-4 md:p-8">
        <div className="flex flex-wrap justify-between items-start gap-4 mb-8">
            <div className="space-y-2">
                <h1 className="text-3xl font-bold tracking-tight">Welcome to Namma Raitha</h1>
                <p className="text-muted-foreground">
                  You are logged in as a <span className="font-bold text-primary">{userType}</span>. Select a feature to get started.
                </p>
            </div>
        </div>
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
      <footer className="text-center p-4 text-sm text-muted-foreground">
        Namma Raitha | Built with Next.js for modern farming.
      </footer>
    </div>
  );
}
