
export interface Guideline {
  id: string;
  productName: string;
  category: 'Fertilizer' | 'Pesticide' | 'Seed';
  guidelines: string[];
  safety: string[];
  applicationRate: string;
}

export const guidelinesData: Guideline[] = [
  {
    id: '1',
    productName: 'Urea',
    category: 'Fertilizer',
    guidelines: [
      'Apply during the early stages of plant growth for best results.',
      'Broadcast evenly over the soil or apply in bands near the root zone.',
      'Water the area thoroughly after application to help nutrient absorption.',
      'Avoid application on windy days to prevent drift.'
    ],
    safety: [
      'Wear gloves and eye protection when handling.',
      'Store in a cool, dry place away from moisture.',
      'Keep out of reach of children and pets.'
    ],
    applicationRate: '1.5 - 2.5 kg per 100 sq. meters.'
  },
  {
    id: '2',
    productName: 'Neem Oil',
    category: 'Pesticide',
    guidelines: [
      'Dilute with water and a mild soap before spraying.',
      'Spray on all parts of the plant, including the underside of leaves.',
      'Apply in the early morning or late evening to avoid leaf burn.',
      'Repeat application every 7-14 days as needed.'
    ],
    safety: [
      'Non-toxic to humans and pets, but avoid direct ingestion.',
      'Test on a small area of the plant first to check for sensitivity.',
      'Do not apply in direct sunlight or high temperatures.'
    ],
    applicationRate: 'Mix 2-4 ml of Neem Oil per liter of water.'
  },
  {
    id: '3',
    productName: 'Hybrid Maize Seeds',
    category: 'Seed',
    guidelines: [
      'Sow seeds at a depth of 2-3 inches.',
      'Maintain a spacing of 8-10 inches between plants and 24-30 inches between rows.',
      'Ensure the soil is well-drained and has good sun exposure.',
      'Germination typically occurs in 7-10 days.'
    ],
    safety: [
      'Store seeds in a cool, dry place until planting.',
      'Treat seeds with a fungicide before planting to prevent rot.',
      'Do not consume seeds intended for planting.'
    ],
    applicationRate: '8-10 kg of seeds per acre.'
  },
  {
    id: '4',
    productName: 'Diammonium Phosphate (DAP)',
    category: 'Fertilizer',
    guidelines: [
        'ಬಿತ್ತನೆ ಅಥವಾ ನಾಟಿ ಸಮಯದಲ್ಲಿ ತಳದ ಡೋಸ್ ಆಗಿ ಉತ್ತಮವಾಗಿ ಬಳಸಲಾಗುತ್ತದೆ.',
        'ಮಣ್ಣಿನಲ್ಲಿ 4-6 ಇಂಚು ಆಳಕ್ಕೆ ಸೇರಿಸಿ.',
        'ಯುವ ಸಸ್ಯಗಳಲ್ಲಿ ಬಲವಾದ ಬೇರಿನ ಬೆಳವಣಿಗೆಯನ್ನು ಉತ್ತೇಜಿಸಲು ಸೂಕ್ತವಾಗಿದೆ.'
    ],
    safety: [
        'ಧೂಳನ್ನು ಉಸಿರಾಡುವುದನ್ನು ತಪ್ಪಿಸಿ.',
        'ಬಳಸಿದ ನಂತರ ಕೈಗಳನ್ನು ಚೆನ್ನಾಗಿ ತೊಳೆಯಿರಿ.',
        'ಕಾಲಾನಂತರದಲ್ಲಿ ಮಣ್ಣಿನ ಆಮ್ಲೀಕರಣಕ್ಕೆ ಕಾರಣವಾಗಬಹುದು; ಪಿಹೆಚ್ ಮಟ್ಟವನ್ನು ಮೇಲ್ವಿಚಾರಣೆ ಮಾಡಿ.'
    ],
    applicationRate: 'ಬೆಳೆ ಮತ್ತು ಮಣ್ಣಿನ ಪರೀಕ್ಷಾ ಫಲಿತಾಂಶಗಳನ್ನು ಅವಲಂಬಿಸಿ ಎಕರೆಗೆ 50-100 ಕೆ.ಜಿ.'
  },
  {
    id: '5',
    productName: 'Chlorpyrifos 20% EC',
    category: 'Pesticide',
    guidelines: [
        'ವಿವಿಧ ಅಗಿಯುವ ಮತ್ತು ಹೀರುವ ಕೀಟಗಳ ವಿರುದ್ಧ ಪರಿಣಾಮಕಾರಿ.',
        'ಶಿಫಾರಸು ಮಾಡಿದ ದುರ್ಬಲಗೊಳಿಸುವ ದರದ ಪ್ರಕಾರ ನೀರಿನೊಂದಿಗೆ ಮಿಶ್ರಣ ಮಾಡಿ.',
        'ಬೆಳೆ ಹೊದಿಕೆಯ ಏಕರೂಪದ ವ್ಯಾಪ್ತಿಯನ್ನು ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಿ.'
    ],
    safety: [
        'ಹೆಚ್ಚು ವಿಷಕಾರಿ. ಉಸಿರಾಟಕಾರಕ ಸೇರಿದಂತೆ ಸಂಪೂರ್ಣ ರಕ್ಷಣಾತ್ಮಕ ಉಡುಪುಗಳನ್ನು ಧರಿಸಿ.',
        'ಚಿಕಿತ್ಸೆ ನೀಡಿದ ಪ್ರದೇಶಗಳಿಗೆ ಕನಿಷ್ಠ 24 ಗಂಟೆಗಳ ಕಾಲ ಪ್ರವೇಶಿಸಬೇಡಿ.',
        'ಮೀನು ಮತ್ತು ಜಲಚರಗಳಿಗೆ ವಿಷಕಾರಿ; ಜಲಮೂಲಗಳ ಮಾಲಿನ್ಯವನ್ನು ತಪ್ಪಿಸಿ.'
    ],
    applicationRate: 'ಎಕರೆಗೆ 400-500 ಮಿ.ಲೀ.'
  }
];

// Simulate an API call to fetch guidelines
export const fetchGuidelines = async (query: string, filterType: 'All' | 'Fertilizer' | 'Pesticide' | 'Seed' | 'id'): Promise<Guideline[]> => {
  // Simulate network delay
  await new Promise(resolve => setTimeout(resolve, 500));

  let results = guidelinesData;
  
  if (filterType === 'id') {
     return results.filter(item => item.id === query);
  }

  if (filterType && filterType !== 'All') {
    results = results.filter(item => item.category === filterType);
  }

  if (query) {
    results = results.filter(item =>
      item.productName.toLowerCase().includes(query.toLowerCase())
    );
  }

  return results;
};
