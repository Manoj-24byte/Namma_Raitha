
'use server';

import { generateText, type CoreMessage } from 'ai';
import { google } from '@ai-sdk/google';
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
import { DiagnoseInput, DiagnoseOutput, TranslateTextInput, TranslateTextOutput, GetWeatherInfoInput, GetWeatherInfoOutput, CropAdvisoryInput, CropAdvisoryOutput } from '@/lib/types';


// #region Disease Database (Moved from lib/disease-db.ts)
type DiseaseInfo = {
    disease: { en: string, kn: string };
    keywords: { en: string[], kn: string[] };
    severity: { en: string, kn: string };
    actions: DiagnoseOutput['recommended_actions'];
}

const diseaseDatabase: { [crop: string]: DiseaseInfo[] } = {
    tomato: [
        {
            disease: { en: "Early Blight", kn: "ಮುಂಚಿನ ರೋಗ" },
            keywords: { en: ["spots", "yellow", "ring", "concentric", "lower leaves"], kn: ["ಚುಕ್ಕೆಗಳು", "ಹಳದಿ", "ಉಂಗುರ"] },
            severity: { en: "Moderate", kn: "ಮಧ್ಯಮ" },
            actions: [
                {
                    title: { en: "Sanitation", kn: "ನೈರ್ಮಲ್ಯ" },
                    details: { en: "Remove and destroy infected lower leaves. Clean up fallen debris around the plant.", kn: "ಸೋಂಕಿತ ಕೆಳಗಿನ ಎಲೆಗಳನ್ನು ತೆಗೆದುಹಾಕಿ ನಾಶಮಾಡಿ. ಗಿಡದ ಸುತ್ತ ಬಿದ್ದಿರುವ ಕಸವನ್ನು ಸ್ವಚ್ಛಗೊಳಿಸಿ." },
                    safety_critical: false,
                },
                {
                    title: { en: "Apply Fungicide", kn: "ಶಿಲೀಂಧ್ರನಾಶಕವನ್ನು ಅನ್ವಯಿಸಿ" },
                    details: { en: "Apply a copper-based or chlorothalonil fungicide according to label directions. Ensure thorough coverage.", kn: "ಲೇಬಲ್ ನಿರ್ದೇಶನಗಳ ಪ್ರಕಾರ ತಾಮ್ರ-ಆಧಾರಿತ ಅಥವಾ ಕ್ಲೋರೋಥಾಲೋನಿಲ್ ಶಿಲೀಂಧ್ರನಾಶಕವನ್ನು ಅನ್ವಯಿಸಿ. ಸಂಪೂರ್ಣವಾಗಿ ಆವರಿಸುವುದನ್ನು ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಿ." },
                    safety_critical: true,
                }
            ]
        },
        {
            disease: { en: "Late Blight", kn: "ತಡವಾದ ರೋಗ" },
            keywords: { en: ["lesions", "bluish-gray", "white mold", "fast spreading"], kn: ["ಗಾಯಗಳು", "ನೀಲಿ-ಬೂದು", "ಬಿಳಿ ಬೂಷ್ಟು"] },
            severity: { en: "Severe", kn: "ತೀವ್ರ" },
            actions: [
                {
                    title: { en: "Immediate Removal", kn: "ತಕ್ಷಣದ ತೆಗೆದುಹಾಕುವಿಕೆ" },
                    details: { en: "Remove and burn all infected plants immediately to prevent rapid spread. Do not compost.", kn: "ವೇಗವಾಗಿ ಹರಡುವುದನ್ನು ತಡೆಯಲು ಎಲ್ಲಾ ಸೋಂಕಿತ ಸಸ್ಯಗಳನ್ನು ತಕ್ಷಣವೇ ತೆಗೆದುಹಾಕಿ ಮತ್ತು ಸುಟ್ಟುಹಾಕಿ. ಕಾಂಪೋಸ್ಟ್ ಮಾಡಬೇಡಿ." },
                    safety_critical: true,
                },
                {
                    title: { en: "Protective Fungicide Spray", kn: "ರಕ್ಷಣಾತ್ಮಕ ಶಿಲೀಂಧ್ರನಾಶಕ ಸ್ಪ್ರೇ" },
                    details: { en: "Apply a preventative fungicide like mancozeb or chlorothalonil to healthy plants, especially in cool, moist weather.", kn: "ಆರೋಗ್ಯಕರ ಸಸ್ಯಗಳಿಗೆ, ವಿಶೇಷವಾಗಿ ತಂಪಾದ, ತೇವಾಂಶವುಳ್ಳ ವಾತಾವರಣದಲ್ಲಿ, ಮ್ಯಾಂಕೋಜೆಬ್ ಅಥವಾ ಕ್ಲೋರೋಥಾಲೋನಿಲ್ ನಂತಹ ತಡೆಗಟ್ಟುವ ಶಿಲೀಂಧ್ರನಾಶಕವನ್ನು ಅನ್ವಯಿಸಿ." },
                    safety_critical: true,
                }
            ]
        },
    ],
    potato: [
         {
            disease: { en: "Common Scab", kn: "ಸಾಮಾನ್ಯ ಕಜ್ಜಿ" },
            keywords: { en: ["scab", "rough", "corky", "lesions", "skin"], kn: ["ಕಜ್ಜಿ", "ಒರಟಾದ", "ಕಾರ್ಕಿ"] },
            severity: { en: "Low", kn: "ಕಡಿಮೆ" },
            actions: [
                {
                    title: { en: "Improve Soil pH", kn: "ಮಣ್ಣಿನ pH ಸುಧಾರಿಸಿ" },
                    details: { en: "Maintain soil pH between 5.0 and 5.2 to suppress the disease. Avoid alkaline soils.", kn: "ರೋಗವನ್ನು ನಿಗ್ರಹಿಸಲು ಮಣ್ಣಿನ pH ಅನ್ನು 5.0 ಮತ್ತು 5.2 ರ ನಡುವೆ ನಿರ್ವಹಿಸಿ. ಕ್ಷಾರೀಯ ಮಣ್ಣನ್ನು ತಪ್ಪಿಸಿ." },
                    safety_critical: false,
                },
                {
                    title: { en: "Crop Rotation", kn: "ಬೆಳೆ ಸರದಿ" },
                    details: { en: "Rotate with non-susceptible crops like corn or alfalfa for 2-3 years.", kn: "2-3 ವರ್ಷಗಳ ಕಾಲ ಮೆಕ್ಕೆಜೋಳ ಅಥವಾ ಅಲ್ಫಾಲ್ಫಾದಂತಹ ಗ್ರಹಣಶೀಲವಲ್ಲದ ಬೆಳೆಗಳೊಂದಿಗೆ ಸರದಿ ಮಾಡಿ." },
                    safety_critical: false,
                }
            ]
        }
    ],
    pepper: [
        {
            disease: { en: "Bacterial Spot", kn: "ಬ್ಯಾಕ್ಟೀರಿಯಾದ ಚುಕ್ಕೆ" },
            keywords: { en: ["spots", "dark", "raised", "scab-like", "leaves", "fruit"], kn: ["ಚುಕ್ಕೆಗಳು", "ಕಪ್ಪು", "ಎಲೆಗಳು"] },
            severity: { en: "Moderate", kn: "ಮಧ್ಯಮ" },
            actions: [
                {
                    title: { en: "Use Disease-Free Seed", kn: "ರೋಗ-ಮುಕ್ತ ಬೀಜವನ್ನು ಬಳಸಿ" },
                    details: { en: "Start with certified disease-free seeds or transplants to avoid introducing the pathogen.", kn: "ರೋಗಕಾರಕವನ್ನು ಪರಿಚಯಿಸುವುದನ್ನು ತಪ್ಪಿಸಲು ಪ್ರಮಾಣೀಕೃತ ರೋಗ-ಮುಕ್ತ ಬೀಜಗಳು ಅಥವಾ ಸಸಿಗಳೊಂದಿಗೆ ಪ್ರಾರಂಭಿಸಿ." },
                    safety_critical: false,
                },
                 {
                    title: { en: "Apply Copper-Based Bactericide", kn: "ತಾಮ್ರ-ಆಧಾರಿತ ಬ್ಯಾಕ್ಟೀರಿಯಾನಾಶಕವನ್ನು ಅನ್ವಯಿಸಿ" },
                    details: { en: "Spray with a copper-based bactericide at the first sign of disease. Repeat as per label instructions.", kn: "ರೋಗದ ಮೊದಲ ಚಿಹ್ನೆಯಲ್ಲಿ ತಾಮ್ರ-ಆಧಾರಿತ ಬ್ಯಾಕ್ಟೀರಿಯಾನಾಶಕದಿಂದ ಸಿಂಪಡಿಸಿ. ಲೇಬಲ್ ಸೂಚನೆಗಳ ಪ್ರಕಾರ ಪುನರಾವರ್ತಿಸಿ." },
                    safety_critical: true,
                }
            ]
        }
    ],
    coconut: [
        {
            disease: { en: "Bud Rot", kn: "ಮೊಗ್ಗು ಕೊಳೆತ" },
            keywords: { en: ["yellowing", "fronds", "wilting", "central shoot", "rotting"], kn: ["ಹಳದಿ", "ಮೊಗ್ಗು", "ಕೊಳೆತ"] },
            severity: { en: "Severe", kn: "ತೀವ್ರ" },
            actions: [
                {
                    title: { en: "Remove and Destroy", kn: "ತೆಗೆದುಹಾಕಿ ಮತ್ತು ನಾಶಮಾಡಿ" },
                    details: { en: "Cut down and burn the infected palm to prevent the spread of spores to healthy palms.", kn: "ಆರೋಗ್ಯಕರ ತಾಳೆ ಮರಗಳಿಗೆ ಬೀಜಕಗಳು ಹರಡುವುದನ್ನು ತಡೆಯಲು ಸೋಂಕಿತ ತಾಳೆ ಮರವನ್ನು ಕತ್ತರಿಸಿ ಸುಟ್ಟುಹಾಕಿ." },
                    safety_critical: true,
                },
                 {
                    title: { en: "Preventative Drench", kn: "ತಡೆಗಟ್ಟುವ ಡ್ರೆಂಚ್" },
                    details: { en: "Drench the crown of neighboring healthy palms with a 1% Bordeaux mixture or other recommended copper fungicide, especially during monsoon season.", kn: "ನೆರೆಯ ಆರೋಗ್ಯಕರ ತಾಳೆ ಮರಗಳ ಕಿರೀಟವನ್ನು 1% ಬೋರ್ಡೋ ಮಿಶ್ರಣ ಅಥವಾ ಇತರ ಶಿಫಾರಸು ಮಾಡಲಾದ ತಾಮ್ರದ ಶಿಲೀಂಧ್ರನಾಶಕದಿಂದ, ವಿಶೇಷವಾಗಿ ಮಾನ್ಸೂನ್ ಋತುವಿನಲ್ಲಿ ಡ್ರೆಂಚ್ ಮಾಡಿ." },
                    safety_critical: true,
                }
            ]
        }
    ],
    fallback: [
        {
            disease: { en: "General Diagnosis", kn: "ಸಾಮಾನ್ಯ ರೋಗನಿರ್ಣಯ" },
            keywords: { en: [], kn: [] },
            severity: { en: "Unknown", kn: "ಅಪರಿಚಿತ" },
            actions: [
                {
                    title: { en: "Provide More Information", kn: "ಹೆಚ್ಚಿನ ಮಾಹಿತಿ ನೀಡಿ" },
                    details: { en: "Could not determine the specific issue. Please provide a clearer image or more detailed description of the symptoms.", kn: "ನಿರ್ದಿಷ್ಟ ಸಮಸ್ಯೆಯನ್ನು ನಿರ್ಧರಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಸ್ಪಷ್ಟವಾದ ಚಿತ್ರ ಅಥವಾ ರೋಗಲಕ್ಷಣಗಳ ಹೆಚ್ಚು ವಿವರವಾದ ವಿವರಣೆಯನ್ನು ಒದಗಿಸಿ." },
                    safety_critical: false,
                },
                 {
                    title: { en: "Check for Common Pests", kn: "ಸಾಮಾನ್ಯ ಕೀಟಗಳಿಗಾಗಿ ಪರಿಶೀಲಿಸಿ" },
                    details: { en: "Inspect the leaves (including undersides) and stems for common pests like aphids, mites, or caterpillars.", kn: "ಅಫಿಡ್, ಹುಳಗಳು, ಅಥವಾ ಕ್ಯಾಟರ್ಪಿಲ್ಲರ್ಗಳಂತಹ ಸಾಮಾನ್ಯ ಕೀಟಗಳಿಗಾಗಿ ಎಲೆಗಳನ್ನು (ಕೆಳಭಾಗ ಸೇರಿದಂತೆ) ಮತ್ತು ಕಾಂಡಗಳನ್ನು ಪರೀಕ್ಷಿಸಿ." },
                    safety_critical: false,
                }
            ]
        }
    ]
};
// #endregion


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

