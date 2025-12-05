'use server';
import { runPrompt, runVisionPrompt } from '@/lib/gemini';
import { z } from 'zod';
import { fetchGuidelines, type Guideline } from '@/lib/guidelines-db';
import { createContract, type Contract, updateContractStatus, addFarmerUpdate, FarmerUpdate, addCompanyGuideline, CompanyGuideline, deleteContract, acceptContract, getContract } from '@/lib/contracts-db';
import { fetchAllUsers, type User, updateUserInDb, deleteUserFromDb, findUserById, type Seller, fetchAllSellers } from '@/lib/users-db';
import { Timestamp, doc, setDoc, writeBatch, collection, addDoc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { firestore } from '@/lib/firebase';
import { getPosts, addPostToDb, ForumPost, getPost, getCommentsForPost, addCommentToDb, ForumComment, togglePostLike, updatePost, deletePost } from '@/lib/forum-db';
import { Listing, deleteListingFromDb, updateListingInDb } from '@/lib/listings-db';
import { getChatSessionsForUser, getMessagesForSession, createNewChatSession, deleteChatSession } from '@/lib/chat-db';
import type { ChatSession, ChatMessage } from '@/lib/chat-db';
import { createNotification, getNotificationsForUser, markNotificationsAsRead, type Notification } from '@/lib/notifications-db';
import { getVendorProducts, addVendorProduct, updateVendorProduct, deleteVendorProduct, type VendorProduct, getProductsByCategory } from '@/lib/vendor-inventory-db';
import { createOrder, getUserOrders, type Order, getSellerOrders, cancelOrder, updateOrderStatus, type OrderStatus } from '@/lib/orders-db';
import type { CartItem } from '@/components/cart-sheet';
import { v4 as uuidv4 } from 'uuid';

// #region Serialize Timestamps
function serializeTimestamps(obj: any): any {
  if (obj === null || obj === undefined) {
    return obj;
  }
  if (obj instanceof Timestamp || (obj.toDate && typeof obj.toDate === 'function')) {
    return obj.toDate().toISOString();
  }
  if (obj instanceof Date) {
      return obj.toISOString();
  }
  if (Array.isArray(obj)) {
    return obj.map(serializeTimestamps);
  }
  if (typeof obj === 'object') {
    const newObj: { [key: string]: any } = {};
    for (const key in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, key)) {
        newObj[key] = serializeTimestamps(obj[key]);
      }
    }
    return newObj;
  }
  return obj;
}
// #endregion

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

// #region Main AI Actions

// Main diagnosis flow
export async function diagnose(input: DiagnoseInput): Promise<DiagnoseOutput> {
  const diagnosisPromptSchema = {
    type: 'object',
    properties: {
      diagnosis: { type: 'string', description: 'The most likely disease based on input. Reference PlantVillage dataset.' },
      confidence: { type: 'number', minimum: 0, maximum: 1 },
      severity: { type: 'string', description: 'e.g., "early", "moderate", "severe"' },
      safety_risk: { type: 'boolean', description: 'True if the diagnosis implies a significant safety risk (e.g., highly toxic pest).' },
      actions: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            title: { type: 'string', description: 'Title of the action, e.g., "Apply Fungicide"' },
            details: { type: 'string', description: 'Details of the action step.' },
            safety_critical: { type: 'boolean' },
          },
          required: ['title', 'details', 'safety_critical'],
        },
      },
    },
    required: ['diagnosis', 'confidence', 'severity', 'safety_risk', 'actions'],
  };

  const prompt = `You are an expert agronomist. Your task is to diagnose a plant issue for a farmer and provide safe, actionable recommendations based on the provided data.
Your knowledge is based on the PlantVillage dataset.

**Input Data:**
- Crop: ${input.crop}
${input.symptoms_text ? `- Symptoms (from text): ${input.symptoms_text}` : ''}

**Your Task:**
1.  **Diagnose:** Identify the most likely disease or nutrient deficiency.
2.  **Confidence:** Provide a confidence score for your diagnosis (0.0 to 1.0).
3.  **Severity:** Estimate the severity of the issue.
4.  **Safety Risk:** Flag if your diagnosis implies a safety risk for the farmer.
5.  **Actions:** Provide a list of recommended actions. For each action, provide a title, details, and flag if it is safety-critical (e.g., involves chemical pesticides).
`;

  let englishOutput: any;
  if (input.image_uri) {
    englishOutput = await runVisionPrompt(prompt, input.image_uri, diagnosisPromptSchema);
  } else {
    englishOutput = await runPrompt(prompt, diagnosisPromptSchema);
  }

  if (!englishOutput) throw new Error('AI failed to generate a diagnosis.');

  // Bilingual translation
  const translate = async (text: string) => {
    if (!text) return { en: '', kn: '' };
    if (input.language_pref === 'en') return { en: text, kn: text };
    const translationResult = await runPrompt(`Translate the following English text to Kannada, ensuring agricultural accuracy: "${text}"`, {
      type: 'object',
      properties: { translatedText: { type: 'string' } },
    });
    return {
      en: text,
      kn: translationResult.translatedText || text,
    };
  };

  const [topLabel, severity, ...actions] = await Promise.all([
    translate(englishOutput.diagnosis),
    translate(englishOutput.severity),
    ...englishOutput.actions.map(async (action: any) => ({
      title: await translate(action.title),
      details: await translate(action.details),
      safety_critical: action.safety_critical,
    })),
  ]);

  const escalate = englishOutput.confidence < 0.5 || englishOutput.safety_risk;

  return {
    top_label: topLabel,
    confidence: englishOutput.confidence,
    severity: severity,
    recommended_actions: actions,
    escalate,
    model_version: 'diag_gemini_v1.5',
  };
}

