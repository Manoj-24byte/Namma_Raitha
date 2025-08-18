'use server';

import { generateRemedies, type GenerateRemediesInput } from '@/ai/flows/generate-remedies';
import { diagnoseTextQuery, type DiagnoseTextQueryInput } from '@/ai/flows/diagnose-text-query';


export async function getRemediesAction(input: GenerateRemediesInput) {
  try {
    const result = await generateRemedies(input);
    return { success: true, data: result };
  } catch (error) {
    console.error('Error generating remedies:', error);
    return { success: false, error: 'Failed to generate remedies.' };
  }
}

export async function getTextQueryAction(input: DiagnoseTextQueryInput) {
    try {
        const result = await diagnoseTextQuery(input);
        return { success: true, data: result };
    } catch (error) {
        console.error('Error diagnosing text query:', error);
        return { success: false, error: 'Failed to process your query.' };
    }
}
