
'use server';

/**
 * @fileOverview This file defines a Genkit flow for diagnosing plant issues from a text query.
 *
 * - diagnoseTextQuery - A function that handles the plant diagnosis process from text.
 * - DiagnoseTextQueryInput - The input type for the diagnoseTextQuery function.
 * - DiagnoseTextQueryOutput - The return type for the diagnoseTextQuery function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'zod';
import {translateText} from './translate-text';
import { 
    type DiagnoseTextQueryInput, 
    type DiagnoseTextQueryOutput,
    DiagnoseTextQueryOutputSchema,
    DiagnoseTextQueryFlowInputSchema,
} from './diagnose-text-query.types';


export async function diagnoseTextQuery(input: DiagnoseTextQueryInput & {sessionId: string, userId: string}): Promise<DiagnoseTextQueryOutput> {
  return diagnoseTextQueryFlow(input);
}

const intentClassificationPrompt = ai.definePrompt({
    name: 'intentClassificationPrompt',
    input: { schema: z.object({ query: z.string() }) },
    output: { schema: z.object({ intent: z.enum(['diagnosis', 'chitchat']) }) },
    prompt: `You are an intent classification AI. Determine if the user's intent is 'diagnosis' (they are describing a plant problem) or 'chitchat' (a casual conversation, greeting, etc.).

User Query: {{{query}}}
`,
});

const diagnosisPrompt = ai.definePrompt({
    name: 'diagnosisPrompt',
    input: { schema: z.object({ query: z.string() }) },
    output: { schema: z.object({
        disease: z.string().describe('The most likely disease based on the description.'),
        symptoms: z.string().describe('A brief summary of the symptoms described in the query.'),
    })},
    prompt: `You are an expert plant pathologist. Analyze the user's description of their plant's problem and provide a diagnosis.

User Query: {{{query}}}
`,
});

const chitchatPrompt = ai.definePrompt({
    name: 'chitchatPrompt',
    input: { schema: z.object({ query: z.string() }) },
    output: { schema: z.object({ response: z.string().describe('A friendly, conversational response to the user query.') }) },
    prompt: `You are a friendly AI assistant. Respond to the user's casual message.

User Query: {{{query}}}
`,
});


const diagnoseTextQueryFlow = ai.defineFlow(
  {
    name: 'diagnoseTextQueryFlow',
    inputSchema: DiagnoseTextQueryFlowInputSchema,
    outputSchema: DiagnoseTextQueryOutputSchema,
  },
  async input => {
    // 1. First, classify the intent based on the original query.
    const intentResult = await intentClassificationPrompt({ query: input.query });
    const intent = intentResult.output?.intent;

    if (intent === 'chitchat') {
        // 2a. If it's chitchat, get a conversational response and return immediately.
        const { output } = await chitchatPrompt({ query: input.query });
        return { isChitChat: true, response: output!.response };
    }

    // 2b. If it's for diagnosis, proceed with the translation and diagnosis flow.
    let queryInEnglish = input.query;
    
    // Detect language of the original query
    const langDetectionResult = await ai.generate({
        prompt: `Detect the language of the following text and return only its ISO 639-1 language code. Text: ${input.query}`,
    });
    const languageCode = langDetectionResult.text.trim().toLowerCase();
    
    // Translate if not English
    if (languageCode && languageCode !== 'en' && languageCode !== 'eng') {
      const translationResult = await translateText({ text: input.query, targetLanguage: 'en' });
      if (translationResult.translatedText) {
        queryInEnglish = translationResult.translatedText;
      }
    }

    // Perform diagnosis on the English query
    const { output } = await diagnosisPrompt({ query: queryInEnglish });
    
    return { isChitChat: false, diagnosis: output! };
  }
);
