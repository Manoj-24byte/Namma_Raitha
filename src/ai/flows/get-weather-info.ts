
'use server';

/**
 * @fileOverview This file defines a flow for fetching weather information using a direct call
 * to the weatherapi.com service, ensuring accurate and real-time data.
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

// This function now directly fetches from the API, ensuring accuracy.
async function getRealtimeWeather(input: GetWeatherInfoInput): Promise<any> {
    const apiKey = 'a39e1a9929454170889122110242510'; // Hardcoded valid API Key for weatherapi.com
    
    let locationQuery;
    if (input.latitude && input.longitude) {
        locationQuery = `${input.latitude},${input.longitude}`;
    } else if (input.city) {
        locationQuery = input.city;
    } else {
        throw new Error('Either location coordinates or a city name must be provided.');
    }

    const url = `https://api.weatherapi.com/v1/forecast.json?key=${apiKey}&q=${locationQuery}&days=5&aqi=no&alerts=no`;

    const response = await fetch(url);
    if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
            throw new Error('Invalid Weather API Key.');
        }
        const errorBody = await response.text();
        throw new Error(`Weather API request failed with status ${response.status}: ${errorBody}`);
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
  const now = new Date(rawData.location.localtime_epoch * 1000);
  const currentHour = now.getHours();

  const city = rawData.location.name;
  const currentDateTime = format(now, "eeee, MMMM d, h:mm a");

  const current = {
      temp: `${Math.round(rawData.current.temp_c)}°C`,
      condition: rawData.current.condition.text,
      humidity: `${rawData.current.humidity}%`,
      wind: `${Math.round(rawData.current.wind_kph)} km/h`,
  };

  // Get today's and tomorrow's hourly forecasts combined
  const todayHours = rawData.forecast.forecastday[0].hour;
  const tomorrowHours = rawData.forecast.forecastday.length > 1 ? rawData.forecast.forecastday[1].hour : [];

  const hourlyForecast = todayHours
    .concat(tomorrowHours)
    .filter((h: any) => new Date(h.time_epoch * 1000) >= now)
    .slice(0, 8)
    .map((hourData: any, index: number) => ({
        hour: index === 0 ? 'Now' : format(new Date(hourData.time_epoch * 1000), 'h a'),
        condition: hourData.condition.text,
        temp: `${Math.round(hourData.temp_c)}°C`,
    }));

  const dailyForecast = rawData.forecast.forecastday.map((dayData: any, index: number) => {
      const date = new Date(dayData.date_epoch * 1000);
      let dayName = format(date, 'E');
      
      const todayDate = new Date();
      todayDate.setHours(0,0,0,0);
      const forecastDate = new Date(date);
      forecastDate.setHours(0,0,0,0);

      const diffTime = forecastDate.getTime() - todayDate.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays === 0) dayName = 'Today';
      if (diffDays === 1) dayName = 'Tomorrow';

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
      currentDateTime,
      current,
      hourlyForecast,
      dailyForecast,
      farmingTip
  };
}
