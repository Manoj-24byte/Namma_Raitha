
'use server';

/**
 * @fileOverview This file defines a flow for fetching weather information.
 * It now uses a direct call to a real weather API for factual data and
 * uses an AI model ONLY for generating a farming tip based on that data.
 *
 * - getWeatherInfo - A function that fetches weather data and a farming tip.
 * - GetWeatherInfoInput - The input type for the getWeatherInfo function.
 * - GetWeatherInfoOutput - The return type for the getWeatherInfo function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'zod';
import { isToday, isTomorrow, format } from 'date-fns';

// Zod schemas for structured data
const GetWeatherInfoInputSchema = z.object({
  city: z.string().describe("The city name to fetch weather for."),
});
export type GetWeatherInfoInput = z.infer<typeof GetWeatherInfoInputSchema>;

const HourForecastSchema = z.object({
  hour: z.string(),
  isCurrent: z.boolean(),
  condition: z.string(),
  temp: z.string(),
});

const DayForecastSchema = z.object({
  day: z.string(),
  condition: z.string(),
  high: z.string(),
  low: z.string(),
});

const GetWeatherInfoOutputSchema = z.object({
  city: z.string(),
  current: z.object({
    temp: z.string(),
    condition: z.string(),
    humidity: z.string(),
    wind: z.string(),
  }),
  hourlyForecast: z.array(HourForecastSchema),
  dailyForecast: z.array(DayForecastSchema),
  farmingTip: z.string(),
});
export type GetWeatherInfoOutput = z.infer<typeof GetWeatherInfoOutputSchema>;


// This is the main exported function that will be called by the client
export async function getWeatherInfo(input: GetWeatherInfoInput): Promise<GetWeatherInfoOutput> {
  // Directly fetch real weather data from the weather API
  const apiKey = process.env.WEATHER_API_KEY || '8a3637651834479998f121402242109'; // Use environment variable or fallback to the key
  const apiUrl = `https://api.weatherapi.com/v1/forecast.json?key=${apiKey}&q=${input.city}&days=5&aqi=no&alerts=no`;

  const weatherResponse = await fetch(apiUrl);
  if (!weatherResponse.ok) {
    throw new Error(`Failed to fetch weather data: ${weatherResponse.statusText}`);
  }
  const weatherData = await weatherResponse.json();

  // Process the raw API data into the required format
  const { location, current, forecast } = weatherData;

  const currentHour = new Date().getHours();

  // Combine today's and tomorrow's hours, then filter for the next 8 sequential hours
  const allHours = [
      ...forecast.forecastday[0].hour,
      ...forecast.forecastday[1].hour,
  ];

  const upcomingHours = allHours
      .filter(hour => new Date(hour.time_epoch * 1000).getHours() >= currentHour)
      .slice(0, 8);
  
  const hourlyForecast = upcomingHours.map((hour, index) => ({
      hour: index === 0 ? 'Now' : format(new Date(hour.time), 'h a'),
      isCurrent: index === 0,
      condition: hour.condition.text,
      temp: `${Math.round(hour.temp_c)}°C`,
  }));

  const dailyForecast = forecast.forecastday.slice(0, 5).map((dayData: any, index: number) => {
    // Correctly parse date to avoid timezone issues. Appending 'T00:00:00' treats it as local time.
    const date = new Date(dayData.date + 'T00:00:00');
    let dayName = format(date, 'EEE'); // Default to 'Mon', 'Tue', etc.
    if (isToday(date)) dayName = 'Today';
    if (isTomorrow(date)) dayName = 'Tomorrow';

    return {
      day: dayName,
      condition: dayData.day.condition.text,
      high: `${Math.round(dayData.day.maxtemp_c)}°C`,
      low: `${Math.round(dayData.day.mintemp_c)}°C`,
    };
  });

  // Now, use the AI *only* to generate the farming tip based on the real data
  const tipGenerationPrompt = ai.definePrompt({
    name: 'generateFarmingTip',
    input: { schema: z.object({ forecast: z.any() }) },
    output: { schema: z.object({ tip: z.string() }) },
    prompt: `Based on the following 5-day weather forecast for a farmer in India, provide a concise and relevant farming tip (1-2 sentences). Weather: {{{JSON.stringify forecast}}}`,
  });

  const tipResult = await tipGenerationPrompt({ forecast: dailyForecast });
  const farmingTip = tipResult.output?.tip || "Check local advisories for specific crop recommendations.";

  // Assemble and return the final, accurate data structure
  return {
    city: location.name,
    current: {
      temp: `${Math.round(current.temp_c)}°C`,
      condition: current.condition.text,
      humidity: `${current.humidity}%`,
      wind: `${Math.round(current.wind_kph)} km/h`,
    },
    hourlyForecast,
    dailyForecast,
    farmingTip,
  };
}
