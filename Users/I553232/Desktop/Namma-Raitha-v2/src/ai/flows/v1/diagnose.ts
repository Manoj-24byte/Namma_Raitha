
'use server';

/**
 * @fileOverview This file defines the primary AI flow for diagnosing plant issues.
 *
 * This flow is designed as a "chain-of-thought" process:
 * 1.  An initial prompt analyzes the user's input (text or image) to identify the plant disease.
 *     It's optimized for structured output, providing a diagnosis, confidence score, and severity.
 * 2.  The structured output from the first step is then fed into a second prompt.
 * 3.  The second prompt, acting as an expert agronomist, generates actionable remedies,
 *     prevention tips, and safety warnings based on the confirmed diagnosis.
 *
 * This two-step process improves accuracy and provides more comprehensive, reliable results.
 * The flow also includes translation capabilities to return the final, structured object
 * in the user's preferred language (English or Kannada).
 *
 * - diagnose: The main exported function that orchestrates the diagnosis flow.
 */

import {ai} from '@/ai/genkit';
import {z} from 'zod';
import {
  DiagnoseInputSchema,
  type DiagnoseInput,
  DiagnoseOutputSchema,
  type DiagnoseOutput,
} from '@/lib/types';
import {
  diagnoseImage,
  type DiagnoseImageOutput,
} from '../diagnose-image-query';
import {
  diagnoseTextQuery,
  type DiagnoseTextQueryOutput,
} from '../diagnose-text-query';
import {
  generateRemedies,
  type GenerateRemediesInput,
} from '../generate-remedies';
import {translateText} from '../translate-text';

// Main exported function to run the diagnosis flow
export async function diagnose(input: DiagnoseInput): Promise<DiagnoseOutput> {
  return await diagnoseFlow(input);
}

// Define the Genkit flow
const diagnoseFlow = ai.defineFlow(
  {
    name: 'diagnoseFlow',
    inputSchema: DiagnoseInputSchema,
    outputSchema: DiagnoseOutputSchema,
  },
  async (input: DiagnoseInput) => {
    let diagnosisResult: DiagnoseImageOutput | DiagnoseTextQueryOutput;
    let identifiedCrop: string;

    // Step 1: Get initial diagnosis from either image or text
    if (input.image_uri) {
      diagnosisResult = await diagnoseImage(input);
      // For image-based diagnosis, we assume the AI can identify the crop, 
      // but for this implementation, we will pass a generic placeholder.
      // A more advanced version could extract the crop from the diagnosis result.
      identifiedCrop = (diagnosisResult as any).crop || 'the plant';
    } else {
      const textDiagnosisResult = await diagnoseTextQuery(input);
      diagnosisResult = textDiagnosisResult;
      identifiedCrop = textDiagnosisResult.crop || 'the plant';
    }

    // Step 2: Generate remedies based on the diagnosis and identified crop
    const remediesInput: GenerateRemediesInput = {
      disease: diagnosisResult.diagnosis,
      crop: identifiedCrop,
    };
    const remediesResult = await generateRemedies(remediesInput);

    // Step 3: Translate all text fields if language preference is not English
    const requiresTranslation = input.language_pref !== 'en';
    const lang = input.language_pref;

    const translate = async (text: string) => {
      if (!requiresTranslation || !text) return {en: text, kn: text};
      const translatedText = await translateText({text, targetLanguage: lang});
      return {en: text, kn: translatedText.translatedText};
    };

    const [top_label, severity, ...recommended_actions] = await Promise.all([
      translate(diagnosisResult.diagnosis),
      translate(diagnosisResult.severity),
      ...remediesResult.actions.map(async (action) => ({
        title: await translate(action.title),
        details: await translate(action.details),
        safety_critical: action.safety_critical,
      })),
    ]);

    // Assemble the final structured output
    return {
      top_label,
      confidence: diagnosisResult.confidence,
      severity,
      recommended_actions,
      escalate: diagnosisResult.confidence < 0.5 || diagnosisResult.safety_risk,
      model_version: 'diag_gemini_v1.5_chained', // Version tag for the entire flow
    };
  }
);

// Define sub-flows used by the main diagnoseFlow

ai.defineFlow(
  {
    name: 'diagnoseImage',
    inputSchema: z.any(),
    outputSchema: z.any(),
  },
  async (input) => diagnoseImage(input)
);

ai.defineFlow(
  {
    name: 'diagnoseTextQuery',
    inputSchema: z.any(),
    outputSchema: z.any(),
  },
  async (input) => diagnoseTextQuery(input)
);

ai.defineFlow(
  {
    name: 'generateRemedies',
    inputSchema: z.any(),
    outputSchema: z.any(),
  },
  async (input) => generateRemedies(input)
);

ai.defineFlow(
  {
    name: 'translateText',
    inputSchema: z.any(),
    outputSchema: z.any(),
  },
  async (input) => translateText(input)
);


    