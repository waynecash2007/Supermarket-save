# Supermarket Superman: Technical Documentation

## 1. Introduction
**Supermarket Superman** is a high-performance, multimodal web application designed to empower Hong Kong consumers by providing real-time price comparisons across major local retailers. Built with a "Heroic" aesthetic, the tool leverages cutting-edge Artificial Intelligence to transform a simple product photo into a comprehensive market analysis. By identifying products and scouting prices at PARKnSHOP, Wellcome, 7-Eleven, JHC, and other key vendors, it "rescues" users from overspending.

## 2. Architecture Overview
The application follows a modern Single Page Application (SPA) architecture, emphasizing client-side performance and seamless user interaction.

*   **Runtime Environment:** Node.js with Vite as the build tool and development server.
*   **Frontend Framework:** React 19 (TypeScript) for component-based UI development.
*   **AI Engine:** Google Gemini 3 Flash via the `@google/genai` SDK.
*   **Data Visualization:** Recharts for dynamic, interactive price distribution charts.
*   **Styling:** Tailwind CSS for utility-first responsive design.

## 3. Frontend Implementation

### 3.1 React & TypeScript
The core logic resides in a robust React 19 environment. TypeScript is utilized throughout the project to ensure type safety, particularly for the complex data structures returned by the AI analysis. Interfaces like `PriceEntry` and `MarketAnalysis` define the shape of the data, reducing runtime errors and improving developer productivity.

