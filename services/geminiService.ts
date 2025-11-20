import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { CHAT_MODEL, IMAGE_MODEL, SYSTEM_INSTRUCTION, MATERIAL_REPLACEMENT_PROMPT, TEXT_EDIT_PROMPT_PREFIX, REFERENCE_EDIT_PROMPT } from "../constants";

// Initialize the client
// Note: In a real production app, API keys should be handled via backend proxy to avoid exposure.
// Per instructions, we use process.env.API_KEY directly.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Sends a text message to the chatbot.
 */
export const sendChatMessage = async (message: string, history: { role: string, parts: { text: string }[] }[]): Promise<string> => {
  try {
    const chat = ai.chats.create({
      model: CHAT_MODEL,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
      },
      history: history,
    });

    const response: GenerateContentResponse = await chat.sendMessage({ message });
    return response.text || "متاسفانه پاسخی دریافت نشد.";
  } catch (error) {
    console.error("Chat Error:", error);
    return "خطایی در ارتباط با هوش مصنوعی رخ داد. لطفا دوباره تلاش کنید.";
  }
};

/**
 * Edits an image based on a text prompt.
 */
export const editImageWithText = async (baseImageBase64: string, prompt: string): Promise<string> => {
  try {
    // Remove header if present (e.g., data:image/jpeg;base64,)
    const base64Data = baseImageBase64.split(',')[1] || baseImageBase64;

    const response = await ai.models.generateContent({
      model: IMAGE_MODEL,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: base64Data
            }
          },
          {
            text: TEXT_EDIT_PROMPT_PREFIX + prompt
          }
        ]
      },
      config: {
          // Note: 2.5 flash image does not support responseMimeType, relying on default behavior (usually returns image or text description)
      }
    });

    // Process response to find the image
    if (response.candidates && response.candidates[0].content.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData && part.inlineData.data) {
          return `data:image/jpeg;base64,${part.inlineData.data}`;
        }
      }
    }
    
    throw new Error("No image generated");
  } catch (error) {
    console.error("Image Edit Error:", error);
    throw error;
  }
};

/**
 * Replaces a specific material/product in the room using a reference image.
 */
export const replaceMaterial = async (
  roomImageBase64: string, 
  textureImageBase64: string, 
  type: string
): Promise<string> => {
  try {
    const roomData = roomImageBase64.split(',')[1] || roomImageBase64;
    const textureData = textureImageBase64.split(',')[1] || textureImageBase64;

    const response = await ai.models.generateContent({
      model: IMAGE_MODEL,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: roomData
            }
          },
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: textureData
            }
          },
          {
            text: MATERIAL_REPLACEMENT_PROMPT(type)
          }
        ]
      }
    });

    // Process response to find the image
    if (response.candidates && response.candidates[0].content.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData && part.inlineData.data) {
          return `data:image/jpeg;base64,${part.inlineData.data}`;
        }
      }
    }
    
    throw new Error("No image generated from material replacement");
  } catch (error) {
    console.error("Material Replacement Error:", error);
    throw error;
  }
};

/**
 * Edits the room using a user-uploaded reference image based on chat instructions.
 */
export const editImageWithReference = async (
  roomImageBase64: string,
  referenceImageBase64: string,
  instruction: string
): Promise<string> => {
  try {
    const roomData = roomImageBase64.split(',')[1] || roomImageBase64;
    const refData = referenceImageBase64.split(',')[1] || referenceImageBase64;

    const response = await ai.models.generateContent({
      model: IMAGE_MODEL,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: roomData
            }
          },
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: refData
            }
          },
          {
            text: REFERENCE_EDIT_PROMPT(instruction)
          }
        ]
      }
    });

    if (response.candidates && response.candidates[0].content.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData && part.inlineData.data) {
          return `data:image/jpeg;base64,${part.inlineData.data}`;
        }
      }
    }
    
    throw new Error("No image generated from reference edit");
  } catch (error) {
    console.error("Reference Edit Error:", error);
    throw error;
  }
};