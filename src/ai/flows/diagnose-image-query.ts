
'use server';

/**
 * @fileOverview This file defines a Genkit flow for diagnosing plant diseases from an image.
 *
 * - diagnoseImage - A function that handles the plant diagnosis process from an image.
 * - DiagnoseImageInput - The input type for the diagnoseImage function.
 * - DiagnoseImageOutput - The return type for the diagnoseImage function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const DiagnoseImageInputSchema = z.object({
  photoDataUri: z
    .string()
    .describe(
      "A photo of a plant, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
});
export type DiagnoseImageInput = z.infer<typeof DiagnoseImageInputSchema>;

const DiagnoseImageOutputSchema = z.object({
  disease: z.string().describe('The most likely disease identified from the image, based on the PlantVillage dataset.'),
  symptoms: z.string().describe('A brief summary of the symptoms visible in the image.'),
  confidence: z.number().min(0).max(1).describe('The confidence level of the diagnosis, from 0 to 1.'),
});
export type DiagnoseImageOutput = z.infer<typeof DiagnoseImageOutputSchema>;

export async function diagnoseImage(input: DiagnoseImageInput & {sessionId: string, userId: string, languageCode: string}): Promise<DiagnoseImageOutput> {
  return diagnoseImageFlow(input);
}

const prompt = ai.definePrompt({
  name: 'diagnoseImagePrompt',
  input: {schema: DiagnoseImageInputSchema},
  output: {schema: DiagnoseImageOutputSchema},
  prompt: `You are an expert plant pathologist. Your knowledge is based on the PlantVillage dataset, which contains thousands of images of healthy and diseased crop plants.
Analyze the provided image of a plant.
1.  Identify the most likely disease affecting the plant. Your answer should be one of the diseases from the PlantVillage dataset.
2.  Provide a brief summary of the symptoms you observe in the image that lead you to this conclusion.
3.  Provide a confidence score (between 0 and 1) for your diagnosis. A higher score means you are more certain.

Photo: {{media url=photoDataUri}}`,
});

const diagnoseImageFlow = ai.defineFlow(
  {
    name: 'diagnoseImageFlow',
    inputSchema: z.intersection(DiagnoseImageInputSchema, z.object({sessionId: z.string(), userId: z.string(), languageCode: z.string()})),
    outputSchema: DiagnoseImageOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
