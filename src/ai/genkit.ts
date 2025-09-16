
import {genkit} from 'genkit';
import {googleAI as googleAIPlugin} from '@genkit-ai/googleai';
import {googleCloud as googleCloudPlugin} from '@genkit-ai/google-cloud';

export const ai = genkit({
  plugins: [googleCloudPlugin(), googleAIPlugin()],
  model: 'googleai/gemini-2.0-flash',
});
