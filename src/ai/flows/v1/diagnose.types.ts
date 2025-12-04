
import { z } from 'zod';

// This file contains only Zod schemas and TypeScript types, so it does not need 'use server'.

export const DiagnoseInputSchema = z.object({
  user_id: z.string().describe('Firebase Authenticated UID'),
  crop: z.string().describe('The crop type selected by the user, e.g., "tomato".'),
  symptoms_text: z.string().optional().describe("Farmer's text description of symptoms."),
  image_uri: z.string().optional().describe('Data URI for an uploaded image.'),
  language_pref: z.enum(['en', 'kn']).describe('Preferred language for the output.'),
});
export type DiagnoseInput = z.infer<typeof DiagnoseInputSchema>;

const PairedTextSchema = z.object({
  en: z.string().describe('The English version of the text.'),
  kn: z.string().describe('The verified Kannada translation of the text.'),
});

const RecommendedActionSchema = z.object({
  title: PairedTextSchema,
  details: PairedTextSchema,
  safety_critical: z.boolean().describe('True if this action involves chemicals or physical risk.'),
});

export const DiagnoseOutputSchema = z.object({
  top_label: PairedTextSchema.describe('The primary diagnosis label.'),
  confidence: z.number().min(0).max(1).describe('The confidence score of the diagnosis (0 to 1).'),
  severity: PairedTextSchema.describe('The estimated severity of the condition.'),
  recommended_actions: z.array(RecommendedActionSchema).describe('A list of steps for the farmer to take.'),
  escalate: z.boolean().describe('True if this case should be escalated to a human expert.'),
  model_version: z.string().describe('The version tag of the diagnosis model used.'),
});
export type DiagnoseOutput = z.infer<typeof DiagnoseOutputSchema>;
