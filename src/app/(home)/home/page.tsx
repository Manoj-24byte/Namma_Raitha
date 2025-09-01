
'use client';

import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { BookOpen, FileText, MessageSquareText, Store, Wheat, SprayCan, Wrench } from "lucide-react";

export default function HomePage() {
  const router = useRouter();

  const features = [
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
      path: "/contracts",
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

  return (
    <div className="flex flex-col flex-1">
      <main className="flex-grow container mx-auto p-4 md:p-8">
        <div className="space-y-4 mb-8">
            <h1 className="text-3xl font-bold tracking-tight">Welcome to the Dashboard</h1>
            <p className="text-muted-foreground">Select a feature below to get started.</p>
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
                        <Button className="w-full" onClick={() => router.push(feature.path)}>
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
