'use server';

/**
 * @fileOverview This file defines a Genkit flow for generating remedies for diagnosed plant diseases using GenAI.
 *
 * - generateRemedies - A function that generates remedies for diagnosed plant diseases.
 * - GenerateRemediesInput - The input type for the generateRemedies function.
 * - GenerateRemediesOutput - The return type for the generateRemedies function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateRemediesInputSchema = z.object({
  diseaseName: z.string().describe('The name of the diagnosed plant disease.'),
  symptoms: z.string().describe('The symptoms observed in the plant.'),
  userLocation: z.string().optional().describe('The user location for remedy suggestions.'),
});
export type GenerateRemediesInput = z.infer<typeof GenerateRemediesInputSchema>;

const GenerateRemediesOutputSchema = z.object({
  remedies: z.string().describe('Dynamically generated remedies for the diagnosed plant disease.'),
});
export type GenerateRemediesOutput = z.infer<typeof GenerateRemediesOutputSchema>;

export async function generateRemedies(input: GenerateRemediesInput): Promise<GenerateRemediesOutput> {
  return generateRemediesFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateRemediesPrompt',
  input: {schema: GenerateRemediesInputSchema},
  output: {schema: GenerateRemediesOutputSchema},
  prompt: `You are an expert plant pathologist specializing in providing remedies for plant diseases. Based on the disease name, symptoms, and user location, provide dynamically generated remedies for the plant disease.

Disease Name: {{{diseaseName}}}
Symptoms: {{{symptoms}}}
User Location: {{{userLocation}}}

Remedies:`,
});

const generateRemediesFlow = ai.defineFlow(
  {
    name: 'generateRemediesFlow',
    inputSchema: GenerateRemediesInputSchema,
    outputSchema: GenerateRemediesOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
