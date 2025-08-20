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
  query: z.string().describe("A text description of the plant's symptoms."),
  userLocation: z.string().optional().describe("The user's location for vendor suggestions."),
});
export type DiagnoseTextQueryInput = z.infer<typeof DiagnoseTextQueryInputSchema>;

const DiagnoseTextQueryOutputSchema = z.object({
  disease: z.string().describe('The most likely disease based on the description.'),
  remedies: z.string().describe('Suggested remedies for the identified disease.'),
  prevention: z.string().describe('Preventative measures to avoid the disease.'),
  fertilizerRecommendation: z.string().describe('Recommended fertilizers.'),
  vendorInfo: z.string().describe('Information on where to buy the fertilizer, including nearest vendor contact number if available.'),
});
export type DiagnoseTextQueryOutput = z.infer<typeof DiagnoseTextQueryOutputSchema>;

export async function diagnoseTextQuery(input: DiagnoseTextQueryInput): Promise<DiagnoseTextQueryOutput> {
  return diagnoseTextQueryFlow(input);
}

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
5.  **Vendor Info:** Information on where to buy the recommended fertilizers. If possible, suggest a known vendor or type of store in the user's area and a fictional contact number for a local supplier.
`,
});

const diagnoseTextQueryFlow = ai.defineFlow(
  {
    name: 'diagnoseTextQueryFlow',
    inputSchema: DiagnoseTextQueryInputSchema,
    outputSchema: DiagnoseTextQueryOutputSchema,
  },
  async input => {
    //
    // TODO: This is where you would implement the "Retrieval" step of RAG.
    // 1. You would need to have your dataset indexed in a vector store (e.g., using Pinecone, ChromaDB, or Firebase Extensions).
    // 2. You would take the user's `input.query` and use it to search your vector store for the most relevant documents or text chunks.
    // 3. The retrieved data would then be passed to the prompt.
    //
    // For now, we will pass a placeholder string.
    //
    const retrievedData = "Placeholder for data retrieved from your custom dataset based on the user's query.";

    const {output} = await prompt({...input, retrievedData});
    return output!;
  }
);
