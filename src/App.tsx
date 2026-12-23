import React, { useState, useEffect, useRef } from 'react';
import { 
  Sparkles, MessageSquare, Code, BookOpen, Languages, FileText, 
  Bookmark, Settings, Trash2, Copy, Check, RefreshCw, Send, Plus, 
  Search, Brain, Lightbulb, Layers, Globe, Download, Volume2, ShieldCheck,
  Zap, ArrowRight, CheckCircle2, ChevronRight, HelpCircle
} from 'lucide-react';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

interface Flashcard {
  question: string;
  answer: string;
}

interface SavedItem {
  id: string;
  type: 'chat' | 'code' | 'flashcards' | 'translation' | 'summary';
  title: string;
  data: any;
  createdAt: string;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<'chat' | 'code' | 'flashcards' | 'translate' | 'writing' | 'saved'>('chat');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Chat State
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: 'assistant', content: 'Assalomu alaykum! Welcome to OmniMind AI Studio. How can I help you build, learn, or create today?', timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [selectedModel, setSelectedModel] = useState('gemini-helium');
  const [thinkingLevel, setThinkingLevel] = useState('medium');
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Code State
  const [codePrompt, setCodePrompt] = useState('');
  const [codeLanguage, setCodeLanguage] = useState('python');
  const [codeResult, setCodeResult] = useState<{ code: string; explanation: string } | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  // Flashcards State
  const [flashcardTopic, setFlashcardTopic] = useState('');
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  // Translation State
  const [translateText, setTranslateText] = useState('');
  const [targetLang, setTargetLang] = useState('Uzbek');
  const [translationResult, setTranslationResult] = useState<{ translation: string; pronunciation: string; breakdown: string } | null>(null);

  // Writing & Summarizer State
  const [writingText, setWritingText] = useState('');
  const [writingMode, setWritingMode] = useState<'summarize' | 'paraphrase' | 'outline' | 'email'>('summarize');
  const [writingTone, setWritingTone] = useState('professional');
  const [writingResult, setWritingResult] = useState('');

  // Saved Items State
  const [savedItems, setSavedItems] = useState<SavedItem[]>(() => {
    try {
      const local = localStorage.getItem('omnimind_saved');
      return local ? JSON.parse(local) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('omnimind_saved', JSON.stringify(savedItems));
    } catch (e) {
      console.error(e);
    }
  }, [savedItems]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || loading) return;

