
'use server';

import { admin } from '@/lib/firebase-admin'; // Ensure admin app is initialized
import { generateRemedies, type GenerateRemediesInput as GenRemediesInput } from '@/ai/flows/generate-remedies';
import { diagnoseTextQuery, type DiagnoseTextQueryOutput as GenTextQueryOutput } from '@/ai/flows/diagnose-text-query';
import { translateText, type TranslateTextInput } from '@/ai/flows/translate-text';
import { getWeatherInfo, type GetWeatherInfoInput } from '@/ai/flows/get-weather-info';
import { getCropAdvisory, type CropAdvisoryInput } from '@/ai/flows/get-crop-advisory';
import { diagnoseImage, type DiagnoseImageInput as GenImageInput } from '@/ai/flows/diagnose-image-query';
import { summarizeHistory } from '@/ai/flows/summarize-history';
import { fetchGuidelines, type Guideline } from '@/lib/guidelines-db';
import { createContract, type Contract, updateContractStatus, addFarmerUpdate, FarmerUpdate, addCompanyGuideline, CompanyGuideline, deleteContract, acceptContract, getContract } from '@/lib/contracts-db';
import { fetchAllUsers, type User, updateUserInDb, deleteUserFromDb } from '@/lib/users-db';
import { Timestamp, doc, setDoc, writeBatch, collection, addDoc, getDoc } from 'firebase/firestore';
import { firestore } from '@/lib/firebase';
import { getPosts, addPostToDb, ForumPost, getPost, getCommentsForPost, addCommentToDb, ForumComment, togglePostLike, updatePost, deletePost } from '@/lib/forum-db';
import { Listing, deleteListingFromDb, updateListingInDb } from '@/lib/listings-db';
import { getChatSessionsForUser, getMessagesForSession, createNewChatSession, deleteChatSession } from '@/lib/chat-db';
import type { ChatSession, ChatMessage } from '@/lib/chat-db';
import { createNotification, getNotificationsForUser, markNotificationsAsRead, type Notification } from '@/lib/notifications-db';

/**
 * SERVER-ONLY function to find a user by ID.
 * This uses the admin SDK and can be called from Server Actions.
 */
const findUserByIdOnServer = async (id: string): Promise<any | null> => {
    try {
        const userDocRef = admin.firestore().collection('users').doc(id);
        const userDoc = await userDocRef.get();
        if (userDoc.exists) {
            return { id: userDoc.id, ...userDoc.data() };
        }
        return null;
    } catch (error) {
        console.error("Error fetching user on server:", error);
        return null;
    }
}


// Helper to serialize any Firestore Timestamps in an object
function serializeTimestamps(obj: any): any {
  if (obj === null || obj === undefined) {
    return obj;
  }

  // Handle Firestore Timestamps by converting them to ISO strings
  if (obj instanceof Timestamp || (obj.toDate && typeof obj.toDate === 'function')) {
    return obj.toDate().toISOString();
  }
  
  // Handle Date objects
  if (obj instanceof Date) {
      return obj.toISOString();
  }

  // Handle arrays by mapping over them
  if (Array.isArray(obj)) {
    return obj.map(serializeTimestamps);
  }

  // Handle objects by iterating over their keys
  if (typeof obj === 'object') {
    const newObj: { [key: string]: any } = {};
    for (const key in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, key)) {
        newObj[key] = serializeTimestamps(obj[key]);
      }
    }
    return newObj;
  }
  
  // Return primitives as is
  return obj;
}


// AI Actions now save messages
interface DiagnoseTextQueryInput extends GenTextQueryInput {
    sessionId: string;
    userId: string;
    languageCode: string;
}
interface DiagnoseImageInput extends GenImageInput {
    sessionId: string;
    userId: string;
    languageCode: string;
}
interface GenerateRemediesInput extends GenRemediesInput {
    sessionId: string;
    userId: string;
    languageCode: string;
}

