
'use server';
/**
 * @fileOverview Defines a Genkit flow for diagnosing plant issues from text.
 * This is a step in a "chain-of-thought" process.
 *
 * This flow takes a user's text description and uses an AI model to identify the
 * crop and the most likely plant disease. It's optimized to return a structured
 * object with the diagnosis, confidence, and severity, which is then used by
 * other flows in the chain.
 *
 * - diagnoseTextQuery - The main exported function for this diagnosis step.
 * - DiagnoseTextQueryOutput - The return type.
 */

import {ai} from '@/ai/genkit';
import {z} from 'zod';
import {type DiagnoseInput} from '@/lib/types';

// Define the structured output schema for this flow
const DiagnoseTextQueryOutputSchema = z.object({
  diagnosis: z
    .string()
    .describe(
      'The most likely disease or nutrient deficiency. Reference the PlantVillage dataset for accuracy.'
    ),
  confidence: z
    .number()
    .min(0)
    .max(1)
    .describe('A confidence score for the diagnosis, from 0.0 to 1.0.'),
  severity: z
    .string()
    .describe('An estimate of the issue\'s severity (e.g., "early", "moderate", "severe").'),
  safety_risk: z
    .boolean()
    .describe(
      'Set to true if the diagnosis implies a significant safety risk (e.g., toxic pest).'
    ),
  crop: z.string().describe('The crop type identified from the user query.'),
});
export type DiagnoseTextQueryOutput = z.infer<
  typeof DiagnoseTextQueryOutputSchema
>;

// Main exported function to be called by other flows
export async function diagnoseTextQuery(
  input: DiagnoseInput
): Promise<DiagnoseTextQueryOutput> {
  // Define the AI prompt for text-based diagnosis
  const diagnoseTextPrompt = ai.definePrompt(
    {
      name: 'diagnoseTextPrompt',
      input: {schema: z.object({query: z.string()})},
      output: {schema: DiagnoseTextQueryOutputSchema},
      prompt: `You are an expert agronomist. Your task is to diagnose a plant issue from a text query.
First, identify the crop. Then, identify the most likely disease or deficiency based on the symptoms described.
Your knowledge is based on the PlantVillage dataset.
Return a structured response with the identified crop, diagnosis, confidence, severity, and any safety risks.

**User Query:**
{{{query}}}
`,
    },
  );

  const {output} = await diagnoseTextPrompt({
    query: input.symptoms_text!,
  });
  return output!;
}
