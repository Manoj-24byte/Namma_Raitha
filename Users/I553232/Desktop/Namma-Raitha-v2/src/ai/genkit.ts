import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/google-genai';

export const ai = genkit({
  plugins: [googleAI({
      apiKey: "AIzaSyBgjuppGc7VK-NM4z9l6-0Jice3XTNgQZ0"
  })],
});
