
'use server';

/**
 * @fileOverview This file defines a Genkit flow for fetching weather information and farming tips.
 *
 * - getWeatherInfo - A function that fetches weather data and a farming tip based on geolocation.
 * - GetWeatherInfoInput - The input type for the getWeatherInfo function.
 * - GetWeatherInfoOutput - The return type for the getWeatherInfo function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GetWeatherInfoInputSchema = z.object({
  latitude: z.number().describe('The latitude of the user.'),
  longitude: z.number().describe('The longitude of the user.'),
  currentTime: z.string().describe("The user's current local time as an ISO string."),
});
export type GetWeatherInfoInput = z.infer<typeof GetWeatherInfoInputSchema>;

const HourForecastSchema = z.object({
    hour: z.string().describe("The hour for the forecast (e.g., 'Now', '8 PM', '9 PM')."),
    condition: z.string().describe("The weather condition (e.g., 'Sunny', 'Cloudy', 'Rainy')."),
    temp: z.string().describe("The temperature (e.g., '28°C')."),
});

const GetWeatherInfoOutputSchema = z.object({
  city: z.string().describe('The city name for the given coordinates.'),
  current: z.object({
    temp: z.string().describe("The current temperature (e.g., '29°C')."),
    condition: z.string().describe("The current weather condition (e.g., 'Sunny', 'Clear')."),
    humidity: z.string().describe("The current humidity (e.g., '45%')."),
    wind: z.string().describe("The current wind speed (e.g., '12 km/h')."),
  }),
  hourlyForecast: z.array(HourForecastSchema).describe('A 12-hour weather forecast, starting from the current hour.'),
  farmingTip: z.string().describe('A crop-specific farming tip based on the weather.'),
});
export type GetWeatherInfoOutput = z.infer<typeof GetWeatherInfoOutputSchema>;

export async function getWeatherInfo(input: GetWeatherInfoInput): Promise<GetWeatherInfoOutput> {
    return getWeatherInfoFlow(input);
}


// This tool now fetches data from the OpenWeatherMap API
const getCurrentWeather = ai.defineTool(
    {
        name: 'getCurrentWeather',
        description: 'Get the current weather and a 12-hour forecast for a given location using the OpenWeatherMap API.',
        inputSchema: z.object({
            latitude: z.number(),
            longitude: z.number(),
            currentTime: z.string().describe("The user's current local time as an ISO string."),
        }),
        outputSchema: GetWeatherInfoOutputSchema.omit({ farmingTip: true }),
    },
    async ({ latitude, longitude, currentTime }) => {
        const apiKey = process.env.OPENWEATHERMAP_API_KEY;

        if (!apiKey || apiKey === "YOUR_API_KEY_HERE") {
             console.error("OpenWeatherMap API key is not configured correctly.");
             throw new Error("OpenWeatherMap API key is not configured. Please add it to the .env file.");
        }

        const handleApiError = (response: Response, service: string) => {
            if (response.status === 401) {
                throw new Error('Authentication failed. Please check your OpenWeatherMap API key. It may be invalid or not yet active.');
            }
            throw new Error(`Failed to fetch ${service} weather. Status: ${response.status}`);
        }

        // 1. Fetch current weather and reverse geocoding for city name
        const currentResponse = await fetch(`https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&units=metric&appid=${apiKey}`);
        if (!currentResponse.ok) handleApiError(currentResponse, 'current');
        const currentData = await currentResponse.json();

        // 2. Fetch hourly forecast (5 day / 3 hour forecast endpoint)
        const forecastResponse = await fetch(`https://api.openweathermap.org/data/2.5/forecast?lat=${latitude}&lon=${longitude}&units=metric&appid=${apiKey}`);
        if (!forecastResponse.ok) handleApiError(forecastResponse, 'forecast');
        const forecastData = await forecastResponse.json();
        
        const getHourLabel = (dt: number, offset: number) => {
            if (offset === 0) return 'Now';
            const date = new Date(dt * 1000);
            let hour = date.getHours();
            const ampm = hour >= 12 ? 'PM' : 'AM';
            hour = hour % 12;
            hour = hour ? hour : 12; // the hour '0' should be '12'
            return `${hour} ${ampm}`;
        }
        
        return {
            city: currentData.name || 'Your Location',
            current: {
                temp: `${Math.round(currentData.main.temp)}°C`,
                condition: currentData.weather[0]?.main || 'N/A',
                humidity: `${currentData.main.humidity}%`,
                wind: `${Math.round(currentData.wind.speed * 3.6)} km/h`, // convert m/s to km/h
            },
            // Take the next 4 forecasts from the 3-hour interval data (12 hours total).
            hourlyForecast: forecastData.list.slice(0, 4).map((item: any, i: number) => ({
                hour: getHourLabel(item.dt, i),
                condition: item.weather[0]?.main || 'N/A',
                temp: `${Math.round(item.main.temp)}°C`,
            }))
        };
    }
);


const prompt = ai.definePrompt({
  name: 'getWeatherInfoPrompt',
  tools: [getCurrentWeather],
  input: {schema: GetWeatherInfoInputSchema},
  output: {schema: GetWeatherInfoOutputSchema},
  prompt: `You are a helpful weather and agriculture assistant. 
  
  1. First, call the 'getCurrentWeather' tool to get the real-time weather data for the user's location (Latitude: {{{latitude}}}, Longitude: {{{longitude}}}) and current time ({{{currentTime}}}).
  2. Once you have the weather data, generate a relevant, crop-specific farming tip based on the provided forecast. For example, if it is going to rain, suggest preparing for drainage. If it is sunny, suggest irrigation schedules.
  3. Finally, return the full weather data object, including your generated farming tip.
  `,
});

const getWeatherInfoFlow = ai.defineFlow(
  {
    name: 'getWeatherInfoFlow',
    inputSchema: GetWeatherInfoInputSchema,
    outputSchema: GetWeatherInfoOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    
    if (!output) {
      throw new Error("Failed to get weather information from the AI model.");
    }
    
    return output;
  }
);
