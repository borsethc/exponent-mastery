"use client";

import { useState } from "react";
import Image from "next/image";
import { PracticeMode } from "@/components/PracticeMode";
import { MatchGame } from "@/components/MatchGame";
import { loginAction } from "./actions";
import { BookOpen, GraduationCap, Grid3X3 } from "lucide-react";
import { cn } from "@/lib/utils";

export default function Home() {
  const [isRunning, setIsRunning] = useState(false);
  const [studentId, setStudentId] = useState("");
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // App Mode: 'menu' | 'practice' | 'match'
  // practice handles both Practice and Test modes via its own internal state
  const [appMode, setAppMode] = useState<"menu" | "practice" | "match">("menu");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentId.trim()) return;

    setIsLoading(true);
    try {
      const result = await loginAction(studentId);

      if (result.success) {
        setIsLoggedIn(true);
      } else {
        alert("Login failed: " + (result.message || "Unknown error"));
      }
    } catch (error) {
      console.error("Login error:", error);
      alert("System error. Check console / network.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 bg-gradient-to-b from-black to-indigo-950/20 overflow-hidden relative">
      {/* Background Ambience */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#4f4f4f2e_1px,transparent_1px),linear-gradient(to_bottom,#4f4f4f2e_1px,transparent_1px)] bg-[size:14px_24px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]" />

      <div className="z-10 w-full flex flex-col items-center">
        {/* Header - Only show if not in a game (or show simplified version) */}
        {!isRunning && appMode === "menu" && (
          <header className="mb-8 text-center flex flex-col items-center animate-in fade-in slide-in-from-top-4 duration-700">
            <div className="flex items-center gap-4 mb-4">
              <div className="relative w-24 h-24">
                <Image
                  src="/school-logo.jpg"
                  alt="St. Paul Central High School Logo"
                  fill
                  className="object-contain"
                  priority
                />
              </div>
              <h1 className="text-4xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-br from-white to-white/50 sm:text-6xl">
                Exponent Mastery
              </h1>
            </div>
            <p className="mt-2 text-sm uppercase tracking-[0.2em] text-muted-foreground">
              Power Up Your Brain
            </p>
          </header>
        )}

        {!isLoggedIn ? (
          <form onSubmit={handleLogin} className="flex flex-col items-center gap-4 w-full max-w-xs p-8 rounded-3xl border border-white/5 bg-white/5 backdrop-blur-3xl shadow-2xl isolate transform-gpu">
            <div className="flex flex-col gap-2 w-full">
              <label htmlFor="studentId" className="text-xs font-medium uppercase tracking-widest text-muted-foreground text-center">
                Student ID
              </label>
              <input
                id="studentId"
                type="text"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-center text-xl font-bold text-white placeholder:text-white/20 focus:outline-none focus:border-indigo-500 transition-all"
                placeholder="Enter ID"
              />
            </div>
            <button
              type="submit"
              disabled={isLoading || !studentId.trim()}
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 px-6 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer active:scale-95 touch-manipulation"
            >
              {isLoading ? "Loading..." : "Enter Class"}
            </button>
          </form>
        ) : (
          <div className="w-full flex flex-col items-center">
            {/* Main Menu Selection */}
            {appMode === "menu" ? (
              <div className="w-full max-w-lg grid grid-cols-1 sm:grid-cols-2 gap-4 animate-in zoom-in duration-300">
                <button
                  onClick={() => setAppMode("practice")}
                  className="group relative flex flex-col items-center justify-center p-8 rounded-3xl border border-white/10 bg-white/5 hover:bg-white/10 transition-all hover:scale-105 active:scale-95 text-center space-y-4"
                >
                  <div className="p-4 rounded-full bg-indigo-500/20 text-indigo-400 group-hover:bg-indigo-500 group-hover:text-white transition-colors">
                    <BookOpen className="w-8 h-8" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white">Practice & Test</h3>
                    <p className="text-sm text-muted-foreground mt-2">Master the rules with rapid fire questions.</p>
                  </div>
                </button>

                <button
                  onClick={() => setAppMode("match")}
                  className="group relative flex flex-col items-center justify-center p-8 rounded-3xl border border-white/10 bg-white/5 hover:bg-white/10 transition-all hover:scale-105 active:scale-95 text-center space-y-4"
                >
                  <div className="p-4 rounded-full bg-emerald-500/20 text-emerald-400 group-hover:bg-emerald-500 group-hover:text-white transition-colors">
                    <Grid3X3 className="w-8 h-8" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white">Match Game</h3>
                    <p className="text-sm text-muted-foreground mt-2">Connect formulas to their examples.</p>
                  </div>
                </button>
              </div>
            ) : (
              /* Game Renderers */
              appMode === "match" ? (
                <MatchGame
                  studentId={studentId}
                  onExit={() => setAppMode("menu")}
                />
              ) : (
                /* Practice Mode handles its own Back button if needed, but for now we wrap it or modify it. 
                   Actually PracticeMode assumes it IS the main view. 
                   Let's just render it. It has a "Return to Menu" on completion, which reloads.
                   We might want to pass an explicit onExit to PracticeMode later, for now hitting "Back" in browser/reload works or we can wrap a back button.
                */
                <div className="w-full flex flex-col items-center">
                  {!isRunning && (
                    <button
                      onClick={() => setAppMode("menu")}
                      className="mb-8 px-4 py-2 text-sm text-muted-foreground hover:text-white transition-colors"
                    >
                      ← Back to Menu
                    </button>
                  )}
                  <PracticeMode
                    isRunning={isRunning}
                    setIsRunning={setIsRunning}
                    studentId={studentId}
                  />
                </div>
              )
            )}
          </div>
        )}
      </div>
    </main>
  );
}