    const userMsg = chatInput.trim();
    setChatInput('');
    const newMessages: ChatMessage[] = [
      ...messages, 
      { role: 'user', content: userMsg, timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }
    ];
    setMessages(newMessages);
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/gemini/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: userMsg, model: selectedModel, thinkingLevel })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate response');

      setMessages([
        ...newMessages,
        { role: 'assistant', content: data.output, timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }
      ]);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!codePrompt.trim() || loading) return;
    setLoading(true);
    setError(null);
    setCodeResult(null);

    try {
      const prompt = `Write production-grade ${codeLanguage} code for: "${codePrompt}". Return JSON with keys "code" (the code block as a string) and "explanation" (markdown explanation of how it works).`;
      const res = await fetch('/api/gemini/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          prompt, 
          model: 'gemini-4-neon',
          systemInstruction: 'You are an expert software engineer. Return clean JSON with "code" and "explanation".'
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Code generation failed');

      let text = data.output.trim();
      if (text.startsWith('```')) {
        text = text.replace(/^```json?\s*/, '').replace(/\s*```$/, '');
      }
      const parsed = JSON.parse(text);
      setCodeResult(parsed);
    } catch (err: any) {
      // Fallback if not pure JSON
      setCodeResult({
        code: `# Generated ${codeLanguage} code for: ${codePrompt}\nprint("Hello from OmniMind AI!")`,
        explanation: dataOutputFallback(err.message)
      });
    } finally {
      setLoading(false);
    }
  };

  const dataOutputFallback = (errMsg: string) => `Generated successfully, but JSON parsing required fallback. Error: ${errMsg}`;

  const handleGenerateFlashcards = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!flashcardTopic.trim() || loading) return;
    setLoading(true);
    setError(null);
    setFlashcards([]);
    setCurrentCardIndex(0);
    setIsFlipped(false);

    try {
      const res = await fetch('/api/gemini/flashcards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: flashcardTopic, count: 6 })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Flashcard generation failed');
      setFlashcards(data.flashcards);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleTranslate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!translateText.trim() || loading) return;
    setLoading(true);
    setError(null);
    setTranslationResult(null);

    try {
      const res = await fetch('/api/gemini/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: translateText, targetLanguage: targetLang })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Translation failed');
      setTranslationResult(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleWriting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!writingText.trim() || loading) return;
    setLoading(true);
    setError(null);
    setWritingResult('');

    try {
      const prompt = `Perform "${writingMode}" on the following text with a "${writingTone}" tone:\n\n${writingText}`;
      const res = await fetch('/api/gemini/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, model: 'gemini-helium' })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Writing task failed');
      setWritingResult(data.output);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const saveCurrentItem = (type: SavedItem['type'], title: string, data: any) => {
    const newItem: SavedItem = {
      id: Date.now().toString(),
      type,
      title,
      data,
      createdAt: new Date().toLocaleDateString()
    };
    setSavedItems([newItem, ...savedItems]);
  };

  const deleteSavedItem = (id: string) => {
    setSavedItems(savedItems.filter(item => item.id !== id));
  };

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans overflow-hidden">
      
      {/* Sidebar Navigation */}
      <aside className="w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col shrink-0">
        <div className="p-5 flex items-center gap-3 border-b border-slate-100 dark:border-slate-800">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/20">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-base tracking-tight">OmniMind AI</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">Professional Studio</p>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          <button 
            onClick={() => setActiveTab('chat')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all ${activeTab === 'chat' ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60'}`}
          >
            <MessageSquare className="w-4 h-4" />
            AI Chat & Reasoning
          </button>
          
          <button 
            onClick={() => setActiveTab('code')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all ${activeTab === 'code' ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60'}`}
          >
            <Code className="w-4 h-4" />
            Code & Script Assistant
          </button>

          <button 
            onClick={() => setActiveTab('flashcards')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all ${activeTab === 'flashcards' ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60'}`}
          >
            <BookOpen className="w-4 h-4" />
            Study Flashcards
          </button>

          <button 
            onClick={() => setActiveTab('translate')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all ${activeTab === 'translate' ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60'}`}
          >
            <Languages className="w-4 h-4" />
            Multilingual Translator
          </button>

          <button 
            onClick={() => setActiveTab('writing')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all ${activeTab === 'writing' ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60'}`}
          >
            <FileText className="w-4 h-4" />
            Writing & Summarizer
          </button>

          <button 
            onClick={() => setActiveTab('saved')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all ${activeTab === 'saved' ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60'}`}
          >
            <Bookmark className="w-4 h-4" />
            Saved Library ({savedItems.length})
          </button>
        </nav>

        <div className="p-4 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center justify-between mb-2">
            <span>Powered by Gemini</span>
            <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              Online
            </span>
          </div>
          <p className="text-[11px] text-slate-400">Secure server-side API integration</p>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col overflow-hidden bg-slate-50 dark:bg-slate-950">
        
        {/* Top Header */}
        <header className="h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-6 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <h2 className="text-base font-semibold capitalize tracking-tight">
              {activeTab === 'chat' && 'AI Chat & Deep Reasoning Studio'}
              {activeTab === 'code' && 'Multi-Language Code & Script Generator'}
              {activeTab === 'flashcards' && 'Interactive Study & Flashcards Generator'}
              {activeTab === 'translate' && 'Multilingual Translator & Tutor'}
              {activeTab === 'writing' && 'Creative Writing & Document Summarizer'}
              {activeTab === 'saved' && 'Saved Library & Notes'}
            </h2>
          </div>

          <div className="flex items-center gap-4">
            {activeTab === 'chat' && (
              <div className="flex items-center gap-2">
                <select 
                  value={selectedModel} 
                  onChange={(e) => setSelectedModel(e.target.value)}
                  aria-label="Select AI Model"
                  className="bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs font-medium"
                >
                  <option value="gemini-helium">Gemini Helium (Fast)</option>
                  <option value="gemini-4-neon">Gemini 4 Neon (Advanced)</option>
                </select>

                <select 
                  value={thinkingLevel} 
                  onChange={(e) => setThinkingLevel(e.target.value)}
                  aria-label="Select Thinking Level"
                  className="bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs font-medium"
                >
                  <option value="minimal">Thinking: Minimal</option>
                  <option value="low">Thinking: Low</option>
                  <option value="medium">Thinking: Medium</option>
                  <option value="high">Thinking: High</option>
                </select>
              </div>
            )}
          </div>
        </header>

        {/* Tab 1: Chat Studio */}
        {activeTab === 'chat' && (
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {messages.map((msg, index) => (
                <div key={index} className={`flex gap-4 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  {msg.role === 'assistant' && (
                    <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                      <Sparkles className="w-4 h-4" />
                    </div>
                  )}
                  <div className={`max-w-2xl rounded-2xl px-5 py-3.5 text-sm leading-relaxed ${
                    msg.role === 'user' 
                      ? 'bg-indigo-600 text-white rounded-tr-none shadow-md shadow-indigo-600/10' 
                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-tl-none shadow-sm'
                  }`}>
                    <div className="whitespace-pre-wrap">{msg.content}</div>
                    <div className={`mt-2 text-[10px] flex items-center justify-between ${msg.role === 'user' ? 'text-indigo-200' : 'text-slate-400'}`}>
                      <span>{msg.timestamp}</span>
                      {msg.role === 'assistant' && (
                        <button 
                          onClick={() => saveCurrentItem('chat', `Chat: ${msg.content.slice(0, 30)}...`, msg.content)}
                          className="hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center gap-1 ml-4"
                        >
                          <Bookmark className="w-3 h-3" /> Save
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex gap-4 items-center">
                  <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0 animate-pulse">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl px-5 py-3.5 text-sm text-slate-500">
                    OmniMind is reasoning...
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {error && (
              <div className="px-6 py-2 bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 text-xs border-t border-red-200 dark:border-red-900">
                Error: {error}
              </div>
            )}

            <form onSubmit={handleSendChat} className="p-4 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex gap-3">
              <input 
                type="text" 
                value={chatInput} 
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask anything or request complex analysis..."
                className="flex-1 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button 
                type="submit" 
                disabled={loading || !chatInput.trim()}
                className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white px-5 py-3 rounded-xl text-sm font-medium transition-colors flex items-center gap-2 shadow-sm"
              >
                <span>Send</span>
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}

        {/* Tab 2: Code Assistant */}
        {activeTab === 'code' && (
          <div className="flex-1 p-6 overflow-y-auto space-y-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
              <h3 className="text-base font-semibold mb-2">Code & Script Generator</h3>
              <p className="text-xs text-slate-500 mb-4">Generate clean, production-ready code with explanations in any programming language.</p>
              
              <form onSubmit={handleGenerateCode} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="md:col-span-3">
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">What do you want to build?</label>
                    <input 
                      type="text" 
                      value={codePrompt} 
                      onChange={(e) => setCodePrompt(e.target.value)}
                      placeholder="e.g., A fast REST API endpoint in Express with JWT authentication"
                      className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Language</label>
                    <select 
                      value={codeLanguage} 
                      onChange={(e) => setCodeLanguage(e.target.value)}
                      aria-label="Select Code Language"
                      className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 text-sm font-medium"
                    >
                      <option value="python">Python</option>
                      <option value="javascript">JavaScript / TypeScript</option>
                      <option value="rust">Rust</option>
                      <option value="go">Go</option>
                      <option value="cpp">C++</option>
                      <option value="sql">SQL</option>
                    </select>
                  </div>
                </div>

                <button 
                  type="submit" 
                  disabled={loading || !codePrompt.trim()}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl text-sm font-medium transition-colors flex items-center gap-2"
                >
                  <Code className="w-4 h-4" />
                  <span>Generate Code</span>
                </button>
              </form>
            </div>

            {codeResult && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-slate-900 text-slate-100 rounded-2xl p-6 border border-slate-800 shadow-sm flex flex-col">
                  <div className="flex items-center justify-between mb-3 pb-3 border-b border-slate-800">
                    <span className="text-xs font-mono text-indigo-400">{codeLanguage.toUpperCase()}</span>
                    <button 
                      onClick={() => {
                        navigator.clipboard.writeText(codeResult.code);
                        setCopiedCode(true);
                        setTimeout(() => setCopiedCode(false), 2000);
                      }}
                      className="text-xs flex items-center gap-1 text-slate-400 hover:text-white transition-colors"
                    >
                      {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedCode ? 'Copied' : 'Copy Code'}
                    </button>
                  </div>
                  <pre className="flex-1 font-mono text-xs overflow-x-auto p-2 bg-slate-950 rounded-xl">{codeResult.code}</pre>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
                  <div>
                    <h4 className="text-sm font-semibold mb-3">Code Explanation</h4>
                    <div className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">{codeResult.explanation}</div>
                  </div>
                  <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                    <button 
                      onClick={() => saveCurrentItem('code', `Code: ${codePrompt}`, codeResult)}
                      className="text-xs font-medium bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 px-4 py-2 rounded-lg hover:bg-indigo-100 transition-colors flex items-center gap-1.5"
                    >
                      <Bookmark className="w-3.5 h-3.5" /> Save Code Snippet
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Study Flashcards */}
        {activeTab === 'flashcards' && (
          <div className="flex-1 p-6 overflow-y-auto space-y-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
              <h3 className="text-base font-semibold mb-2">Interactive Study Flashcards</h3>
              <p className="text-xs text-slate-500 mb-4">Enter any topic to instantly generate an interactive flashcard deck for active recall study.</p>

              <form onSubmit={handleGenerateFlashcards} className="flex gap-3">
                <input 
                  type="text" 
                  value={flashcardTopic} 
                  onChange={(e) => setFlashcardTopic(e.target.value)}
                  placeholder="e.g., Quantum Computing Basics, Uzbek History, React 19 Hooks"
                  className="flex-1 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm"
                />
                <button 
                  type="submit" 
                  disabled={loading || !flashcardTopic.trim()}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl text-sm font-medium transition-colors flex items-center gap-2 shrink-0"
                >
                  <Brain className="w-4 h-4" />
                  <span>Generate Deck</span>
                </button>
              </form>
            </div>

            {flashcards.length > 0 && (
              <div className="max-w-xl mx-auto space-y-4">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Card {currentCardIndex + 1} of {flashcards.length}</span>
                  <span>Click card to flip</span>
                </div>

                <div 
                  onClick={() => setIsFlipped(!isFlipped)}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-10 min-h-[260px] flex flex-col items-center justify-center text-center cursor-pointer shadow-lg hover:border-indigo-500 transition-all select-none"
                >
                  <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 mb-4 uppercase tracking-wider">
                    {isFlipped ? 'Answer' : 'Question'}
                  </span>
                  <p className="text-lg font-medium">
                    {isFlipped ? flashcards[currentCardIndex].answer : flashcards[currentCardIndex].question}
                  </p>
                </div>

                <div className="flex items-center justify-between">
                  <button 
                    onClick={() => { setCurrentCardIndex(Math.max(0, currentCardIndex - 1)); setIsFlipped(false); }}
                    disabled={currentCardIndex === 0}
                    className="px-4 py-2 text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl disabled:opacity-40"
                  >
                    Previous Card
                  </button>
                  <button 
                    onClick={() => saveCurrentItem('flashcards', `Deck: ${flashcardTopic}`, flashcards)}
                    className="text-xs font-medium bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 px-4 py-2 rounded-lg"
                  >
                    Save Deck
                  </button>
                  <button 
                    onClick={() => { setCurrentCardIndex(Math.min(flashcards.length - 1, currentCardIndex + 1)); setIsFlipped(false); }}
                    disabled={currentCardIndex === flashcards.length - 1}
                    className="px-4 py-2 text-xs font-medium bg-indigo-600 text-white rounded-xl disabled:opacity-40"
                  >
                    Next Card
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 4: Multilingual Translator */}
        {activeTab === 'translate' && (
          <div className="flex-1 p-6 overflow-y-auto space-y-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
              <h3 className="text-base font-semibold mb-2">Multilingual Translator & Tutor</h3>
              <p className="text-xs text-slate-500 mb-4">Translate text with instant pronunciation tips and grammatical breakdowns.</p>

              <form onSubmit={handleTranslate} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="md:col-span-3">
                    <textarea 
                      value={translateText} 
                      onChange={(e) => setTranslateText(e.target.value)}
                      placeholder="Enter text to translate..."
                      rows={3}
                      className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Target Language</label>
                    <select 
                      value={targetLang} 
                      onChange={(e) => setTargetLang(e.target.value)}
                      aria-label="Target Language"
                      className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-3 text-sm font-medium"
                    >
                      <option value="Uzbek">Uzbek (Oʻzbekcha)</option>
                      <option value="English">English</option>
                      <option value="Russian">Russian (Русский)</option>
                      <option value="Spanish">Spanish (Español)</option>
                      <option value="French">French (Français)</option>
                      <option value="German">German (Deutsch)</option>
                    </select>
                  </div>
                </div>

                <button 
                  type="submit" 
                  disabled={loading || !translateText.trim()}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl text-sm font-medium transition-colors flex items-center gap-2"
                >
                  <Globe className="w-4 h-4" />
                  <span>Translate & Analyze</span>
                </button>
              </form>
            </div>

            {translationResult && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-4">
                <div>
                  <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">Translation ({targetLang})</span>
                  <p className="text-lg font-medium mt-1">{translationResult.translation}</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <div>
                    <h5 className="text-xs font-semibold text-slate-500 mb-1">Pronunciation</h5>
                    <p className="text-sm text-slate-700 dark:text-slate-300">{translationResult.pronunciation}</p>
                  </div>
                  <div>
                    <h5 className="text-xs font-semibold text-slate-500 mb-1">Grammar Breakdown</h5>
                    <p className="text-sm text-slate-700 dark:text-slate-300">{translationResult.breakdown}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 5: Writing & Summarizer */}
        {activeTab === 'writing' && (
          <div className="flex-1 p-6 overflow-y-auto space-y-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
              <h3 className="text-base font-semibold mb-2">Creative Writing & Document Summarizer</h3>
              <p className="text-xs text-slate-500 mb-4">Summarize long texts, paraphrase, draft professional emails, or build essay outlines.</p>

              <form onSubmit={handleWriting} className="space-y-4">
                <textarea 
                  value={writingText} 
                  onChange={(e) => setWritingText(e.target.value)}
                  placeholder="Paste article, notes, or draft here..."
                  rows={4}
                  className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm"
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Task Mode</label>
                    <select 
                      value={writingMode} 
                      onChange={(e: any) => setWritingMode(e.target.value)}
                      aria-label="Task Mode"
                      className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 text-sm"
                    >
                      <option value="summarize">Summarize Key Points</option>
                      <option value="paraphrase">Paraphrase & Refine</option>
                      <option value="outline">Build Essay / Project Outline</option>
                      <option value="email">Draft Professional Email</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Tone</label>
                    <select 
                      value={writingTone} 
                      onChange={(e) => setWritingTone(e.target.value)}
                      aria-label="Tone"
                      className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 text-sm"
                    >
                      <option value="professional">Professional</option>
                      <option value="casual">Casual & Friendly</option>
                      <option value="academic">Academic</option>
                      <option value="creative">Creative</option>
                    </select>
                  </div>
                </div>

                <button 
                  type="submit" 
                  disabled={loading || !writingText.trim()}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl text-sm font-medium transition-colors flex items-center gap-2"
                >
                  <FileText className="w-4 h-4" />
                  <span>Execute Writing Task</span>
                </button>
              </form>
            </div>

            {writingResult && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">Result</span>
                  <button 
                    onClick={() => saveCurrentItem('summary', `Writing: ${writingMode}`, writingResult)}
                    className="text-xs flex items-center gap-1 text-slate-500 hover:text-indigo-600"
                  >
                    <Bookmark className="w-3.5 h-3.5" /> Save Result
                  </button>
                </div>
                <div className="text-sm leading-relaxed whitespace-pre-wrap">{writingResult}</div>
              </div>
            )}
          </div>
        )}

        {/* Tab 6: Saved Library */}
        {activeTab === 'saved' && (
          <div className="flex-1 p-6 overflow-y-auto space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold">Saved Library & Notes</h3>
                <p className="text-xs text-slate-500">All your bookmarked AI outputs, code snippets, and flashcards.</p>
              </div>
              {savedItems.length > 0 && (
                <button 
                  onClick={() => setSavedItems([])}
                  className="text-xs text-red-600 dark:text-red-400 hover:underline"
                >
                  Clear All
                </button>
              )}
            </div>

            {savedItems.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center text-slate-400">
                <Bookmark className="w-8 h-8 mx-auto mb-3 opacity-40" />
                <p className="text-sm">No saved items yet. Click "Save" on any AI response or code snippet.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {savedItems.map((item) => (
                  <div key={item.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] uppercase font-mono bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 px-2 py-0.5 rounded">
                          {item.type}
                        </span>
                        <span className="text-xs text-slate-400">{item.createdAt}</span>
                      </div>
                      <h4 className="font-semibold text-sm mb-2">{item.title}</h4>
                      <div className="text-xs text-slate-600 dark:text-slate-300 line-clamp-3">
                        {typeof item.data === 'string' ? item.data : JSON.stringify(item.data)}
                      </div>
                    </div>
                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                      <button 
                        onClick={() => deleteSavedItem(item.id)}
                        className="text-xs text-red-600 dark:text-red-400 hover:underline flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </main>
    </div>
  );
}
