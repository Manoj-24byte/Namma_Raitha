

'use client';

import { createContext, useContext, useState, useCallback, useRef, type ReactNode, useEffect } from 'react';
import { translateTextBatchAction } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';

type Language = 'en' | 'kn';

type TranslationRequest = {
    key: string;
    text: string;
    resolve: (translated: string) => void;
    reject: (error: any) => void;
}

export const uiText = {
    en: {
        appName: 'Namma Raitha',
        fertilizersLink: 'Fertilizers',
        pesticidesLink: 'Pesticides',
        toolsLink: 'Tools',
        contractsLink: 'Contracts',
        usageGuidelinesLink: 'Usage Guidelines',
        languageToggle: 'Switch to Kannada',
        openCart: 'Open Cart',
        addedToCart: 'Added to Cart',
        addedToCartDesc: (name: string) => `${name} has been added to your cart.`,
        vendor: 'Vendor',
        guidelinesPageTitle: 'Usage Guidelines for Agricultural Products',
        guidelinesPageDescription: 'Find important information on how to use various agricultural products safely and effectively.',
        searchPlaceholder: 'Search by product name...',
        categories: {
            'All': 'All',
            'Fertilizer': 'Fertilizer',
            'Pesticide': 'Pesticide',
            'Seed': 'Seed'
        },
        usageGuidelines: 'Usage Guidelines',
        safetyPrecautions: 'Safety Precautions',
        applicationRate: 'Application Rate',
        noResults: 'No guidelines found matching your criteria.',
        diagnosisResult: 'Diagnosis Result',
        confidence: 'Confidence',
        remedies: 'Recommended Remedies',
        prevention: 'Prevention',
        fertilizer: 'Fertilizer Recommendation',
        pesticide: 'Pesticide Recommendation',
        translating: 'Translating...',
        translationErrorTitle: 'Translation Error',
        translationError: 'Failed to translate content.',
        addToCart: 'Add to Cart',
        auth: {
            farmer: 'Farmer',
            company: 'Company',
            login: 'Login',
            register: 'Register',
            fullName: 'Full Name',
            aadhaar: 'Aadhaar Number',
            phone: 'WhatsApp Phone Number',
            email: 'Email Address',
            password: 'Password',
            companyName: 'Company Name',
            address: 'Address',
            addressPlaceholder: 'Street, Village/Town',
            city: 'City',
            state: 'State',
            pincode: 'Pincode',
            landSize: 'Land Size (in acres)',
            loginTitle: (type: string) => `Login as ${type}`,
            registerTitle: (type: string) => `Register as ${type}`,
            otpTitle: 'Verify OTP',
            otpDescription: 'An OTP has been sent to your phone. Please enter it below.',
            otpInput: 'Enter OTP',
            sendOtp: 'Send OTP',
            sendingOtp: 'Sending OTP...',
            verify: 'Verify & Login',
            verifying: 'Verifying...',
            submitting: 'Submitting...',
            pleaseWait: 'Please wait...',
            loginSuccess: 'Login Successful!',
            loginSuccessDesc: 'Redirecting to your dashboard...',
            regSuccess: 'Registration Successful!',
            regSuccessDesc: 'You can now log in with your phone number.',
            otpSent: 'OTP Sent!',
            otpSentDesc: 'An OTP has been sent to your phone.',
            error: 'Error',
            invalidOtp: 'Invalid OTP. Please try again.',
            noAccount: "Don't have an account? Register",
            hasAccount: "Already have an account? Login",
        },
        cart: {
            title: 'Your Cart',
            total: 'Total',
            checkout: 'Checkout',
            orderPlaced: 'Order Placed!',
            orderPlacedDesc: (count: number, total: string) => `Your order for ${count} item(s) has been successfully placed. Total: ${total}`,
            emptyTitle: 'Your cart is empty',
            emptyDesc: 'Add some products to get started.',
        },
        chat: {
            myChats: 'My Chats',
            select: 'Select a chat to start messaging.',
            placeholder: 'Type a message...',
        },
        contracts: {
            dashboardTitle: 'Contract Farming Dashboard',
            viewingAs: (type: string) => `Viewing as a ${type}.`,
            manageDesc: 'Manage your partnerships.',
            switchView: (type: string) => `Switch to ${type} View`,
            yourContracts: 'Your Contracts',
            with: 'with',
            seed: 'Seed',
            rate: 'Rate',
            viewDetails: 'View Details',
            noContracts: 'You have no active contracts.',
            findPartner: 'Find a Partner',
            findPartnerDesc: 'Browse companies and propose a new farming contract.',
            proposeContract: 'Propose Contract',
            proposeNewContract: 'Propose New Contract',
            noCompanies: 'No companies found.',
            seedType: 'Seed Type',
            expectedYield: 'Expected Yield',
            period: 'Period',
            noContractsFound: 'No contracts found.',
            proposeTo: (name: string) => `Propose Contract to ${name}`,
            proposeDesc: 'Fill in the details for your proposed farming contract.',
            cropType: 'Crop Type',
            proposedRate: 'Proposed Rate (Rs/kg)',
            expectedYieldKg: 'Expected Yield (kg)',
            startDate: 'Start Date',
            endDate: 'End Date',
            cancel: 'Cancel',
            sendProposal: 'Send Proposal',
            proposalSent: 'Contract Proposal Sent',
            proposalSentDesc: (name: string) => `Your proposal to ${name} has been sent.`,
            error: 'Error',
            contractDetails: 'Contract Details',
            contractTerms: 'Contract Terms',
            status: 'Status',
            companyGuidelines: 'Company Guidelines',
            noGuidelines: 'No guidelines yet.',
            sendGuideline: 'Send New Guideline',
            guidelinePlaceholder: 'Type a message...',
            farmerUpdates: 'Farmer Updates',
            noFarmerUpdates: 'No updates from farmer yet.',
            fertilizerUsed: 'Fertilizer Used',
            pesticideUsed: 'Pesticide Used',
            notes: 'Notes',
            viewPhoto: 'View Photo',
            logUpdate: 'Log New Update',
            fertilizerPlaceholder: 'Fertilizer used (e.g., Urea 25kg)',
            pesticidePlaceholder: 'Pesticide used (e.g., Neem Oil)',
            notesPlaceholder: 'Notes...',
            uploadPhoto: 'Upload Photo',
            submitUpdate: 'Submit Update',
        },
        forum: {
            title: 'Community Forum',
            description: 'Ask questions and share your knowledge with fellow farmers.',
            createPost: 'Create Post',
            newPostTitle: 'Create a New Forum Post',
            newPostDesc: 'Share your thoughts with the community.',
            topic: 'Topic',
            selectTopic: 'Select a topic',
            topics: {
                pestControl: 'Pest Control',
                fertilizerAdvice: 'Fertilizer Advice',
                generalDiscussion: 'General Discussion',
            },
            postTitle: 'Title',
            titlePlaceholder: 'Enter a descriptive title',
            content: 'Content',
            contentPlaceholder: 'Describe your question or share your experience in detail.',
            submitPost: 'Submit Post',
            postedBy: (author: string, topic: string) => `Posted by ${author} in ${topic}`,
            likes: 'Likes',
            viewPost: 'View Post & Comments',
        },
        marketplace: {
            title: 'Agricultural Marketplace',
            description: 'Buy and sell products directly with other farmers.',
            searchPlaceholder: 'Search for products...',
            filterPlaceholder: 'Filter by type',
            types: {
                all: 'All Types',
                crops: 'Crops',
                seeds: 'Seeds',
                fertilizers: 'Fertilizers',
                equipment: 'Equipment',
            },
            available: 'Available',
            contactSeller: 'Contact Seller',
        }
    },
    kn: {
        appName: 'ನಮ್ಮ ರೈತ',
        fertilizersLink: 'ಗೊಬ್ಬರಗಳು',
        pesticidesLink: 'ಕೀಟನಾಶಕಗಳು',
        toolsLink: 'ಉಪಕರಣಗಳು',
        contractsLink: 'ಒಪ್ಪಂದಗಳು',
        usageGuidelinesLink: 'ಬಳಕೆಯ ಮಾರ್ಗಸೂಚಿಗಳು',
        languageToggle: 'ಇಂಗ್ಲಿಷ್‌ಗೆ ಬದಲಿಸಿ',
        openCart: 'ಕಾರ್ಟ್ ತೆರೆಯಿರಿ',
        addedToCart: 'ಕಾರ್ಟ್‌ಗೆ ಸೇರಿಸಲಾಗಿದೆ',
        addedToCartDesc: (name: string) => `${name} ನಿಮ್ಮ ಕಾರ್ಟ್‌ಗೆ ಸೇರಿಸಲಾಗಿದೆ.`,
        vendor: 'ಮಾರಾಟಗಾರ',
        guidelinesPageTitle: 'ಕೃಷಿ ಉತ್ಪನ್ನಗಳಿಗೆ ಬಳಕೆಯ ಮಾರ್ಗಸೂಚಿಗಳು',
        guidelinesPageDescription: 'ವಿವಿಧ ಕೃಷಿ ಉತ್ಪನ್ನಗಳನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ಮತ್ತು ಪರಿಣಾಮಕಾರಿಯಾಗಿ ಬಳಸುವುದು ಹೇಗೆ ಎಂಬುದರ ಕುರಿತು ಪ್ರಮುಖ ಮಾಹಿತಿಯನ್ನು ಹುಡುಕಿ.',
        searchPlaceholder: 'ಉತ್ಪನ್ನದ ಹೆಸರಿನಿಂದ ಹುಡುಕಿ...',
        categories: {
            'All': 'ಎಲ್ಲಾ',
            'Fertilizer': 'ಗೊಬ್ಬರ',
            'Pesticide': 'ಕೀಟನಾಶಕ',
            'Seed': 'ಬೀಜ'
        },
        usageGuidelines: 'ಬಳಕೆಯ ಮಾರ್ಗಸೂಚಿಗಳು',
        safetyPrecautions: 'ಸುರಕ್ಷತಾ ಮುನ್ನೆಚ್ಚರಿಕೆಗಳು',
        applicationRate: 'ಅಪ್ಲಿಕೇಶನ್ ದರ',
        noResults: 'ನಿಮ್ಮ ಮಾನದಂಡಗಳಿಗೆ ಹೊಂದುವ ಯಾವುದೇ ಮಾರ್ಗಸೂಚಿಗಳು ಕಂಡುಬಂದಿಲ್ಲ.',
        diagnosisResult: 'ರೋಗನಿರ್ಣಯದ ಫಲಿತಾಂಶ',
        confidence: 'ವಿಶ್ವಾಸ',
        remedies: 'ಶಿಫಾರಸು ಮಾಡಲಾದ ಪರಿಹಾರಗಳು',
        prevention: 'ತಡೆಗಟ್ಟುವಿಕೆ',
        fertilizer: 'ಗೊಬ್ಬರ ಶಿಫಾರಸು',
        pesticide: 'ಕೀಟನಾಶಕ ಶಿಫಾರಸು',
        translating: 'ಭಾಷಾಂತರಿಸಲಾಗುತ್ತಿದೆ...',
        translationErrorTitle: 'ಅನುವಾದ ದೋಷ',
        translationError: 'ವಿಷಯವನ್ನು ಅನುವಾದಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.',
        addToCart: 'ಕಾರ್ಟ್‌ಗೆ ಸೇರಿಸಿ',
        auth: {
            farmer: 'ರೈತ',
            company: 'ಕಂಪನಿ',
            login: 'ಲಾಗಿನ್',
            register: 'ನೋಂದಾಯಿಸಿ',
            fullName: 'ಪೂರ್ಣ ಹೆಸರು',
            aadhaar: 'ಆಧಾರ್ ಸಂಖ್ಯೆ',
            phone: 'ಫೋನ್ ಸಂಖ್ಯೆ',
            email: 'ಇಮೇಲ್ ವಿಳಾಸ',
            password: 'ಪಾಸ್ವರ್ಡ್',
            companyName: 'ಕಂಪನಿ ಹೆಸರು',
            address: 'ವಿಳಾಸ',
            addressPlaceholder: 'ಬೀದಿ, ಗ್ರಾಮ/ಪಟ್ಟಣ',
            city: 'ನಗರ',
            state: 'ರಾಜ್ಯ',
            pincode: 'ಪಿನ್ಕೋಡ್',
            landSize: 'ಭೂಮಿಯ ಗಾತ್ರ (ಎಕರೆಗಳಲ್ಲಿ)',
            loginTitle: (type: string) => `${type} ಆಗಿ ಲಾಗಿನ್ ಮಾಡಿ`,
            registerTitle: (type: string) => `${type} ಆಗಿ ನೋಂದಾಯಿಸಿ`,
            otpTitle: 'ಒಟಿಪಿ ಪರಿಶೀಲಿಸಿ',
            otpDescription: 'ನಿಮ್ಮ ಫೋನ್‌ಗೆ ಒಟಿಪಿ ಕಳುಹಿಸಲಾಗಿದೆ. ದಯವಿಟ್ಟು ಅದನ್ನು ಕೆಳಗೆ ನಮೂದಿಸಿ.',
            otpInput: 'ಒಟಿಪಿ ನಮೂದಿಸಿ',
            sendOtp: 'ಒಟಿಪಿ ಕಳುಹಿಸಿ',
            sendingOtp: 'ಒಟಿಪಿ ಕಳುಹಿಸಲಾಗುತ್ತಿದೆ...',
            verify: 'ಪರಿಶೀಲಿಸಿ ಮತ್ತು ಲಾಗಿನ್ ಮಾಡಿ',
            verifying: 'ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ...',
            submitting: 'ಸಲ್ಲಿಸಲಾಗುತ್ತಿದೆ...',
            pleaseWait: 'ದಯವಿಟ್ಟು ಕಾಯಿರಿ...',
            loginSuccess: 'ಲಾಗಿನ್ ಯಶಸ್ವಿಯಾಗಿದೆ!',
            loginSuccessDesc: 'ನಿಮ್ಮ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ಗೆ ಮರುನಿರ್ದೇಶಿಸಲಾಗುತ್ತಿದೆ...',
            regSuccess: 'ನೋಂದಣಿ ಯಶಸ್ವಿಯಾಗಿದೆ!',
            regSuccessDesc: 'ನೀವು ಈಗ ನಿಮ್ಮ ಫೋನ್ ಸಂಖ್ಯೆಯೊಂದಿಗೆ ಲಾಗಿನ್ ಮಾಡಬಹುದು.',
            otpSent: 'ಒಟಿಪಿ ಕಳುಹಿಸಲಾಗಿದೆ!',
            otpSentDesc: 'ನಿಮ್ಮ ಫೋನ್‌ಗೆ ಒಟಿಪಿ ಕಳುಹಿಸಲಾಗಿದೆ.',
            error: 'ದೋಷ',
            invalidOtp: 'ಅಮಾನ್ಯ ಒಟಿಪಿ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
            noAccount: "ಖಾತೆ ಇಲ್ಲವೇ? ನೋಂದಾಯಿಸಿ",
            hasAccount: "ಈಗಾಗಲೇ ಖಾತೆ ಇದೆಯೇ? ಲಾಗಿನ್ ಮಾಡಿ",
        },
        cart: {
            title: 'ನಿಮ್ಮ ಕಾರ್ಟ್',
            total: 'ಒಟ್ಟು',
            checkout: 'ಚೆಕ್ಔಟ್',
            orderPlaced: 'ಆರ್ಡರ್ ಮಾಡಲಾಗಿದೆ!',
            orderPlacedDesc: (count: number, total: string) => `ನಿಮ್ಮ ${count} ಐಟಂ(ಗಳ) ಆರ್ಡರ್ ಯಶಸ್ವಿಯಾಗಿದೆ. ಒಟ್ಟು: ${total}`,
            emptyTitle: 'ನಿಮ್ಮ ಕಾರ್ಟ್ ಖಾಲಿಯಾಗಿದೆ',
            emptyDesc: 'ಪ್ರಾರಂಭಿಸಲು ಕೆಲವು ಉತ್ಪನ್ನಗಳನ್ನು ಸೇರಿಸಿ.',
        },
        chat: {
            myChats: 'ನನ್ನ ಚಾಟ್‌ಗಳು',
            select: 'ಸಂದೇಶ ಕಳುಹಿಸಲು ಚಾಟ್ ಆಯ್ಕೆಮಾಡಿ.',
            placeholder: 'ಸಂದೇಶವನ್ನು ಟೈಪ್ ಮಾಡಿ...',
        },
        contracts: {
            dashboardTitle: 'ಗುತ್ತಿಗೆ ಕೃಷಿ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
            viewingAs: (type: string) => `${type} ಆಗಿ ವೀಕ್ಷಿಸಲಾಗುತ್ತಿದೆ.`,
            manageDesc: 'ನಿಮ್ಮ ಪಾಲುದಾರಿಕೆಗಳನ್ನು ನಿರ್ವಹಿಸಿ.',
            switchView: (type: string) => `${type} ವೀಕ್ಷಣೆಗೆ ಬದಲಿಸಿ`,
            yourContracts: 'ನಿಮ್ಮ ಒಪ್ಪಂದಗಳು',
            with: 'ಜೊತೆ',
            seed: 'ಬೀಜ',
            rate: 'ದರ',
            viewDetails: 'ವಿವರಗಳನ್ನು ವೀಕ್ಷಿಸಿ',
            noContracts: 'ನೀವು ಯಾವುದೇ ಸಕ್ರಿಯ ಒಪ್ಪಂದಗಳನ್ನು ಹೊಂದಿಲ್ಲ.',
            findPartner: 'ಪಾಲುದಾರರನ್ನು ಹುಡುಕಿ',
            findPartnerDesc: 'ಕಂಪನಿಗಳನ್ನು ಬ್ರೌಸ್ ಮಾಡಿ ಮತ್ತು ಹೊಸ ಕೃಷಿ ಒಪ್ಪಂದವನ್ನು ಪ್ರಸ್ತಾಪಿಸಿ.',
            proposeContract: 'ಒಪ್ಪಂದವನ್ನು ಪ್ರಸ್ತಾಪಿಸಿ',
            proposeNewContract: 'ಹೊಸ ಒಪ್ಪಂದವನ್ನು ಪ್ರಸ್ತಾಪಿಸಿ',
            noCompanies: 'ಯಾವುದೇ ಕಂಪನಿಗಳು ಕಂಡುಬಂದಿಲ್ಲ.',
            seedType: 'ಬೀಜದ ಪ್ರಕಾರ',
            expectedYield: 'ನಿರೀಕ್ಷಿತ ಇಳುವರಿ',
            period: 'ಅವಧಿ',
            noContractsFound: 'ಯಾವುದೇ ಒಪ್ಪಂದಗಳು ಕಂಡುಬಂದಿಲ್ಲ.',
            proposeTo: (name: string) => `${name} ಅವರಿಗೆ ಒಪ್ಪಂದವನ್ನು ಪ್ರಸ್ತಾಪಿಸಿ`,
            proposeDesc: 'ನಿಮ್ಮ ಪ್ರಸ್ತಾವಿತ ಕೃಷಿ ಒಪ್ಪಂದದ ವಿವರಗಳನ್ನು ಭರ್ತಿ ಮಾಡಿ.',
            cropType: 'ಬೆಳೆಯ ಪ್ರಕಾರ',
            proposedRate: 'ಪ್ರಸ್ತಾವಿತ ದರ (ರೂ/ಕೆಜಿ)',
            expectedYieldKg: 'ನಿರೀಕ್ಷಿತ ಇಳುವರಿ (ಕೆಜಿ)',
            startDate: 'ಪ್ರಾರಂಭ ದಿನಾಂಕ',
            endDate: 'ಅಂತಿಮ ದಿನಾಂಕ',
            cancel: 'ರದ್ದುಮಾಡಿ',
            sendProposal: 'ಪ್ರಸ್ತಾವನೆಯನ್ನು ಕಳುಹಿಸಿ',
            proposalSent: 'ಒಪ್ಪಂದದ ಪ್ರಸ್ತಾವನೆ ಕಳುಹಿಸಲಾಗಿದೆ',
            proposalSentDesc: (name: string) => `ನಿಮ್ಮ ಪ್ರಸ್ತಾವನೆಯನ್ನು ${name} ಅವರಿಗೆ ಕಳುಹಿಸಲಾಗಿದೆ.`,
            error: 'ದೋಷ',
            contractDetails: 'ಒಪ್ಪಂದದ ವಿವರಗಳು',
            contractTerms: 'ಒಪ್ಪಂದದ ನಿಯಮಗಳು',
            status: 'ಸ್ಥಿತಿ',
            companyGuidelines: 'ಕಂಪನಿ ಮಾರ್ಗಸೂಚಿಗಳು',
            noGuidelines: 'ಇನ್ನೂ ಯಾವುದೇ ಮಾರ್ಗಸೂಚಿಗಳಿಲ್ಲ.',
            sendGuideline: 'ಹೊಸ ಮಾರ್ಗಸೂಚಿಯನ್ನು ಕಳುಹಿಸಿ',
            guidelinePlaceholder: 'ಸಂದೇಶವನ್ನು ಟೈಪ್ ಮಾಡಿ...',
            farmerUpdates: 'ರೈತರ ನವೀಕರಣಗಳು',
            noFarmerUpdates: 'ರೈತರಿಂದ ಇನ್ನೂ ಯಾವುದೇ ನವೀಕರಣಗಳಿಲ್ಲ.',
            fertilizerUsed: 'ಬಳಸಿದ ಗೊಬ್ಬರ',
            pesticideUsed: 'ಬಳಸಿದ ಕೀಟನಾಶಕ',
            notes: 'ಟಿಪ್ಪಣಿಗಳು',
            viewPhoto: 'ಫೋಟೋ ವೀಕ್ಷಿಸಿ',
            logUpdate: 'ಹೊಸ ನವೀಕರಣವನ್ನು ಲಾಗ್ ಮಾಡಿ',
            fertilizerPlaceholder: 'ಬಳಸಿದ ಗೊಬ್ಬರ (ಉದಾ., ಯೂರಿಯಾ 25 ಕೆಜಿ)',
            pesticidePlaceholder: 'ಬಳಸಿದ ಕೀಟನಾಶಕ (ಉದಾ., ಬೇವಿನ ಎಣ್ಣೆ)',
            notesPlaceholder: 'ಟಿಪ್ಪಣಿಗಳು...',
            uploadPhoto: 'ಫೋಟೋ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ',
            submitUpdate: 'ನವೀಕರಣವನ್ನು ಸಲ್ಲಿಸಿ',
        },
        forum: {
            title: 'ಸಮುದಾಯ ವೇದಿಕೆ',
            description: 'ಪ್ರಶ್ನೆಗಳನ್ನು ಕೇಳಿ ಮತ್ತು ನಿಮ್ಮ ಜ್ಞಾನವನ್ನು ಸಹ ರೈತರೊಂದಿಗೆ ಹಂಚಿಕೊಳ್ಳಿ.',
            createPost: 'ಪೋಸ್ಟ್ ರಚಿಸಿ',
            newPostTitle: 'ಹೊಸ ಫೋರಂ ಪೋಸ್ಟ್ ರಚಿಸಿ',
            newPostDesc: 'ಸಮುದಾಯದೊಂದಿಗೆ ನಿಮ್ಮ ಆಲೋಚನೆಗಳನ್ನು ಹಂಚಿಕೊಳ್ಳಿ.',
            topic: 'ವಿಷಯ',
            selectTopic: 'ವಿಷಯವನ್ನು ಆಯ್ಕೆಮಾಡಿ',
            topics: {
                pestControl: 'ಕೀಟ ನಿಯಂತ್ರಣ',
                fertilizerAdvice: 'ಗೊಬ್ಬರ ಸಲಹೆ',
                generalDiscussion: 'ಸಾಮಾನ್ಯ ಚರ್ಚೆ',
            },
            postTitle: 'ಶೀರ್ಷಿಕೆ',
            titlePlaceholder: 'ವಿವರಣಾತ್ಮಕ ಶೀರ್ಷಿಕೆಯನ್ನು ನಮೂದಿಸಿ',
            content: 'ವಿಷಯ',
            contentPlaceholder: 'ನಿಮ್ಮ ಪ್ರಶ್ನೆಯನ್ನು ವಿವರಿಸಿ ಅಥವಾ ನಿಮ್ಮ ಅನುಭವವನ್ನು ವಿವರವಾಗಿ ಹಂಚಿಕೊಳ್ಳಿ.',
            submitPost: 'ಪೋಸ್ಟ್ ಸಲ್ಲಿಸಿ',
            postedBy: (author: string, topic: string) => `${author} ಅವರಿಂದ ${topic} ನಲ್ಲಿ ಪೋಸ್ಟ್ ಮಾಡಲಾಗಿದೆ`,
            likes: 'ಇಷ್ಟಗಳು',
            viewPost: 'ಪೋಸ್ಟ್ ಮತ್ತು ಕಾಮೆಂಟ್‌ಗಳನ್ನು ವೀಕ್ಷಿಸಿ',
        },
        marketplace: {
            title: 'ಕೃಷಿ ಮಾರುಕಟ್ಟೆ',
            description: 'ಇತರ ರೈತರೊಂದಿಗೆ ನೇರವಾಗಿ ಉತ್ಪನ್ನಗಳನ್ನು ಖರೀದಿಸಿ ಮತ್ತು ಮಾರಾಟ ಮಾಡಿ.',
            searchPlaceholder: 'ಉತ್ಪನ್ನಗಳಿಗಾಗಿ ಹುಡುಕಿ...',
            filterPlaceholder: 'ಪ್ರಕಾರದ ಪ್ರಕಾರ ಫಿಲ್ಟರ್ ಮಾಡಿ',
            types: {
                all: 'ಎಲ್ಲಾ ಪ್ರಕಾರಗಳು',
                crops: 'ಬೆಳೆಗಳು',
                seeds: 'ಬೀಜಗಳು',
                fertilizers: 'ಗೊಬ್ಬರಗಳು',
                equipment: 'ಉಪಕರಣಗಳು',
            },
            available: 'ಲಭ್ಯವಿದೆ',
            contactSeller: 'ಮಾರಾಟಗಾರರನ್ನು ಸಂಪರ್ಕಿಸಿ',
        }
    },
};

