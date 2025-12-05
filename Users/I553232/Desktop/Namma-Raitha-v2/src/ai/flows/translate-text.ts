
'use server';

/**
 * @fileOverview Defines a Genkit flow for translating text.
 *
 * - translateText - The main exported function.
 * - TranslateTextInput - The input type.
 * - TranslateTextOutput - The return type.
 */

import {ai} from '@/ai/genkit';
import {z} from 'zod';

// Zod schemas for structured input and output
export const TranslateTextInputSchema = z.object({
  text: z.string().describe('The text to translate.'),
  targetLanguage: z
    .string()
    .describe(
      'The target language code (e.g., "kn" for Kannada, "en" for English).'
    ),
});
export type TranslateTextInput = z.infer<typeof TranslateTextInputSchema>;

export const TranslateTextOutputSchema = z.object({
  translatedText: z.string().describe('The translated text.'),
});
export type TranslateTextOutput = z.infer<typeof TranslateTextOutputSchema>;

// Define the AI prompt for translation
const translatePrompt = ai.definePrompt(
  {
    name: 'translatePrompt',
    input: {schema: TranslateTextInputSchema},
    output: {schema: TranslateTextOutputSchema},
    prompt: `Translate the following text to the language with the code '{{{targetLanguage}}}', ensuring agricultural and colloquial accuracy.
Text: {{{text}}}`,
  },
);

// Main exported function
export async function translateText(
  input: TranslateTextInput
): Promise<TranslateTextOutput> {
  const {output} = await translatePrompt(input);
  return output!;
}
