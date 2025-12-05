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

const textModel = genAI.getGenerativeModel({
  model: 'gemini-pro',
  apiVersion: 'v1',
});

const visionModel = genAI.getGenerativeModel({
  model: 'gemini-pro-vision',
  apiVersion: 'v1',
});

const generationConfig = {
  temperature: 0.9,
  topP: 1,
  topK: 1,
  maxOutputTokens: 2048,
  responseMimeType: 'application/json',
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

export async function runPrompt(prompt: string, schema?: any) {
  const parts = [
    {
      text: prompt,
    },
  ];

  if (schema) {
    parts.push({
      text: `\nOutput JSON adhering to this schema:\n${JSON.stringify(
        schema
      )}`,
    });
  }

  const result = await textModel.generateContent({
    contents: [{ role: 'user', parts }],
    generationConfig,
    safetySettings,
  });

  try {
    const jsonString = result.response.text();
    return JSON.parse(jsonString);
  } catch (e) {
    console.error('Failed to parse JSON response from AI:', e);
    // Handle cases where the response is not valid JSON
    return { text: result.response.text() };
  }
}

export async function runVisionPrompt(
  prompt: string,
  imageUri: string,
  schema?: any
) {
  const imageParts = [
    {
      inlineData: {
        mimeType: imageUri.split(';')[0].split(':')[1],
        data: imageUri.split(',')[1],
      },
    },
    { text: prompt },
  ];

  if (schema) {
    imageParts.push({
      text: `\nOutput JSON adhering to this schema:\n${JSON.stringify(
        schema
      )}`,
    });
  }

  const result = await visionModel.generateContent({
    contents: [{ role: 'user', parts: imageParts }],
    generationConfig,
    safetySettings,
  });

  try {
    const jsonString = result.response.text();
    return JSON.parse(jsonString);
  } catch (e) {
    console.error('Failed to parse JSON response from AI vision:', e);
    return { text: result.response.text() };
  }
}
