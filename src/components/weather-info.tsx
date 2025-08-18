import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Sun, Cloud, CloudRain, Thermometer } from 'lucide-react';

const weatherForecast = [
  { day: 'Mon', Icon: Sun, temp: '28°C' },
  { day: 'Tue', Icon: Cloud, temp: '26°C' },
  { day: 'Wed', Icon: CloudRain, temp: '24°C' },
  { day: 'Thu', Icon: Sun, temp: '29°C' },
  { day: 'Fri', Icon: Sun, temp: '30°C' },
  { day: 'Sat', Icon: Cloud, temp: '27°C' },
  { day: 'Sun', Icon: CloudRain, temp: '25°C' },
];

export function WeatherInfo() {
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sun className="text-primary" />
          <span>Weather & Farming Tips</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div>
          <h3 className="font-semibold mb-2">Current Weather (Bengaluru)</h3>
          <div className="flex items-center justify-between p-4 bg-secondary/50 rounded-lg">
            <div className="flex items-center gap-4">
              <Sun size={40} className="text-amber-500" />
              <div>
                <p className="text-3xl font-bold">29°C</p>
                <p className="text-muted-foreground">Sunny</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm">Humidity: 45%</p>
              <p className="text-sm">Wind: 12 km/h</p>
            </div>
          </div>
        </div>
        <div>
          <h3 className="font-semibold mb-2">7-Day Forecast</h3>
          <div className="grid grid-cols-4 sm:grid-cols-7 gap-2 text-center">
            {weatherForecast.map(({ day, Icon, temp }) => (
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
            <strong>Tip:</strong> With sunny days ahead, ensure your tomato plants are well-watered. Consider adding mulch to retain soil moisture.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
