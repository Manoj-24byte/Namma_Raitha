
'use client';

import { useEffect, useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Skeleton } from './ui/skeleton';
import { getWeatherInfoAction } from '@/app/actions';
import type { GetWeatherInfoOutput } from '@/ai/flows/get-weather-info';
import { AlertCircle, Sun, Cloud, CloudRain, Droplets, Wind, Thermometer, Info } from 'lucide-react';
import { Separator } from './ui/separator';

const WeatherIcon = ({ condition, className }: { condition: string; className?: string }) => {
    switch (condition.toLowerCase()) {
        case 'sunny':
            return <Sun className={className} />;
        case 'cloudy':
            return <Cloud className={className} />;
        case 'rainy':
            return <CloudRain className={className} />;
        default:
            return <Cloud className={className} />;
    }
};

export function WeatherWidget() {
    const [weatherData, setWeatherData] = useState<GetWeatherInfoOutput | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!navigator.geolocation) {
            setError('Geolocation is not supported by your browser.');
            setIsLoading(false);
            return;
        }

        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const { latitude, longitude } = position.coords;
                const response = await getWeatherInfoAction({ latitude, longitude });

                if (response.success && response.data) {
                    setWeatherData(response.data);
                } else {
                    setError(response.error || 'Failed to fetch weather data.');
                }
                setIsLoading(false);
            },
            () => {
                setError('Unable to retrieve your location. Please enable location services.');
                setIsLoading(false);
            }
        );
    }, []);

    const renderLoadingState = () => (
        <Card>
            <CardHeader>
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="flex justify-between items-center">
                    <div className="space-y-2">
                        <Skeleton className="h-12 w-24" />
                        <Skeleton className="h-5 w-20" />
                    </div>
                    <Skeleton className="h-20 w-20" />
                </div>
                <div className="flex justify-around">
                    {Array.from({ length: 7 }).map((_, i) => (
                        <div key={i} className="flex flex-col items-center gap-2">
                            <Skeleton className="h-4 w-8" />
                            <Skeleton className="h-8 w-8" />
                            <Skeleton className="h-4 w-10" />
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
    );

    const renderErrorState = () => (
        <Card className="border-destructive/50">
            <CardHeader>
                <CardTitle className="text-destructive">Weather Unavailable</CardTitle>
                <CardDescription className="text-destructive">Could not load weather information.</CardDescription>
            </CardHeader>
            <CardContent className="flex items-center gap-4">
                <AlertCircle className="h-8 w-8 text-destructive" />
                <p>{error}</p>
            </CardContent>
        </Card>
    );

    if (isLoading) {
        return renderLoadingState();
    }

    if (error || !weatherData) {
        return renderErrorState();
    }

    const { city, current, forecast, farmingTip } = weatherData;

    return (
        <Card className="bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-blue-900/30 dark:to-indigo-950/50">
            <CardHeader>
                <CardTitle className="text-xl">Weather in {city}</CardTitle>
                <CardDescription>Current conditions and 7-day forecast.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="flex flex-col sm:flex-row justify-between items-center gap-6">
                    <div className="flex items-center gap-4">
                         <WeatherIcon condition={current.condition} className="h-20 w-20 text-yellow-500" />
                         <div>
                            <p className="text-5xl font-bold">{current.temp}</p>
                            <p className="text-lg text-muted-foreground">{current.condition}</p>
                         </div>
                    </div>
                    <div className="grid grid-cols-3 gap-x-6 gap-y-2 text-sm text-muted-foreground">
                        <div className="flex items-center gap-2"><Droplets className="h-4 w-4" /> <span>{current.humidity}</span></div>
                        <div className="flex items-center gap-2"><Wind className="h-4 w-4" /> <span>{current.wind}</span></div>
                    </div>
                </div>

                <Separator />

                <div className="flex justify-around overflow-x-auto pb-2">
                    {forecast.map((day) => (
                        <div key={day.day} className="flex flex-col items-center gap-1.5 p-2 rounded-lg hover:bg-black/5 flex-shrink-0">
                            <p className="font-semibold text-sm">{day.day}</p>
                            <WeatherIcon condition={day.condition} className="h-8 w-8 text-muted-foreground" />
                            <p className="text-sm font-medium">{day.temp}</p>
                        </div>
                    ))}
                </div>

                <div className="bg-primary/10 p-3 rounded-lg flex items-start gap-3">
                    <Info className="h-5 w-5 text-primary flex-shrink-0 mt-1" />
                    <div>
                        <h4 className="font-semibold text-primary">Farming Tip</h4>
                        <p className="text-sm text-primary/90">{farmingTip}</p>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
