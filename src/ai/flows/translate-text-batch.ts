
'use server';

/**
 * @fileOverview This file defines a Genkit flow for translating a batch of texts.
 *
 * - translateTextBatch - A function that handles batch text translation.
 * - TranslateTextBatchInput - The input type for the translateTextBatch function.
 * - TranslateTextBatchOutput - The return type for the translateTextBatch function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const TranslationItemSchema = z.object({
    key: z.string().describe('A unique key for the text to be translated.'),
    text: z.string().describe('The text to translate.'),
});

const TranslatedItemSchema = z.object({
    key: z.string().describe('The unique key for the translated text.'),
    translated: z.string().describe('The translated text.'),
});

const TranslateTextBatchInputSchema = z.object({
  texts: z.array(TranslationItemSchema).describe('An array of objects to translate.'),
  targetLanguage: z.string().describe('The target language code (e.g., "kn" for Kannada, "en" for English).'),
});
export type TranslateTextBatchInput = z.infer<typeof TranslateTextBatchInputSchema>;

const TranslateTextBatchOutputSchema = z.object({
  translations: z.array(TranslatedItemSchema).describe('An array of translated objects.'),
});
export type TranslateTextBatchOutput = z.infer<typeof TranslateTextBatchOutputSchema>;

export async function translateTextBatch(input: TranslateTextBatchInput): Promise<TranslateTextBatchOutput> {
  return translateTextBatchFlow(input);
}

const prompt = ai.definePrompt({
  name: 'translateTextBatchPrompt',
  input: {schema: TranslateTextBatchInputSchema},
  output: {schema: TranslateTextBatchOutputSchema},
  prompt: `Translate each text in the 'texts' array to the language with code '{{{targetLanguage}}}'.
For each object in the array, return an object with the same 'key' and the translated text in a 'translated' field.

{{{json texts}}}
`,
});

const translateTextBatchFlow = ai.defineFlow(
  {
    name: 'translateTextBatchFlow',
    inputSchema: TranslateTextBatchInputSchema,
    outputSchema: TranslateTextBatchOutputSchema,
  },
  async (input) => {
    const {output} = await prompt(input);
    return output!;
  }
);
