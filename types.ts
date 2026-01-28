
export enum ViewState {
  LOGIN = 'LOGIN',
  LANDING = 'LANDING',
  LIST = 'LIST',
  CREATE = 'CREATE',
  VIEW = 'VIEW',
  STATS = 'STATS',
  CALENDAR = 'CALENDAR',
  SETTINGS = 'SETTINGS'
}

export interface JournalAnalysis {
  title: string;
  refinedContent: string;
  tags: string[];
  mood: string;
  sentimentScore: number; // 0 to 100
  actionItems: string[];
}

export interface AndroidVoice {
  startListening: () => void;
  stopListening: () => void;
}

declare global {
  interface Window {
    AndroidVoice?: AndroidVoice;
    onVoiceResult?: (text: string, isFinal: boolean) => void;
    onVoiceError?: (error: string) => void;
    webkitSpeechRecognition?: any;
    SpeechRecognition?: any;
  }
}

export interface JournalEntry {
  id: string;
  createdAt: number;
  rawContent: string; // The original spoken text
  analysis?: JournalAnalysis; // The AI enhanced data
  isFavorite?: boolean;
  isHidden?: boolean;
  reaction?: string;
  people?: string[];
  location?: string;
}

export type MoodType = 'Happy' | 'Sad' | 'Neutral' | 'Stressed' | 'Excited' | 'Productive' | 'Anxious';

export interface ChartDataPoint {
  date: string;
  score: number;
  mood: string;
}

export type Theme = 'light' | 'dark' | 'system';

export interface JournalTemplate {
  id: string;
  label: string;
  prompt: string;
  icon: string;
}

export interface MoodOption {
  label: string;
  emoji: string;
  color: string;        // Button styling
  calendarColor: string; // Calendar cell background
  textColor: string;    // Text color for badges
}
