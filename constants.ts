import { Language } from './types';

export const LANGUAGES: Language[] = [
  { code: 'vi', name: 'Tiếng Việt', flag: '🇻🇳' },
  { code: 'en', name: 'English', flag: '🇺🇸' },
  { code: 'ja', name: 'Japanese (日本語)', flag: '🇯🇵' },
  { code: 'ko', name: 'Korean (한국어)', flag: '🇰🇷' },
  { code: 'zh', name: 'Chinese (中文)', flag: '🇨🇳' },
  { code: 'fr', name: 'French (Français)', flag: '🇫🇷' },
  { code: 'de', name: 'German (Deutsch)', flag: '🇩🇪' },
  { code: 'es', name: 'Spanish (Español)', flag: '🇪🇸' },
  { code: 'ru', name: 'Russian (Русский)', flag: '🇷🇺' },
  { code: 'th', name: 'Thai (ไทย)', flag: '🇹🇭' },
];

export const DEFAULT_SOURCE_LANG = 'auto'; // Detect language
export const DEFAULT_TARGET_LANG = 'vi';   // Translate to Vietnamese by default