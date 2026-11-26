# AirPilot AI — AI Prompt Design & Safety Architecture

## Prompt Templates (`backend/src/services/prompts/`)

1. **`dailyPlanPrompt.js`**: Generates structured daily routine blocks (`morning`, `afternoon`, `evening`, `night`, `indoorSuggestions`, `outdoorGuidance`, `sustainableAction`). Every item enforces `whatToDo`, `whyRecommended`, `expectedBenefit`, and `benefitDomain` (`personal_exposure` | `environmental_emissions` | `both`).
2. **`aqiExplainPrompt.js`**: Translates raw CPCB AQI, dominant pollutant, weather dispersion, and data limitations into plain language.
3. **`indoorAirPrompt.js`**: Provides ventilation timing, HEPA maintenance, cooking exhaust, and cleaning tips while explicitly disclaiming that indoor AQI is not measured directly.
4. **`greenCommutePrompt.js`**: Explains deterministic emission vs. exposure trade-offs; forbids recommending walking/cycling when AQI > 200.
5. **`chatbotPrompt.js`**: Powers "Ask AirPilot" with compact live environmental context, bounded conversation history (last 6 messages), `answerMarkdown`, `suggestedFollowUps`, and `dataConfidenceNote`.
6. **`communitySummaryPrompt.js`**: Summarizes recent neighborhood observations while emphasizing they are unverified citizen reports.

## Safeguards Against Hallucination & Prompt Injection

- **Strict JSON Output + Zod Validation:** Every Gemini call sets `responseMimeType: 'application/json'` and `responseSchema`, then parses the output through a strict Zod schema (`dailyPlanZodSchema`, `chatbotZodSchema`, etc.). Malformed outputs are rejected and trigger deterministic fallbacks.
- **No LLM Arithmetic:** CPCB AQI, sub-indices, freshness, household risk, and CO₂e avoided are always calculated deterministically in Layer 2 before calling Gemini.
- **Prompt Injection Defense (`sanitizeForPrompt`):** Strips control characters, neutralizes instruction-override phrases (`ignore previous instructions`, `reveal system prompt`, XML role tags), and isolates user text from `systemInstruction`.
- **Timeout & Graceful Degradation:** Requests exceeding `GEMINI_TIMEOUT_MS` (default 18s) abort cleanly and fall back to Layer 2 deterministic output.