export async function translateText(input: TranslateTextInput): Promise<TranslateTextOutput> {
  const prompt = `Translate the following text to the language with code '${input.targetLanguage}'. Text: ${input.text}`;
  const result = await runPrompt(prompt, { type: 'object', properties: { translatedText: { type: 'string' } } });
  return { translatedText: result.translatedText || input.text };
}

export async function getWeatherInfo(input: GetWeatherInfoInput): Promise<any> {
    const apiKey = process.env.WEATHER_API_KEY;
    if (!apiKey) {
      throw new Error("WEATHER_API_KEY is not set in the environment.");
    }
    const apiUrl = `https://api.weatherapi.com/v1/forecast.json?key=${apiKey}&q=${input.city}&days=5&aqi=no&alerts=no`;
  
    const weatherResponse = await fetch(apiUrl);
  
    if (!weatherResponse.ok) {
      throw new Error(`Failed to fetch weather data: ${weatherResponse.statusText}`);
    }
    const weatherData = await weatherResponse.json();

    const tipPrompt = `Based on the following 5-day weather forecast for a farmer in India, provide a concise and relevant farming tip (1-2 sentences). Weather: ${JSON.stringify(weatherData.forecast.forecastday)}`;
    const tipResult = await runPrompt(tipPrompt, { type: 'object', properties: { tip: { type: 'string' } } });

    // This part is just processing, not AI.
    const { location, current, forecast } = weatherData;
    const allHours = [...forecast.forecastday[0].hour, ...(forecast.forecastday[1] ? forecast.forecastday[1].hour : [])];
    const upcomingHours = allHours.filter((hour: any) => new Date(hour.time_epoch * 1000) >= new Date()).slice(0, 8);
    // This is just data transformation, not included for brevity
    const hourlyForecast = upcomingHours.map((h: any) => ({ hour: h.time.split(' ')[1], temp: `${Math.round(h.temp_c)}°C`, condition: h.condition.text }));
    const dailyForecast = forecast.forecastday.map((d:any) => ({ day: d.date, high: `${Math.round(d.day.maxtemp_c)}°C`, low: `${Math.round(d.day.mintemp_c)}°C`, condition: d.day.condition.text }));

    return {
      city: location.name,
      current: {
        temp: `${Math.round(current.temp_c)}°C`,
        condition: current.condition.text,
        humidity: `${current.humidity}%`,
        wind: `${Math.round(current.wind_kph)} km/h`,
      },
      hourlyForecast,
      dailyForecast,
      farmingTip: tipResult.tip || "Check local advisories.",
    };
}


