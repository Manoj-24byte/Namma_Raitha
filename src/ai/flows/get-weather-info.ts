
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
    condition: z.string().describe("The current weather condition (e.g., 'Sunny')."),
    humidity: z.string().describe("The current humidity (e.g., '45%')."),
    wind: z.string().describe("The current wind speed (e.g., '12 km/h')."),
  }),
  hourlyForecast: z.array(HourForecastSchema).length(12).describe('A 12-hour weather forecast, starting from the current hour.'),
  farmingTip: z.string().describe('A crop-specific farming tip based on the weather.'),
});
export type GetWeatherInfoOutput = z.infer<typeof GetWeatherInfoOutputSchema>;

export async function getWeatherInfo(input: GetWeatherInfoInput): Promise<GetWeatherInfoOutput> {
    return getWeatherInfoFlow(input);
}


// Mock implementation of a tool that would call a real weather API
const getCurrentWeather = ai.defineTool(
    {
        name: 'getCurrentWeather',
        description: 'Get the current weather and a 12-hour forecast for a given location.',
        inputSchema: z.object({
            latitude: z.number(),
            longitude: z.number(),
            currentTime: z.string(),
        }),
        outputSchema: GetWeatherInfoOutputSchema.omit({ farmingTip: true }),
    },
    async ({ latitude, longitude, currentTime }) => {
        // In a real app, this would call a weather API like OpenWeatherMap.
        // For this example, we'll return realistic mock data.
        const currentHour = new Date().getHours();
        const getHourLabel = (offset: number) => {
            if (offset === 0) return 'Now';
            let hour = (currentHour + offset) % 24;
            const ampm = hour >= 12 ? 'PM' : 'AM';
            hour = hour % 12;
            hour = hour ? hour : 12; // the hour '0' should be '12'
            return `${hour} ${ampm}`;
        }
        
        return {
            city: 'Bengaluru',
            current: {
                temp: '24°C',
                condition: 'Partly Cloudy',
                humidity: '78%',
                wind: '10 km/h',
            },
            hourlyForecast: Array.from({ length: 12 }, (_, i) => ({
                hour: getHourLabel(i),
                condition: i < 2 ? 'Partly Cloudy' : (i < 5 ? 'Cloudy' : 'Rainy'),
                temp: `${24 - i}°C`,
            }))
        };
    }
);


const prompt = ai.definePrompt({
  name: 'getWeatherInfoPrompt',
  tools: [getCurrentWeather],
  input: {schema: z.object({
    latitude: z.number(),
    longitude: z.number(),
    currentTime: z.string(),
  })},
  output: {schema: GetWeatherInfoOutputSchema},
  prompt: `You are a helpful weather and agriculture assistant. 
  
  1. First, call the 'getCurrentWeather' tool to get the real-time weather data for the user's location (Latitude: {{{latitude}}}, Longitude: {{{longitude}}}) and current time ({{{currentTime}}}).
  2. Once you have the weather data, generate a relevant, crop-specific farming tip based on the provided forecast. For example, if it is going to rain, suggest preparing for drainage.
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
    const currentTime = new Date().toLocaleString('en-US', { hour: 'numeric', minute: 'numeric', hour12: true });
    const {output} = await prompt({...input, currentTime});
    return output!;
  }
);
