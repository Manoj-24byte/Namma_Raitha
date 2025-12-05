
'use server';

/**
 * @fileOverview Defines a Genkit flow for summarizing a chat history.
 *
 * - summarizeHistory - The main exported function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'zod';

// Define the AI prompt for summarizing history
const summarizeHistoryPrompt = ai.definePrompt(
  {
    name: 'summarizeHistoryPrompt',
    input: {schema: z.any()}, // Using any for simplicity with complex history objects
    output: {schema: z.object({title: z.string()})},
    prompt: `Based on the following conversation history, create a short, concise title of no more than 5 words.

{{{history}}}`,
  },
);

// Main exported function
export async function summarizeHistory(
  history: Array<{role: 'user' | 'model'; content: Array<{text: string}>}>
): Promise<string> {
  const historyText = history.map((h) => `${h.role}: ${h.content[0].text}`).join('\n');
  const {output} = await summarizeHistoryPrompt({history: historyText});
  return output?.title || 'Chat Summary';
}
