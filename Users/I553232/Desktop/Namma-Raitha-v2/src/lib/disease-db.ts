
import type { DiagnoseOutput } from './types';

export type DiseaseInfo = {
    disease: { en: string, kn: string };
    keywords: { en: string[], kn: string[] };
    severity: { en: string, kn: string };
    actions: DiagnoseOutput['recommended_actions'];
}

export const diseaseDatabase: { [crop: string]: DiseaseInfo[] } = {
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
