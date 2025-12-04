export enum TranslationMode {
  TEXT = 'TEXT',
  IMAGE = 'IMAGE',
  DOCUMENT = 'DOCUMENT'
}

export interface Language {
  code: string;
  name: string;
  flag: string;
}

export interface TranslationState {
  input: string; // Text content or extracted text
  output: string;
  isTranslating: boolean;
  error: string | null;
  selectedFile: File | null;
  imagePreview: string | null;
}

// Interface for the global mammoth object loaded via CDN
export interface Mammoth {
  extractRawText: (input: { arrayBuffer: ArrayBuffer }) => Promise<{ value: string; messages: any[] }>;
}

declare global {
  interface Window {
    mammoth: Mammoth;
  }
}