export async function getCropAdvisory(input: CropAdvisoryInput): Promise<CropAdvisoryOutput> {
    const apiKey = process.env.WEATHER_API_KEY;
    if (!apiKey) {
      throw new Error("WEATHER_API_KEY is not set in the environment.");
    }
    const apiUrl = `https://api.weatherapi.com/v1/forecast.json?key=${apiKey}&q=${input.city}&days=5&aqi=no&alerts=no`;
    const weatherResponse = await fetch(apiUrl);
    if (!weatherResponse.ok) return { isHighRisk: false };
    const weatherData = await weatherResponse.json();

    const advisoryPrompt = `You are an expert agronomist and meteorologist. Analyze the following 5-day weather forecast JSON. Identify if the weather creates a high-risk environment for common crop diseases or pests (e.g., fungal infections in high humidity). If a risk is identified, set 'isHighRisk' to true, create a 'riskTitle', 'riskDescription', and a 'preventativeTip'. Otherwise, set 'isHighRisk' to false. Weather Data: ${JSON.stringify(weatherData)}`;
    
    return await runPrompt(advisoryPrompt, {
        type: 'object',
        properties: {
            isHighRisk: { type: 'boolean' },
            riskTitle: { type: 'string' },
            riskDescription: { type: 'string' },
            preventativeTip: { type: 'string' },
        }
    }) as CropAdvisoryOutput;
}

export async function summarizeHistory(input: { history: { role: 'user' | 'model', content: string }[] }): Promise<string> {
    const historyText = input.history.map(h => `${h.role}: ${h.content}`).join('\n');
    const prompt = `Based on the following conversation history, create a short, concise title of no more than 5 words.\n\n${historyText}`;
    const result = await runPrompt(prompt, { type: 'object', properties: { title: { type: 'string' } } });
    return result.title || "Chat Summary";
}

// #endregion


// #region Diagnose Action (Client-facing)
export async function diagnoseAction(input: {
    userId: string;
    crop: string;
    symptoms_text?: string;
    image_uri?: string;
    language_pref: 'en' | 'kn';
    sessionId: string;
}): Promise<{ success: boolean; data?: DiagnoseOutput; error?: string }> {
    const diagnosis_id = uuidv4();
    const startTime = Date.now();

    try {
        // 1. Add user message to chat
        const userMessageContent = input.symptoms_text || input.image_uri;
        if (userMessageContent) {
            await addDoc(collection(firestore, `chatSessions/${input.sessionId}/messages`), {
                senderId: input.userId,
                role: 'user',
                type: input.image_uri ? 'image' : 'text',
                content: userMessageContent,
                createdAt: serverTimestamp(),
            });
        }
        
        // 2. Call the main diagnosis flow
        const diagnosisResult = await diagnose({
            user_id: input.userId,
            crop: input.crop,
            symptoms_text: input.symptoms_text,
            image_uri: input.image_uri,
            language_pref: input.language_pref,
        });

        // 3. Add bot response to chat
        await addDoc(collection(firestore, `chatSessions/${input.sessionId}/messages`), {
            senderId: 'ai-assistant',
            role: 'bot',
            type: 'remedy',
            content: diagnosisResult, // Store the entire structured object
            createdAt: serverTimestamp(),
        });
        
        // 4. Asynchronous logging and escalation
        const logAndEscalate = async () => {
            const processing_time_ms = Date.now() - startTime;
            const logEntry = {
                diagnosis_id,
                user_id: input.userId,
                timestamp: serverTimestamp(),
                language_pref: input.language_pref,
                request: {
                    crop: input.crop,
                    symptoms_text: input.symptoms_text,
                },
                response: {
                    ...diagnosisResult,
                    top_label: diagnosisResult.top_label.en, // Log english version for consistency
                },
                model_version: diagnosisResult.model_version,
                processing_time_ms,
                confidence: diagnosisResult.confidence,
            };

            // Log to diagnosis_logs
            await setDoc(doc(firestore, 'diagnosis_logs', diagnosis_id), logEntry);
            
            // Handle Escalation
            if (diagnosisResult.escalate) {
                const escalationTicket = {
                    ticket_id: diagnosis_id,
                    user_id: input.userId,
                    status: 'open',
                    created_at: serverTimestamp(),
                    diagnosis_log_ref: doc(firestore, 'diagnosis_logs', diagnosis_id),
                };
                await setDoc(doc(firestore, 'escalations', diagnosis_id), escalationTicket);
                // In a real scenario, an FCM push notification would be triggered here.
            }
            
            // Handle labeling queue for active learning
            if (diagnosisResult.confidence < 0.65 && input.image_uri) {
                 await addDoc(collection(firestore, 'label_queue'), {
                    diagnosis_id,
                    source_image_uri: input.image_uri,
                    predicted_label: diagnosisResult.top_label.en,
                    confidence: diagnosisResult.confidence,
                    added_at: serverTimestamp(),
                 });
            }
        };
        
        // Don't wait for logging to complete to return response to user
        logAndEscalate();

        return { success: true, data: diagnosisResult };

    } catch (error: any) {
        console.error('Error in diagnoseAction:', error);
        const errorMessage = error.message || 'Failed to process your request.';
        
        // Log error to chat
        await addDoc(collection(firestore, `chatSessions/${input.sessionId}/messages`), {
            senderId: 'ai-assistant',
            role: 'bot',
            type: 'text',
            content: `Sorry, an error occurred: ${errorMessage}`,
            createdAt: serverTimestamp(),
        });
        
        // Log to diagnosis_logs for analysis
        const logError = {
            diagnosis_id,
            user_id: input.userId,
            timestamp: serverTimestamp(),
            request: { crop: input.crop, symptoms_text: input.symptoms_text },
            error: errorMessage,
            processing_time_ms: Date.now() - startTime,
        };
        await setDoc(doc(firestore, 'diagnosis_logs', diagnosis_id), logError);

        return { success: false, error: errorMessage };
    }
}
// #endregion

