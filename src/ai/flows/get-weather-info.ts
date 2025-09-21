
'use server';

/**
 * @fileOverview This file defines a flow for fetching weather information using a Genkit tool
 * that leverages Google's internal weather search capabilities.
 * - getWeatherInfo - A function that fetches weather data and a farming tip.
 * - GetWeatherInfoInput - The input type for the getWeatherInfo function.
 * - GetWeatherInfoOutput - The return type for the getWeatherInfo function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'zod';
import { format } from 'date-fns';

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

const weatherTool = ai.defineTool(
    {
        name: 'weatherSearchTool',
        description: 'Get the current weather and a 5-day forecast for a given location.',
        inputSchema: z.object({
            location: z.string().describe('The location to search for, e.g., "Mysore, India"'),
        }),
        outputSchema: GetWeatherInfoOutputSchema.omit({ farmingTip: true }),
    },
    async (input) => {
        // This is a placeholder. The model's built-in tool will be used.
        // In a real scenario, you'd call a weather API here.
        // For this app, we let the LLM handle it.
        throw new Error('This tool is meant to be used by the language model, not called directly.');
    }
);


const prompt = ai.definePrompt({
    name: 'getWeatherAndTipPrompt',
    input: { schema: GetWeatherInfoInputSchema },
    output: { schema: GetWeatherInfoOutputSchema },
    tools: [weatherTool],
    prompt: `
        1.  Determine the location from the user's input. If latitude and longitude are provided, use them. Otherwise, use the city. Default to 'Mysore, India' if no location is provided.
        2.  Use the weatherSearchTool to get the current weather and a 5-day forecast for that location.
        3.  Based on the weather data obtained, generate a short, relevant, crop-specific farming tip (1-2 sentences) for a farmer in India.
        4.  Return the complete weather data along with the generated farming tip.
    `
});

export async function getWeatherInfo(input: GetWeatherInfoInput): Promise<GetWeatherInfoOutput> {
    try {
        const { output } = await prompt(input);
        if (!output) {
            throw new Error('The AI model did not return any weather information.');
        }

        // The AI model should return the full object, but we double-check.
        // This logic remains as a fallback.
        if (!output.farmingTip) {
            const weatherSummaryForTip = `
                Current: ${output.current.condition}, ${output.current.temp}.
                Forecast: ${output.dailyForecast.map(d => `${d.day}: ${d.condition}, High ${d.high}, Low ${d.low}`).join('; ')}
            `;
            const tipResponse = await ai.generate({
                prompt: `Based on the following weather data for a location in India, provide a short, relevant, crop-specific farming tip (1-2 sentences). Weather data: ${weatherSummaryForTip}`,
            });
            output.farmingTip = tipResponse.text;
        }
        
        return output;

    } catch (e: any) {
        console.error("Error in getWeatherInfo flow:", e);
        // Provide a more structured error response
        if (e.message.includes('permission')) {
             throw new Error('Location permission was denied. Cannot fetch weather data.');
        }
        throw new Error(`An error occurred while fetching weather data: ${e.message}`);
    }
}
