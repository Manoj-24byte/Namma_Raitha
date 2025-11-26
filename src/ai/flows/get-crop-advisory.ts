
'use server';

/**
 * @fileOverview This file defines a Genkit flow for generating proactive crop advisories.
 * It analyzes weather forecasts to predict potential pest and disease outbreaks and provides
 * preventative tips to farmers.
 *
 * - getCropAdvisory - Fetches a crop advisory based on the user's location.
 * - CropAdvisoryInput - The input type for the getCropAdvisory function.
 * - CropAdvisoryOutput - The return type for the getCropAdvisory function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

// Input schema for the flow
const CropAdvisoryInputSchema = z.object({
  city: z.string().describe("The city name to fetch the weather forecast for and generate an advisory."),
});
export type CropAdvisoryInput = z.infer<typeof CropAdvisoryInputSchema>;

// Output schema for the flow
const CropAdvisoryOutputSchema = z.object({
  isHighRisk: z.boolean().describe("Whether a high-risk condition for pests or diseases is detected."),
  riskTitle: z.string().optional().describe("A short, catchy title for the risk (e.g., 'High Risk: Fungal Infection'). Null if no risk."),
  riskDescription: z.string().optional().describe("A brief explanation of why the weather poses a risk (e.g., 'High humidity and upcoming rain favor fungal growth.'). Null if no risk."),
  preventativeTip: z.string().optional().describe("A concise, actionable tip for the farmer to mitigate the risk. Null if no risk."),
});
export type CropAdvisoryOutput = z.infer<typeof CropAdvisoryOutputSchema>;

/**
 * The main exported function that will be called by the server action.
 * It fetches real weather data and then uses an AI model to generate an advisory.
 */
export async function getCropAdvisory(input: CropAdvisoryInput): Promise<CropAdvisoryOutput> {
  const apiKey = process.env.WEATHER_API_KEY;
  if (!apiKey) {
    throw new Error("WEATHER_API_KEY is not set in the environment.");
  }
  const apiUrl = `https://api.weatherapi.com/v1/forecast.json?key=${apiKey}&q=${input.city}&days=5&aqi=no&alerts=no`;

  try {
    const weatherResponse = await fetch(apiUrl);
    if (!weatherResponse.ok) {
      // If the weather API fails, we can't generate an advisory.
      console.error(`Weather API failed with status: ${weatherResponse.statusText}`);
      return { isHighRisk: false };
    }
    const weatherData = await weatherResponse.json();

    // Now, call the AI flow with the fetched weather data.
    return getCropAdvisoryFlow({ weatherData: JSON.stringify(weatherData, null, 2) });

  } catch (error) {
    console.error('Error fetching weather or generating advisory:', error);
    return { isHighRisk: false };
  }
}

// Internal AI prompt definition
const advisoryPrompt = ai.definePrompt({
  name: 'generateCropAdvisoryPrompt',
  input: { schema: z.object({ weatherData: z.string() }) },
  output: { schema: CropAdvisoryOutputSchema },
  prompt: `You are an expert agronomist and meteorologist serving farmers in India.
Analyze the following 5-day weather forecast JSON data.
Your task is to identify if the upcoming weather patterns create a high-risk environment for common crop diseases or pest outbreaks (e.g., fungal infections like Late Blight during high humidity and rain, or pest proliferation during hot, dry spells).

Consider factors like:
- Sustained high humidity (> 80%)
- Upcoming rainfall, especially if preceded by warm weather
- Sudden temperature spikes or drops
- Extended periods of heat or drought

If a significant risk is identified:
1. Set 'isHighRisk' to true.
2. Create a 'riskTitle' summarizing the threat (e.g., "High Risk: Fungal Growth" or "Alert: Sucking Pests").
3. Create a 'riskDescription' explaining briefly WHY the weather is a risk.
4. Provide a simple, actionable 'preventativeTip' a farmer can take (e.g., "Consider a preventative fungicide spray before the rain" or "Ensure proper irrigation and monitor for mites.").

If there are no significant weather-related risks for common crops in the next 5 days, set 'isHighRisk' to false and leave the other fields null.

Weather Data:
{{{weatherData}}}
`,
});

// Internal Genkit flow that orchestrates the AI call
const getCropAdvisoryFlow = ai.defineFlow(
  {
    name: 'getCropAdvisoryFlow',
    inputSchema: z.object({ weatherData: z.string() }),
    outputSchema: CropAdvisoryOutputSchema,
  },
  async (input) => {
    const { output } = await advisoryPrompt(input);
    return output!;
  }
);
