
'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Skeleton } from './ui/skeleton';
import { getWeatherInfoAction } from '@/app/actions';
import type { GetWeatherInfoOutput } from '@/ai/flows/get-weather-info';
import { AlertCircle, Sun, Cloud, CloudRain, Droplets, Wind, Info, CloudSun, Calendar } from 'lucide-react';
import { ScrollArea, ScrollBar } from './ui/scroll-area';
import { Separator } from './ui/separator';


export const WeatherIcon = ({ condition, className }: { condition: string; className?: string }) => {
    switch (condition.toLowerCase()) {
        case 'sunny':
        case 'clear':
            return <Sun className={className} />;
        case 'clouds':
        case 'cloudy':
            return <Cloud className={className} />;
        case 'rain':
        case 'rainy':
        case 'rain showers':
        case 'drizzle':
            return <CloudRain className={className} />;
        case 'partly cloudy':
            return <CloudSun className={className} />;
        default:
            return <Cloud className={className} />;
    }
};

export function WeatherWidget() {
    const [weatherData, setWeatherData] = useState<GetWeatherInfoOutput | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [currentDateTime, setCurrentDateTime] = useState<string | null>(null);

    useEffect(() => {
        // Set date/time on the client to avoid hydration mismatch
        setCurrentDateTime(new Date().toLocaleString([], { weekday: 'long', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'}));

        if (!navigator.geolocation) {
            setError('Geolocation is not supported by your browser.');
            setIsLoading(false);
            return;
        }

        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const { latitude, longitude } = position.coords;
                // Get the client's current time as an ISO string
                const currentTime = new Date().toISOString();
                
                try {
                    const response = await getWeatherInfoAction({ latitude, longitude, currentTime });

                    if (response.success && response.data) {
                        setWeatherData(response.data);
                    } else {
                        setError(response.error || 'Failed to fetch weather data.');
                    }
                } catch(e: any) {
                    setError(e.message || 'An unexpected error occurred.');
                } finally {
                     setIsLoading(false);
                }
            },
            () => {
                setError('Unable to retrieve your location. Please enable location services.');
                setIsLoading(false);
            }
        );
    }, []);

    if (isLoading) {
        return (
            <div className="p-4 space-y-4">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <div className="flex items-center gap-4">
                    <Skeleton className="h-12 w-12" />
                    <Skeleton className="h-10 w-20" />
                </div>
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-28 w-full" />
            </div>
        )
    }

    if (error || !weatherData) {
        return (
            <div className="p-4 flex flex-col items-center justify-center text-center">
                <AlertCircle className="h-8 w-8 text-destructive mb-2" />
                <p className="font-semibold">Weather Unavailable</p>
                <p className="text-sm text-muted-foreground">{error}</p>
            </div>
        );
    }

    const { city, current, hourlyForecast, dailyForecast, farmingTip } = weatherData;

    return (
        <div className="flex flex-col h-[70vh]">
             <CardHeader className="p-3 pb-2">
                <CardTitle className="text-lg">Weather in {city}</CardTitle>
                <CardDescription>
                    {currentDateTime ? currentDateTime : 'Loading date...'}
                </CardDescription>
            </CardHeader>
             <CardContent className="p-3 pt-0 flex-1 overflow-auto">
                <ScrollArea className="h-full pr-2">
                    <div className="space-y-4">
                        <div className="flex items-center gap-4">
                            <WeatherIcon condition={current.condition} className="h-12 w-12 text-yellow-500" />
                            <div>
                                <p className="text-4xl font-bold">{current.temp}</p>
                                <p className="text-md text-muted-foreground">{current.condition}</p>
                            </div>
                        </div>

                        <div className="flex gap-4 text-xs text-muted-foreground">
                            <div className="flex items-center gap-1"><Droplets className="h-3 w-3" /> <span>Humidity: {current.humidity}</span></div>
                            <div className="flex items-center gap-1"><Wind className="h-3 w-3" /> <span>Wind: {current.wind}</span></div>
                        </div>

                        <ScrollArea className="w-full whitespace-nowrap">
                            <div className="flex w-max space-x-4 pb-4">
                                {hourlyForecast.map((hour) => (
                                    <div key={hour.hour} className="flex flex-col items-center gap-1.5 p-2 rounded-lg flex-shrink-0 bg-muted/50">
                                        <p className="font-semibold text-xs">{hour.hour}</p>
                                        <WeatherIcon condition={hour.condition} className="h-6 w-6 text-muted-foreground" />
                                        <p className="text-xs font-medium">{hour.temp}</p>
                                    </div>
                                ))}
                            </div>
                            <ScrollBar orientation="horizontal" />
                        </ScrollArea>

                        <Separator />
                        
                        <div className="space-y-2">
                            <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                                <Calendar className="h-4 w-4" />
                                <span>7-Day Forecast</span>
                            </div>
                            <div className="space-y-1">
                                {dailyForecast.map(day => (
                                    <div key={day.day} className="flex justify-between items-center text-sm p-1 rounded-md hover:bg-muted/50">
                                        <p className="font-medium w-12">{day.day}</p>
                                        <WeatherIcon condition={day.condition} className="h-5 w-5 text-muted-foreground" />
                                        <div className="flex gap-2 w-24 justify-end">
                                            <p className="font-medium text-foreground">{day.high}</p>
                                            <p className="font-medium text-muted-foreground/70">{day.low}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                        
                        <div className="bg-primary/10 p-3 rounded-lg flex items-start gap-3 mt-2">
                            <Info className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                            <div>
                                <h4 className="font-semibold text-primary text-sm">Farming Tip</h4>
                                <p className="text-xs text-primary/90">{farmingTip}</p>
                            </div>
                        </div>
                    </div>
                </ScrollArea>
            </CardContent>
        </div>
    );
}