interface LanguageContextType {
  language: Language;
  toggleLanguage: () => void;
  translate: (text: string, key: string) => Promise<string>;
  getUiText: () => typeof uiText.en | typeof uiText.kn;
  isTranslating: boolean;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const useLanguage = () => {
    const context = useContext(LanguageContext);
    if (!context) {
        throw new Error('useLanguage must be used within a LanguageProvider');
    }
    return context;
};

export function LanguageProvider({ children }: { children: ReactNode }) {
    const [language, setLanguage] = useState<Language>('en');
    const [isTranslating, setIsTranslating] = useState(false);
    const translationCache = useRef<Record<string, string>>({});
    const translationQueue = useRef<TranslationRequest[]>([]);
    const debounceTimer = useRef<NodeJS.Timeout | null>(null);

    const toggleLanguage = () => {
        setLanguage(prevLang => (prevLang === 'en' ? 'kn' : 'en'));
    };

    const processTranslationQueue = useCallback(async () => {
        if (translationQueue.current.length === 0) return;

        const requestsToProcess = [...translationQueue.current];
        translationQueue.current = [];

        setIsTranslating(true);

        try {
            const batch = requestsToProcess.map(({ key, text }) => ({ key, text }));
            const response = await translateTextBatchAction({ texts: batch, targetLanguage: 'kn' });

            if (response.success && response.data) {
                const translations = new Map(response.data.translations.map(t => [t.key, t.translated]));
                
                requestsToProcess.forEach(({ key, resolve }) => {
                    const translated = translations.get(key);
                    if (translated) {
                        translationCache.current[key] = translated;
                        resolve(translated);
                    } else {
                        // This case should ideally not happen if the API is correct
                        resolve(''); // Resolve with empty to avoid hanging
                    }
                });
            } else {
                throw new Error(response.error || 'Batch translation failed');
            }
        } catch (error) {
            console.error('Error processing translation queue:', error);
            requestsToProcess.forEach(({ reject }) => reject(error));
        } finally {
            setIsTranslating(false);
        }
    }, []);
    
    const translate = useCallback((text: string, key: string): Promise<string> => {
        return new Promise((resolve, reject) => {
            if (language === 'en' || !text) {
                resolve(text);
                return;
            }

            const cacheKey = `${language}:${key}`;
            if (translationCache.current[cacheKey]) {
                resolve(translationCache.current[cacheKey]);
                return;
            }

            if (debounceTimer.current) {
                clearTimeout(debounceTimer.current);
            }

            translationQueue.current.push({ key: cacheKey, text, resolve, reject });

            debounceTimer.current = setTimeout(() => {
                processTranslationQueue();
            }, 100); // 100ms debounce window
        });
    }, [language, processTranslationQueue]);
    
    const getUiText = useCallback(() => {
        return uiText[language];
    }, [language]);


    const contextValue = {
        language,
        toggleLanguage,
        translate,
        getUiText,
        isTranslating,
    };

    return (
        <LanguageContext.Provider value={contextValue}>
            {children}
        </LanguageContext.Provider>
    );
}

    