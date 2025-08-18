'use server';

import { generateRemedies, type GenerateRemediesInput } from '@/ai/flows/generate-remedies';

export async function getRemediesAction(input: GenerateRemediesInput) {
  try {
    const result = await generateRemedies(input);
    return { success: true, data: result };
  } catch (error) {
    console.error('Error generating remedies:', error);
    return { success: false, error: 'Failed to generate remedies.' };
  }
}
