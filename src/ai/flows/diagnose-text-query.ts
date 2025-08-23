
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
  remedies: z.string().describe('Suggested remedies for the identified disease.'),
  prevention: z.string().describe('Preventative measures to avoid the disease.'),
  fertilizerRecommendation: z.string().describe('Recommended fertilizers.'),
  pesticideRecommendation: z.string().describe('Recommended pesticides.'),
  vendorInfo: z.string().describe('Information on where to buy the fertilizer, including nearest vendor contact number if available.'),
});
export type DiagnoseTextQueryOutput = z.infer<typeof DiagnoseTextQueryOutputSchema>;

export async function diagnoseTextQuery(input: DiagnoseTextQueryInput): Promise<DiagnoseTextQueryOutput> {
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
    userLocation: z.string().optional(),
    retrievedData: z.string().optional(),
  })},
  output: {schema: DiagnoseTextQueryOutputSchema},
  prompt: `You are an expert plant pathologist and agronomist. A user has described their plant's symptoms. Based on the query, user location, and the provided context from a custom dataset, identify the most likely disease and provide a comprehensive action plan.

User Query: {{{query}}}
User Location: {{{userLocation}}}

Use the following information as the primary source of truth. If the answer is not in this context, say that you do not have enough information from the provided dataset.
Context from your dataset:
{{{retrievedData}}}

Provide the following:
1.  **Disease:** The most likely disease.
2.  **Remedies:** Suggested remedies for the identified disease.
3.  **Prevention:** A list of preventative measures to avoid this disease in the future.
4.  **Fertilizer Recommendation:** Specific fertilizers that can help, including application advice.
5.  **Pesticide Recommendation:** Specific pesticides that can help, including application advice.
6.  **Vendor Info:** Information on where to buy the recommended products. If possible, suggest a known vendor or type of store in the user's area and a fictional contact number for a local supplier.
`,
});

const diagnoseTextQueryFlow = ai.defineFlow(
  {
    name: 'diagnoseTextQueryFlow',
    inputSchema: DiagnoseTextQueryInputSchema,
    outputSchema: DiagnoseTextQueryOutputSchema,
  },
  async input => {
    let queryInEnglish = input.query;
    
    // 1. Detect language
    const langDetectionResult = await detectLanguagePrompt({ query: input.query });
    const languageCode = langDetectionResult.output?.languageCode;

    // 2. Translate if not English
    if (languageCode && languageCode !== 'en') {
      const translationResult = await translateText({ text: input.query, targetLanguage: 'en' });
      if (translationResult.translatedText) {
        queryInEnglish = translationResult.translatedText;
      }
    }
    
    const retrievedData = "Placeholder for data retrieved from your custom dataset based on the user's query.";

    const {output} = await prompt({...input, query: queryInEnglish, retrievedData});
    return output!;
  }
);
