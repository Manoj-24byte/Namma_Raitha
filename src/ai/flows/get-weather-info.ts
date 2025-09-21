
'use server';

/**
 * @fileOverview This file defines a Genkit flow for fetching weather information and farming tips.
 * This has been completely rewritten to ensure date and timezone accuracy.
 * - getWeatherInfo - A function that fetches weather data and a farming tip based on geolocation or city.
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
        description: 'Get the current weather and forecast for a given location by lat/lon or city name.',
        inputSchema: GetWeatherInfoInputSchema,
        outputSchema: GetWeatherInfoOutputSchema.omit({ farmingTip: true }), // The tool provides data, AI provides the tip
    },
    async ({ latitude, longitude, city }) => {
        const apiKey = process.env.RAPIDAPI_WEATHER_KEY;
        if (!apiKey) {
            throw new Error('RapidAPI Weather Key is not configured. Please add it to your .env file.');
        }

        const options = {
            method: 'GET',
            headers: {
                'x-rapidapi-host': 'open-weather13.p.rapidapi.com',
                'x-rapidapi-key': apiKey,
            },
        };
        
        let weatherUrl: string;
        let forecastUrl: string;

        if (latitude && longitude) {
            weatherUrl = `https://open-weather13.p.rapidapi.com/latlon/${latitude}/${longitude}?lang=EN`;
            forecastUrl = `https://open-weather13.p.rapidapi.com/fivedaysforecast/${latitude}/${longitude}?lang=EN`;
        } else if (city) {
            const encodedCity = encodeURIComponent(city);
            weatherUrl = `https://open-weather13.p.rapidapi.com/city/${encodedCity}?lang=EN`;
            forecastUrl = `https://open-weather13.p.rapidapi.com/fivedaysforecast/${encodedCity}?lang=EN`;
        } else {
            throw new Error('Either latitude/longitude or a city must be provided.');
        }
        
        const [currentWeatherResponse, forecastResponse] = await Promise.all([
             fetch(weatherUrl, options),
             fetch(forecastUrl, options)
        ]);

        if (currentWeatherResponse.status === 403 || forecastResponse.status === 403) {
            throw new Error("Invalid RapidAPI Weather Key. Please check your .env file.");
        }
        if (!currentWeatherResponse.ok) {
            console.error("Raw current weather response error:", await currentWeatherResponse.text());
            throw new Error(`Current weather API request failed with status ${currentWeatherResponse.status}`);
        }
         if (!forecastResponse.ok) {
            console.error("Raw forecast response error:", await forecastResponse.text());
            throw new Error(`Forecast API request failed with status ${forecastResponse.status}`);
        }
        
        const currentData = await currentWeatherResponse.json();
        const forecastData = await forecastResponse.json();
        
        // Use the IANA timezone name from the API if available, otherwise default to UTC.
        // This is the key fix for all date/time issues.
        const timeZone = forecastData.city?.timezone_name || 'UTC';
        
        const currentDateTime = new Intl.DateTimeFormat('en-US', {
            dateStyle: 'long',
            timeStyle: 'short',
            timeZone,
        }).format(new Date());

        // HOURLY FORECAST
        const hourlyForecast: z.infer<typeof HourForecastSchema>[] = forecastData.list.slice(0, 8).map((item: any) => {
             const localDate = new Date(item.dt * 1000);
             return {
                hour: localDate.toLocaleTimeString('en-US', { hour: 'numeric', hour12: true, timeZone }),
                condition: item.weather[0]?.main || 'Cloudy',
                temp: `${Math.round(item.main.temp)}°C`,
            };
        });

        // DAILY FORECAST
        const dailyData = forecastData.list.reduce((acc: any, item: any) => {
            const localDate = new Date(item.dt * 1000);
            // Use en-CA format (YYYY-MM-DD) for reliable date keying
            const dayKey = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(localDate);
            
            if (!acc[dayKey]) {
                acc[dayKey] = {
                    temps: [],
                    conditions: {},
                    dateObj: localDate, 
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

        const dailyForecast = Object.keys(dailyData).sort().slice(0, 5).map(dayKey => {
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
                ...hourlyForecast.slice(1,8)
            ],
            dailyForecast,
        };
    }
);


export async function getWeatherInfo(input: GetWeatherInfoInput): Promise<GetWeatherInfoOutput> {
    return getWeatherInfoFlow(input);
}


const getWeatherInfoFlow = ai.defineFlow(
  {
    name: 'getWeatherInfoFlow',
    inputSchema: GetWeatherInfoInputSchema,
    outputSchema: GetWeatherInfoOutputSchema,
  },
  async (input) => {
    // 1. Call the tool directly to get structured weather data.
    const weatherData = await getCurrentWeather(input);

    if (!weatherData) {
      throw new Error('Failed to retrieve weather data from the external API.');
    }

    // 2. Use a simple generate call to create the farming tip.
    const { text: farmingTip } = await ai.generate({
      prompt: `Based on the following weather data, provide a relevant, short, crop-specific farming tip for a farmer in India. Keep it to 1-2 sentences.
      
      Weather Data:
      - Current Condition: ${weatherData.current.condition}
      - Temperature: ${weatherData.current.temp}
      - Humidity: ${weatherData.current.humidity}
      - Forecast: ${weatherData.dailyForecast.map(d => `${d.day}: ${d.condition}`).join(', ')}`,
      output: { format: 'text' },
    });

    if (!farmingTip) {
      throw new Error('Failed to generate a farming tip from the AI model.');
    }

    // 3. Combine the data from the tool and the generated tip and return it.
    return {
      ...weatherData,
      farmingTip: farmingTip,
    };
  }
);
