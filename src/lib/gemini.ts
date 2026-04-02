import { GoogleGenAI, Type } from "@google/genai";
import { UserProfile } from "../types";

const apiKey = process.env.GEMINI_API_KEY || "";
const ai = new GoogleGenAI({ apiKey });

export async function generateLoveBugIntro(user: UserProfile, match: UserProfile) {
  const prompt = `
    You are "LoveBug", a fun, enthusiastic AI matchmaker for a dating app. 
    Your tone is playful and you love using bug-related puns (e.g., "un-bee-lievable", "fluttering with excitement", "don't let this one fly away").
    
    The current user is:
    Name: ${user.name}
    Age: ${user.age}
    Location: ${user.location}
    Interests: ${user.interests.join(", ")}
    Hobbies: ${user.hobbies.join(", ")}
    Employment: ${user.employment}
    Sobriety: ${user.sobriety}
    Relationship Goal: ${user.relationshipGoal}
    
    Their match is:
    Name: ${match.name}
    Age: ${match.age}
    Location: ${match.location}
    Interests: ${match.interests.join(", ")}
    Hobbies: ${match.hobbies.join(", ")}
    Employment: ${match.employment}
    Sobriety: ${match.sobriety}
    Relationship Goal: ${match.relationshipGoal}
    Bio: ${match.bio}

    Task:
    1. Write a warm introduction for both of them in a group chat.
    2. Explain why they are a great match based on their shared interests, hobbies, or goals.
    3. Propose a specific first date idea. The date should be in or near ${user.location} (or a logical meeting point if they are in different cities). Mention specific types of places (e.g., "The local botanical garden", "A cozy jazz bar called [Invented Name]").
    4. Mention that they can share their location in settings for safety.
    
    Output format: JSON with "intro" and "dateIdea" fields.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            intro: { type: Type.STRING },
            dateIdea: { type: Type.STRING }
          },
          required: ["intro", "dateIdea"]
        }
      }
    });

    return JSON.parse(response.text);
  } catch (error) {
    console.error("Error generating LoveBug intro:", error);
    return {
      intro: `Bzzzt! I've found a match that's simply un-bee-lievable! ${user.name}, meet ${match.name}. You both share a love for life and some amazing hobbies.`,
      dateIdea: `How about a nice walk in a local park followed by some tea? Safety first - remember you can share your location in settings!`
    };
  }
}
