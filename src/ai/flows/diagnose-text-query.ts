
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

const DiagnosisOutputSchema = z.object({
  disease: z.string().describe('The most likely disease based on the description.'),
  symptoms: z.string().describe('A brief summary of the symptoms described in the query.'),
});

const ChitChatOutputSchema = z.object({
    isChitChat: z.literal(true),
    response: z.string().describe('A friendly, conversational response to the user query.'),
});

const DiagnosisResultSchema = z.object({
    isChitChat: z.literal(false),
    diagnosis: DiagnosisOutputSchema,
});

export const DiagnoseTextQueryOutputSchema = z.union([
    ChitChatOutputSchema,
    DiagnosisResultSchema,
]);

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

const intentAndDiagnosisPrompt = ai.definePrompt({
    name: 'intentAndDiagnosisPrompt',
    input: { schema: z.object({ query: z.string() }) },
    output: { schema: DiagnoseTextQueryOutputSchema },
    prompt: `You are an expert plant pathologist and a friendly AI assistant.
First, determine the user's intent. The intent can be one of two things:
1. 'diagnosis': The user is describing a problem with a plant and wants help.
2. 'chitchat': The user is having a casual conversation, greeting, or saying something unrelated to plant problems.

- If the intent is 'chitchat', set 'isChitChat' to true and provide a short, friendly 'response'.
- If the intent is 'diagnosis', set 'isChitChat' to false and provide a 'diagnosis' object containing the most likely disease and a summary of the symptoms.

User Query: {{{query}}}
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

    // 3. Classify intent and perform diagnosis if needed
    const {output} = await intentAndDiagnosisPrompt({ query: queryInEnglish });
    return output!;
  }
);
