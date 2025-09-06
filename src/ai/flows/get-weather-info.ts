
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

const prompt = ai.definePrompt({
  name: 'getWeatherInfoPrompt',
  input: {schema: z.object({
    latitude: z.number(),
    longitude: z.number(),
    currentTime: z.string(),
  })},
  output: {schema: GetWeatherInfoOutputSchema},
  prompt: `You are a helpful weather and agriculture assistant. Based on the user's coordinates (Latitude: {{{latitude}}}, Longitude: {{{longitude}}}) and the current time ({{{currentTime}}}), provide the current weather, a 12-hour forecast, and a relevant, crop-specific farming tip. 
  
  Determine the city for the given coordinates. Generate realistic weather data that is plausible for the location and current time. The forecast should logically progress from the current conditions.
  
  For the forecast, provide data for the next 12 hours. The first item should be labeled 'Now' and should match the 'current' weather data. Subsequent hours should be labeled appropriately (e.g., '8 PM', '9 PM', '12 AM'). The conditions should be one of: Sunny, Cloudy, Rainy, Partly Cloudy, Clear.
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
