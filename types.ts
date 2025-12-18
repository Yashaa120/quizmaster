
export enum Difficulty {
  EASY = 'Easy',
  MEDIUM = 'Medium',
  HARD = 'Hard'
}

export enum Subject {
  MATH = 'Math',
  SCIENCE = 'Science',
  SST = 'SST',
  ENGLISH = 'English',
  HINDI = 'Hindi',
  PHYSICS = 'Physics',
  CHEMISTRY = 'Chemistry',
  BIOLOGY = 'Biology'
}

export enum ClassLevel {
  CLASS_9 = 'Class 9',
  CLASS_10 = 'Class 10',
  CLASS_11 = 'Class 11',
  CLASS_12 = 'Class 12'
}

export enum QuestionType {
  MCQ = 'MCQ',
  TF = 'TF'
}

export enum QuestionCategory {
  NCERT = 'NCERT',
  IMPORTANT = 'Very Important',
  COMPETENCY = 'Competency',
  PYQ = 'PYQ'
}

export enum Board {
  CBSE = 'CBSE',
  RBSE = 'RBSE',
  BOTH = 'Both'
}

export interface Question {
  id: string;
  type: QuestionType;
  text: string;
  options: string[]; 
  correctAnswer: number; 
  classLevel: ClassLevel;
  subject: Subject;
  difficulty: Difficulty;
  explanation: string;
  chapter?: string;
  questionCategory?: QuestionCategory;
  board?: Board;
}

export interface QuizConfig {
  classLevel: ClassLevel;
  subject: Subject;
  difficulty: Difficulty;
  length: number;
}

export interface UserAnswer {
  questionId: string;
  answer: number; 
  isCorrect: boolean;
  timeTaken: number;
}

export interface RoastResult {
  title: string;
  message: string;
  emoji: string;
  colorClass: string;
}

export type AppPhase = 'login' | 'home' | 'setup' | 'quiz' | 'results' | 'leaderboard' | 'multiplayer' | 'dashboard';

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}

export interface QuizResult {
  id: string;
  timestamp: number;
  subject: Subject;
  difficulty: Difficulty;
  score: number;
  totalQuestions: number;
}

export interface UserProfile {
  name: string;
  userId: string;
  seenQuestions: string[];
  history: QuizResult[];
  avatar?: string; 
}

export interface LeaderboardEntry {
  rank: number;
  name: string;
  points: number;
  avatar: string;
  quizzesTaken: number;
  accuracy: number;
}

export interface MultiplayerRoom {
    id: string;
    code: string;
    host_id: string;
    guest_id: string | null;
    status: 'waiting' | 'playing' | 'finished';
    config: QuizConfig;
}

export interface RoomResult {
    user_id: string;
    score: number;
    finished_at: string;
}
