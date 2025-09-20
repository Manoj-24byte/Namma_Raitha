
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
    day: z.string().describe("The day of the week (e.g., 'Mon', 'Tuesday')."),
    condition: z.string().describe("The predominant weather condition for the day."),
    high: z.string().describe("The high temperature for the day (e.g., '32°C')."),
    low: z.string().describe("The low temperature for the day (e.g., '22°C')."),
});

const GetWeatherInfoOutputSchema = z.object({
  city: z.string().describe('The city name for the given coordinates.'),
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
        
        // Fetch Current Weather and 5-day forecast
        const [currentWeatherResponse, forecastResponse] = await Promise.all([
             fetch(`https://open-weather13.p.rapidapi.com/latlon/${latitude}/${longitude}?lang=EN`, options),
             fetch(`https://open-weather13.p.rapidapi.com/fivedaysforcast/${latitude}/${longitude}?lang=EN`, options)
        ]);

        if (!currentWeatherResponse.ok) {
            throw new Error(`Current weather API request failed with status ${currentWeatherResponse.status}: ${await currentWeatherResponse.text()}`);
        }
         if (!forecastResponse.ok) {
            throw new Error(`Forecast API request failed with status ${forecastResponse.status}: ${await forecastResponse.text()}`);
        }
        
        const currentData = await currentWeatherResponse.json();
        const forecastData = await forecastResponse.json();
        
        console.log('=============== RAW API DATA START ===============');
        console.log('RAW CURRENT DATA:', JSON.stringify(currentData, null, 2));
        console.log('RAW FORECAST DATA:', JSON.stringify(forecastData, null, 2));
        console.log('================ RAW API DATA END ================');


        const timezoneOffsetSeconds = forecastData.city?.timezone || 0;
        
        const city = forecastData.city?.name || currentData.name || 'Unknown Location';
        
        const toLocalTime = (dt: number) => new Date((dt + timezoneOffsetSeconds) * 1000);

        const hourlyForecast: z.infer<typeof HourForecastSchema>[] = forecastData.list.slice(0, 12).map((item: any) => {
             const localDate = toLocalTime(item.dt);
             return {
                hour: localDate.toLocaleTimeString('en-US', { hour: 'numeric', hour12: true, timeZone: 'UTC' }),
                condition: item.weather[0]?.main || 'Cloudy',
                temp: `${Math.round(item.main.temp)}°C`,
            };
        });
        
        hourlyForecast.unshift({
             hour: 'Now',
             condition: currentData.weather[0]?.main || 'Cloudy',
             temp: `${Math.round(currentData.main.temp)}°C`,
        });


        // =================================================================
        // CORRECTED DAILY FORECAST LOGIC (FINAL ATTEMPT)
        // =================================================================
        const dailyData: { [key: string]: { highs: number[], lows: number[], conditions: { [key:string]: number } } } = {};
        
        forecastData.list.forEach((item: any) => {
            const localDate = toLocalTime(item.dt);
            // This is the corrected way to generate a local date key
            const dayKey = `${localDate.getFullYear()}-${(localDate.getMonth() + 1).toString().padStart(2, '0')}-${localDate.getDate().toString().padStart(2, '0')}`;
            
            if (!dailyData[dayKey]) {
                dailyData[dayKey] = { highs: [], lows: [], conditions: {} };
            }
            dailyData[dayKey].highs.push(item.main.temp_max);
            dailyData[dayKey].lows.push(item.main.temp_min);
            const condition = item.weather[0].main;
            dailyData[dayKey].conditions[condition] = (dailyData[dayKey].conditions[condition] || 0) + 1;
        });

        // Determine the local "today"
        const today = new Date();
        // Adjust "today" to the location's timezone for accurate comparison
        today.setSeconds(today.getSeconds() + timezoneOffsetSeconds);
        const todayKey = `${today.getUTCFullYear()}-${(today.getUTCMonth() + 1).toString().padStart(2, '0')}-${today.getUTCDate().toString().padStart(2, '0')}`;

        const dailyForecast: z.infer<typeof DayForecastSchema>[] = Object.keys(dailyData).slice(0, 5).map((dayKey) => {
             // Create date object from key, ensuring it's treated as local, not UTC
            const dateParts = dayKey.split('-').map(Number);
            const dateObj = new Date(dateParts[0], dateParts[1] - 1, dateParts[2]);

            let dayName: string;
            
            if (dayKey === todayKey) {
                dayName = 'Today';
            } else {
                 dayName = dateObj.toLocaleDateString('en-US', { weekday: 'short' });
            }

            const mostCommonCondition = Object.keys(dailyData[dayKey].conditions).reduce((a, b) => dailyData[dayKey].conditions[a] > dailyData[dayKey].conditions[b] ? a : b, 'Cloudy');

            return {
                day: dayName,
                condition: mostCommonCondition,
                high: `${Math.round(Math.max(...dailyData[dayKey].highs))}°C`,
                low: `${Math.round(Math.min(...dailyData[dayKey].lows))}°C`,
            };
        });


        return {
            city: city,
            current: {
                temp: `${Math.round(currentData.main.temp)}°C`,
                condition: currentData.weather[0]?.main || 'Cloudy',
                humidity: `${currentData.main.humidity}%`,
                wind: `${Math.round(currentData.wind.speed * 3.6)} km/h`,
            },
            hourlyForecast,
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

    
