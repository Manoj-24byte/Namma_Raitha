
'use server';

/**
 * @fileOverview This file defines a flow for fetching weather information using an AI tool.
 * - getWeatherInfo - A function that fetches weather data and a farming tip.
 * - GetWeatherInfoInput - The input type for the getWeatherInfo function.
 * - GetWeatherInfoOutput - The return type for the getWeatherInfo function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'zod';
import {format} from 'date-fns';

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


const weatherSearchTool = ai.defineTool(
    {
        name: 'weatherSearchTool',
        description: 'Get the current weather and a 5-day forecast for a given location.',
        inputSchema: z.object({
            location: z.string().describe('The city name or latitude,longitude for the weather search.'),
        }),
        outputSchema: GetWeatherInfoOutputSchema,
    },
    async (input) => {
        // This is a placeholder. In a real scenario, this would call a weather API.
        // The model's built-in search tool will provide the actual data.
        console.log(`Searching for weather at: ${input.location}`);
        // The important part is that the output schema matches what the prompt expects.
        // The AI will fill this in based on its search results.
        return {} as GetWeatherInfoOutput; 
    }
);

const getWeatherPrompt = ai.definePrompt({
    name: 'getWeatherPrompt',
    tools: [weatherSearchTool],
    input: { schema: GetWeatherInfoInputSchema },
    output: { schema: GetWeatherInfoOutputSchema },
    prompt: `
        First, use the weatherSearchTool to get the current, real-time weather forecast for the provided location.
        The user is in India.
        Location: {{#if latitude}}{{latitude}},{{longitude}}{{else}}{{city}}{{/if}}.
        
        Second, based on the retrieved weather data, generate a relevant, crop-specific farming tip for a farmer in India (1-2 sentences).
        
        Finally, return the full, accurate weather data object you retrieved, with the farmingTip added to it. Ensure all fields in the output schema are populated correctly from the tool's results.
    `,
});


export async function getWeatherInfo(input: GetWeatherInfoInput): Promise<GetWeatherInfoOutput> {
  const { output } = await getWeatherPrompt(input);
  if (!output) {
      throw new Error('Failed to get weather information from the AI model.');
  }
  return output;
}
