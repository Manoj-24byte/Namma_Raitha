

'use server';

import { generateRemedies, type GenerateRemediesInput } from '@/ai/flows/generate-remedies';
import { diagnoseTextQuery, type DiagnoseTextQueryInput } from '@/ai/flows/diagnose-text-query';
import { translateText, type TranslateTextInput } from '@/ai/flows/translate-text';
import { getWeatherInfo, type GetWeatherInfoInput } from '@/ai/flows/get-weather-info';
import { diagnoseImage, type DiagnoseImageInput } from '@/ai/flows/diagnose-image-query';
import { fetchGuidelines, type Guideline } from '@/lib/guidelines-db';
import { translateTextBatch, type TranslateTextBatchInput } from '@/ai/flows/translate-text-batch';
import { createContract, type Contract, updateContractStatus } from '@/lib/contracts-db';
import { fetchAllUsers, type User } from '@/lib/users-db';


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

export async function translateTextAction(input: TranslateTextInput) {
    try {
        const result = await translateText(input);
        return { success: true, data: result };
    } catch (error) {
        console.error('Error translating text:', error);
        return { success: false, error: 'Failed to translate text.' };
    }
}

export async function translateTextBatchAction(input: TranslateTextBatchInput) {
    try {
        const result = await translateTextBatch(input);
        return { success: true, data: result };
    } catch (error) {
        console.error('Error in batch translation:', error);
        return { success: false, error: 'Failed to translate batch.' };
    }
}

export async function getWeatherInfoAction(input: GetWeatherInfoInput) {
    try {
        const result = await getWeatherInfo(input);
        return { success: true, data: result };
    } catch (error) {
        console.error('Error getting weather info:', error);
        return { success: false, error: 'Failed to get weather info.' };
    }
}

export async function diagnoseImageAction(input: DiagnoseImageInput) {
    try {
        const result = await diagnoseImage(input);
        return { success: true, data: result };
    } catch (error) {
        console.error('Error diagnosing image:', error);
        return { success: false, error: 'Failed to process your image.' };
    }
}

export async function getUsageGuidelinesAction(query: string, filterType: 'All' | 'Fertilizer' | 'Pesticide' | 'Seed' | 'Tool' | 'id'): Promise<{ success: boolean, data?: Guideline[], error?: string }> {
    try {
        const result = await fetchGuidelines(query, filterType);
        return { success: true, data: result };
    } catch (error) {
        console.error('Error fetching guidelines:', error);
        return { success: false, error: 'Failed to fetch usage guidelines.' };
    }
}

export async function createContractAction(contractData: Omit<Contract, 'id' | 'status'>): Promise<{ success: boolean, data?: Contract, error?: string }> {
    try {
        const result = await createContract(contractData);
        return { success: true, data: result };
    } catch (error) {
        console.error('Error creating contract:', error);
        return { success: false, error: 'Failed to create contract.' };
    }
}

export async function updateContractStatusAction(contractId: string, status: Contract['status']): Promise<{ success: boolean; data?: Contract; error?: string; }> {
    try {
        const result = await updateContractStatus(contractId, status);
        return { success: true, data: result };
    } catch (error) {
        console.error('Error updating contract status:', error);
        return { success: false, error: 'Failed to update contract status.' };
    }
}

export async function getUsersAction(): Promise<{ success: boolean; data?: User[]; error?: string; }> {
    try {
        const result = await fetchAllUsers();
        return { success: true, data: result };
    } catch (error) {
        console.error('Error fetching users:', error);
        return { success: false, error: 'Failed to fetch users.' };
    }
}
