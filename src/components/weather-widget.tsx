
'use client';

import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { CardHeader, CardTitle } from './ui/card';
import { Skeleton } from './ui/skeleton';
import { getWeatherInfoAction } from '@/app/actions';
import type { GetWeatherInfoOutput } from '@/ai/flows/get-weather-info';
import { AlertCircle, Sun, Cloud, CloudRain, Droplets, Wind, Info, CloudSun, Calendar, CloudFog } from 'lucide-react';
import { ScrollArea, ScrollBar } from './ui/scroll-area';
import { Separator } from './ui/separator';

export const WeatherIcon = ({ condition, className }: { condition: string; className?: string }) => {
    const lowerCaseCondition = condition?.toLowerCase() || '';
    if (lowerCaseCondition.includes('sun') && lowerCaseCondition.includes('cloud')) {
        return <CloudSun className={className} />;
    }
    if (lowerCaseCondition.includes('sun') || lowerCaseCondition.includes('clear')) {
        return <Sun className={className} />;
    }
    if (lowerCaseCondition.includes('rain') || lowerCaseCondition.includes('drizzle')) {
        return <CloudRain className={className} />;
    }
     if (lowerCaseCondition.includes('haze') || lowerCaseCondition.includes('mist') || lowerCaseCondition.includes('smoke') || lowerCaseCondition.includes('fog')) {
        return <CloudFog className={className} />;
    }
    if (lowerCaseCondition.includes('cloud')) {
        return <Cloud className={className} />;
    }
    return <Cloud className={className} />;
};

export function WeatherWidget() {
    const [weatherData, setWeatherData] = useState<GetWeatherInfoOutput | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchWeather = (params: { city: string }) => {
            setIsLoading(true);
            setError(null);
            getWeatherInfoAction(params)
                .then(response => {
                    if (response.success && response.data) {
                        setWeatherData(response.data);
                        setError(null);
                    } else {
                        setError(response.error || 'Failed to fetch weather data.');
                    }
                })
                .catch(e => {
                    setError(e.message || 'An unexpected error occurred.');
                })
                .finally(() => {
                    setIsLoading(false);
                });
        };
        
        const getCityFromCoords = async (lat: number, lon: number) => {
            // Use the WeatherAPI for more accurate reverse geocoding
            const apiKey = process.env.NEXT_PUBLIC_WEATHER_API_KEY || '8a3637651834479998f121402242109';
            const url = `https://api.weatherapi.com/v1/search.json?key=${apiKey}&q=${lat},${lon}`;
            try {
                const response = await fetch(url);
                const data = await response.json();
                if (data && data.length > 0) {
                    // The API returns the best match first
                    return data[0].name;
                }
                return 'Mysore'; // Fallback
            } catch {
                return 'Mysore'; // Fallback
            }
        }

        if (typeof navigator !== 'undefined' && navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                async (position) => {
                    const city = await getCityFromCoords(position.coords.latitude, position.coords.longitude);
                    fetchWeather({ city: city || 'Mysore' }); // Ensure fallback if city is undefined
                },
                () => { // Geolocation failed or was denied
                    setError('Location access denied. Showing weather for Mysore.');
                    fetchWeather({ city: 'Mysore' }); // Fallback to city on denial
                }
            );
        } else { // Geolocation not supported
            setError('Geolocation is not supported. Showing weather for Mysore.');
            fetchWeather({ city: 'Mysore' }); // Fallback to city
        }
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

    if (error && !weatherData) {
        return (
            <div className="p-4 flex flex-col items-center justify-center text-center">
                <AlertCircle className="h-8 w-8 text-destructive mb-2" />
                <p className="font-semibold">Weather Unavailable</p>
                <p className="text-sm text-muted-foreground">{error}</p>
            </div>
        );
    }
    
    if (!weatherData) return null; // Should not happen if loading is false and no error, but a good guard

    const { city, current, hourlyForecast, dailyForecast, farmingTip } = weatherData;

    return (
        <div className="p-4 flex flex-col h-full max-h-[80vh]">
             <CardHeader className="p-0 pb-2">
                <CardTitle className="text-lg">Weather in {city}</CardTitle>
                <p className="text-sm text-muted-foreground">{format(new Date(), "eeee, MMMM d, yyyy")}</p>
            </CardHeader>
            {error && <p className="text-xs text-amber-600 mb-2">{error}</p>}
            <div className="flex-1 overflow-auto pr-2">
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
                            {hourlyForecast.map((hour, index) => (
                                <div key={index} className="flex flex-col items-center gap-1.5 p-2 rounded-lg flex-shrink-0 bg-muted/50">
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
                            <span>5-Day Forecast</span>
                        </div>
                        <div className="space-y-1">
                            {dailyForecast.map(day => (
                                <div key={day.day} className="flex justify-between items-center text-sm p-1 rounded-md hover:bg-muted/50">
                                    <p className="font-medium w-16">{day.day}</p>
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
            </div>
        </div>
    );
}
