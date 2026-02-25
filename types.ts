
export interface PriceEntry {
  source: string;
  price: number;
  originalPrice?: number;
  discountDescription?: string;
  type: 'Supermarket' | 'Convenience' | 'Retail/Home';
  productName: string;
  currency: string;
}

export interface GroundingChunk {
  web?: {
    uri: string;
    title: string;
  };
}

export interface MarketAnalysis {
  productName: string;
  prices: PriceEntry[];
  summary: string;
  sources: GroundingChunk[];
  imageUrl?: string;
}
