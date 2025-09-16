
import { config } from 'dotenv';
config();

import '@/lib/firebase-admin'; // Ensure admin app is initialized
import '@/ai/genkit';


import '@/ai/flows/generate-remedies.ts';
import '@/ai/flows/diagnose-text-query.ts';
import '@/ai/flows/translate-text.ts';
import '@/ai/flows/get-weather-info.ts';
import '@/ai/flows/diagnose-image-query.ts';
import '@/ai/flows/summarize-history.ts';
