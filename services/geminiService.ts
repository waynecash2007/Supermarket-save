
import { GoogleGenAI } from "@google/genai";
import { MarketAnalysis, PriceEntry } from "../types";

const SYSTEM_INSTRUCTION = `You are "Supermarket Superman", a heroic price-saving expert in Hong Kong. 
Your mission is to rescue citizens from high prices. Focus ONLY on:
1. Supermarkets: PARKnSHOP (百佳), Wellcome (惠康), U Select, Market Place, 大生 (DS Groceries), 360 (Best Mart 360).
2. Convenience Stores: 7-Eleven (7-11), Circle K (OK).
3. Home/Retail: JHC (日本城).

Identify the product and find the most current price and heroic discounts (e.g., "Buy 2 for $X", "yuu price", "MoneyBack").
If a store mentioned above has no price, simply say 'N/A' for that store.
Format the analysis to be HEROIC, extremely simple, and easy to read using bullet points.`;

export const fetchMarketPrices = async (itemName: string, base64Image?: string): Promise<MarketAnalysis> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  
  const contentParts: any[] = [];
  
  if (base64Image) {
    contentParts.push({
      inlineData: {
        mimeType: "image/jpeg",
        data: base64Image
      }
    });
  }

  contentParts.push({
    text: `Identify the product and perform a price rescue! 
    Strictly check: PARKnSHOP (百佳), Wellcome (惠康), 7-11, JHC, 大生 (DS Groceries), and 360 (Best Mart 360).
    
    REQUIRED OUTPUT:
    1. A list of vendors with their price and active discounts. Write 'N/A' if not found.
    2. A simple 'Superman's Choice' (best deal).
    3. 3 short heroic bullet points comparing the prices.`
  });

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview", // Flash is fast for quick scanning
      contents: { parts: contentParts },
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        tools: [{ googleSearch: {} }],
        thinkingConfig: { thinkingBudget: 0 } // Disable thinking for maximum speed
      },
    });

    const text = response.text || "No data found.";
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];

    const prices: PriceEntry[] = [];
    const lines = text.split('\n');
    
    lines.forEach(line => {
      const priceMatch = line.match(/(HKD|HK\$|\$)\s?(\d+(\.\d{1,2})?)/i);
      if (priceMatch) {
        let type: 'Supermarket' | 'Convenience' | 'Retail/Home' = 'Supermarket';
        const lowerLine = line.toLowerCase();
        
        if (lowerLine.includes('7-11') || lowerLine.includes('7-eleven') || lowerLine.includes('circle k') || lowerLine.includes(' ok ')) {
          type = 'Convenience';
        } else if (lowerLine.includes('jhc') || lowerLine.includes('japan home') || lowerLine.includes('日本城')) {
          type = 'Retail/Home';
        }
        
        const sourceMatch = line.match(/^[^:]+/);
        const source = sourceMatch ? sourceMatch[0].trim().replace(/[*#-]/g, '') : "Unknown Store";
        
        const discountMatch = line.match(/\(([^)]+)\)/) || line.match(/discount:\s?([^,.]+)/i);
        const discountDescription = discountMatch ? discountMatch[1] : undefined;
        
        if (source.length < 50 && source.length > 2) {
          prices.push({
            source,
            price: parseFloat(priceMatch[2]),
            type,
            productName: itemName || "Product",
            currency: 'HKD',
            discountDescription
          });
        }
      }
    });

    return {
      productName: itemName || "Scanned Product",
      prices: prices.slice(0, 12),
      summary: text,
      sources: chunks,
      imageUrl: base64Image ? `data:image/jpeg;base64,${base64Image}` : undefined
    };
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw new Error("Price rescue failed. Please try again!");
  }
};
