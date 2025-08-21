import { config } from 'dotenv';
config();

import '@/ai/flows/generate-remedies.ts';
import '@/ai/flows/diagnose-text-query.ts';
import '@/ai/flows/translate-text.ts';
import '@/ai/flows/get-weather-info.ts';
import '@/ai/flows/diagnose-image-query.ts';
import '@/ai/flows/translate-text-batch.ts';
