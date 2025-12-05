
import dotenv from 'dotenv';
dotenv.config({ path: process.cwd() + '/.env' });

import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/google-genai';

export const ai = genkit({
  plugins: [googleAI({
      apiKey: process.env.GOOGLE_API_KEY
  })],
});