export async function translateTextAction(input: TranslateTextInput): Promise<{ success: boolean; data?: TranslateTextOutput; error?: string }> {
    try {
        const result = await translateText(input);
        return { success: true, data: result };
    } catch (error) {
        console.error('Error translating text:', error);
        return { success: false, error: 'Failed to translate text.' };
    }
}

export async function getWeatherInfoAction(input: GetWeatherInfoInput): Promise<{ success: boolean; data?: any; error?: string }> {
    try {
        const result = await getWeatherInfo(input);
        return { success: true, data: result };
    } catch (error: any) {
        console.error('Error getting weather info:', error);
        return { success: false, error: error.message || 'Failed to get weather info.' };
    }
}

export async function getCropAdvisoryAction(input: CropAdvisoryInput): Promise<{ success: boolean; data?: CropAdvisoryOutput; error?: string }> {
    try {
        const result = await getCropAdvisory(input);
        return { success: true, data: result };
    } catch (error: any) {
        console.error('Error getting crop advisory:', error);
        return { success: false, error: error.message || 'Failed to get crop advisory.' };
    }
}

export async function getChatSessionsAction(userId: string): Promise<{ success: boolean; data?: ChatSession[]; error?: string }> {
    try {
        const sessions = await getChatSessionsForUser(userId);
        return { success: true, data: serializeTimestamps(sessions) };
    } catch (error) {
        console.error('Error fetching chat sessions:', error);
        return { success: false, error: 'Failed to fetch chat history.' };
    }
}

export async function getMessagesAction(sessionId: string): Promise<{ success: boolean; data?: ChatMessage[]; error?: string }> {
    try {
        const messages = await getMessagesForSession(sessionId);
        return { success: true, data: serializeTimestamps(messages) };
    } catch (error) {
        console.error('Error fetching messages:', error);
        return { success: false, error: 'Failed to fetch messages.' };
    }
}

export async function createNewChatAction(userId: string, title: string, welcomeMessage: string): Promise<{ success: boolean; data?: ChatSession; error?: string }> {
    try {
        const newSession = await createNewChatSession(userId, title, welcomeMessage);
        return { success: true, data: serializeTimestamps(newSession) };
    } catch (error) {
        console.error('Error creating new chat:', error);
        return { success: false, error: 'Failed to create new chat.' };
    }
}

export async function deleteChatAction(sessionId: string): Promise<{ success: boolean; error?: string }> {
    try {
        await deleteChatSession(sessionId);
        return { success: true };
    } catch (error) {
        console.error('Error deleting chat:', error);
        return { success: false, error: 'Failed to delete chat.' };
    }
}

export async function getUsageGuidelinesAction(query: string, filterType: 'All' | 'Fertilizer' | 'Pesticide' | 'Seed' | 'Tool' | 'id'): Promise<{ success: boolean, data?: Guideline[], error?: string }> {
    try {
        const result = await fetchGuidelines(query, filterType);
        return { success: true, data: result };
    } catch (error) {
        console.error('Error fetching guidelines:', error);
        return { success: false, error: 'Failed to fetch usage guidelines.' };
    }
}

export async function createContractAction(contractData: Omit<Contract, 'id' | 'status' | 'createdAt' | 'farmerId' | 'farmerName'>): Promise<{ success: boolean, data?: Contract, error?: string }> {
    try {
        const result = await createContract(contractData);
        return { success: true, data: serializeTimestamps(result) };
    } catch (error) {
        console.error('Error creating contract:', error);
        return { success: false, error: 'Failed to create contract.' };
    }
}