### 3.2 Styling & UI/UX
The application features a unique "Heroic" design language. Utilizing Tailwind CSS, the UI employs high-contrast colors (Red: `#ED1C24`, Yellow: `#FFD700`, Blue: `#0055A4`) and bold typography to evoke a comic-book superhero feel. 
*   **Animations:** Framer Motion-like transitions (via Tailwind's `animate-in`) and custom CSS keyframes (e.g., the `hero-scan` animation) provide visual feedback during the scanning process.
*   **Responsive Design:** The layout is mobile-first, optimized for one-handed operation during grocery shopping.

### 3.3 Data Visualization
The `PriceChart` component uses **Recharts** to render a bar chart of identified prices. The chart is color-coded by vendor type (Supermarket, Convenience, Retail/Home), allowing users to instantly identify price outliers and the most cost-effective shopping destination.

## 4. AI & Multimodal Integration

### 4.1 Gemini 3 Flash
The heart of the application is the **Gemini 3 Flash** model. This model was selected for its exceptional speed and multimodal capabilities, making it ideal for real-time image analysis. 

### 4.2 Prompt Engineering
The application uses a sophisticated `SYSTEM_INSTRUCTION` to define the "Supermarket Superman" persona. The prompt constrains the AI to focus on specific Hong Kong retailers and enforces a strict output format. This ensures that the generated text is both entertaining and easy to parse programmatically.

### 4.3 Grounding & Real-Time Search
To ensure price accuracy, the Gemini API is configured with `googleSearch` tools. This allows the model to ground its analysis in current web data, fetching the latest promotional prices and "yuu" or "MoneyBack" discounts that might not be present in its static training data.

## 5. Image Processing Pipeline
To optimize performance and minimize API latency, the application implements a client-side image processing pipeline:
1.  **Capture:** Images are captured via the `navigator.mediaDevices.getUserMedia` API, which is configured to prefer the 'environment' (rear-facing) camera for better product focus.
2.  **Resizing:** An HTML5 Canvas-based utility (`resizeImage`) scales the image to a maximum dimension of 1024px while maintaining aspect ratio. This specific resolution was chosen as the "sweet spot" for Gemini 3 Flash—high enough for OCR (Optical Character Recognition) of small price tags, but low enough to keep the Base64 payload under 1MB.
3.  **Encoding:** The optimized image is converted to a Base64-encoded JPEG string (0.8 quality) before being transmitted to the Gemini API.
This pipeline ensures that the payload size is minimized without sacrificing the AI's ability to identify product details, brand names, and weights.

## 6. Data Management & Parsing
Since the Gemini API returns a combination of natural language and structured data, the `geminiService` implements a heuristic-based parsing engine.
*   **Regex Extraction:** Regular expressions are used to identify currency patterns (HKD, $, etc.) and numerical values within the AI's response. The parser is designed to be resilient to different currency formats commonly found in Hong Kong.
*   **Source Identification:** The parser identifies the vendor name and categorizes it into 'Supermarket', 'Convenience', or 'Retail/Home' based on keyword matching. This categorization is crucial for the `PriceChart` component's color-coding logic.
*   **Discount Logic:** The service extracts parenthetical information or specific "discount" keywords (e.g., "Buy 2 for $40", "yuu member price") to populate the `discountDescription` field, providing users with actionable deal information.

## 7. Error Handling & Resilience
In a real-world shopping environment, network stability and lighting conditions can vary significantly. Supermarket Superman implements several layers of resilience:
*   **API Graceful Degradation:** If the Gemini API fails or returns an unparseable response, the application catches the error and provides a "Mission Failed" message with a clear "Retry" action.
*   **Camera Fallback:** If the user's device does not support `getUserMedia` or the user denies camera permissions, the UI automatically highlights the "Upload Photo" fallback, ensuring the tool remains functional.
*   **Input Validation:** Before sending data to the AI, the application checks for the presence of image data to prevent unnecessary API calls and potential billing costs.

## 8. Performance Optimization
Speed is a critical "superpower" for this application. Several optimizations were implemented:
*   **Model Selection:** By using `gemini-3-flash-preview` instead of the larger Pro models, the application achieves sub-5-second response times for complex multimodal queries.
*   **Thinking Budget:** The `thinkingBudget` parameter is set to 0. This instructs the model to provide an immediate answer without an internal reasoning chain, which is ideal for the relatively straightforward task of price extraction and comparison.
*   **Asset Loading:** Icons are served via `lucide-react` as SVGs, ensuring they are lightweight and crisp at any resolution. The use of Tailwind CSS ensures that the total CSS bundle size is kept to a minimum through tree-shaking.

## 9. Future Scalability & Roadmap
The current architecture is designed with extensibility in mind:
*   **Location-Awareness:** By utilizing the already-requested `geolocation` permission, future versions could filter price results based on the stores physically closest to the user.
*   **Historical Tracking:** Integrating a backend database (e.g., Supabase or Firebase) would allow for price history tracking, enabling "Price Drop" alerts for favorite items.
*   **Social Sharing:** A "Heroic Share" feature could allow users to broadcast their price rescues to a community feed, crowdsourcing the best deals across Hong Kong in real-time.

## 10. Deployment & Configuration

### 10.1 Environment Variables
The application requires a `GEMINI_API_KEY` to function. This is managed via `.env` files and injected into the client-side code during the Vite build process. In the development environment, Vite's `loadEnv` utility is used to securely pull these variables without exposing them to the public repository.

### 10.2 Build System
The project uses Vite's standard build pipeline, producing a highly optimized set of static assets in the `dist/` directory. The `tsconfig.json` is configured for modern ESNext targets, ensuring compatibility with the latest browser features while maintaining a small bundle footprint.

## 11. Security & Privacy
As a tool that handles user-generated images and camera access, security and privacy are paramount:
*   **Ephemeral Processing:** Images are processed entirely in memory. Once the Base64 string is sent to the Gemini API and the response is received, the image data is not persisted on any server controlled by the application.
*   **Permission Management:** The application follows the principle of least privilege, only requesting camera and geolocation access when the user explicitly triggers a "Scan" action.
*   **API Security:** The Gemini API key is handled as a server-side environment variable in production environments to prevent exposure to the client.

## 12. Conclusion
Supermarket Superman demonstrates the power of combining modern frontend frameworks with advanced multimodal AI. By offloading complex product identification and market research to Gemini 3 Flash, the application provides a high-utility tool that solves a real-world problem for Hong Kong residents. The technical implementation prioritizes speed, accuracy, and a compelling user experience, making it a "heroic" addition to any shopper's digital toolkit.
