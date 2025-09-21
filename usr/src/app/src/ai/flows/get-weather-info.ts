
'use server';

/**
 * @fileOverview This file defines a flow that fetches real-time weather data from weatherapi.com
 * and then uses an AI model to generate a relevant farming tip. This ensures data accuracy while
 * still leveraging AI for valuable insights.
 *
 * - getWeatherInfo - Fetches weather data and generates a farming tip.
 * - GetWeatherInfoInput - The input type for the getWeatherInfo function.
 * - GetWeatherInfoOutput - The return type for the getWeatherInfo function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'zod';
import {format, isToday, isTomorrow} from 'date-fns';

const GetWeatherInfoInputSchema = z.object({
  latitude: z.number().describe('The latitude of the user.').optional(),
  longitude: z.number().describe('The longitude of the user.').optional(),
  city: z.string().describe("The city name to fetch weather for, used as a fallback.").optional(),
});
export type GetWeatherInfoInput = z.infer<typeof GetWeatherInfoInputSchema>;

const HourForecastSchema = z.object({
    hour: z.string().describe("The hour for the forecast (e.g., 'Now', '8 PM', '9 PM')."),
    isCurrent: z.boolean().describe("Set to true only for the current hour's forecast."),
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
  hourlyForecast: z.array(HourForecastSchema).describe('A sequential 8-hour weather forecast, starting from the current hour.'),
  dailyForecast: z.array(DayForecastSchema).describe('A 5-day weather forecast.'),
  farmingTip: z.string().describe('A crop-specific farming tip for a farmer in India based on the weather.'),
});
export type GetWeatherInfoOutput = z.infer<typeof GetWeatherInfoOutputSchema>;

// This function now directly fetches from the API, ensuring accuracy.
async function getRealtimeWeather(input: GetWeatherInfoInput): Promise<any> {
    const apiKey = '011a68b5988a442790d102048242109';
    
    let locationQuery;
    if (input.latitude && input.longitude) {
        locationQuery = `${input.latitude},${input.longitude}`;
    } else if (input.city) {
        locationQuery = input.city;
    } else {
        throw new Error('Either location coordinates or a city name must be provided.');
    }

    const url = `https://api.weatherapi.com/v1/forecast.json?key=${apiKey}&q=${locationQuery}&days=5&aqi=no&alerts=no`;
    
    const response = await fetch(url, { cache: 'no-store' }); // Disable caching

    if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
            throw new Error('Invalid Weather API Key.');
        }
        const errorText = await response.text();
        throw new Error(`Weather API request failed with status ${response.status}: ${errorText}`);
    }
    return await response.json();
}

const generateFarmingTipPrompt = ai.definePrompt({
    name: 'generateFarmingTipPrompt',
    input: { schema: z.object({ weather: z.string() }) },
    output: { schema: z.object({ tip: z.string() }) },
    prompt: `Based on the following weather data for a location in India, provide a short, relevant, crop-specific farming tip (1-2 sentences). Weather data: {{{weather}}}`,
});

export async function getWeatherInfo(input: GetWeatherInfoInput): Promise<GetWeatherInfoOutput> {
  
  const rawData = await getRealtimeWeather(input);

  // Process the raw data into our required format
  const now = new Date();

  const city = rawData.location.name;

  const current = {
      temp: `${Math.round(rawData.current.temp_c)}°C`,
      condition: rawData.current.condition.text,
      humidity: `${rawData.current.humidity}%`,
      wind: `${Math.round(rawData.current.wind_kph)} km/h`,
  };

  // Get today's and tomorrow's hourly forecasts combined
  const todayHours = rawData.forecast.forecastday[0].hour;
  const tomorrowHours = rawData.forecast.forecastday.length > 1 ? rawData.forecast.forecastday[1].hour : [];

  const allHours = todayHours.concat(tomorrowHours);
  
  const hourlyForecast = allHours
    .filter((h: any) => new Date(h.time_epoch * 1000) >= now)
    .slice(0, 8)
    .map((hourData: any, index: number) => ({
        hour: index === 0 ? 'Now' : format(new Date(hourData.time_epoch * 1000), 'h a'),
        isCurrent: index === 0,
        condition: hourData.condition.text,
        temp: `${Math.round(hourData.temp_c)}°C`,
    }));

    const dailyForecast = rawData.forecast.forecastday.map((dayData: any) => {
      // The API provides the date as 'YYYY-MM-DD'. Appending 'T00:00:00' makes it a specific point in time
      // that avoids timezone ambiguities when parsing.
      const date = new Date(dayData.date + 'T00:00:00');

      let dayName;
      if (isToday(date)) {
        dayName = 'Today';
      } else if (isTomorrow(date)) {
        dayName = 'Tomorrow';
      } else {
        dayName = format(date, 'E'); // 'E' gives 'Mon', 'Tue', etc.
      }

      return {
          day: dayName,
          condition: dayData.day.condition.text,
          high: `${Math.round(dayData.day.maxtemp_c)}°C`,
          low: `${Math.round(dayData.day.mintemp_c)}°C`,
      }
  }).slice(0, 5); // Ensure only 5 days


  const weatherSummaryForTip = `
    Current: ${current.condition}, ${current.temp}.
    Forecast: ${dailyForecast.map(d => `${d.day}: ${d.condition}, High ${d.high}, Low ${d.low}`).join('; ')}
  `;

  const { output } = await generateFarmingTipPrompt({ weather: weatherSummaryForTip });
  
  const farmingTip = output?.tip || "Ensure proper irrigation for your crops based on current weather conditions.";

  return {
      city,
      current,
      hourlyForecast,
      dailyForecast,
      farmingTip
  };
}