// Internal helper to translate the full remedy object.
const translateRemedyObject = async (remedyData: any, languageCode: string) => {
    if (languageCode === 'en' || !languageCode) return remedyData;

    try {
        const [
            diseaseName,
            remedies,
            prevention,
            fertilizerRecommendation,
            pesticideRecommendation,
            vendorInfo,
        ] = await Promise.all([
            translateText({ text: remedyData.diseaseName, targetLanguage: languageCode }),
            translateText({ text: remedyData.remedies, targetLanguage: languageCode }),
            translateText({ text: remedyData.prevention, targetLanguage: languageCode }),
            translateText({ text: remedyData.fertilizerRecommendation, targetLanguage: languageCode }),
            translateText({ text: remedyData.pesticideRecommendation, targetLanguage: languageCode }),
            translateText({ text: remedyData.vendorInfo, targetLanguage: languageCode }),
        ]);

        return {
            ...remedyData,
            diseaseName: diseaseName.translatedText,
            remedies: remedies.translatedText,
            prevention: prevention.translatedText,
            fertilizerRecommendation: fertilizerRecommendation.translatedText,
            pesticideRecommendation: pesticideRecommendation.translatedText,
            vendorInfo: vendorInfo.translatedText,
        };
    } catch (error) {
        console.error("Translation failed in translateRemedyObject:", error);
        // Fallback to original data if translation fails
        return remedyData;
    }
};


export async function getTextQueryAction(input: DiagnoseTextQueryInput) {
    try {
        await addDoc(collection(firestore, `chatSessions/${input.sessionId}/messages`), {
          role: 'user',
          type: 'text',
          content: input.query,
          createdAt: Timestamp.now(),
        });
        
        const result = await diagnoseTextQuery(input);
        
        if (result.isChitChat) {
            await addDoc(collection(firestore, `chatSessions/${input.sessionId}/messages`), {
              role: 'bot',
              type: 'text',
              content: result.response,
              createdAt: Timestamp.now(),
            });
            return { success: true };
        }
        
        const remediesResult = await generateRemedies({
            diseaseName: result.diagnosis.disease,
            symptoms: result.diagnosis.symptoms,
            userLocation: input.userLocation,
        });

        const fullRemedyData = {
            diseaseName: result.diagnosis.disease,
            confidence: 0.9,
            remedies: remediesResult.remedies,
            prevention: remediesResult.prevention,
            fertilizerRecommendation: remediesResult.fertilizerRecommendation,
            pesticideRecommendation: remediesResult.vendorInfo, // As per original logic
            vendorInfo: remediesResult.vendorInfo,
        };

        const finalContent = await translateRemedyObject(fullRemedyData, input.languageCode);

         await addDoc(collection(firestore, `chatSessions/${input.sessionId}/messages`), {
            role: 'bot',
            type: 'remedy',
            content: finalContent,
            createdAt: Timestamp.now(),
        });


        return { success: true };
        
    } catch (error) {
        console.error('Error in text query flow:', error);
        const errorMessage = error instanceof Error ? error.message : 'Failed to process your query.';
        await addDoc(collection(firestore, `chatSessions/${input.sessionId}/messages`), {
            role: 'bot',
            type: 'text',
            content: errorMessage,
            createdAt: Timestamp.now(),
        });
        return { success: false, error: errorMessage };
    }
}


export async function translateTextAction(input: TranslateTextInput) {
    try {
        const result = await translateText(input);
        return { success: true, data: result };
    } catch (error) {
        console.error('Error translating text:', error);
        return { success: false, error: 'Failed to translate text.' };
    }
}

export async function getWeatherInfoAction(input: GetWeatherInfoInput) {
    try {
        const result = await getWeatherInfo(input);
        return { success: true, data: result };
    } catch (error: any) {
        console.error('Error getting weather info:', error);
        return { success: false, error: error.message || 'Failed to get weather info.' };
    }
}

export async function getCropAdvisoryAction(input: CropAdvisoryInput) {
    try {
        const result = await getCropAdvisory(input);
        return { success: true, data: result };
    } catch (error: any) {
        console.error('Error getting crop advisory:', error);
        return { success: false, error: error.message || 'Failed to get crop advisory.' };
    }
}

export async function diagnoseImageAction(input: DiagnoseImageInput) {
    try {
         await addDoc(collection(firestore, `chatSessions/${input.sessionId}/messages`), {
            role: 'user',
            type: 'image',
            content: input.photoDataUri,
            createdAt: Timestamp.now(),
        });
        
        const diagnosisResult = await diagnoseImage(input);

        const remediesResult = await generateRemedies({
            diseaseName: diagnosisResult.disease,
            symptoms: diagnosisResult.symptoms,
            userLocation: 'Bengaluru, India',
        });

         const fullRemedyData = {
            diseaseName: diagnosisResult.disease,
            confidence: diagnosisResult.confidence,
            remedies: remediesResult.remedies,
            prevention: remediesResult.prevention,
            fertilizerRecommendation: remediesResult.fertilizerRecommendation,
            pesticideRecommendation: remediesResult.vendorInfo, // As per original logic
            vendorInfo: remediesResult.vendorInfo
        };
        
        const finalContent = await translateRemedyObject(fullRemedyData, input.languageCode);

        await addDoc(collection(firestore, `chatSessions/${input.sessionId}/messages`), {
            role: 'bot',
            type: 'remedy',
            content: finalContent,
            createdAt: Timestamp.now(),
        });

        return { success: true };
    } catch (error) {
        console.error('Error in image diagnosis flow:', error);
        const errorMessage = error instanceof Error ? error.message : 'Failed to process your image.';
         await addDoc(collection(firestore, `chatSessions/${input.sessionId}/messages`), {
            role: 'bot',
            type: 'text',
            content: errorMessage,
            createdAt: Timestamp.now(),
        });
        return { success: false, error: errorMessage };
    }
}

