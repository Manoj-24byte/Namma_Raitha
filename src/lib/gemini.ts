'use server';

import {
  GoogleGenerativeAI,
  HarmCategory,
  HarmBlockThreshold,
} from '@google/generative-ai';

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  throw new Error('GEMINI_API_KEY is not set');
}

const genAI = new GoogleGenerativeAI(apiKey);

// Use two stable models: one for text-only, one for vision.
const textModel = genAI.getGenerativeModel({
  model: 'gemini-pro',
});
const visionModel = genAI.getGenerativeModel({
  model: 'gemini-pro-vision',
});


const generationConfig = {
  temperature: 0.7,
  topP: 1,
  topK: 1,
  maxOutputTokens: 2048,
};

const safetySettings = [
  {
    category: HarmCategory.HARM_CATEGORY_HARASSMENT,
    threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
  },
  {
    category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
    threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
  },
  {
    category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
    threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
  },
  {
    category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
    threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
  },
];

// Simplified function for text-only prompts
export async function runPrompt(prompt: string): Promise<string> {
  const result = await textModel.generateContent({
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig,
    safetySettings,
  });
  return result.response.text();
}

// Simplified function for vision prompts
export async function runVisionPrompt(
  prompt: string,
  imageUri: string
): Promise<string> {
  const imageParts = [
    {
      inlineData: {
        mimeType: imageUri.split(';')[0].split(':')[1],
        data: imageUri.split(',')[1],
      },
    },
    { text: prompt },
  ];

  const result = await visionModel.generateContent({
    contents: [{ role: 'user', parts: imageParts }],
    generationConfig,
    safetySettings,
  });

  return result.response.text();
}
