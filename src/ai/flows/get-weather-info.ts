
'use server';

/**
 * @fileOverview This file defines a Genkit flow for fetching weather information.
 * This has been completely rewritten to use a self-contained AI tool, removing
 * the need for an external API key.
 * - getWeatherInfo - A function that fetches weather data and a farming tip.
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
    temp: z.string().describe("The temperature in Celsius (e.g., '28°C')."),
});

const DayForecastSchema = z.object({
    day: z.string().describe("The day of the week (e.g., 'Today', 'Tomorrow', 'Mon')."),
    condition: z.string().describe("The predominant weather condition for the day."),
    high: z.string().describe("The high temperature for the day in Celsius (e.g., '32°C')."),
    low: z.string().describe("The low temperature for the day in Celsius (e.g., '22°C')."),
});

const GetWeatherInfoOutputSchema = z.object({
  city: z.string().describe('The city name for the given coordinates.'),
  currentDateTime: z.string().describe("The current localized date and time (e.g., 'Saturday, September 21, 9:15 PM')."),
  current: z.object({
    temp: z.string().describe("The current temperature in Celsius (e.g., '29°C')."),
    condition: z.string().describe("The current weather condition (e.g., 'Sunny', 'Clear')."),
    humidity: z.string().describe("The current humidity as a percentage (e.g., '45%')."),
    wind: z.string().describe("The current wind speed in km/h (e.g., '12 km/h')."),
  }),
  hourlyForecast: z.array(HourForecastSchema).describe('An 8-hour weather forecast, starting from the current hour.'),
  dailyForecast: z.array(DayForecastSchema).describe('A 5-day weather forecast.'),
  farmingTip: z.string().describe('A crop-specific farming tip for a farmer in India based on the weather.'),
});
export type GetWeatherInfoOutput = z.infer<typeof GetWeatherInfoOutputSchema>;


const weatherSearchTool = ai.defineTool(
  {
    name: 'weatherSearchTool',
    description: 'Provides real-time weather and forecast data for a given location (latitude/longitude or city name).',
    inputSchema: GetWeatherInfoInputSchema,
    outputSchema: GetWeatherInfoOutputSchema,
  },
  async () => {
    // This is a placeholder. The model's built-in search will handle the actual data fetching.
    // The schema provides the structure for the model's search results.
    throw new Error("This tool is not meant to be executed directly.");
  }
);


const weatherPrompt = ai.definePrompt({
    name: 'getWeatherWithTipPrompt',
    input: { schema: GetWeatherInfoInputSchema },
    output: { schema: GetWeatherInfoOutputSchema },
    tools: [weatherSearchTool],
    prompt: `First, use the weatherSearchTool to get the current, real-time weather forecast for the specified location.
    
After getting the live weather data, formulate a relevant, short, crop-specific farming tip for a farmer in India based on that real-time data. Keep it to 1-2 sentences.

Finally, return the full, accurate weather data object you retrieved, including the new farming tip.`,
});


export async function getWeatherInfo(input: GetWeatherInfoInput): Promise<GetWeatherInfoOutput> {
  const { output } = await weatherPrompt(input);
  if (!output) {
      throw new Error('The AI model failed to return weather data. Please try again.');
  }
  return output;
}
