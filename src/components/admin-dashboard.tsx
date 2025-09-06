
'use client';

import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "./ui/card";

export function AdminDashboard() {

  return (
    <div className="p-4 md:p-8">
      <Card>
        <CardHeader>
          <CardTitle>Welcome, Admin!</CardTitle>
          <CardDescription>This is your dashboard. User management features will be displayed here.</CardDescription>
        </CardHeader>
        <CardContent>
          <p>Here you will be able to view, manage, and get insights about your users.</p>
        </CardContent>
      </Card>
    </div>
  );
}
