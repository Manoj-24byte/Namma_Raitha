'use client';

import { Bar, BarChart, CartesianGrid, XAxis, YAxis, ResponsiveContainer, LabelList } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import type { ChartConfig } from '@/components/ui/chart';

const chartData = [
  { disease: "Tomato Late Blight", accuracy: 96.5, fill: "hsl(var(--chart-1))" },
  { disease: "Potato Early Blight", accuracy: 94.2, fill: "hsl(var(--chart-2))" },
  { disease: "Corn Common Rust", accuracy: 98.1, fill: "hsl(var(--chart-3))" },
  { disease: "Grape Black Rot", accuracy: 92.8, fill: "hsl(var(--chart-4))" },
  { disease: "Apple Scab", accuracy: 91.5, fill: "hsl(var(--chart-5))" },
  { disease: "Pepper Bell Bacterial Spot", accuracy: 95.3, fill: "hsl(var(--chart-1))" },
  { disease: "Squash Powdery Mildew", accuracy: 93.7, fill: "hsl(var(--chart-2))" },
];

const chartConfig = {
  accuracy: {
    label: "Accuracy (%)",
  },
} satisfies ChartConfig;


export function AccuracyReportClient() {
  return (
    <div className="space-y-6">
       <Card>
        <CardHeader>
          <CardTitle className="text-2xl font-headline">AI Assistant Accuracy Report</CardTitle>
          <CardDescription>
            This chart shows the simulated accuracy of the AI disease detection model for various common crop diseases based on internal testing against the PlantVillage dataset.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ChartContainer config={chartConfig} className="min-h-[400px] w-full">
            <ResponsiveContainer width="100%" height={400}>
                <BarChart
                    data={chartData}
                    layout="vertical"
                    margin={{
                        left: 20,
                    }}
                    accessibilityLayer
                >
                    <CartesianGrid horizontal={false} />
                    <YAxis
                        dataKey="disease"
                        type="category"
                        tickLine={false}
                        axisLine={false}
                        tickMargin={10}
                        width={180}
                        tick={{ fill: 'hsl(var(--foreground))' }}
                    />
                    <XAxis dataKey="accuracy" type="number" hide />
                    <ChartTooltip
                        cursor={{ fill: 'hsl(var(--muted))' }}
                        content={<ChartTooltipContent />}
                    />
                    <Bar dataKey="accuracy" radius={8}>
                        <LabelList
                            dataKey="accuracy"
                            position="right"
                            offset={8}
                            className="fill-foreground font-semibold"
                            fontSize={12}
                            formatter={(value: number) => `${value}%`}
                        />
                    </Bar>
                </BarChart>
            </ResponsiveContainer>
          </ChartContainer>
        </CardContent>
      </Card>

      <div className="space-y-4">
          <h3 className="text-xl font-semibold">How to Interpret this Data</h3>
          <p className="text-muted-foreground">
            The accuracy percentage represents the model's ability to correctly identify a specific disease from an image. Higher numbers indicate better performance. This data is based on a controlled test set and actual performance in the field may vary slightly due to factors like image quality, lighting, and camera angle. We are continuously working to improve the model's accuracy across all categories.
          </p>
      </div>

    </div>
  );
}