// #region New AI Diagnosis Pipeline (based on user architecture)

async function inferenceRunner(input: { crop: string, symptoms: string }): Promise<DiagnoseOutput> {
    const { crop, symptoms } = input;
    
    // 1. Multimodal Fusion (Simplified) - Use keywords to find a matching disease
    const lowerSymptoms = symptoms.toLowerCase();
    const db = diseaseDatabase[crop as keyof typeof diseaseDatabase] || diseaseDatabase.fallback;
    
    let bestMatch: DiseaseInfo | null = null;
    let highestScore = 0;

    for (const disease of db) {
        let currentScore = 0;
        disease.keywords.en.forEach(kw => {
            if(lowerSymptoms.includes(kw)) currentScore++;
        });
         disease.keywords.kn.forEach(kw => {
            if(lowerSymptoms.includes(kw)) currentScore++;
        });

        if (currentScore > highestScore) {
            highestScore = currentScore;
            bestMatch = disease;
        }
    }
    
    if (!bestMatch) {
       bestMatch = diseaseDatabase.fallback[0]; // Fallback to general advice
       highestScore = 1;
    }

    // 2. Confidence Calculation (Simplified)
    const confidence = Math.min(0.95, 0.4 + (highestScore / 5)); // Base confidence + score boost

    // 3. Recommendation Generation (from static DB)
    const result: DiagnoseOutput = {
        top_label: bestMatch.disease,
        confidence,
        severity: bestMatch.severity,
        recommended_actions: bestMatch.actions,
        escalate: confidence < 0.5,
        model_version: 'static_db_v1.0'
    };

    return result;
}


