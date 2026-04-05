export type Language = 'ta' | 'en';

export interface UserProfile {
  uid: string;
  displayName?: string;
  email?: string;
  language: Language;
  theme?: 'light' | 'dark';
  location?: string;
  createdAt: string;
}

export interface DetectionResult {
  id?: string;
  userId: string;
  imageUrl: string;
  diseaseName: string;
  explanation: string;
  treatment: string;
  timestamp: string;
}

export interface ChatMessage {
  id?: string;
  userId: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface MarketPrice {
  crop: string;
  price: string;
  trend: 'up' | 'down' | 'stable';
  source?: string;
}

export interface WeatherAdvice {
  condition: string;
  temp: number;
  advice: string;
  source?: string;
}
