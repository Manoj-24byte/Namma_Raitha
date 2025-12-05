
'use server';

/**
 * @fileOverview This file defines a Genkit flow for diagnosing a plant issue based on an image.
 * It is the first step in a "chain-of-thought" process for diagnosis.
 *
 * This flow takes an image and a user's text description, then uses a multimodal AI model
 * to identify the most likely plant disease. It is optimized to return a structured
 * object containing the diagnosis, a confidence score, and the severity of the issue.
 * This structured output is then used by other flows in the chain.
 *
 * - diagnoseImage - The main exported function that runs this diagnosis step.
 * - DiagnoseImageOutput - The return type for the diagnoseImage function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'zod';
import {type DiagnoseInput} from '@/lib/types';

// Define the structured output schema for this flow
const DiagnoseImageOutputSchema = z.object({
  diagnosis: z
    .string()
    .describe(
      'The most likely disease or nutrient deficiency based on the image and text. Reference the PlantVillage dataset for accuracy.'
    ),
  confidence: z
    .number()
    .min(0)
    .max(1)
    .describe('A confidence score for the diagnosis, from 0.0 to 1.0.'),
  severity: z
    .string()
    .describe('An estimate of the issue\'s severity, e.g., "early", "moderate", "severe".'),
  safety_risk: z
    .boolean()
    .describe(
      'Set to true if the diagnosis implies a significant safety risk to the farmer, such as a highly toxic pest or fungus.'
    ),
});
export type DiagnoseImageOutput = z.infer<typeof DiagnoseImageOutputSchema>;

// Main exported function to be called by other flows
export async function diagnoseImage(
  input: DiagnoseInput
): Promise<DiagnoseImageOutput> {
  // Define the AI prompt for image-based diagnosis
  const diagnoseImagePrompt = ai.definePrompt(
    {
      name: 'diagnoseImagePrompt',
      input: {schema: z.object({image_uri: z.string(), text: z.string()})},
      output: {schema: DiagnoseImageOutputSchema},
      prompt: `You are an expert agronomist. Your task is to diagnose a plant issue based on the provided image and text description.
Your knowledge should be based on the PlantVillage dataset.
Return a structured response with the diagnosis, confidence, severity, and any safety risks.

**User Input:**
- Image: {{media url=image_uri}}
- Text: {{{text}}}`,
    },
  );

  const {output} = await diagnoseImagePrompt({
    image_uri: input.image_uri!,
    text: input.symptoms_text || 'No additional text provided.',
  });
  return output!;
}
