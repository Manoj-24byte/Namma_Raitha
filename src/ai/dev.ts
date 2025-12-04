
import '@/lib/firebase-admin'; // Ensure admin app is initialized
import '@/ai/genkit';

// Keep old flows for now to avoid breaking existing code, but add the new v1 flow
import '@/ai/flows/generate-remedies.ts';
import '@/ai/flows/diagnose-text-query.ts';
import '@/ai/flows/translate-text.ts';
import '@/ai/flows/get-weather-info.ts';
import '@/ai/flows/diagnose-image-query.ts';
import '@/ai/flows/summarize-history.ts';
import '@/ai/flows/get-crop-advisory.ts';
import '@/ai/flows/v1/diagnose.ts';
