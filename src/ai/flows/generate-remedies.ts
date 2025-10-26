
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
import { translateText } from './translate-text';

const GenerateRemediesInputSchema = z.object({
  diseaseName: z.string().describe('The name of the diagnosed plant disease.'),
  symptoms: z.string().describe('The symptoms observed in the plant.'),
  userLocation: z.string().optional().describe('The user location for remedy and vendor suggestions.'),
});
export type GenerateRemediesInput = z.infer<typeof GenerateRemediesInputSchema>;

const GenerateRemediesOutputSchema = z.object({
  remedies: z.string().describe('Dynamically generated remedies for the diagnosed plant disease.'),
  prevention: z.string().describe('Preventative measures to avoid the disease.'),
  fertilizerRecommendation: z.string().describe('Recommended fertilizers.'),
  vendorInfo: z.string().describe('Information on where to buy the fertilizer, including nearest vendor contact number if available.'),
});
export type GenerateRemediesOutput = z.infer<typeof GenerateRemediesOutputSchema>;

export async function generateRemedies(input: GenerateRemediesInput & {sessionId: string, userId: string, languageCode: string}): Promise<GenerateRemediesOutput> {
  return generateRemediesFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateRemediesPrompt',
  input: {schema: GenerateRemediesInputSchema},
  output: {schema: GenerateRemediesOutputSchema},
  prompt: `You are an expert plant pathologist and agronomist. Based on the disease name, symptoms, and user location, provide a comprehensive action plan.

Disease Name: {{{diseaseName}}}
Symptoms: {{{symptoms}}}
User Location: {{{userLocation}}}

Provide the following:
1.  **Remedies:** Suggested remedies for the identified disease.
2.  **Prevention:** A list of preventative measures to avoid this disease in the future.
3.  **Fertilizer Recommendation:** Specific fertilizers that can help, including application advice.
4.  **Vendor Info:** Information on where to buy the recommended fertilizers. If possible, suggest a known vendor or type of store in the user's area and a fictional contact number for a local supplier.
`,
});

const generateRemediesFlow = ai.defineFlow(
  {
    name: 'generateRemediesFlow',
    inputSchema: z.intersection(GenerateRemediesInputSchema, z.object({sessionId: z.string(), userId: z.string(), languageCode: z.string()})),
    outputSchema: GenerateRemediesOutputSchema,
  },
  async input => {
    // Generate remedies in English first
    const {output: englishOutput} = await prompt(input);
    
    if (input.languageCode !== 'en') {
      // If the user's language is not English, translate the output fields
      const [
        remedies,
        prevention,
        fertilizerRecommendation,
        vendorInfo
      ] = await Promise.all([
        translateText({ text: englishOutput!.remedies, targetLanguage: input.languageCode }),
        translateText({ text: englishOutput!.prevention, targetLanguage: input.languageCode }),
        translateText({ text: englishOutput!.fertilizerRecommendation, targetLanguage: input.languageCode }),
        translateText({ text: englishOutput!.vendorInfo, targetLanguage: input.languageCode }),
      ]);
      
      return {
        remedies: remedies.translatedText,
        prevention: prevention.translatedText,
        fertilizerRecommendation: fertilizerRecommendation.translatedText,
        vendorInfo: vendorInfo.translatedText,
      };
    }

    return englishOutput!;
  }
);
