// Gemini Models
export const CHAT_MODEL = 'gemini-3-pro-preview';
export const IMAGE_MODEL = 'gemini-2.5-flash-image';

// Prompts
export const SYSTEM_INSTRUCTION = `شما یک دستیار هوشمند طراحی داخلی برای اپلیکیشن "لاوین" هستید. 
وظیفه شما راهنمایی کاربر در مورد دکوراسیون، ترکیب رنگ‌ها و معماری داخلی است. 
اگر کاربر قصد تغییر مبلمان یا آیتم خاصی (مثل مبل، لوستر، پرده) را دارد، از او بخواهید که عکس آیتم مورد نظر خود را در چت آپلود کند.
پاسخ‌های کوتاه، مفید و با لحنی محترمانه و حرفه‌ای بدهید.`;

export const TEXT_EDIT_PROMPT_PREFIX = "Edit this image based on the following instruction. CRITICAL: Maintain the exact original camera angle, perspective, zoom level, and image dimensions. Do not crop the image. Instruction: ";

export const REFERENCE_EDIT_PROMPT = (instruction: string) => `
You are an expert interior design AI.
Image 1 is the Base Room.
Image 2 is a Reference Object/Material.
Task: Edit the Base Room (Image 1) based on this instruction: "${instruction}".
Use Image 2 as the visual source for the object or material mentioned in the instruction.

CRITICAL CONSTRAINTS:
1. STRICTLY maintain the exact original camera angle, perspective, and zoom level of Image 1. DO NOT CROP or resize.
2. Seamlessly integrate the object from Image 2 into Image 1, matching lighting, shadows, and perspective.
3. Do not change anything else in the room unless specified.
`;

export const MATERIAL_REPLACEMENT_PROMPT = (type: string) => `
You are an expert interior design AI.
Image 1 is the base room photo.
Image 2 is a texture/product sample.
Task: Realistically replace the ${type} in the base room (Image 1) with the texture/product shown in Image 2.

CRITICAL CONSTRAINTS:
1. STRICTLY maintain the original camera angle, perspective, and zoom level. DO NOT CROP, ZOOM IN, OR RESIZE the output. The framing must match Image 1 exactly.
2. Only change the ${type}. Keep all other furniture, walls, lighting, windows, and shadows exactly consistent with the original scene.
3. Apply the material with correct physics and perspective (e.g., floor receding into distance, curtains draping naturally with folds).
4. Ensure high-quality, photorealistic lighting and shadows on the new material.
`;