export async function acceptContractAction(contractId: string, farmerId: string, farmerName: string): Promise<{ success: boolean; data?: Contract; error?: string; }> {
    try {
        const result = await acceptContract(contractId, farmerId, farmerName);
        if (result) {
            await createNotification({
                userId: result.companyId,
                fromUserName: farmerName,
                message: `has accepted your open contract for ${result.cropType}.`,
                link: `/contracts`,
            });
            const chatId = [result.companyId, farmerId].sort().join('_');
            const chatRef = doc(firestore, 'chatSessions', chatId);
            const chatDoc = await getDoc(chatRef);
            if (!chatDoc.exists()) {
                const batch = writeBatch(firestore);
                batch.set(chatRef, {
                    participants: [result.companyId, farmerId],
                    unreadCounts: { [result.companyId]: 0, [farmerId]: 0 }
                });
                await batch.commit();
            }
        }
        return { success: true, data: serializeTimestamps(result) };
    } catch (error) {
        console.error('Error accepting contract:', error);
        return { success: false, error: 'Failed to accept contract.' };
    }
}

export async function updateContractStatusAction(contractId: string, status: Contract['status']): Promise<{ success: boolean; data?: Partial<Contract>; error?: string; }> {
    try {
        const result = await updateContractStatus(contractId, status);
        return { success: true, data: serializeTimestamps(result) };
    } catch (error) {
        console.error('Error updating contract status:', error);
        return { success: false, error: 'Failed to update contract status.' };
    }
}

export async function addFarmerUpdateAction(
  contractId: string,
  updateData: Omit<FarmerUpdate, 'id' | 'timestamp' | 'contractId' | 'photoUrl'>
): Promise<{ success: boolean; data?: FarmerUpdate; error?: string }> {
  try {
    const result = await addFarmerUpdate(contractId, updateData);
    const contract = await getContract(contractId);
    if (contract && contract.farmerId) {
      const farmer = await findUserById(contract.farmerId);
      if (farmer) {
        await createNotification({
          userId: contract.companyId,
          fromUserName: farmer.name || 'A farmer',
          message: `posted a new update for the '${contract.cropType}' contract.`,
          link: '/contracts',
        });
      }
    }
    return { success: true, data: serializeTimestamps(result) };
  } catch (error: any) {
    console.error('Error adding farmer update:', error);
    if (
      error.message &&
      error.message.includes('The specified bucket does not exist')
    ) {
      return {
        success: false,
        error:
          'Firebase Storage has not been enabled for this project. Please go to the Firebase Console, select your project, navigate to Storage, and click "Get Started" to enable it.',
      };
    }
    return { success: false, error: error.message || 'Failed to add farmer update.' };
  }
}

export async function addCompanyGuidelineAction(contractId: string, guidelineData: Omit<CompanyGuideline, 'id' | 'guidelineTimestamp' | 'contractId'>): Promise<{ success: boolean; data?: CompanyGuideline; error?: string; }> {
    try {
        const result = await addCompanyGuideline(contractId, guidelineData);
        const contract = await getContract(contractId);
        if (contract && contract.farmerId) {
            await createNotification({
                userId: contract.farmerId,
                fromUserName: contract.companyName,
                message: `posted a new guideline for your '${contract.cropType}' contract.`,
                link: '/contracts'
            });
        }
        return { success: true, data: serializeTimestamps(result) };
    } catch (error) {
        console.error('Error adding company guideline:', error);
        return { success: false, error: 'Failed to add company guideline.' };
    }
}

export async function getUsersAction(): Promise<{ success: boolean; data?: User[]; error?: string; }> {
    try {
        const result = await fetchAllUsers();
        return { success: true, data: serializeTimestamps(result) };
    } catch (error) {
        console.error('Error fetching users:', error);
        return { success: false, error: 'Failed to fetch users.' };
    }
}
export async function getSellersAction(): Promise<{ success: boolean; data?: Seller[]; error?: string; }> {
    try {
        const result = await fetchAllSellers();
        return { success: true, data: serializeTimestamps(result) };
    } catch (error) {
        console.error('Error fetching sellers:', error);
        return { success: false, error: 'Failed to fetch sellers.' };
    }
}

export async function updateUserAction(userId: string, userData: Partial<User>): Promise<{ success: boolean; data?: User; error?: string; }> {
    try {
        const result = await updateUserInDb(userId, userData);
        return { success: true, data: serializeTimestamps(result) };
    } catch (error) {
        console.error('Error updating user:', error);
        return { success: false, error: 'Failed to update user.' };
    }
}

