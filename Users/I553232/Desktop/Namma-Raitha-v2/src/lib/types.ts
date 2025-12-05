
import { z } from 'zod';

// #region Diagnose Types
export const DiagnoseInputSchema = z.object({
  user_id: z.string().describe('Firebase Authenticated UID'),
  crop: z.string().describe('The crop type selected by the user, e.g., "tomato".'),
  symptoms_text: z.string().optional().describe("Farmer's text description of symptoms."),
  image_uri: z.string().optional().describe('Data URI for an uploaded image.'),
  language_pref: z.enum(['en', 'kn']).describe('Preferred language for the output.'),
});
export type DiagnoseInput = z.infer<typeof DiagnoseInputSchema>;

const PairedTextSchema = z.object({
  en: z.string().describe('The English version of the text.'),
  kn: z.string().describe('The verified Kannada translation of the text.'),
});

const RecommendedActionSchema = z.object({
  title: PairedTextSchema,
  details: PairedTextSchema,
  safety_critical: z.boolean().describe('True if this action involves chemicals or physical risk.'),
});

export const DiagnoseOutputSchema = z.object({
  top_label: PairedTextSchema.describe('The primary diagnosis label.'),
  confidence: z.number().min(0).max(1).describe('The confidence score of the diagnosis (0 to 1).'),
  severity: PairedTextSchema.describe('The estimated severity of the condition.'),
  recommended_actions: z.array(RecommendedActionSchema).describe('A list of steps for the farmer to take.'),
  escalate: z.boolean().describe('True if this case should be escalated to a human expert.'),
  model_version: z.string().describe('The version tag of the diagnosis model used.'),
});
export type DiagnoseOutput = z.infer<typeof DiagnoseOutputSchema>;
// #endregion

// #region Translate Types
export const TranslateTextInputSchema = z.object({
  text: z.string().describe('The text to translate.'),
  targetLanguage: z.string().describe('The target language code (e.g., "kn" for Kannada, "en" for English).'),
});
export type TranslateTextInput = z.infer<typeof TranslateTextInputSchema>;

export const TranslateTextOutputSchema = z.object({
  translatedText: z.string().describe('The translated text.'),
});
export type TranslateTextOutput = z.infer<typeof TranslateTextOutputSchema>;
// #endregion

// #region Weather Types
export const GetWeatherInfoInputSchema = z.object({
  city: z.string().describe("The city name to fetch weather for."),
});
export type GetWeatherInfoInput = z.infer<typeof GetWeatherInfoInputSchema>;

const HourForecastSchema = z.object({
  hour: z.string(),
  temp: z.string(),
  condition: z.string(),
});

const DayForecastSchema = z.object({
  day: z.string(),
  high: z.string(),
  low: z.string(),
  condition: z.string(),
});

export const GetWeatherInfoOutputSchema = z.object({
  city: z.string(),
  current: z.object({
    temp: z.string(),
    condition: z.string(),
    humidity: z.string(),
    wind: z.string(),
  }),
  hourlyForecast: z.array(HourForecastSchema),
  dailyForecast: z.array(DayForecastSchema),
  farmingTip: z.string(),
});
export type GetWeatherInfoOutput = z.infer<typeof GetWeatherInfoOutputSchema>;
// #endregion

// #region Advisory Types
export const CropAdvisoryInputSchema = z.object({
  city: z.string().describe("The city name to fetch the weather forecast for and generate an advisory."),
});
export type CropAdvisoryInput = z.infer<typeof CropAdvisoryInputSchema>;

export const CropAdvisoryOutputSchema = z.object({
  isHighRisk: z.boolean(),
  riskTitle: z.string().optional(),
  riskDescription: z.string().optional(),
  preventativeTip: z.string().optional(),
});
export type CropAdvisoryOutput = z.infer<typeof CropAdvisoryOutputSchema>;
// #endregion


export interface VendorProduct {
  productId: string;
  sellerId: string;
  productName: string;
  description: string;
  category: 'Fertilizers' | 'Pesticides' | 'Tools' | 'Seeds';
  manufacturer: string;
  cost: number;
  photoUrls: string[];
  ratings?: { userId: string; rating: number; comment?: string; ratedAt: any }[];
  mfgDate?: string;
  expiryDate?: string;
  manualUrl?: string;
}

    
