
import dotenv from 'dotenv';
dotenv.config({ path: '.env' });

import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/google-genai';
import {registerFlows} from '@genkit-ai/next/server';
import * as path from 'path';

genkit({
  plugins: [googleAI()],
  logLevel: 'debug',
  enableTracingAndMetrics: true,
});

registerFlows(path.resolve('./src/ai/flows'));