export async function deleteUserAction(userId: string): Promise<{ success: boolean; error?: string }> {
    try {
        await deleteUserFromDb(userId);
        return { success: true };
    } catch (error) {
        console.error('Error deleting user:', error);
        return { success: false, error: 'Failed to delete user.' };
    }
}

export async function deleteContractAction(contractId: string): Promise<{ success: boolean; error?: string }> {
    try {
        await deleteContract(contractId);
        return { success: true };
    } catch (error) {
        console.error('Error deleting contract:', error);
        return { success: false, error: 'Failed to delete contract.' };
    }
}

export async function getPostsAction(): Promise<{ success: boolean; data?: ForumPost[]; error?: string; }> {
    try {
        const result = await getPosts();
        return { success: true, data: serializeTimestamps(result) };
    } catch (error) {
        console.error('Error fetching posts:', error);
        return { success: false, error: 'Failed to fetch posts.' };
    }
}

export async function getPostAction(postId: string): Promise<{ success: boolean; data?: ForumPost | null; error?: string; }> {
    try {
        const result = await getPost(postId);
        return { success: true, data: serializeTimestamps(result) };
    } catch (error) {
        console.error('Error fetching post:', error);
        return { success: false, error: 'Failed to fetch post.' };
    }
}

export async function addPostAction(postData: Omit<ForumPost, 'postId' | 'timestamp' | 'likes'>): Promise<{ success: boolean; data?: ForumPost; error?: string; }> {
    try {
        const result = await addPostToDb(postData);
        return { success: true, data: serializeTimestamps(result) };
    } catch (error: any) {
        console.error('Error adding post:', error);
        return { success: false, error: error.message || 'Failed to add post.' };
    }
}

export async function updatePostAction(postId: string, postData: { title: string; content: string }): Promise<{ success: boolean; data?: ForumPost; error?: string; }> {
    try {
        const result = await updatePost(postId, postData);
        return { success: true, data: serializeTimestamps(result) };
    } catch (error) {
        console.error('Error updating post:', error);
        return { success: false, error: 'Failed to update post.' };
    }
}

export async function deletePostAction(postId: string): Promise<{ success: boolean; error?: string; }> {
    try {
        await deletePost(postId);
        return { success: true };
    } catch (error) {
        console.error('Error deleting post:', error);
        return { success: false, error: 'Failed to delete post.' };
    }
}

export async function getCommentsAction(postId: string): Promise<{ success: boolean; data?: ForumComment[]; error?: string; }> {
    try {
        const result = await getCommentsForPost(postId);
        return { success: true, data: serializeTimestamps(result) };
    } catch (error) {
        console.error('Error fetching comments:', error);
        return { success: false, error: 'Failed to fetch comments.' };
    }
}

export async function addCommentAction(postId: string, commentData: Omit<ForumComment, 'commentId' | 'postId' | 'timestamp'>): Promise<{ success: boolean; data?: ForumComment; error?: string; }> {
    try {
        const result = await addCommentToDb(postId, commentData);
        return { success: true, data: serializeTimestamps(result) };
    } catch (error: any) {
        console.error('Error adding comment:', error);
        return { success: false, error: error.message || 'Failed to add comment.' };
    }
}

export async function togglePostLikeAction(postId: string, userId: string): Promise<{ success: boolean; data?: ForumPost; error?: string; }> {
    try {
        const result = await togglePostLike(postId, userId);
        return { success: true, data: serializeTimestamps(result) };
    } catch (error) {
        console.error('Error toggling post like:', error);
        return { success: false, error: 'Failed to update like status.' };
    }
}

export async function updateListingAction(listingId: string, listingData: Partial<Listing>): Promise<{ success: boolean, data?: Listing, error?: string }> {
    try {
        const result = await updateListingInDb(listingId, listingData);
        return { success: true, data: serializeTimestamps(result) };
    } catch (error) {
        console.error('Error updating listing:', error);
        return { success: false, error: 'Failed to update listing.' };
    }
}

export async function deleteListingAction(listingId: string): Promise<{ success: boolean, error?: string }> {
    try {
        await deleteListingFromDb(listingId);
        return { success: true };
    } catch (error) {
        console.error('Error deleting listing:', error);
        return { success: false, error: 'Failed to delete listing.' };
    }
}

