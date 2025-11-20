export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  image?: string; // Base64 of uploaded image
  timestamp: Date;
}

export enum AppMode {
  VIEW = 'VIEW',
  MATERIAL_SWAP = 'MATERIAL_SWAP',
  TEXT_EDIT = 'TEXT_EDIT',
  CHAT = 'CHAT'
}

export enum ReplacementType {
  WALLPAPER = 'کاغذ دیواری',
  FLOORING = 'کف پوش',
  SINK = 'روشویی',
  CURTAIN = 'پرده'
}

export interface ImageState {
  original: string | null; // Base64
  current: string | null; // Base64
  history: string[]; // Undo stack
}