
import { z } from 'zod';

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

// This intersection is used by the flow itself, so we keep the base types separate
export const DiagnoseTextQueryFlowInputSchema = z.intersection(DiagnoseTextQueryInputSchema, z.object({sessionId: z.string(), userId: z.string()}));
