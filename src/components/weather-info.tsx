'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Sun, Cloud, CloudRain, Thermometer, Loader2, AlertTriangle } from 'lucide-react';
import { getWeatherInfoAction } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from './ui/skeleton';

interface WeatherData {
  city: string;
  current: {
    temp: string;
    condition: string;
    Icon: React.ElementType;
    humidity: string;
    wind: string;
  };
  forecast: {
    day: string;
    Icon: React.ElementType;
    temp: string;
  }[];
  farmingTip: string;
}

const iconMap: { [key: string]: React.ElementType } = {
  Sunny: Sun,
  Cloudy: Cloud,
  Rainy: CloudRain,
  Default: Sun,
};

export function WeatherInfo() {
  const [weatherData, setWeatherData] = useState<WeatherData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    const fetchWeatherData = (latitude: number, longitude: number) => {
      setIsLoading(true);
      getWeatherInfoAction({ latitude, longitude })
        .then(response => {
          if (response.success && response.data) {
            const { current, forecast, farmingTip, city } = response.data;
            setWeatherData({
              city,
              current: {
                ...current,
                Icon: iconMap[current.condition] || iconMap.Default,
              },
              forecast: forecast.map(f => ({ ...f, Icon: iconMap[f.condition] || iconMap.Default })),
              farmingTip,
            });
          } else {
            setError(response.error || 'Failed to fetch weather data.');
            toast({
              variant: 'destructive',
              title: 'Weather Error',
              description: response.error || 'Could not fetch weather data for your location.',
            });
          }
        })
        .catch(e => {
          console.error(e);
          setError('An unexpected error occurred.');
          toast({
            variant: 'destructive',
            title: 'Error',
            description: 'An unexpected error occurred while fetching weather data.',
          });
        })
        .finally(() => {
          setIsLoading(false);
        });
    };

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          fetchWeatherData(position.coords.latitude, position.coords.longitude);
        },
        (err) => {
          setError(`Location access denied: ${err.message}. Showing default weather.`);
          toast({
            variant: 'destructive',
            title: 'Location Access Denied',
            description: 'Please enable location access in your browser to get local weather.',
          });
          // Fetch for a default location
          fetchWeatherData(12.9716, 77.5946); // Bengaluru coordinates
        }
      );
    } else {
      setError('Geolocation is not supported by this browser. Showing default weather.');
       // Fetch for a default location
       fetchWeatherData(12.9716, 77.5946); // Bengaluru coordinates
    }
  }, [toast]);

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {weatherData?.current.Icon ? <weatherData.current.Icon className="text-primary" /> : <Sun className="text-primary" />}
          <span>Weather & Farming Tips</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {isLoading ? (
          <WeatherSkeleton />
        ) : error && !weatherData ? (
          <div className="flex flex-col items-center justify-center text-center p-4 bg-destructive/10 rounded-lg">
            <AlertTriangle className="w-10 h-10 text-destructive mb-2" />
            <p className="font-semibold text-destructive">Could not load weather</p>
            <p className="text-sm text-destructive/80">{error}</p>
          </div>
        ) : weatherData && (
          <>
            <div>
              <h3 className="font-semibold mb-2">Current Weather ({weatherData.city})</h3>
              <div className="flex items-center justify-between p-4 bg-secondary/50 rounded-lg">
                <div className="flex items-center gap-4">
                  <weatherData.current.Icon size={40} className="text-amber-500" />
                  <div>
                    <p className="text-3xl font-bold">{weatherData.current.temp}</p>
                    <p className="text-muted-foreground">{weatherData.current.condition}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm">Humidity: {weatherData.current.humidity}</p>
                  <p className="text-sm">Wind: {weatherData.current.wind}</p>
                </div>
              </div>
            </div>
            <div>
              <h3 className="font-semibold mb-2">7-Day Forecast</h3>
              <div className="grid grid-cols-4 sm:grid-cols-7 gap-2 text-center">
                {weatherData.forecast.map(({ day, Icon, temp }) => (
                  <div key={day} className="flex flex-col items-center p-2 bg-secondary/50 rounded-lg">
                    <p className="font-medium text-sm">{day}</p>
                    <Icon className="my-1.5 text-primary" size={24} />
                    <p className="text-xs text-muted-foreground">{temp}</p>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h3 className="font-semibold mb-2">Crop-Specific Tip</h3>
              <p className="text-sm p-3 bg-primary/10 rounded-lg border border-primary/20">
                <strong>Tip:</strong> {weatherData.farmingTip}
              </p>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function WeatherSkeleton() {
    return (
        <div className="space-y-6">
            <div>
                <Skeleton className="h-6 w-3/4 mb-2" />
                <div className="flex items-center justify-between p-4 bg-secondary/50 rounded-lg">
                    <div className="flex items-center gap-4">
                        <Skeleton className="h-10 w-10 rounded-full" />
                        <div>
                            <Skeleton className="h-8 w-16 mb-1" />
                            <Skeleton className="h-4 w-20" />
                        </div>
                    </div>
                    <div className="text-right space-y-2">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-4 w-20" />
                    </div>
                </div>
            </div>
            <div>
                <Skeleton className="h-6 w-1/2 mb-2" />
                <div className="grid grid-cols-4 sm:grid-cols-7 gap-2 text-center">
                    {Array.from({ length: 7 }).map((_, i) => (
                        <div key={i} className="flex flex-col items-center p-2 bg-secondary/50 rounded-lg space-y-2">
                            <Skeleton className="h-5 w-8" />
                            <Skeleton className="h-6 w-6 rounded-full" />
                            <Skeleton className="h-4 w-10" />
                        </div>
                    ))}
                </div>
            </div>
            <div>
                <Skeleton className="h-6 w-1/3 mb-2" />
                <Skeleton className="h-16 w-full" />
            </div>
        </div>
    );
}
