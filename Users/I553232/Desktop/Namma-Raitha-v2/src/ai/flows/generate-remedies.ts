
'use server';

/**
 * @fileOverview This file defines a Genkit flow for generating remedies for a given plant disease.
 * It is the second major step in the "chain-of-thought" diagnosis process.
 *
 * This flow receives a confirmed diagnosis from a previous step and uses an AI model,
 * prompted as an expert agronomist, to generate a set of actionable remedies,
 * prevention tips, and safety warnings.
 *
 * - generateRemedies - The main exported function that generates the remedies.
 * - GenerateRemediesInput - The input type for the function.
 * - GenerateRemediesOutput - The structured return type of the function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'zod';

// Define the structured input and output schemas for this flow
const GenerateRemediesInputSchema = z.object({
  disease: z.string().describe('The diagnosed disease name.'),
  crop: z.string().describe('The type of crop affected.'),
});
export type GenerateRemediesInput = z.infer<typeof GenerateRemediesInputSchema>;

const ActionSchema = z.object({
  title: z.string().describe('A short, clear title for the action (e.g., "Apply Fungicide", "Improve Air Circulation").'),
  details: z
    .string()
    .describe('A detailed explanation of the action to be taken.'),
  safety_critical: z
    .boolean()
    .describe(
      'Set to true if this action involves chemicals or poses a physical risk.'
    ),
});

const GenerateRemediesOutputSchema = z.object({
  actions: z
    .array(ActionSchema)
    .describe(
      'A list of recommended actions, including remedies, prevention tips, and fertilizer recommendations.'
    ),
});
export type GenerateRemediesOutput = z.infer<
  typeof GenerateRemediesOutputSchema
>;

// Main exported function to be called by other flows
export async function generateRemedies(
  input: GenerateRemediesInput
): Promise<GenerateRemediesOutput> {
  // Define the AI prompt for generating remedies
  const generateRemediesPrompt = ai.definePrompt(
    {
      name: 'generateRemediesPrompt',
      input: {schema: GenerateRemediesInputSchema},
      output: {schema: GenerateRemediesOutputSchema},
      prompt: `You are an expert agronomist. For the given plant disease and crop, provide a list of actionable recommendations.
This list should include:
1.  At least one immediate remedy to treat the issue.
2.  At least one prevention tip to avoid future problems.
3.  A recommendation for a suitable fertilizer, if applicable.
For each recommendation, provide a title, details, and flag if it is safety-critical.

**Diagnosis:**
- Disease: {{{disease}}}
- Crop: {{{crop}}}
`,
    },
  );

  const {output} = await generateRemediesPrompt(input);
  return output!;
}
