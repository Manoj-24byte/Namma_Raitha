
'use client';

import { collection, addDoc, getDocs, getDoc, query, orderBy, serverTimestamp, doc, where, updateDoc, arrayUnion, arrayRemove, deleteDoc } from 'firebase/firestore';
import { firestore } from './firebase';
import { errorEmitter } from './error-emitter';
import { FirestorePermissionError, type SecurityRuleContext } from './errors';

export type ForumPost = {
  postId: string;
  authorId: string;
  authorName: string;
  topic: string;
  title: string;
  content: string;
  timestamp: any;
  likes: string[];
}

export type ForumComment = {
    commentId: string;
    postId: string;
    authorId: string;
    authorName: string;
    content: string;
    timestamp: any;
}

const postsCollection = collection(firestore, 'forumPosts');

export const getPosts = async (): Promise<ForumPost[]> => {
    const q = query(postsCollection, orderBy('timestamp', 'desc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => {
        const data = doc.data();
        return { 
            ...data, 
            postId: doc.id,
            timestamp: data.timestamp?.toDate ? data.timestamp.toDate().toISOString() : new Date().toISOString(),
        } as ForumPost;
    });
};

export const getPost = async (postId: string): Promise<ForumPost | null> => {
    const postDocRef = doc(firestore, 'forumPosts', postId);
    const docSnap = await getDoc(postDocRef);

    if (!docSnap.exists()) {
        return null;
    }
    const data = docSnap.data();
    return {
        ...data,
        postId: docSnap.id,
        timestamp: data.timestamp?.toDate ? data.timestamp.toDate().toISOString() : new Date().toISOString(),
    } as ForumPost;
}


export const addPostToDb = async (postData: Omit<ForumPost, 'postId' | 'timestamp' | 'likes'>): Promise<ForumPost> => {
    const dataToSave = {
        ...postData,
        likes: [],
        timestamp: serverTimestamp(),
    };
    
    try {
        const docRef = await addDoc(postsCollection, dataToSave);
        const newPost = await getDoc(docRef);
        const data = newPost.data();
        return { 
            ...data, 
            postId: docRef.id, 
            timestamp: data?.timestamp?.toDate ? data.timestamp.toDate().toISOString() : new Date().toISOString(),
        } as ForumPost;
    } catch (serverError: any) {
        if (serverError.code === 'permission-denied') {
            const permissionError = new FirestorePermissionError({
                path: postsCollection.path,
                operation: 'create',
                requestResourceData: postData,
            } satisfies SecurityRuleContext);
            errorEmitter.emit('permission-error', permissionError);
        }
        // Re-throw the original error to ensure the calling function's catch block is triggered
        throw serverError;
    }
};

export const updatePost = async (postId: string, postData: { title: string; content: string }): Promise<ForumPost> => {
    const postRef = doc(firestore, 'forumPosts', postId);
    
    try {
        await updateDoc(postRef, postData);
        const updatedPostSnap = await getDoc(postRef);
        if (!updatedPostSnap.exists()) {
            throw new Error("Post not found after update");
        }
        return { ...updatedPostSnap.data(), postId: updatedPostSnap.id } as ForumPost;
    } catch (serverError: any) {
        if (serverError.code === 'permission-denied') {
            const permissionError = new FirestorePermissionError({
                path: postRef.path,
                operation: 'update',
                requestResourceData: postData,
            } satisfies SecurityRuleContext);
            errorEmitter.emit('permission-error', permissionError);
        }
        // Re-throw the original error to ensure the calling function's catch block is triggered
        throw serverError;
    }
}

export const deletePost = async (postId: string): Promise<void> => {
    // Note: This does not delete subcollections like 'comments'. 
    // A cloud function would be needed for full recursive deletion.
    const postRef = doc(firestore, 'forumPosts', postId);
    await deleteDoc(postRef);
}


export const getCommentsForPost = async (postId: string): Promise<ForumComment[]> => {
    const commentsCollection = collection(firestore, 'forumPosts', postId, 'comments');
    const q = query(commentsCollection, orderBy('timestamp', 'asc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => {
        const data = doc.data();
        return {
            ...data,
            commentId: doc.id,
            timestamp: data.timestamp?.toDate ? data.timestamp.toDate().toISOString() : new Date().toISOString(),
        } as ForumComment;
    });
}

export const addCommentToDb = async (postId: string, commentData: Omit<ForumComment, 'commentId' | 'postId' | 'timestamp'>): Promise<ForumComment> => {
    const commentsCollection = collection(firestore, 'forumPosts', postId, 'comments');
    try {
        const docRef = await addDoc(commentsCollection, {
            ...commentData,
            postId,
            timestamp: serverTimestamp(),
        });
        const newComment = await getDoc(docRef);
        const data = newComment.data();
        return {
            ...data,
            commentId: docRef.id,
            timestamp: data?.timestamp?.toDate ? data.timestamp.toDate().toISOString() : new Date().toISOString(),
        } as ForumComment;
    } catch (serverError: any) {
        if (serverError.code === 'permission-denied') {
             const permissionError = new FirestorePermissionError({
                path: commentsCollection.path,
                operation: 'create',
                requestResourceData: commentData,
            } satisfies SecurityRuleContext);
            errorEmitter.emit('permission-error', permissionError);
        }
        throw serverError;
    }
}

export const togglePostLike = async (postId: string, userId: string): Promise<ForumPost> => {
    const postRef = doc(firestore, 'forumPosts', postId);
    const postSnap = await getDoc(postRef);

    if (!postSnap.exists()) {
        throw new Error("Post not found");
    }

    const postData = postSnap.data() as ForumPost;
    const isLiked = postData.likes.includes(userId);
    
    const updateData = {
        likes: isLiked ? arrayRemove(userId) : arrayUnion(userId)
    };

    try {
        await updateDoc(postRef, updateData);
        const updatedPostSnap = await getDoc(postRef);
        return { ...updatedPostSnap.data(), postId: updatedPostSnap.id } as ForumPost;
    } catch (serverError: any) {
        if (serverError.code === 'permission-denied') {
            const permissionError = new FirestorePermissionError({
                path: postRef.path,
                operation: 'update',
                requestResourceData: updateData,
            } satisfies SecurityRuleContext);
            errorEmitter.emit('permission-error', permissionError);
        }
        throw serverError;
    }
    
};
