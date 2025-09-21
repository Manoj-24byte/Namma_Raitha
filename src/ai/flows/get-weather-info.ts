
'use server';

/**
 * @fileOverview This file defines a flow for fetching weather information using a Genkit tool
 * that leverages the underlying model's weather search capabilities. This is more robust
 * and does not require external API keys.
 *
 * - getWeatherInfo - A function that fetches weather data and a farming tip.
 * - GetWeatherInfoInput - The input type for the getWeatherInfo function.
 * - GetWeatherInfoOutput - The return type for the getWeatherInfo function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'zod';
import {weatherSearchTool} from '@genkit-ai/googleai/tools';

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


const getWeatherInfoPrompt = ai.definePrompt(
  {
    name: 'getWeatherInfoPrompt',
    tools: [weatherSearchTool],
    input: { schema: GetWeatherInfoInputSchema },
    output: { schema: GetWeatherInfoOutputSchema },
    prompt: `
      You are a helpful weather assistant for farmers in India.
      First, use the weatherSearchTool to find the weather for the user's location.
      The user is at latitude: {{{latitude}}}, longitude: {{{longitude}}}. If lat/lon are not provided, use the city: {{{city}}}.
      
      Based on the tool's output, provide the following information:
      1.  The city name.
      2.  The current conditions (temperature, condition, humidity, wind).
      3.  An 8-hour hourly forecast, starting from now.
      4.  A 5-day daily forecast.
      5.  Generate a concise, crop-specific farming tip (1-2 sentences) for a farmer in India based on the weather forecast.
    `,
  }
);


export async function getWeatherInfo(input: GetWeatherInfoInput): Promise<GetWeatherInfoOutput> {
  const { output } = await getWeatherInfoPrompt(input);
  if (!output) {
    throw new Error('Failed to get weather information from the AI model.');
  }
  return output;
}
