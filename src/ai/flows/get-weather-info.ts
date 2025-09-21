
'use server';

/**
 * @fileOverview This file defines a Genkit flow for fetching weather information and farming tips.
 * This has been completely rewritten to use the correct WeatherAPI.com endpoints and to ensure date and timezone accuracy.
 * - getWeatherInfo - A function that fetches weather data and a farming tip based on geolocation or city.
 * - GetWeatherInfoInput - The input type for the getWeatherInfo function.
 * - GetWeatherInfoOutput - The return type for the getWeatherInfo function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'zod';

const GetWeatherInfoInputSchema = z.object({
  latitude: z.number().describe('The latitude of the user.').optional(),
  longitude: z.number().describe('The longitude of the user.').optional(),
  city: z.string().describe("The city name to fetch weather for, used as a fallback.").optional(),
});
export type GetWeatherInfoInput = z.infer<typeof GetWeatherInfoInputSchema>;

const HourForecastSchema = z.object({
    hour: z.string().describe("The hour for the forecast (e.g., 'Now', '8 PM', '9 PM')."),
    condition: z.string().describe("The weather condition (e.g., 'Sunny', 'Cloudy', 'Rainy')."),
    temp: z.string().describe("The temperature (e.g., '28°C')."),
});

const DayForecastSchema = z.object({
    day: z.string().describe("The day of the week (e.g., 'Today', 'Tomorrow', 'Mon')."),
    condition: z.string().describe("The predominant weather condition for the day."),
    high: z.string().describe("The high temperature for the day (e.g., '32°C')."),
    low: z.string().describe("The low temperature for the day (e.g., '22°C')."),
});

const GetWeatherInfoOutputSchema = z.object({
  city: z.string().describe('The city name for the given coordinates.'),
  currentDateTime: z.string().describe("The current localized date and time (e.g., 'Saturday, September 21, 9:15 PM')."),
  current: z.object({
    temp: z.string().describe("The current temperature (e.g., '29°C')."),
    condition: z.string().describe("The current weather condition (e.g., 'Sunny', 'Clear')."),
    humidity: z.string().describe("The current humidity (e.g., '45%')."),
    wind: z.string().describe("The current wind speed (in km/h)."),
  }),
  hourlyForecast: z.array(HourForecastSchema).describe('An 8-hour weather forecast, starting from the current hour.'),
  dailyForecast: z.array(DayForecastSchema).describe('A 5-day weather forecast.'),
  farmingTip: z.string().describe('A crop-specific farming tip based on the weather.'),
});
export type GetWeatherInfoOutput = z.infer<typeof GetWeatherInfoOutputSchema>;


const getCurrentWeather = ai.defineTool(
    {
        name: 'getCurrentWeather',
        description: 'Get the current weather and forecast for a given location by lat/lon or city name.',
        inputSchema: GetWeatherInfoInputSchema,
        outputSchema: GetWeatherInfoOutputSchema.omit({ farmingTip: true }), // The tool provides data, AI provides the tip
    },
    async ({ latitude, longitude, city }) => {
        const apiKey = process.env.RAPIDAPI_WEATHER_KEY;
        if (!apiKey) {
            throw new Error('RapidAPI Weather Key is not configured. Please add it to your .env file.');
        }

        const options = {
            method: 'GET',
            headers: {
                'x-rapidapi-host': 'weatherapi-com.p.rapidapi.com',
                'x-rapidapi-key': apiKey,
            },
        };
        
        let queryParam: string;

        if (latitude && longitude) {
            queryParam = `${latitude},${longitude}`;
        } else if (city) {
            queryParam = city;
        } else {
            throw new Error('Either latitude/longitude or a city must be provided.');
        }

        const encodedQueryParam = encodeURIComponent(queryParam);
        const forecastUrl = `https://weatherapi-com.p.rapidapi.com/forecast.json?q=${encodedQueryParam}&days=5`;
        
        const forecastResponse = await fetch(forecastUrl, options);

        if (forecastResponse.status === 403) {
            throw new Error("Invalid RapidAPI Weather Key. Please check your .env file.");
        }

        if (!forecastResponse.ok) {
            console.error("Raw forecast response error:", await forecastResponse.text());
            throw new Error(`Weather API request failed with status ${forecastResponse.status}`);
        }
        
        const data = await forecastResponse.json();
        
        const location = data.location;
        const current = data.current;
        const forecast = data.forecast.forecastday[0];

        const timeZone = location.tz_id || 'UTC';
        
        const currentDateTime = new Intl.DateTimeFormat('en-US', {
            dateStyle: 'full',
            timeStyle: 'short',
            timeZone,
        }).format(new Date(location.localtime_epoch * 1000));
        
        const currentHour = new Date(location.localtime_epoch * 1000).getHours();

        const hourlyForecast: z.infer<typeof HourForecastSchema>[] = forecast.hour
            .filter((h: any) => new Date(h.time_epoch * 1000).getHours() >= currentHour)
            .slice(0, 8)
            .map((h: any, index: number) => {
                const localDate = new Date(h.time_epoch * 1000);
                return {
                    hour: index === 0 ? 'Now' : localDate.toLocaleTimeString('en-US', { hour: 'numeric', hour12: true, timeZone }),
                    condition: h.condition.text,
                    temp: `${Math.round(h.temp_c)}°C`,
                };
            });

        const dailyForecast: z.infer<typeof DayForecastSchema>[] = data.forecast.forecastday.map((f: any, index: number) => {
            const date = new Date(f.date_epoch * 1000);
            let dayName: string;
            if (index === 0) dayName = 'Today';
            else if (index === 1) dayName = 'Tomorrow';
            else dayName = date.toLocaleDateString('en-US', { weekday: 'short', timeZone });

            return {
                day: dayName,
                condition: f.day.condition.text,
                high: `${Math.round(f.day.maxtemp_c)}°C`,
                low: `${Math.round(f.day.mintemp_c)}°C`,
            };
        });

        return {
            city: location.name,
            currentDateTime,
            current: {
                temp: `${Math.round(current.temp_c)}°C`,
                condition: current.condition.text,
                humidity: `${current.humidity}%`,
                wind: `${Math.round(current.wind_kph)} km/h`,
            },
            hourlyForecast,
            dailyForecast,
        };
    }
);


export async function getWeatherInfo(input: GetWeatherInfoInput): Promise<GetWeatherInfoOutput> {
    return getWeatherInfoFlow(input);
}


const getWeatherInfoFlow = ai.defineFlow(
  {
    name: 'getWeatherInfoFlow',
    inputSchema: GetWeatherInfoInputSchema,
    outputSchema: GetWeatherInfoOutputSchema,
  },
  async (input) => {
    const weatherData = await getCurrentWeather(input);

    if (!weatherData) {
      throw new Error('Failed to retrieve weather data from the external API.');
    }

    const { text: farmingTip } = await ai.generate({
      prompt: `Based on the following weather data, provide a relevant, short, crop-specific farming tip for a farmer in India. Keep it to 1-2 sentences.
      
      Weather Data:
      - Current Condition: ${weatherData.current.condition}
      - Temperature: ${weatherData.current.temp}
      - Humidity: ${weatherData.current.humidity}
      - Forecast: ${weatherData.dailyForecast.map(d => `${d.day}: ${d.condition}`).join(', ')}`,
      output: { format: 'text' },
    });

    if (!farmingTip) {
      throw new Error('Failed to generate a farming tip from the AI model.');
    }

    return {
      ...weatherData,
      farmingTip: farmingTip,
    };
  }
);
