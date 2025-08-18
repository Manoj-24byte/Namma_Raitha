'use server';

/**
 * @fileOverview This file defines a Genkit flow for diagnosing plant issues from a text query.
 *
 * - diagnoseTextQuery - A function that handles the plant diagnosis process from text.
 * - DiagnoseTextQueryInput - The input type for the diagnoseTextQuery function.
 * - DiagnoseTextQueryOutput - The return type for the diagnoseTextQuery function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const DiagnoseTextQueryInputSchema = z.object({
  query: z.string().describe('A text description of the plant\'s symptoms.'),
});
export type DiagnoseTextQueryInput = z.infer<typeof DiagnoseTextQueryInputSchema>;

const DiagnoseTextQueryOutputSchema = z.object({
  disease: z.string().describe('The most likely disease based on the description.'),
  remedies: z.string().describe('Suggested remedies for the identified disease.'),
});
export type DiagnoseTextQueryOutput = z.infer<typeof DiagnoseTextQueryOutputSchema>;

export async function diagnoseTextQuery(input: DiagnoseTextQueryInput): Promise<DiagnoseTextQueryOutput> {
  return diagnoseTextQueryFlow(input);
}

const prompt = ai.definePrompt({
  name: 'diagnoseTextQueryPrompt',
  input: {schema: DiagnoseTextQueryInputSchema},
  output: {schema: DiagnoseTextQueryOutputSchema},
  prompt: `You are an expert plant pathologist. A user has described their plant's symptoms. Based on the query, identify the most likely disease and provide a set of remedies.

User Query: {{{query}}}
`,
});

const diagnoseTextQueryFlow = ai.defineFlow(
  {
    name: 'diagnoseTextQueryFlow',
    inputSchema: DiagnoseTextQueryInputSchema,
    outputSchema: DiagnoseTextQueryOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