export async function summarizeHistoryAction(
  history: { role: 'user' | 'model'; content: string }[]
): Promise<{ success: boolean; data?: string; error?: string }> {
  try {
    const title = await summarizeHistory({history});
    return { success: true, data: title };
  } catch (error) {
    console.error('Error summarizing history:', error);
    return { success: false, error: 'Failed to summarize history.' };
  }
}

export async function getNotificationsAction(userId: string): Promise<{ success: boolean, data?: Notification[], error?: string }> {
    try {
        const result = await getNotificationsForUser(userId);
        return { success: true, data: serializeTimestamps(result) };
    } catch (error) {
        console.error('Error fetching notifications:', error);
        return { success: false, error: 'Failed to fetch notifications.' };
    }
}

export async function markNotificationsReadAction(userId: string): Promise<{ success: boolean, error?: string }> {
    try {
        await markNotificationsAsRead(userId);
        return { success: true };
    } catch (error) {
        console.error('Error marking notifications as read:', error);
        return { success: false, error: 'Failed to mark notifications as read.' };
    }
}

export async function approveSellerAction(sellerId: string): Promise<{ success: boolean, error?: string }> {
    try {
        await updateDoc(doc(firestore, 'sellers', sellerId), {
            status: 'approved',
            rejectionReason: null
        });
        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}

export async function rejectSellerAction(sellerId: string, reason: string): Promise<{ success: boolean, error?: string }> {
    try {
        const sellerRef = doc(firestore, 'sellers', sellerId);
        const sellerDoc = await getDoc(sellerRef);
        if (!sellerDoc.exists()) {
            return { success: false, error: "Seller not found." };
        }
        const currentAttempts = sellerDoc.data()?.verificationAttempts || 0;
        const newAttempts = currentAttempts + 1;
        let newStatus = 'needs_correction';
        if (newAttempts >= 3) {
            newStatus = 'banned';
        }
        await updateDoc(sellerRef, {
            status: newStatus,
            verificationAttempts: newAttempts,
            rejectionReason: reason,
        });
        return { success: true };
    } catch (error: any) {
         return { success: false, error: error.message };
    }
}

export async function getVendorProductsAction(sellerId: string): Promise<{ success: boolean; data?: VendorProduct[]; error?: string; }> {
    try {
        const result = await getVendorProducts(sellerId);
        return { success: true, data: serializeTimestamps(result) };
    } catch (error) {
        console.error('Error fetching vendor products:', error);
        return { success: false, error: 'Failed to fetch products.' };
    }
}

export async function getProductsByCategoryAction(category: 'Fertilizers' | 'Pesticides' | 'Tools' | 'Seeds'): Promise<{ success: boolean; data?: VendorProduct[]; error?: string; }> {
    try {
        const result = await getProductsByCategory(category);
        return { success: true, data: serializeTimestamps(result) };
    } catch (error) {
        console.error(`Error fetching products for category ${category}:`, error);
        return { success: false, error: `Failed to fetch products for ${category}.` };
    }
}

export async function addVendorProductAction(productData: Omit<VendorProduct, 'productId'>): Promise<{ success: boolean; data?: VendorProduct; error?: string; }> {
    try {
        const result = await addVendorProduct(productData);
        return { success: true, data: serializeTimestamps(result) };
    } catch (error: any) {
        console.error('Error adding vendor product:', error);
        return { success: false, error: error.message || 'Failed to add product.' };
    }
}

export async function updateVendorProductAction(productId: string, productData: Partial<Omit<VendorProduct, 'productId' | 'sellerId'>>): Promise<{ success: boolean; data?: VendorProduct; error?: string; }> {
    try {
        const result = await updateVendorProduct(productId, productData);
        return { success: true, data: serializeTimestamps(result) };
    } catch (error: any) {
        console.error('Error updating vendor product:', error);
        return { success: false, error: error.message || 'Failed to update product.' };
    }
}

export async function deleteVendorProductAction(productId: string): Promise<{ success: boolean; error?: string; }> {
    try {
        await deleteVendorProduct(productId);
        return { success: true };
    } catch (error: any) {
        console.error('Error deleting vendor product:', error);
        return { success: false, error: error.message || 'Failed to delete product.' };
    }
}

export async function createOrderAction(
    userId: string,
    items: CartItem[],
    totalAmount: number
): Promise<{ success: boolean; data?: Order; error?: string }> {
    try {
        const order = await createOrder({ userId, items, totalAmount });
        const farmer = await findUserById(userId, 'users');
        const fromUserName = farmer?.name || 'A customer';
        const sellerIds = new Set(items.map(item => item.sellerId));
        for (const sellerId of sellerIds) {
            await createNotification({
                userId: sellerId,
                fromUserName: fromUserName,
                message: `has placed a new order. Check your order history to see the details.`,
                link: '/order-history',
            });
        }
        return { success: true, data: serializeTimestamps(order) };
    } catch (error: any) {
        return { success: false, error: error.message || "Failed to create order." };
    }
}

export async function getUserOrdersAction(userId: string): Promise<{ success: boolean; data?: Order[]; error?: string }> {
    try {
        const sellerProfile = await findUserById(userId, 'sellers');
        
        if (sellerProfile?.role === 'seller') {
            const orders = await getSellerOrders(userId);
            return { success: true, data: serializeTimestamps(orders) };
        } 
        
        const orders = await getUserOrders(userId);
        return { success: true, data: serializeTimestamps(orders) };

    } catch (error: any) {
        console.error("Error in getUserOrdersAction:", error);
        return { success: false, error: error.message || "Failed to fetch orders." };
    }
}

export async function cancelOrderAction(orderId: string, userId: string): Promise<{ success: boolean, data?: Order, error?: string }> {
    try {
        const result = await cancelOrder(orderId, userId);
        return { success: true, data: serializeTimestamps(result) };
    } catch (error: any) {
        console.error("Error cancelling order:", error);
        return { success: false, error: error.message || "Failed to cancel order." };
    }
}

export async function updateOrderStatusAction(orderId: string, status: OrderStatus): Promise<{ success: boolean; data?: Order; error?: string }> {
    try {
        const result = await updateOrderStatus(orderId, status);
        const order = await getDoc(doc(firestore, 'orders', orderId));
        const orderData = order.data() as Order;

        if (status === 'Processing') {
             await createNotification({
                userId: orderData.userId,
                fromUserName: 'The seller', // This could be improved by fetching seller name
                message: `has accepted your order #${orderId.substring(0, 6)} and is now processing it.`,
                link: '/order-history',
            });
        } else if (status === 'Delivered') {
            await createNotification({
                userId: orderData.userId,
                fromUserName: 'The seller',
                message: `Your order #${orderId.substring(0, 6)} has been delivered! You can now rate the products.`,
                link: '/order-history',
            });
        }
        return { success: true, data: serializeTimestamps(result) };
    } catch (error: any) {
        console.error("Error updating order status:", error);
        return { success: false, error: error.message || "Failed to update order status." };
    }
}

type ProductRating = {
    productId: string;
    userId: string;
    rating: number;
    comment?: string;
};

export async function addProductRatingAction(params: {
    orderId: string,
    ratings: ProductRating[]
}): Promise<{ success: boolean; error?: string }> {
    try {
        const user = await findUserById(params.ratings[0].userId);
        if (!user) {
            throw new Error("User submitting the rating not found.");
        }

        const batch = writeBatch(firestore);

        for (const rating of params.ratings) {
            const productRef = doc(firestore, 'vendor_inventory', rating.productId);
            const productDoc = await getDoc(productRef);
            
            if (productDoc.exists()) {
                const productData = productDoc.data() as VendorProduct;
                const existingRatings = productData.ratings || [];
                const userRatingIndex = existingRatings.findIndex(r => r.userId === rating.userId);
                
                const newRatingPayload = {
                    ...rating,
                    comment: rating.comment || '',
                    ratedAt: serverTimestamp(),
                };

                if (userRatingIndex > -1) {
                    // Update existing rating
                    existingRatings[userRatingIndex] = { ...existingRatings[userRatingIndex], ...newRatingPayload };
                } else {
                    // Add new rating
                    existingRatings.push(newRatingPayload);
                }

                batch.update(productRef, { ratings: existingRatings });

                // Create a notification for the seller
                await createNotification({
                    userId: productData.sellerId,
                    fromUserName: user.name || 'A customer',
                    message: `left a ${rating.rating}-star review on your product: ${productData.productName}.`,
                    link: `/seller-dashboard`
                });
            }
        }
        
        // Mark the order as rated
        const orderRef = doc(firestore, 'orders', params.orderId);
        batch.update(orderRef, { isRated: true });

        await batch.commit();

        return { success: true };

    } catch (error: any) {
        console.error("Error in addProductRatingAction:", error);
        return { success: false, error: error.message || "Failed to add ratings." };
    }
}
