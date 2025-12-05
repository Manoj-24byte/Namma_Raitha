
'use server';

/**
 * @fileOverview This file defines a flow for generating a crop advisory based on a weather forecast.
 *
 * It fetches a 5-day weather forecast and then uses an AI model, prompted as an
 * agronomist and meteorologist, to determine if the weather poses a high risk for
 * common crop diseases or pests. If a risk is found, it provides a title, description,
 * and a preventative tip.
 *
 * - getCropAdvisory - The main exported function.
 * - CropAdvisoryInput - The input type (city name).
 * - CropAdvisoryOutput - The structured output with risk assessment.
 */

import {ai} from '@/ai/genkit';
import {z} from 'zod';
import {getWeatherInfo} from './get-weather-info';

// Zod schemas for structured data
export const CropAdvisoryInputSchema = z.object({
  city: z
    .string()
    .describe(
      'The city name to fetch the weather forecast for and generate an advisory.'
    ),
});
export type CropAdvisoryInput = z.infer<typeof CropAdvisoryInputSchema>;

export const CropAdvisoryOutputSchema = z.object({
  isHighRisk: z.boolean(),
  riskTitle: z.string().optional(),
  riskDescription: z.string().optional(),
  preventativeTip: z.string().optional(),
});
export type CropAdvisoryOutput = z.infer<typeof CropAdvisoryOutputSchema>;

// This is the main exported function that will be called by the client
export async function getCropAdvisory(
  input: CropAdvisoryInput
): Promise<CropAdvisoryOutput> {
  const weatherData = await getWeatherInfo({city: input.city});

  if (!weatherData) {
    return {
      isHighRisk: false,
    };
  }

  // Define the AI prompt to analyze the weather data
  const advisoryPrompt = ai.definePrompt(
    {
      name: 'cropAdvisoryPrompt',
      input: {schema: z.object({weatherJson: z.string()})},
      output: {schema: CropAdvisoryOutputSchema},
      prompt: `You are an expert agronomist and meteorologist. Analyze the following 5-day weather forecast JSON.
Identify if the weather (e.g., high humidity, prolonged rain) creates a high-risk environment for common crop diseases or pests.
If a risk is identified, set 'isHighRisk' to true, and provide a 'riskTitle', a 'riskDescription', and a 'preventativeTip'.
Otherwise, set 'isHighRisk' to false.

Weather Data:
{{{weatherJson}}}`,
    },
  );

  const {output} = await advisoryPrompt({
    weatherJson: JSON.stringify(weatherData),
  });
  return output!;
}
