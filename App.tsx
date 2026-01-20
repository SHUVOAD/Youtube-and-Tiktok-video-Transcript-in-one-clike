
import React, { useState } from 'react';
import { GoogleGenAI } from "@google/genai";

type Mode = 'youtube' | 'tiktok';

interface TranscriptResult {
  text: string;
  idOrUrl: string;
  mode: Mode;
}

const App: React.FC = () => {
  const [mode, setMode] = useState<Mode>('youtube');
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TranscriptResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const extractYoutubeId = (url: string): string | null => {
    const regExp = /^.*((youtu.be\/)|(v\/)|(\/u\/\w\/)|(embed\/)|(watch\?))\??v?=?([^#&?]*).*/;
    const match = url.match(regExp);
    return (match && match[7].length === 11) ? match[7] : null;
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);

    if (!url.trim()) {
      setError("Please enter a valid URL.");
      return;
    }

    let videoIdentifier = url;
    if (mode === 'youtube') {
      const id = extractYoutubeId(url);
      if (!id) {
        setError("Invalid YouTube URL. Please check the link.");
        return;
      }
      videoIdentifier = id;
    }

    setLoading(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
      
      const prompt = mode === 'youtube' 
        ? `Find the video with YouTube ID: ${videoIdentifier}. Provide a full, detailed transcript.
           CRITICAL: 
           1. Translate to clear, natural English if the original is in another language.
           2. Format as simple, cohesive paragraphs. No timestamps, no speaker names.
           3. Use your search capabilities if necessary to ensure accuracy.`
        : `Access/Search for the TikTok video at this URL: ${url}. Transcribe the full spoken content and captions.
           CRITICAL: 
           1. Output must be in simple English paragraphs only.
           2. Translate any non-English speech.
           3. Do not include music descriptions or metadata, just the transcript of what is said.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
          temperature: 0.5,
        }
      });

      const text = response.text;
      if (!text) throw new Error("Could not generate transcript.");

      setResult({
        text,
        idOrUrl: videoIdentifier,
        mode,
      });
    } catch (err: any) {
      console.error(err);
      setError("Failed to generate transcript. The video might be private, deleted, or protected.");
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = () => {
    if (result) {
      navigator.clipboard.writeText(result.text);
    }
  };

  return (
    <div className={`min-h-screen flex flex-col items-center p-4 md:p-8 transition-colors duration-500 ${mode === 'youtube' ? 'bg-slate-50' : 'bg-zinc-950'}`}>
      
      {/* Header */}
      <header className="w-full max-w-4xl text-center mb-10 mt-6">
        <h1 className={`text-4xl md:text-6xl font-black mb-4 tracking-tight transition-colors ${mode === 'youtube' ? 'text-slate-900' : 'text-white'}`}>
          Video<span className={mode === 'youtube' ? 'text-red-600' : 'text-[#00f2ea]'}>Scribe</span>
        </h1>
        <p className={`${mode === 'youtube' ? 'text-slate-500' : 'text-zinc-400'} text-lg font-medium`}>
          Instant English transcripts from your favorite platforms.
        </p>
      </header>

      {/* Mode Switcher */}
      <div className={`flex p-1 rounded-2xl mb-8 w-full max-w-xs transition-colors ${mode === 'youtube' ? 'bg-slate-200' : 'bg-zinc-800'}`}>
        <button 
          onClick={() => { setMode('youtube'); setResult(null); setUrl(''); }}
          className={`flex-1 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 ${mode === 'youtube' ? 'bg-white text-red-600 shadow-sm' : 'text-zinc-400 hover:text-white'}`}
        >
          <i className="fa-brands fa-youtube text-lg"></i> YouTube
        </button>
        <button 
          onClick={() => { setMode('tiktok'); setResult(null); setUrl(''); }}
          className={`flex-1 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 ${mode === 'tiktok' ? 'bg-zinc-700 text-[#00f2ea] shadow-sm' : 'text-slate-500 hover:text-slate-900'}`}
        >
          <i className="fa-brands fa-tiktok text-lg"></i> TikTok
        </button>
      </div>

      {/* Main Input Card */}
      <main className={`w-full max-w-3xl rounded-3xl shadow-2xl overflow-hidden border transition-all ${mode === 'youtube' ? 'bg-white border-slate-100 shadow-slate-200/50' : 'bg-zinc-900 border-zinc-800 shadow-black'}`}>
        <div className="p-6 md:p-10">
          <form onSubmit={handleGenerate} className="flex flex-col gap-5">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                {mode === 'youtube' ? (
                  <i className="fa-brands fa-youtube text-red-600 text-xl"></i>
                ) : (
                  <i className="fa-brands fa-tiktok text-[#ff0050] text-xl"></i>
                )}
              </div>
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder={mode === 'youtube' ? "Paste YouTube Link..." : "Paste TikTok Link..."}
                className={`w-full pl-12 pr-4 py-4 rounded-2xl outline-none border-2 transition-all text-lg font-medium ${
                  mode === 'youtube' 
                  ? 'bg-slate-50 border-slate-100 focus:border-red-400 text-slate-800 placeholder:text-slate-400' 
                  : 'bg-zinc-800 border-zinc-700 focus:border-[#00f2ea] text-white placeholder:text-zinc-500'
                }`}
                required
              />
            </div>
            
            <button
              type="submit"
              disabled={loading}
              className={`w-full py-4 rounded-2xl font-black text-lg transition-all transform active:scale-[0.98] flex items-center justify-center gap-3 ${
                loading 
                ? 'bg-zinc-600 cursor-not-allowed text-white' 
                : mode === 'youtube'
                  ? 'bg-red-600 hover:bg-red-700 text-white shadow-lg shadow-red-200'
                  : 'bg-gradient-to-r from-[#00f2ea] to-[#ff0050] text-white shadow-lg shadow-black/50'
              }`}
            >
              {loading ? (
                <>
                  <svg className="animate-spin h-6 w-6 text-white" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Decoding Audio...
                </>
              ) : (
                <>
                  <i className="fa-solid fa-bolt"></i>
                  Get English Transcript
                </>
              )}
            </button>
          </form>

          {error && (
            <div className={`mt-6 p-4 rounded-xl flex items-center gap-3 font-medium animate-shake ${mode === 'youtube' ? 'bg-red-50 text-red-600' : 'bg-red-900/20 text-red-400 border border-red-900/30'}`}>
              <i className="fa-solid fa-triangle-exclamation"></i>
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Result Area */}
        {result && (
          <div className={`border-t p-6 md:p-10 animate-fade-in ${mode === 'youtube' ? 'bg-slate-50 border-slate-100' : 'bg-zinc-800/50 border-zinc-800'}`}>
            <div className="flex justify-between items-center mb-6">
              <h2 className={`text-xl font-black flex items-center gap-2 ${mode === 'youtube' ? 'text-slate-800' : 'text-white'}`}>
                <i className={`fa-solid fa-paragraph ${mode === 'youtube' ? 'text-red-600' : 'text-[#00f2ea]'}`}></i>
                Transcript
              </h2>
              <button 
                onClick={copyToClipboard}
                className={`text-sm px-5 py-2.5 rounded-xl font-bold transition-all flex items-center gap-2 ${
                  mode === 'youtube' 
                  ? 'bg-white border border-slate-200 text-slate-600 hover:border-red-400 hover:text-red-600' 
                  : 'bg-zinc-700 border border-zinc-600 text-zinc-300 hover:text-[#00f2ea] hover:border-[#00f2ea]'
                }`}
              >
                <i className="fa-solid fa-copy"></i>
                Copy Text
              </button>
            </div>

            {mode === 'youtube' && (
              <div className="aspect-video w-full rounded-2xl overflow-hidden mb-8 shadow-2xl bg-black border border-slate-200">
                <iframe
                  className="w-full h-full"
                  src={`https://www.youtube.com/embed/${result.idOrUrl}`}
                  title="Video Player"
                  frameBorder="0"
                  allowFullScreen
                ></iframe>
              </div>
            )}

            <div className={`p-6 md:p-8 rounded-2xl border text-lg leading-relaxed whitespace-pre-wrap transition-all ${
              mode === 'youtube' 
              ? 'bg-white border-slate-200 text-slate-700 shadow-sm' 
              : 'bg-zinc-900 border-zinc-700 text-zinc-300 shadow-inner'
            }`}>
              {result.text}
            </div>
          </div>
        )}
      </main>

      <footer className={`mt-12 py-8 text-sm flex flex-col items-center gap-4 ${mode === 'youtube' ? 'text-slate-400' : 'text-zinc-600'}`}>
        <div className="flex gap-6 text-xl">
          <i className="fa-brands fa-youtube cursor-pointer hover:scale-110 transition-transform"></i>
          <i className="fa-brands fa-tiktok cursor-pointer hover:scale-110 transition-transform"></i>
          <i className="fa-brands fa-google cursor-pointer hover:scale-110 transition-transform"></i>
        </div>
        <p className="font-medium tracking-widest uppercase text-[10px]">Powered by Gemini 3 Pro AI Engine</p>
      </footer>

      <style>{`
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-5px); }
          75% { transform: translateX(5px); }
        }
        .animate-fade-in { animation: fade-in 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .animate-shake { animation: shake 0.3s ease-in-out; }
      `}</style>
    </div>
  );
};

export default App;