export async function diagnoseAction(input: {
    userId: string;
    crop?: string;
    symptoms_text?: string;
    image_uri?: string;
    language_pref: 'en' | 'kn';
    sessionId: string;
}): Promise<{ success: boolean; data?: DiagnoseOutput | { followup_question: any }; error?: string }> {
    const diagnosis_id = uuidv4();
    const startTime = Date.now();

    try {
        const sessionRef = doc(firestore, 'chatSessions', input.sessionId);
        const sessionSnap = await getDoc(sessionRef);
        const sessionData = sessionSnap.data();

        // 1. Dialogue Manager: Slot Checking
        let crop = input.crop || sessionData?.current_crop;
        const symptoms = input.symptoms_text || (input.image_uri ? "Image provided" : "");

        const lang = input.language_pref;

        // If crop is missing, ask for it.
        if (!crop) {
             const followup = {
                en: "It looks like I can help with that. First, please tell me which crop you are concerned about (e.g., Tomato, Pepper, etc.).",
                kn: "ನಾನು ಸಹಾಯ ಮಾಡಬಲ್ಲೆ. ದಯವಿಟ್ಟು ಮೊದಲು ಯಾವ ಬೆಳೆಗೆ ಸಂಬಂಧಿಸಿದಂತೆ ನೀವು ಚಿಂತಿತರಾಗಿದ್ದೀರಿ ಎಂದು ತಿಳಿಸಿ (ಉದಾಹರಣೆಗೆ, ಟೊಮ್ಯಾಟೊ, ಮೆಣಸು, ಇತ್ಯಾದಿ)."
            };
            await addDoc(collection(firestore, `chatSessions/${input.sessionId}/messages`), {
                senderId: 'ai-assistant',
                role: 'bot', type: 'text',
                content: followup[lang], createdAt: serverTimestamp(),
            });
            return { success: true, data: { followup_question: { type: 'crop_select', text: followup[lang] } } };
        }
        
        // Update session memory with the current crop
        if (sessionData?.current_crop !== crop) {
            await updateDoc(sessionRef, { current_crop: crop });
        }
        
        // If symptoms are missing, ask for them.
        if (!symptoms) {
            const followup = {
                en: `Got it, we are looking at ${crop}. Now, please describe the symptoms or upload a photo of the plant.`,
                kn: `ಆಯ್ತು, ನಾವು ${crop} ಬೆಳೆಯನ್ನು ನೋಡುತ್ತಿದ್ದೇವೆ. ಈಗ, ದಯವಿಟ್ಟು ರೋಗಲಕ್ಷಣಗಳನ್ನು ವಿವರಿಸಿ ಅಥವಾ ಸಸ್ಯದ ಫೋಟೋವನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಿ.`
            };
             await addDoc(collection(firestore, `chatSessions/${input.sessionId}/messages`), {
                senderId: 'ai-assistant', role: 'bot', type: 'text',
                content: followup[lang], createdAt: serverTimestamp(),
            });
            return { success: true, data: { followup_question: { text: followup[lang] } } };
        }

        // 2. Add user message to chat log
        const userMessageContent = input.symptoms_text || input.image_uri;
        if (userMessageContent) {
            await addDoc(collection(firestore, `chatSessions/${input.sessionId}/messages`), {
                senderId: input.userId, role: 'user',
                type: input.image_uri ? 'image' : 'text',
                content: userMessageContent, createdAt: serverTimestamp(),
            });
        }
        
        // 3. Trigger Inference Runner
        const diagnosisResult = await inferenceRunner({ crop, symptoms });

        // 4. Add bot response to chat
        await addDoc(collection(firestore, `chatSessions/${input.sessionId}/messages`), {
            senderId: 'ai-assistant', role: 'bot',
            type: 'remedy',
            content: diagnosisResult, // Store the structured object
            createdAt: serverTimestamp(),
        });
        
        // Asynchronous logging (fire and forget)
        const logAndEscalate = async () => {
             await setDoc(doc(firestore, 'diagnosis_logs', diagnosis_id), {
                diagnosis_id, user_id: input.userId, timestamp: serverTimestamp(),
                request: { crop, symptoms_text: input.symptoms_text },
                response: diagnosisResult,
                processing_time_ms: Date.now() - startTime,
             });
        };
        logAndEscalate();

        return { success: true, data: diagnosisResult };

    } catch (error: any) {
        console.error('Error in diagnoseAction:', error);
        return { success: false, error: error.message || 'Failed to process your request.' };
    }
}
// #endregion

