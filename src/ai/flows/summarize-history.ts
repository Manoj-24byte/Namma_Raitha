'use server';

/**
 * @fileOverview A Genkit flow to summarize a chat history into a short title.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const SummarizeHistoryInputSchema = z.object({
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'model']),
        content: z.array(z.object({ text: z.string() })),
      })
    )
    .describe('The chat history to summarize.'),
});

const SummarizeHistoryOutputSchema = z.object({
  title: z
    .string()
    .describe('A short, concise title (3-5 words) summarizing the conversation.'),
});

export async function summarizeHistory(
  history: z.infer<typeof SummarizeHistoryInputSchema>['history']
): Promise<string> {
  const result = await summarizeHistoryFlow({ history });
  return result.title;
}

const prompt = ai.definePrompt({
  name: 'summarizeHistoryPrompt',
  input: { schema: SummarizeHistoryInputSchema },
  output: { schema: SummarizeHistoryOutputSchema },
  prompt: `Based on the following conversation history, create a short, concise title of no more than 5 words.

{{#each history}}
{{role}}: {{#each content}}{{text}}{{/each}}
{{/each}}
`,
});

const summarizeHistoryFlow = ai.defineFlow(
  {
    name: 'summarizeHistoryFlow',
    inputSchema: SummarizeHistoryInputSchema,
    outputSchema: SummarizeHistoryOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
