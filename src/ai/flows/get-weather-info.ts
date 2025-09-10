
'use server';

/**
 * @fileOverview This file defines a Genkit flow for fetching weather information and farming tips.
 *
 * - getWeatherInfo - A function that fetches weather data and a farming tip based on geolocation.
 * - GetWeatherInfoInput - The input type for the getWeatherInfo function.
 * - GetWeatherInfoOutput - The return type for the getWeatherInfo function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GetWeatherInfoInputSchema = z.object({
  latitude: z.number().describe('The latitude of the user.'),
  longitude: z.number().describe('The longitude of the user.'),
  currentTime: z.string().describe("The user's current local time as an ISO string."),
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
  hourlyForecast: z.array(HourForecastSchema).describe('A 12-hour weather forecast, starting from the current hour.'),
  dailyForecast: z.array(DayForecastSchema).describe('A 7-day weather forecast.'),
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
            currentTime: z.string(),
        }),
        outputSchema: GetWeatherInfoOutputSchema.omit({ farmingTip: true }), // The tool provides data, AI provides the tip
    },
    async ({ latitude, longitude, currentTime }) => {
        // Using a free, public weather API (Open-Meteo) that doesn't require a key.
        const apiUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&hourly=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`;
        
        const response = await fetch(apiUrl);
        if (!response.ok) {
            throw new Error(`Weather API request failed with status ${response.status}`);
        }
        const data = await response.json();

        const mapWeatherCode = (code: number): string => {
            if (code <= 1) return 'Clear';
            if (code <= 3) return 'Partly cloudy';
            if (code <= 48) return 'Cloudy'; // Fog and depositing rime fog
            if (code <= 57) return 'Drizzle';
            if (code <= 67) return 'Rain';
            if (code <= 77) return 'Snow';
            if (code <= 82) return 'Rain showers';
            if (code <= 86) return 'Snow showers';
            if (code >= 95) return 'Thunderstorm';
            return 'Cloudy';
        };
        
        const locationResponse = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`);
        const locationData = await locationResponse.json();
        const address = locationData.address;
        const city = address.town || address.village || address.city || address.county || address.state || 'Unknown Location';


        const clientDate = new Date(currentTime);
        // Find the index in the hourly time array that matches the client's current hour
        const clientHour = clientDate.getHours();
        
        let startIndex = data.hourly.time.findIndex((time: string) => {
            const apiDate = new Date(time);
            return apiDate >= clientDate;
        });

        if (startIndex === -1) {
            // If no future time is found, just use the last few hours of data
            startIndex = data.hourly.time.length - 12;
            if (startIndex < 0) startIndex = 0;
        }

        // Hourly Forecast
        const hourlyForecast: z.infer<typeof HourForecastSchema>[] = data.hourly.time.slice(startIndex, startIndex + 12).map((time: string, index: number) => {
            const date = new Date(time);
            const hour = index === 0 ? 'Now' : date.toLocaleTimeString('en-US', { hour: 'numeric', hour12: true, timeZone: data.timezone });
            return {
                hour,
                condition: mapWeatherCode(data.hourly.weather_code[startIndex + index]),
                temp: `${Math.round(data.hourly.temperature_2m[startIndex + index])}°C`,
            };
        });

        // Daily Forecast
        const dailyForecast: z.infer<typeof DayForecastSchema>[] = data.daily.time.slice(0, 7).map((time: string, index: number) => {
            const date = new Date(time);
             // Make 'Today' relative to the client's date
            const today = new Date(currentTime); // Use the client's time for comparison
            today.setHours(0, 0, 0, 0);
            const forecastDate = new Date(date);
            forecastDate.setHours(0, 0, 0, 0);

            const isToday = forecastDate.getTime() === today.getTime();
            
            return {
                day: isToday ? 'Today' : date.toLocaleDateString('en-US', { weekday: 'short', timeZone: data.timezone }),
                condition: mapWeatherCode(data.daily.weather_code[index]),
                high: `${Math.round(data.daily.temperature_2m_max[index])}°C`,
                low: `${Math.round(data.daily.temperature_2m_min[index])}°C`,
            };
        });


        return {
            city: city,
            current: {
                temp: `${Math.round(data.current.temperature_2m)}°C`,
                condition: mapWeatherCode(data.current.weather_code),
                humidity: `${data.current.relative_humidity_2m}%`,
                wind: `${Math.round(data.current.wind_speed_10m)} km/h`,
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
  
  First, get the weather forecast for the user's location (Latitude: {{{latitude}}}, Longitude: {{{longitude}}}) and current time ({{{currentTime}}}) by calling the 'getCurrentWeather' tool.
  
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
