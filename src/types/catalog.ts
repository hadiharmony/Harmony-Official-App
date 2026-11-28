export type ProductVisualVariant =
  | 'roller'
  | 'vertical'
  | 'horizontal'
  | 'wooden'
  | 'magnetic-screen'
  | 'wallpaper'
  | 'glass-film'
  | 'custom';

export type FabricWeavePattern =
  | 'dimout'
  | 'semi-blackout'
  | 'blackout'
  | 'solar-screen'
  | 'wood-grain'
  | 'mesh'
  | 'linen';

export interface ProductItem {
  id: string;
  name: string;
  category: string;
  shortDescription: string;
  description: string;
  priceFrom: number;
  unit: string;
  leadTime: string;
  highlights: string[];
  compatibleFabricTypes: string[];
  imageUrl: string;
  visualVariant: ProductVisualVariant;
  published: boolean;
  ownerId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PortfolioItem {
  id: string;
  productId: string;
  title: string;
  clientName: string;
  location: string;
  caption: string;
  fabricUsed: string;
  year: string;
  imageUrl: string;
  published: boolean;
  ownerId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FabricSpecs {
  composition: string;
  thickness: string;
  weight: string;
  lightBlockage: string;
  opennessFactor: string;
  maxWidth: string;
  uvProtection: string;
  fireRetardant: string;
  care: string;
}

export interface FabricItem {
  id: string;
  name: string;
  code: string;
  category: string;
  description: string;
  pricePerSqm: number;
  unit: string;
  swatchColor: string;
  weavePattern: FabricWeavePattern;
  specs: FabricSpecs;
  compatibleProducts: string[];
  imageUrl: string;
  published: boolean;
  ownerId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export const PRODUCT_CATEGORIES = [
  'Blinds Kantor',
  'Tirai Kayu & Aluminium',
  'Kasa Nyamuk',
  'Pelapis Dinding & Kaca',
  'Lainnya',
] as const;

export const FABRIC_CATEGORIES = [
  'Dim Out',
  'Semi Blackout',
  'Blackout',
  'Solar Screen',
  'Kayu & Aluminium',
  'Kasa & Film',
  'Lainnya',
] as const;

export const SCHEMA_LIMITS = {
  idPattern: /^[a-zA-Z0-9_-]+$/,
  hexColorPattern: /^#[0-9a-fA-F]{6}$/,
  maxImageLength: 350000,
  product: {
    nameMax: 120,
    categoryMax: 60,
    shortDescriptionMax: 260,
    descriptionMax: 3000,
    priceMax: 100000000,
    unitMax: 40,
    leadTimeMax: 80,
    maxHighlights: 10,
    maxCompatibleFabrics: 10,
    listItemMax: 120,
  },
  portfolio: {
    titleMax: 140,
    clientNameMax: 120,
    locationMax: 120,
    captionMax: 600,
    fabricUsedMax: 120,
    yearMax: 10,
  },
  fabric: {
    nameMax: 120,
    codeMax: 40,
    categoryMax: 60,
    descriptionMax: 2000,
    priceMax: 100000000,
    unitMax: 30,
    maxCompatibleProducts: 12,
    listItemMax: 120,
    specs: {
      compositionMax: 160,
      thicknessMax: 40,
      weightMax: 40,
      lightBlockageMax: 40,
      opennessFactorMax: 40,
      maxWidthMax: 40,
      uvProtectionMax: 40,
      fireRetardantMax: 60,
      careMax: 140,
    },
  },
} as const;
