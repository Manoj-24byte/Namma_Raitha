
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
import {translateText} from './translate-text';

const DiagnoseTextQueryInputSchema = z.object({
  query: z.string().describe("A text description of the plant's symptoms."),
  userLocation: z.string().optional().describe("The user's location for vendor suggestions."),
});
export type DiagnoseTextQueryInput = z.infer<typeof DiagnoseTextQueryInputSchema>;

const DiagnoseTextQueryOutputSchema = z.object({
  disease: z.string().describe('The most likely disease based on the description.'),
  symptoms: z.string().describe('A brief summary of the symptoms described in the query.'),
});
export type DiagnoseTextQueryOutput = z.infer<typeof DiagnoseTextQueryOutputSchema>;

export async function diagnoseTextQuery(input: DiagnoseTextQueryInput & {sessionId: string, userId: string}): Promise<DiagnoseTextQueryOutput> {
  return diagnoseTextQueryFlow(input);
}

const detectLanguagePrompt = ai.definePrompt({
    name: 'detectLanguagePrompt',
    input: { schema: z.object({ query: z.string() }) },
    output: { schema: z.object({ languageCode: z.string().describe('The ISO 639-1 code for the detected language (e.g., "en", "kn").') }) },
    prompt: `Detect the language of the following text and return only its ISO 639-1 language code.

Text: {{{query}}}
`,
});

const prompt = ai.definePrompt({
  name: 'diagnoseTextQueryPrompt',
  input: {schema: z.object({
    query: z.string(),
  })},
  output: {schema: DiagnoseTextQueryOutputSchema},
  prompt: `You are an expert plant pathologist. A user has described their plant's symptoms. Based on the query, identify the most likely disease and provide a brief summary of the described symptoms.

User Query: {{{query}}}

Provide the following:
1.  **Disease:** The single most likely disease.
2.  **Symptoms:** A brief summary of the symptoms described in the query.
`,
});

const diagnoseTextQueryFlow = ai.defineFlow(
  {
    name: 'diagnoseTextQueryFlow',
    inputSchema: z.intersection(DiagnoseTextQueryInputSchema, z.object({sessionId: z.string(), userId: z.string()})),
    outputSchema: DiagnoseTextQueryOutputSchema,
  },
  async input => {
    let queryInEnglish = input.query;
    
    // 1. Detect language
    const langDetectionResult = await detectLanguagePrompt({ query: input.query });
    const languageCode = langDetectionResult.output?.languageCode;

    // 2. Translate if not English
    if (languageCode && languageCode !== 'en' && languageCode.toLowerCase() !== 'eng') {
      const translationResult = await translateText({ text: input.query, targetLanguage: 'en' });
      if (translationResult.translatedText) {
        queryInEnglish = translationResult.translatedText;
      }
    }

    const {output} = await prompt({ query: queryInEnglish });
    return output!;
  }
);
