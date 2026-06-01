// Built-in calculator specs. The `compute` functions are self-contained (Math only)
// so they serialize cleanly into the generated page and run client-side.
// With a Claude API key, the LLM can author new specs for unmatched queries.

export interface CalcInput {
  id: string;
  label: string;
  type: 'number' | 'select';
  unit?: string;
  default?: number;
  min?: number;
  step?: number;
  options?: { label: string; value: number }[];
}
export interface CalcResult {
  value: number;
  unit: string;
  breakdown?: { label: string; value: string }[];
}
export interface CalcSpec {
  id: string;
  inputs: CalcInput[];
  compute: (v: Record<string, number>) => CalcResult;
  resultLabel: string;
  intro: string;
}

const round = (n: number, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

export const BUILTIN_CALCULATORS: Record<string, CalcSpec> = {
  mulch: {
    id: 'mulch',
    resultLabel: 'Mulch needed',
    intro: 'Enter the area you want to cover and how deep — get the exact volume and number of bags.',
    inputs: [
      { id: 'area', label: 'Area to cover', unit: 'sq ft', type: 'number', default: 100, min: 1 },
      { id: 'depth', label: 'Depth', unit: 'inches', type: 'number', default: 3, min: 0.5, step: 0.5 },
    ],
    compute: function (v) {
      var cubicFeet = v.area * (v.depth / 12);
      var cubicYards = cubicFeet / 27;
      var bags = Math.ceil(cubicFeet / 2);
      return {
        value: Math.round(cubicYards * 100) / 100,
        unit: 'cubic yards',
        breakdown: [
          { label: 'Cubic feet', value: (Math.round(cubicFeet * 10) / 10) + ' cu ft' },
          { label: 'Bags (2 cu ft each)', value: bags + ' bags' },
        ],
      };
    },
  },
  'raised-bed-soil': {
    id: 'raised-bed-soil',
    resultLabel: 'Soil needed',
    intro: 'Enter your raised bed dimensions to find how much soil to buy.',
    inputs: [
      { id: 'length', label: 'Length', unit: 'ft', type: 'number', default: 4, min: 0.5, step: 0.5 },
      { id: 'width', label: 'Width', unit: 'ft', type: 'number', default: 2, min: 0.5, step: 0.5 },
      { id: 'depth', label: 'Depth', unit: 'inches', type: 'number', default: 10, min: 1 },
    ],
    compute: function (v) {
      var cubicFeet = v.length * v.width * (v.depth / 12);
      var bags = Math.ceil(cubicFeet / 1.5);
      return {
        value: Math.round(cubicFeet * 10) / 10,
        unit: 'cubic feet',
        breakdown: [
          { label: 'Cubic yards', value: (Math.round((cubicFeet / 27) * 100) / 100) + ' cu yd' },
          { label: 'Bags (1.5 cu ft each)', value: bags + ' bags' },
        ],
      };
    },
  },
  paint: {
    id: 'paint',
    resultLabel: 'Paint needed',
    intro: 'Enter your total wall area and number of coats to estimate how much paint to buy.',
    inputs: [
      { id: 'area', label: 'Wall area', unit: 'sq ft', type: 'number', default: 350, min: 1 },
      { id: 'coats', label: 'Coats', type: 'number', default: 2, min: 1 },
    ],
    compute: function (v) {
      var gallons = (v.area * v.coats) / 350;
      var litres = gallons * 3.785;
      return {
        value: Math.round(gallons * 100) / 100,
        unit: 'gallons',
        breakdown: [
          { label: 'Litres', value: (Math.round(litres * 10) / 10) + ' L' },
          { label: 'Buy (round up)', value: Math.ceil(gallons) + ' gal' },
        ],
      };
    },
  },
  'deck-stain': {
    id: 'deck-stain',
    resultLabel: 'Stain needed',
    intro: 'Enter your deck area and coats to estimate how much stain to buy.',
    inputs: [
      { id: 'area', label: 'Deck area', unit: 'sq ft', type: 'number', default: 200, min: 1 },
      { id: 'coats', label: 'Coats', type: 'number', default: 2, min: 1 },
    ],
    compute: function (v) {
      var gallons = (v.area * v.coats) / 200;
      return {
        value: Math.round(gallons * 100) / 100,
        unit: 'gallons',
        breakdown: [{ label: 'Buy (round up)', value: Math.ceil(gallons) + ' gal' }],
      };
    },
  },
  'etsy-fee': {
    id: 'etsy-fee',
    resultLabel: 'Your net payout',
    intro: 'Enter your price and shipping to see Etsy fees and what you actually keep.',
    inputs: [
      { id: 'price', label: 'Item price', unit: '$', type: 'number', default: 25, min: 0, step: 0.01 },
      { id: 'shipping', label: 'Shipping charged', unit: '$', type: 'number', default: 5, min: 0, step: 0.01 },
    ],
    compute: function (v) {
      var gross = v.price + v.shipping;
      var listing = 0.2;
      var transaction = 0.065 * gross;
      var processing = 0.03 * gross + 0.25;
      var fees = listing + transaction + processing;
      var net = gross - fees;
      return {
        value: Math.round(net * 100) / 100,
        unit: '$',
        breakdown: [
          { label: 'Listing fee', value: '$' + listing.toFixed(2) },
          { label: 'Transaction (6.5%)', value: '$' + transaction.toFixed(2) },
          { label: 'Payment processing', value: '$' + processing.toFixed(2) },
          { label: 'Total fees', value: '$' + fees.toFixed(2) },
        ],
      };
    },
  },
  'freelance-rate': {
    id: 'freelance-rate',
    resultLabel: 'Your hourly rate',
    intro: 'Work backwards from the income you want to the hourly rate you should charge.',
    inputs: [
      { id: 'annual', label: 'Target annual income', unit: '$', type: 'number', default: 80000, min: 0 },
      { id: 'expenses', label: 'Annual expenses', unit: '$', type: 'number', default: 8000, min: 0 },
      { id: 'hours', label: 'Billable hours / week', type: 'number', default: 25, min: 1 },
      { id: 'weeks', label: 'Working weeks / year', type: 'number', default: 46, min: 1 },
    ],
    compute: function (v) {
      var rate = (v.annual + v.expenses) / (v.hours * v.weeks);
      return {
        value: Math.round(rate * 100) / 100,
        unit: '$/hr',
        breakdown: [
          { label: 'Billable hours / year', value: v.hours * v.weeks + ' hrs' },
          { label: 'Day rate (8h)', value: '$' + Math.round(rate * 8) },
        ],
      };
    },
  },
  generic: {
    id: 'generic',
    resultLabel: 'Result',
    intro: 'A quick estimate. (Generic template — connect a Claude API key to auto-author exact logic for this niche.)',
    inputs: [
      { id: 'amount', label: 'Amount', type: 'number', default: 100, min: 0 },
      { id: 'rate', label: 'Rate', unit: '%', type: 'number', default: 10, min: 0 },
    ],
    compute: function (v) {
      return { value: Math.round(v.amount * (v.rate / 100) * 100) / 100, unit: '' };
    },
  },
};

export function matchCalculator(query: string): CalcSpec {
  const q = query.toLowerCase();
  if (/mulch/.test(q)) return BUILTIN_CALCULATORS.mulch;
  if (/raised bed|soil/.test(q)) return BUILTIN_CALCULATORS['raised-bed-soil'];
  if (/paint/.test(q)) return BUILTIN_CALCULATORS.paint;
  if (/deck|stain/.test(q)) return BUILTIN_CALCULATORS['deck-stain'];
  if (/etsy/.test(q)) return BUILTIN_CALCULATORS['etsy-fee'];
  if (/freelance rate|rate calculator|day rate/.test(q)) return BUILTIN_CALCULATORS['freelance-rate'];
  return BUILTIN_CALCULATORS.generic;
}