// #region Other Actions (Unchanged)
export async function translateText(input: TranslateTextInput): Promise<TranslateTextOutput> {
    // This is now a simple pass-through to avoid API calls.
    // The main diagnosis pipeline provides bilingual output directly.
    return { translatedText: input.text };
}

export async function getWeatherInfo(input: GetWeatherInfoInput): Promise<any> {
    const apiKey = process.env.WEATHER_API_KEY || '8a3637651834479998f121402242109';
    if (!apiKey) {
      // Fallback to static data if API key is not available
      return {
        city: input.city,
        current: { temp: '28°C', condition: 'Partly cloudy', humidity: '65%', wind: '10 km/h' },
        hourlyForecast: [],
        dailyForecast: [],
        farmingTip: "Could not fetch live weather. Check local advisories.",
      };
    }
    const apiUrl = `https://api.weatherapi.com/v1/forecast.json?key=${apiKey}&q=${input.city}&days=5&aqi=no&alerts=no`;
  
    try {
        const weatherResponse = await fetch(apiUrl);
        if (!weatherResponse.ok) {
            throw new Error(`Failed to fetch weather data: ${weatherResponse.statusText}`);
        }
        const weatherData = await weatherResponse.json();
        
        // Simplified processing
        const { location, current, forecast } = weatherData;
        const hourlyForecast = forecast.forecastday[0].hour.map((h: any) => ({ hour: h.time.split(' ')[1], temp: `${Math.round(h.temp_c)}°C`, condition: h.condition.text }));
        const dailyForecast = forecast.forecastday.map((d:any) => ({ day: d.date, high: `${Math.round(d.day.maxtemp_c)}°C`, low: `${Math.round(d.day.mintemp_c)}°C`, condition: d.day.condition.text }));

        return {
          city: location.name,
          current: { temp: `${Math.round(current.temp_c)}°C`, condition: current.condition.text, humidity: `${current.humidity}%`, wind: `${Math.round(current.wind_kph)} km/h` },
          hourlyForecast,
          dailyForecast,
          farmingTip: "Check local advisories for the most accurate information.",
        };
    } catch(e) {
        // Return static data on failure
         return {
          city: input.city,
          current: { temp: '28°C', condition: 'Partly cloudy', humidity: '65%', wind: '10 km/h' },
          hourlyForecast: [],
          dailyForecast: [],
          farmingTip: "Could not fetch live weather. Check local advisories.",
        };
    }
}


export async function getCropAdvisory(input: CropAdvisoryInput): Promise<CropAdvisoryOutput> {
    // Static fallback
    return { isHighRisk: false };
}

export async function summarizeHistory(input: { history: { role: 'user' | 'model', content: string }[] }): Promise<string> {
    // Static fallback
    return "Chat Summary";
}


export async function translateTextAction(input: TranslateTextInput): Promise<{ success: boolean; data?: TranslateTextOutput; error?: string }> {
    try {
        const result = await translateText(input);
        return { success: true, data: result };
    } catch (error) {
        console.error('Error translating text:', error);
        return { success: false, error: 'Failed to translate text.' };
    }
}

export async function getWeatherInfoAction(input: GetWeatherInfoInput): Promise<{ success: boolean; data?: GetWeatherInfoOutput; error?: string }> {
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
// #endregion
    
    




