
'use server';

/**
 * @fileOverview This file defines a Genkit flow for fetching weather information and farming tips.
 *
 * - getWeatherInfo - A function that fetches weather data and a farming tip based on geolocation.
 * - GetWeatherInfoInput - The input type for the getWeatherInfo function.
 * - GetWeatherInfoOutput - The return type for the getWeatherInfo function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'zod';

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

const DayForecastSchema = z.object({
    day: z.string().describe("The day of the week (e.g., 'Today', 'Tomorrow', 'Mon')."),
    condition: z.string().describe("The predominant weather condition for the day."),
    high: z.string().describe("The high temperature for the day (e.g., '32°C')."),
    low: z.string().describe("The low temperature for the day (e.g., '22°C')."),
});

const GetWeatherInfoOutputSchema = z.object({
  city: z.string().describe('The city name for the given coordinates.'),
  currentDateTime: z.string().describe("The current localized date and time (e.g., 'Saturday, September 21, 9:15 PM')."),
  current: z.object({
    temp: z.string().describe("The current temperature (e.g., '29°C')."),
    condition: z.string().describe("The current weather condition (e.g., 'Sunny', 'Clear')."),
    humidity: z.string().describe("The current humidity (e.g., '45%')."),
    wind: z.string().describe("The current wind speed (in km/h)."),
  }),
  hourlyForecast: z.array(HourForecastSchema).describe('An 8-hour weather forecast, starting from the current hour.'),
  dailyForecast: z.array(DayForecastSchema).describe('A 5-day weather forecast.'),
  farmingTip: z.string().describe('A crop-specific farming tip based on the weather.'),
});
export type GetWeatherInfoOutput = z.infer<typeof GetWeatherInfoOutputSchema>;


const getCurrentWeather = ai.defineTool(
    {
        name: 'getCurrentWeather',
        description: 'Get the current weather and forecast for a given location.',
        inputSchema: z.object({
            latitude: z.number(),
            longitude: z.number(),
        }),
        outputSchema: GetWeatherInfoOutputSchema.omit({ farmingTip: true }), // The tool provides data, AI provides the tip
    },
    async ({ latitude, longitude }) => {
        const apiKey = process.env.RAPIDAPI_WEATHER_KEY;
        if (!apiKey) {
            throw new Error('RapidAPI Weather Key is not configured.');
        }

        const options = {
            method: 'GET',
            headers: {
                'x-rapidapi-host': 'open-weather13.p.rapidapi.com',
                'x-rapidapi-key': apiKey,
            },
        };
        
        const [currentWeatherResponse, forecastResponse] = await Promise.all([
             fetch(`https://open-weather13.p.rapidapi.com/latlon/${latitude}/${longitude}?lang=EN`, options),
             fetch(`https://open-weather13.p.rapidapi.com/fivedaysforcast/${latitude}/${longitude}?lang=EN`, options)
        ]);

        if (!currentWeatherResponse.ok) {
            console.log("Raw current weather response error:", await currentWeatherResponse.text());
            throw new Error(`Current weather API request failed with status ${currentWeatherResponse.status}`);
        }
         if (!forecastResponse.ok) {
            console.log("Raw forecast response error:", await forecastResponse.text());
            throw new Error(`Forecast API request failed with status ${forecastResponse.status}`);
        }
        
        const currentData = await currentWeatherResponse.json();
        const forecastData = await forecastResponse.json();
        
        // The API returns timezone as a string like "Asia/Kolkata" or just an offset in seconds.
        // Prefer the name for Intl.DateTimeFormat
        const timeZone = forecastData.city?.timezone_name || 'UTC';
        
        const currentLocalDate = new Date();

        const currentDateTime = new Intl.DateTimeFormat('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
            hour12: true,
            timeZone,
        }).format(currentLocalDate);

        
        // HOURLY FORECAST
        const hourlyForecast: z.infer<typeof HourForecastSchema>[] = forecastData.list.slice(0, 8).map((item: any) => {
             const localDate = new Date(item.dt * 1000);
             return {
                hour: localDate.toLocaleTimeString('en-US', { hour: 'numeric', hour12: true, timeZone }),
                condition: item.weather[0]?.main || 'Cloudy',
                temp: `${Math.round(item.main.temp)}°C`,
            };
        });

        // DAILY FORECAST - DEFINITIVE FIX
        const dailyData = forecastData.list.reduce((acc: any, item: any) => {
            const itemDate = new Date(item.dt * 1000);
            
            // Generate a 'YYYY-MM-DD' key for the local timezone of the forecast
            const formatter = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' });
            const dayKey = formatter.format(itemDate);
            
            if (!acc[dayKey]) {
                acc[dayKey] = {
                    temps: [],
                    conditions: {},
                    dateObj: itemDate, // Store the first date object for this day
                };
            }
            acc[dayKey].temps.push(item.main.temp);
            const condition = item.weather[0].main;
            acc[dayKey].conditions[condition] = (acc[dayKey].conditions[condition] || 0) + 1;
            return acc;
        }, {});

        const today = new Date();
        const todayKey = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(today);
        
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        const tomorrowKey = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(tomorrow);


        const dailyForecast = Object.keys(dailyData).slice(0, 5).map(dayKey => {
            const { dateObj, temps, conditions } = dailyData[dayKey];
            
            let dayName: string;
            if (dayKey === todayKey) {
                dayName = 'Today';
            } else if (dayKey === tomorrowKey) {
                dayName = 'Tomorrow';
            } else {
                dayName = dateObj.toLocaleDateString('en-US', { weekday: 'short', timeZone });
            }

            const mostCommonCondition = Object.keys(conditions).reduce((a, b) => conditions[a] > conditions[b] ? a : b, 'Cloudy');

            return {
                day: dayName,
                condition: mostCommonCondition,
                high: `${Math.round(Math.max(...temps))}°C`,
                low: `${Math.round(Math.min(...temps))}°C`,
            };
        });


        return {
            city: forecastData.city?.name || currentData.name || 'Unknown Location',
            currentDateTime,
            current: {
                temp: `${Math.round(currentData.main.temp)}°C`,
                condition: currentData.weather[0]?.main || 'Cloudy',
                humidity: `${currentData.main.humidity}%`,
                wind: `${Math.round(currentData.wind.speed * 3.6)} km/h`,
            },
            hourlyForecast: [
                { hour: 'Now', condition: currentData.weather[0]?.main || 'Cloudy', temp: `${Math.round(currentData.main.temp)}°C` },
                ...hourlyForecast.slice(1,8) // Use slice(1,8) to get next 7 hours
            ],
            dailyForecast,
        };
    }
);


export async function getWeatherInfo(input: GetWeatherInfoInput): Promise<GetWeatherInfoOutput> {
    return getWeatherInfoFlow(input);
}

const prompt = ai.definePrompt({
  name: 'getWeatherInfoPrompt',
  tools: [getCurrentWeather],
  input: {schema: GetWeatherInfoInputSchema},
  output: {schema: GetWeatherInfoOutputSchema},
  prompt: `You are a helpful weather and agriculture assistant. 
  
  First, get the weather forecast for the user's location (Latitude: {{{latitude}}}, Longitude: {{{longitude}}}) by calling the 'getCurrentWeather' tool.
  
  Then, using the weather data returned from the tool, provide a relevant, crop-specific farming tip. For example, if it is going to rain, suggest preparing for drainage. If it is sunny, suggest irrigation schedules.
  
  Finally, combine the weather data from the tool with your generated farming tip into a single response. Ensure all fields from the output schema are present.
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
