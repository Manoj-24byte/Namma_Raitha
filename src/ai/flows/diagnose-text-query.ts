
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


export async function diagnoseTextQuery(input: DiagnoseTextQueryInput & {sessionId: string, userId: string, languageCode: string}): Promise<DiagnoseTextQueryOutput> {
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
    inputSchema: z.intersection(DiagnoseTextQueryFlowInputSchema, z.object({ languageCode: z.string() })),
    outputSchema: DiagnoseTextQueryOutputSchema,
  },
  async input => {
    // 1. First, classify the intent based on the original query.
    const intentResult = await intentClassificationPrompt({ query: input.query });
    const intent = intentResult.output?.intent;
    
    // By default, assume the original language is the target for the final response
    const targetLanguage = input.languageCode || 'en';

    if (intent === 'chitchat') {
        // 2a. If it's chitchat, get a conversational response
        const chitchatResult = await chitchatPrompt({ query: input.query });
        let friendlyResponse = chitchatResult.output!.response;
        
        // Translate the friendly response back to the user's language if it's not English
        if (targetLanguage !== 'en') {
            const translatedResult = await translateText({ text: friendlyResponse, targetLanguage });
            friendlyResponse = translatedResult.translatedText;
        }
        
        return { isChitChat: true, response: friendlyResponse };
    }

    // 2b. If it's for diagnosis, proceed with the translation and diagnosis flow.
    let queryInEnglish = input.query;
    
    // Translate query to English if it's not already
    if (targetLanguage !== 'en') {
      const translationResult = await translateText({ text: input.query, targetLanguage: 'en' });
      if (translationResult.translatedText) {
        queryInEnglish = translationResult.translatedText;
      }
    }

    // Perform diagnosis on the English query
    const diagnosisResult = await diagnosisPrompt({ query: queryInEnglish });
    let diagnosisOutput = diagnosisResult.output!;
    
     // Translate the diagnosis back to the original language if needed
    if (targetLanguage !== 'en') {
        const [translatedDisease, translatedSymptoms] = await Promise.all([
            translateText({ text: diagnosisOutput.disease, targetLanguage }),
            translateText({ text: diagnosisOutput.symptoms, targetLanguage }),
        ]);
        diagnosisOutput = {
            disease: translatedDisease.translatedText,
            symptoms: translatedSymptoms.translatedText,
        };
    }
    
    return { isChitChat: false, diagnosis: diagnosisOutput };
  }
);
