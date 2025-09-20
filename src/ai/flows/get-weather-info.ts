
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
  currentDateTime: z.string().describe("The current localized date and time (e.g., 'Saturday, September 21 at 09:15 PM')."),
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
        
        const timezoneOffset = forecastData.city?.timezone ? forecastData.city.timezone : 0;
        
        const toLocalTime = (dt: number) => {
            const date = new Date(dt * 1000);
            const utcTime = date.getTime() + (date.getTimezoneOffset() * 60000);
            return new Date(utcTime + (timezoneOffset * 1000));
        };

        const currentLocalDate = toLocalTime(currentData.dt);

        const currentDateTime = new Intl.DateTimeFormat('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
            hour12: true,
            timeZone: 'UTC', // We are manually applying offset, so treat the created date as UTC
        }).format(currentLocalDate).replace(' at ', ', ');

        
        // HOURLY FORECAST
        const hourlyForecast: z.infer<typeof HourForecastSchema>[] = forecastData.list.slice(0, 8).map((item: any) => {
             const localDate = toLocalTime(item.dt);
             return {
                hour: localDate.toLocaleTimeString('en-US', { hour: 'numeric', hour12: true }),
                condition: item.weather[0]?.main || 'Cloudy',
                temp: `${Math.round(item.main.temp)}°C`,
            };
        });

        // DAILY FORECAST - DEFINITIVE FIX
        const dailyData = forecastData.list.reduce((acc: any, item: any) => {
            const localDate = toLocalTime(item.dt);
            const dayKey = `${localDate.getFullYear()}-${(localDate.getMonth() + 1).toString().padStart(2, '0')}-${localDate.getDate().toString().padStart(2, '0')}`;
            
            if (!acc[dayKey]) {
                acc[dayKey] = {
                    temps: [],
                    conditions: {},
                };
            }
            acc[dayKey].temps.push(item.main.temp);
            const condition = item.weather[0].main;
            acc[dayKey].conditions[condition] = (acc[dayKey].conditions[condition] || 0) + 1;
            return acc;
        }, {});

        const today = new Date(currentLocalDate);
        today.setUTCHours(0, 0, 0, 0);

        const dailyForecast = Object.keys(dailyData).slice(0, 5).map(dayKey => {
            const dateParts = dayKey.split('-').map(Number);
            const dateObj = new Date(Date.UTC(dateParts[0], dateParts[1] - 1, dateParts[2]));
            dateObj.setUTCHours(0,0,0,0);
            
            let dayName: string;
            const timeDiff = dateObj.getTime() - today.getTime();
            const dayDiff = Math.round(timeDiff / (1000 * 3600 * 24));

            if (dayDiff === 0) {
                dayName = 'Today';
            } else if (dayDiff === 1) {
                dayName = 'Tomorrow';
            } else {
                dayName = dateObj.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
            }

            const dayInfo = dailyData[dayKey];
            const mostCommonCondition = Object.keys(dayInfo.conditions).reduce((a, b) => dayInfo.conditions[a] > dayInfo.conditions[b] ? a : b, 'Cloudy');

            return {
                day: dayName,
                condition: mostCommonCondition,
                high: `${Math.round(Math.max(...dayInfo.temps))}°C`,
                low: `${Math.round(Math.min(...dayInfo.temps))}°C`,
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
                ...hourlyForecast.slice(0,7) // Ensure 8 total, including Now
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

    