// Chat DB Actions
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


// Other existing actions...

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
            // Notify the company that their open contract was accepted
            await createNotification({
                userId: result.companyId,
                fromUserName: farmerName,
                message: `has accepted your open contract for ${result.cropType}.`,
                link: `/contracts`,
            });

             // Also ensure a chat session exists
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

    // After successfully adding an update, notify the company
    const contract = await getContract(contractId);
    if (contract && contract.farmerId) {
      const farmer = await findUserByIdOnServer(contract.farmerId);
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
        
        // After successfully adding a guideline, notify the farmer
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

// Forum Actions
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

// Marketplace Actions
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
  history: Array<{ role: 'user' | 'model'; content: Array<{ text: string }> }>
): Promise<{ success: boolean; data?: string; error?: string }> {
  try {
    const title = await summarizeHistory(history);
    return { success: true, data: title };
  } catch (error) {
    console.error('Error summarizing history:', error);
    return { success: false, error: 'Failed to summarize history.' };
  }
}

// Notification Actions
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

// Seller Registration Action (New)
export async function registerSellerAction(data: { email: string, businessName: string, phone: string, licenseNumber: string, licenseUrl: string }): Promise<{ success: boolean, error?: string }> {
    const { email, businessName, phone, licenseNumber, licenseUrl } = data;
    const db = admin.firestore();

    try {
        // Step 1: Check for email uniqueness across all user types
        const collections = ['users', 'sellers'];
        for (const collectionName of collections) {
            const q = db.collection(collectionName).where('email', '==', email.toLowerCase());
            const snapshot = await q.get();
            if (!snapshot.empty) {
                return { success: false, error: `This email is already registered as a ${collectionName === 'users' ? 'farmer or company' : 'seller'}.` };
            }
        }

        // Step 2: Create Firebase Auth user
        const authUser = await admin.auth().createUser({
            email: email.toLowerCase(),
            password: Math.random().toString(36).slice(-8), // Generate a random temporary password
            displayName: businessName,
        });

        // Step 3: Create seller document in Firestore
        const sellerData = {
            businessName,
            email: email.toLowerCase(),
            phone,
            licenseNumber,
            licenseUrl,
            status: 'pending',
            verificationAttempts: 0,
            rejectionReason: null,
            role: 'seller',
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        };

        await db.collection('sellers').doc(authUser.uid).set(sellerData);
        
        // Optional: Send a password reset email so the user can set their own password
        await admin.auth().generatePasswordResetLink(email);

        return { success: true };

    } catch (error: any) {
        console.error("Error registering seller:", error);
        return { success: false, error: error.message || 'An unexpected error occurred during seller registration.' };
    }
}

// Admin actions for seller approval
export async function approveSellerAction(sellerId: string): Promise<{ success: boolean, error?: string }> {
    try {
        await admin.auth().setCustomUserClaims(sellerId, { role: 'seller', status: 'approved' });
        await admin.firestore().collection('sellers').doc(sellerId).update({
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
        const sellerRef = admin.firestore().collection('sellers').doc(sellerId);
        const sellerDoc = await sellerRef.get();
        if (!sellerDoc.exists) {
            return { success: false, error: "Seller not found." };
        }

        const currentAttempts = sellerDoc.data()?.verificationAttempts || 0;
        const newAttempts = currentAttempts + 1;
        
        let newStatus = 'needs_correction';
        if (newAttempts >= 3) {
            newStatus = 'banned';
        }

        await sellerRef.update({
            status: newStatus,
            verificationAttempts: newAttempts,
            rejectionReason: reason,
        });

        await admin.auth().setCustomUserClaims(sellerId, { role: 'seller', status: newStatus });

        return { success: true };
    } catch (error: any) {
         return { success: false, error: error.message };
    }
}
