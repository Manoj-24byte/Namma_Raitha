
import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/googleai';
import {googleCloud} from '@genkit-ai/google-cloud';

export const ai = genkit({
  plugins: [googleCloud(), googleAI()],
  model: 'googleai/gemini-2.0-flash',
});
