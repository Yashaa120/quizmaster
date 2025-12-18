
import React, { useState, useEffect } from 'react';
import { SetupPhase } from './components/SetupPhase';
import TestPhase from './components/TestPhase';
import ResultsPhase from './components/ResultsPhase';
import Chatbot from './components/Chatbot';
import ProfileDashboard from './components/ProfileDashboard';
import LoginPhase from './components/LoginPhase';
import MultiplayerLobby from './components/MultiplayerLobby';
import ProgressDashboard from './components/ProgressDashboard';
import { QuizConfig, UserAnswer, Question, AppPhase, UserProfile } from './types';
import { generateQuizQuestions, generateDynamicResultVerdict } from './services/geminiService';
import { getUserProfile, markQuestionsAsSeen, saveQuizResult, clearUserProfile } from './services/userService';

export default function App() {
  const [phase, setPhase] = useState<AppPhase>('login');
  const [config, setConfig] = useState<QuizConfig | null>(null);
  const [activeQuestions, setActiveQuestions] = useState<Question[]>([]);
  const [userAnswers, setUserAnswers] = useState<UserAnswer[]>([]);
  
  const [sessionSeenQuestions, setSessionSeenQuestions] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState("");
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [showProfile, setShowProfile] = useState(false);

  // Pre-fetched result state
  const [preFetchedVerdict, setPreFetchedVerdict] = useState<{ text: string, sources: { title: string, uri: string }[] } | null>(null);

  useEffect(() => {
    const initUser = async () => {
        setIsLoading(true);
        setLoadingMessage("Connecting to cloud...");
        const existing = await getUserProfile();
        if (existing && existing.name) {
            setUserProfile(existing);
            setPhase('home');
        } else {
            setPhase('login');
        }
        setIsLoading(false);
    };
    initUser();
  }, []);

  const handleLoginComplete = (profile: UserProfile) => {
      setUserProfile(profile);
      setPhase('home');
  };

  const startQuiz = async (newConfig: QuizConfig) => {
    setConfig(newConfig);
    setIsLoading(true);
    setPreFetchedVerdict(null); // Clear old verdict
    
    setLoadingMessage("Summoning the Quiz Spirit... 👻");

    try {
        const { questions } = await generateQuizQuestions(newConfig, sessionSeenQuestions);
        const quizQuestions = questions.slice(0, newConfig.length);
        const newTexts = quizQuestions.map(q => q.text);
        setSessionSeenQuestions(prev => [...prev, ...newTexts]);
        setActiveQuestions(quizQuestions);
        setPhase('quiz');
        setUserAnswers([]);
    } catch (error: any) {
        alert(`Oops! Error: ${error.message}`);
    } finally {
        setIsLoading(false);
    }
  };

  /**
   * Handle partial progress to pre-fetch the verdict EARLY.
   * Triggered when the user answers any question.
   */
  const handleQuizProgress = (answers: UserAnswer[]) => {
      setUserAnswers(answers);
      
      // TRIGGER PRE-FETCH EARLY (When answering the penultimate question)
      // This ensures the AI call is already in flight while the user answers the final question.
      if (answers.length >= activeQuestions.length - 1 && !preFetchedVerdict) {
          const scoreSoFar = answers.filter(a => a.isCorrect).length;
          // Approximate pct since we don't know the last answer yet
          const approxPct = Math.round((scoreSoFar / activeQuestions.length) * 100);
          generateDynamicResultVerdict(approxPct, config?.subject || "Knowledge").then(setPreFetchedVerdict);
      }
  };

  const handleQuizFinish = async (answers: UserAnswer[]) => {
    setUserAnswers(answers);
    const score = answers.filter(a => a.isCorrect).length;
    const pct = Math.round((score / activeQuestions.length) * 100);

    // If pre-fetch didn't happen yet (very short quiz), trigger it now
    if (!preFetchedVerdict) {
        generateDynamicResultVerdict(pct, config?.subject || "Knowledge").then(setPreFetchedVerdict);
    }

    const questionIds = answers.map(a => a.questionId);
    markQuestionsAsSeen(questionIds);

    if (config) {
        const updated = await saveQuizResult({
            id: `qz-${Date.now()}`,
            timestamp: Date.now(),
            subject: config.subject,
            difficulty: config.difficulty,
            score: score,
            totalQuestions: config.length
        });
        if (updated) setUserProfile(updated);
    }
    setPhase('results');
  };

  const reset = () => {
    setPhase('home');
    setConfig(null);
    setUserAnswers([]);
    setPreFetchedVerdict(null);
  };
  
  const retry = () => {
    if (config) startQuiz(config);
  };

  if (phase === 'login' && !isLoading) {
      return <LoginPhase onLogin={handleLoginComplete} />;
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] relative font-sans overflow-x-hidden flex flex-col">
        {showProfile && userProfile && (
            <ProfileDashboard profile={userProfile} onClose={() => setShowProfile(false)} />
        )}

        {isLoading && (
            <div className="fixed inset-0 z-[100] bg-white/90 backdrop-blur-md flex flex-col items-center justify-center p-8 animate-pop">
                <div className="text-6xl mb-6 animate-bounce">🤖</div>
                <h2 className="text-3xl font-black mb-4 text-center">Loading...</h2>
                <p className="text-indigo-600 font-bold text-lg text-center">{loadingMessage}</p>
            </div>
        )}

        <header className="p-4 flex justify-between items-center max-w-4xl mx-auto w-full flex-shrink-0">
            <h1 className="text-xl font-black tracking-tighter italic select-none cursor-pointer" onClick={reset}>
                QUIZ MASTER
            </h1>
            {userProfile && (
                <button onClick={() => setShowProfile(true)} className="bg-white px-3 py-1.5 rounded-full border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] flex items-center gap-2">
                    <span className="text-sm">👤</span>
                    <span className="text-xs font-bold hidden sm:inline">{userProfile.name}</span>
                </button>
            )}
        </header>

        <main className="flex-1 flex flex-col items-center w-full max-w-4xl mx-auto px-4 pb-10">
            {phase === 'home' && userProfile && !isLoading && (
                <div className="w-full animate-pop">
                    <div className="mt-6 mb-10">
                        <h2 className="text-3xl font-light text-gray-600">Welcome,</h2>
                        <h1 className="text-4xl sm:text-5xl font-black tracking-tight mt-1">
                            {userProfile.name} 👋
                        </h1>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <button onClick={() => setPhase('setup')} className="bg-black text-white p-6 rounded-3xl hover:-translate-y-1 transition-all text-left">
                            <h3 className="text-2xl font-black mb-2">Single Player</h3>
                            <p className="text-gray-400 text-sm">Challenge yourself with AI questions.</p>
                        </button>
                        <button onClick={() => setPhase('dashboard')} className="bg-white border-4 border-black text-black p-6 rounded-3xl hover:-translate-y-1 transition-all text-left shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]">
                             <h3 className="text-2xl font-black mb-2">Aura Stats</h3>
                             <p className="text-gray-500 text-sm">Analyze your academic weapon status.</p>
                        </button>
                        <button onClick={() => setPhase('multiplayer')} className="bg-indigo-600 text-white p-6 rounded-3xl hover:-translate-y-1 transition-all text-left">
                             <h3 className="text-2xl font-black mb-2">Multiplayer</h3>
                             <p className="text-indigo-200 text-sm">Battle friends in real-time.</p>
                        </button>
                    </div>
                </div>
            )}

            {phase === 'setup' && <SetupPhase onStart={startQuiz} onBack={reset} />}
            {phase === 'quiz' && (
                <TestPhase 
                    questions={activeQuestions} 
                    onFinish={handleQuizFinish} 
                    onProgress={handleQuizProgress} 
                    onBack={() => setPhase('setup')} 
                />
            )}
            {phase === 'results' && userProfile && (
                <ResultsPhase 
                    answers={userAnswers} 
                    questions={activeQuestions} 
                    userProfile={userProfile} 
                    onRetry={retry} 
                    onHome={reset}
                    preFetchedVerdict={preFetchedVerdict} 
                />
            )}
            {phase === 'multiplayer' && userProfile && <MultiplayerLobby user={userProfile} onBack={reset} />}
            {phase === 'dashboard' && userProfile && <ProgressDashboard profile={userProfile} onBack={reset} />}
        </main>
        <Chatbot />
    </div>
  );
}
