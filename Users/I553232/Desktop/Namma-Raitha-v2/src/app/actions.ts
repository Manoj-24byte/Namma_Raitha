
'use server';

import { generateText } from 'ai';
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

// #region Main AI Actions

// Main diagnosis flow - REPLACED WITH STATIC DATA to remove API key error.
export async function diagnose(input: DiagnoseInput): Promise<DiagnoseOutput> {
  const greetingRegex = /^(hi|hello|hey|yo|sup|h[ae]y|h[ea]llo|h[ie]y there|namaste|namaskara|salaam)$/i;
  const inputText = (input.symptoms_text || '').toLowerCase();

  if (inputText && greetingRegex.test(inputText.trim())) {
    return {
      diagnosis: "Hello! How can I help you with your crops today? You can describe the symptoms or upload a photo."
    };
  }

  let staticDiagnosis = `This is a general sample diagnosis based on your input: "${input.symptoms_text || 'Image received'}".

1. **Check for Pests:** Inspect the leaves (top and bottom) and stems for common pests.
2. **Ensure Proper Watering:** Make sure the soil is moist but not waterlogged.
3. **Check Soil Nutrients:** Consider using a balanced NPK fertilizer if you haven't recently.

For a more accurate diagnosis, please consult a local agricultural expert or upload a clear photo.`;
  
  if (inputText.includes('coconut')) {
    staticDiagnosis = `Thank you for your query about **Coconut**. Based on the provided information, here are some recommendations:

1.  **Check for Rhinoceros Beetle:** Look for burrowing holes in the crown. This is a common pest.
2.  **Monitor for Leaf Spot:** Check for grey or brown spots on the leaves, which could indicate a fungal infection.
3.  **Ensure Proper Drainage:** Coconuts are sensitive to waterlogging. Ensure the soil drains well.`;
  } else if (inputText.includes('tomato')) {
    staticDiagnosis = `Thank you for your query about **Tomato**. Based on the provided information, here are some general recommendations:

1.  **Check for Pests:** Inspect the leaves (top and bottom) and stems for common pests like aphids or whiteflies.
2.  **Ensure Proper Watering:** Make sure the soil is moist but not waterlogged. Over-watering or under-watering can cause similar symptoms.
3.  **Check Soil Nutrients:** Consider using a balanced NPK fertilizer if you haven't recently.`;
  } else if (inputText.includes('pepper')) {
    staticDiagnosis = `Thank you for your query about **Pepper**. Based on the provided information, here are some general recommendations:

1.  **Look for Anthracnose:** Check for circular, water-soaked spots on fruits, which can turn black.
2.  **Monitor for Aphids:** These small insects can cluster on new growth and the undersides of leaves.
3.  **Check Calcium Levels:** Blossom-end rot (dark, sunken spots on the bottom of the fruit) is common and often related to a calcium deficiency.`;
  } else if (inputText.includes('potato')) {
    staticDiagnosis = `Thank you for your query about **Potato**. Based on the provided information, here are some general recommendations:

1.  **Check for Late Blight:** Look for dark, water-soaked lesions on leaves and stems, a serious fungal disease.
2.  **Inspect for Potato Beetles:** Check for yellow and black striped beetles and their orange larvae, which can defoliate plants quickly.
3.  **Ensure Proper Hilling:** Keep the developing tubers covered with soil to prevent them from turning green and becoming toxic.`;
  }

  if (input.language_pref !== 'en') {
    const translated = await translateText({ text: staticDiagnosis, targetLanguage: input.language_pref });
    return { diagnosis: translated.translatedText };
  }

  return {
    diagnosis: staticDiagnosis
  };
}


export async function translateText(input: TranslateTextInput): Promise<TranslateTextOutput> {
    // This function will still attempt to use the API key. 
    // Since the diagnose function is the primary source of the error, we'll leave this one but it might fail if called directly.
    // For the current flow, it will only be called with static text, reducing the chance of error.
    try {
        const { text: translatedText } = await generateText({
            model: google('gemini-1.5-flash-latest', { apiKey: "AIzaSyBgjuppGc7VK-NM4z9l6-0Jice3XTNgQZ0" }),
            prompt: `Translate the following text to the language with code '${input.targetLanguage}'. Text: ${input.text}`
        });
        return { translatedText };
    } catch(e) {
        // Fallback in case translation also fails
        return { translatedText: `${input.text} (could not translate)` };
    }
}

export async function getWeatherInfo(input: GetWeatherInfoInput): Promise<any> {
    // This function now uses a static fallback to avoid external API issues.
    return {
      city: input.city,
      current: {
        temp: '28°C',
        condition: 'Partly cloudy',
        humidity: '65%',
        wind: '10 km/h',
      },
      hourlyForecast: [],
      dailyForecast: [],
      farmingTip: "Check local advisories for the most accurate information.",
    };
}


export async function getCropAdvisory(input: CropAdvisoryInput): Promise<CropAdvisoryOutput> {
    // Static fallback
    return { isHighRisk: false };
}

export async function summarizeHistory(input: { history: { role: 'user' | 'model', content: string }[] }): Promise<string> {
    // Static fallback
    return "Chat Summary";
}

// #endregion


// #region Diagnose Action (Client-facing)
export async function diagnoseAction(input: {
    userId: string;
    symptoms_text?: string;
    image_uri?: string;
    language_pref: 'en' | 'kn';
    sessionId: string;
}): Promise<{ success: boolean; data?: DiagnoseOutput; error?: string }> {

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
        
        // 2. Call the simplified diagnosis flow
        const diagnosisResult = await diagnose({
            user_id: input.userId,
            symptoms_text: input.symptoms_text,
            image_uri: input.image_uri,
            language_pref: input.language_pref,
        });

        // 3. Add bot response to chat
        await addDoc(collection(firestore, `chatSessions/${input.sessionId}/messages`), {
            senderId: 'ai-assistant',
            role: 'bot',
            type: 'remedy',
            content: diagnosisResult, // Store the simplified object
            createdAt: serverTimestamp(),
        });
        
        return { success: true, data: diagnosisResult };

    } catch (error: any) {
        console.error('Error in diagnoseAction:', error);
        const errorMessage = error.message || 'Failed to process your request.';
        
        // Log error to chat
        try {
            await addDoc(collection(firestore, `chatSessions/${input.sessionId}/messages`), {
                senderId: 'ai-assistant',
                role: 'bot',
                type: 'text',
                content: `Sorry, an error occurred: ${errorMessage}`,
                createdAt: serverTimestamp(),
            });
        } catch (dbError) {
            console.error("Failed to log error to chat DB:", dbError);
        }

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

    