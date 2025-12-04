
'use server';
/**
 * @fileOverview This file defines the primary Genkit flow for the Namma Raitha AI Diagnosis and Recommendation System.
 * It follows the core functional pipeline: Image/Text Diagnosis -> Bilingual Recommendation Generation.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

// STEP 1: DEFINE INPUT/OUTPUT SCHEMAS (API Contract)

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


// STEP 2: DEFINE THE CORE PROMPT

const diagnosisPrompt = ai.definePrompt({
  name: 'v1DiagnosisPrompt',
  input: {
    schema: z.object({
      crop: z.string(),
      symptoms_text: z.string().optional(),
      image_uri: z.string().optional(),
    }),
  },
  output: {
    schema: z.object({
      diagnosis: z.string().describe('The most likely disease based on input. Reference PlantVillage dataset.'),
      confidence: z.number().min(0).max(1),
      severity: z.string().describe('e.g., "early", "moderate", "severe"'),
      safety_risk: z.boolean().describe('True if the diagnosis implies a significant safety risk (e.g., highly toxic pest).'),
      actions: z.array(z.object({
        title: z.string().describe('Title of the action, e.g., "Apply Fungicide"'),
        details: z.string().describe('Details of the action step.'),
        safety_critical: z.boolean(),
      })),
    }),
  },
  prompt: `You are an expert agronomist. Your task is to diagnose a plant issue for a farmer and provide safe, actionable recommendations based on the provided data.
Your knowledge is based on the PlantVillage dataset.

**Input Data:**
- Crop: {{{crop}}}
{{#if symptoms_text}}- Symptoms (from text): {{{symptoms_text}}}{{/if}}
{{#if image_uri}}- Image: {{media url=image_uri}}{{/if}}

**Your Task:**
1.  **Diagnose:** Identify the most likely disease or nutrient deficiency.
2.  **Confidence:** Provide a confidence score for your diagnosis (0.0 to 1.0).
3.  **Severity:** Estimate the severity of the issue.
4.  **Safety Risk:** Flag if your diagnosis implies a safety risk for the farmer.
5.  **Actions:** Provide a list of recommended actions. For each action, provide a title, details, and flag if it is safety-critical (e.g., involves chemical pesticides).
`,
});

// STEP 3: DEFINE THE BILINGUAL TRANSLATION FLOW

const translate = ai.defineFlow({ name: 'bilingualTranslate' }, async (text: string) => {
  if (!text) return { en: '', kn: '' };
  const kannadaResult = await ai.generate({
    prompt: `Translate the following English text to Kannada, ensuring agricultural accuracy: "${text}"`,
  });
  return {
    en: text,
    kn: kannadaResult.text,
  };
});

// STEP 4: DEFINE THE MAIN ORCHESTRATOR FLOW

export const diagnose = ai.defineFlow(
  {
    name: 'v1DiagnoseFlow',
    inputSchema: DiagnoseInputSchema,
    outputSchema: DiagnoseOutputSchema,
  },
  async (input) => {
    // 1. Get the primary diagnosis in English
    const diagnosisResult = await diagnosisPrompt({
      crop: input.crop,
      symptoms_text: input.symptoms_text,
      image_uri: input.image_uri,
    });
    const englishOutput = diagnosisResult.output;
    if (!englishOutput) throw new Error('AI failed to generate a diagnosis.');

    // 2. Translate all text fields to Kannada in parallel
    const [topLabel, severity, ...actions] = await Promise.all([
      translate(englishOutput.diagnosis),
      translate(englishOutput.severity),
      ...englishOutput.actions.map(async (action) => ({
        title: await translate(action.title),
        details: await translate(action.details),
        safety_critical: action.safety_critical,
      })),
    ]);

    // 3. Determine if escalation is needed
    const escalate = englishOutput.confidence < 0.5 || englishOutput.safety_risk;

    // 4. Assemble the final bilingual response
    const finalResponse: DiagnoseOutput = {
      top_label: topLabel,
      confidence: englishOutput.confidence,
      severity: severity,
      recommended_actions: actions,
      escalate,
      model_version: 'diag_pv_v1.1', // Version tag
    };

    // Return the result based on user's language preference if needed, but for now we return the full object.
    return finalResponse;
  }
);
