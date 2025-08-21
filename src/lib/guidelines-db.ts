
export interface Guideline {
  id: string;
  productName: string;
  category: 'Fertilizer' | 'Pesticide' | 'Seed' | 'Tool';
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
      'Best used as a basal dose at the time of sowing or transplanting.',
      'Incorporate into the soil to a depth of 4-6 inches.',
      'Ideal for promoting strong root development in young plants.'
    ],
    safety: [
      'Avoid inhalation of dust.',
      'Wash hands thoroughly after handling.',
      'Can cause soil acidification over time; monitor pH levels.'
    ],
    applicationRate: '50-100 kg per acre, depending on crop and soil test results.'
  },
  {
    id: '5',
    productName: 'Chlorpyrifos 20% EC',
    category: 'Pesticide',
    guidelines: [
        'Effective against a wide range of chewing and sucking pests.',
        'Mix with water as per the recommended dilution rate.',
        'Ensure uniform coverage of the crop canopy.'
    ],
    safety: [
        'Highly toxic. Wear full protective clothing, including a respirator.',
        'Do not enter treated areas for at least 24 hours.',
        'Toxic to fish and aquatic organisms; avoid contamination of water bodies.'
    ],
    applicationRate: '400-500 ml per acre.'
  },
  {
    id: '6',
    productName: 'Farming Tool',
    category: 'Tool',
    guidelines: [
        'Inspect tool for damage before each use.',
        'Clean tool after each use to prevent rust and spread of disease.',
        'Store in a dry, secure location.'
    ],
    safety: [
        'Wear appropriate personal protective equipment, such as gloves.',
        'Keep sharp edges covered when not in use.',
        'Keep out of reach of children.'
    ],
    applicationRate: 'N/A'
  }
];

// Simulate an API call to fetch guidelines
export const fetchGuidelines = async (query: string, filterType: 'All' | 'Fertilizer' | 'Pesticide' | 'Seed' | 'Tool' | 'id'): Promise<Guideline[]> => {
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
