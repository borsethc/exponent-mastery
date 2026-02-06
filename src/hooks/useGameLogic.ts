"use client";

import { useState, useEffect, useCallback, useRef } from "react";

export type Question = {
    id: string; // Unique ID for key mapping
    factor1: number; // For Properties: Base
    factor2: number; // For Properties: Exponent 1
    factor3?: number; // For Properties: Exponent 2
    type?: "standard" | "product" | "quotient" | "power_rule"; // To know how to render
    answer: number;
    options: number[];
};

export type GameState = "waiting" | "revealed" | "correct";
export type ExponentGroup = "Squares" | "Cubes" | "Powers" | "Properties";

interface SessionStats {
    correct: number;
    wrongAttempts: number;
    total: number;
    startTime: number;
    endTime?: number;
}

const REVEAL_DELAY_MS = 5000; // 5 seconds to answer before reveal
const NEXT_QUESTION_DELAY_MS = 2000; // Time to show result before next
const TEST_MODE_QUESTIONS = 20;

export function useGameLogic(isRunning: boolean, isTestMode: boolean = false) {
    const [selectedGroups, setSelectedGroups] = useState<ExponentGroup[]>(["Squares", "Cubes", "Powers", "Properties"]);
    const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
    const [userInput, setUserInput] = useState("");
    const [gameState, setGameState] = useState<GameState>("waiting");
    const [streak, setStreak] = useState(0);
    const [isWrong, setIsWrong] = useState(false);
    const [stats, setStats] = useState<SessionStats>(() => ({ correct: 0, wrongAttempts: 0, total: 0, startTime: Date.now() }));
    const [testProgress, setTestProgress] = useState(0); // For Test Mode: Current Question Number

    // Timer for auto-reveal
    const revealTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const generateQuestion = useCallback(() => {
        // Collect valid types based on selected groups
        const validTypes: ExponentGroup[] = [];
        if (selectedGroups.includes("Squares")) validTypes.push("Squares");
        if (selectedGroups.includes("Cubes")) validTypes.push("Cubes");
        if (selectedGroups.includes("Powers")) validTypes.push("Powers");
        if (selectedGroups.includes("Properties")) validTypes.push("Properties");

        // Default to Squares if empty
        const groups = validTypes.length > 0 ? validTypes : ["Squares"];
        const group = groups[Math.floor(Math.random() * groups.length)];

        let base = 2;
        let exp1 = 2;
        let exp2 = 0; // Only used for properties
        let answer = 0;
        let questionType: Question["type"] = "standard";

        switch (group) {
            case "Squares":
                base = Math.floor(Math.random() * 15) + 1;
                exp1 = 2;
                answer = Math.pow(base, 2);
                break;
            case "Cubes":
                base = Math.floor(Math.random() * 10) + 1;
                exp1 = 3;
                answer = Math.pow(base, 3);
                break;
            case "Powers":
                if (Math.random() < 0.5) {
                    base = 2;
                    exp1 = Math.floor(Math.random() * 11);
                } else {
                    base = 10;
                    exp1 = Math.floor(Math.random() * 7);
                }
                answer = Math.pow(base, exp1);
                break;
            case "Properties":
                base = Math.floor(Math.random() * 9) + 2; // Base 2-10
                const rule = Math.random();
                if (rule < 0.33) {
                    // Product Rule: x^a * x^b = x^(a+b)
                    questionType = "product";
                    exp1 = Math.floor(Math.random() * 6) + 1; // 1-6
                    exp2 = Math.floor(Math.random() * 6) + 1;
                    answer = exp1 + exp2;
                } else if (rule < 0.66) {
                    // Quotient Rule: x^a / x^b = x^(a-b)
                    questionType = "quotient";
                    exp2 = Math.floor(Math.random() * 5) + 1; // denominator exp
                    const result = Math.floor(Math.random() * 5) + 1; // result exp
                    exp1 = exp2 + result; // numerator needs to be larger
                    answer = result;
                } else {
                    // Power Rule: (x^a)^b = x^(a*b)
                    questionType = "power_rule";
                    exp1 = Math.floor(Math.random() * 4) + 1; // small numbers
                    exp2 = Math.floor(Math.random() * 3) + 2;
                    answer = exp1 * exp2;
                }
                break;
        }

        // Generate Options
        const numOptions = 4;
        const optionsSet = new Set<number>();
        optionsSet.add(answer);

        while (optionsSet.size < numOptions) {
            let val = answer;
            const range = answer < 10 ? 5 : Math.floor(answer * 0.5);

            // Distractors vary by question type
            if (questionType !== "standard") {
                // Common mistakes for properties
                if (Math.random() < 0.5) val = answer + (Math.random() < 0.5 ? 1 : -1);
                else if (questionType === "product") val = exp1 * exp2; // multiplied instead of added
                else if (questionType === "quotient") val = exp1 + exp2; // added instead of subtracted
                else if (questionType === "power_rule") val = exp1 + exp2; // added instead of multiplied
            } else {
                val = answer + (Math.floor(Math.random() * range * 2) - range);
            }

            if (val >= 0 && val !== answer) {
                optionsSet.add(val);
            } else {
                optionsSet.add(Math.floor(Math.random() * 20) + answer + 1);
            }
        }

        return {
            id: Math.random().toString(36).substring(2, 9),
            factor1: base,
            factor2: exp1,
            factor3: exp2,
            type: questionType,
            answer: answer,
            options: Array.from(optionsSet).sort((a, b) => a - b)
        };
    }, [selectedGroups]);

    const toggleGroup = useCallback((group: ExponentGroup) => {
        setSelectedGroups(prev => {
            // Prevent deselecting specific group if it's the only one
            if (prev.includes(group) && prev.length === 1) return prev;
            return prev.includes(group) ? prev.filter(g => g !== group) : [...prev, group];
        });
    }, []);

    const nextQuestion = useCallback(() => {
        setUserInput("");
        setGameState("waiting");
        setCurrentQuestion(generateQuestion());
    }, [generateQuestion]);

    // Handle answer submission or timeout
    const handleAnswer = useCallback((input: string) => {
        if (!currentQuestion || gameState !== "waiting") return;

        const val = parseInt(input);
        if (isNaN(val)) return;

        const isCorrect = val === currentQuestion.answer;

        // Record Stats
        setStats((prev) => ({
            ...prev,
            correct: prev.correct + (isCorrect ? 1 : 0),
            total: prev.total + 1,
            wrongAttempts: prev.wrongAttempts + (isCorrect ? 0 : 1) // In Test, wrong = wrong
        }));

        if (isTestMode) {
            // In Test Mode, we just move on immediately regardless of correctness
            setTestProgress(p => p + 1);
            nextQuestion();
            return;
        }

        // Practice Mode Logic (Feedback)
        if (isCorrect) {
            setGameState("correct");
            setStreak((s: number) => s + 1);
            // Move to next question after delay
            setTimeout(nextQuestion, 500);
        } else {
            // Wrong answer logic (Retry allowed in Practice)
            setIsWrong(true);
            setTimeout(() => setIsWrong(false), 500);
            setUserInput("");
        }
    }, [currentQuestion, gameState, nextQuestion, isTestMode]);

    // Formatting input
    const setInput = (val: string) => {
        if (gameState !== "waiting") return;
        setUserInput(val);

        if (currentQuestion) {
            const parsed = parseInt(val);
            const answerStr = currentQuestion.answer.toString();

            if (!isNaN(parsed)) {
                if (parsed === currentQuestion.answer) {
                    handleAnswer(val);
                } else if (val.length >= answerStr.length) {
                    handleAnswer(val);
                }
            }
        }
    };


    // Timer Effect
    useEffect(() => {
        if (!isRunning) return;

        // Disable auto-reveal for Test Mode
        if (isTestMode) return;

        if (gameState === "waiting") {
            revealTimerRef.current = setTimeout(() => {
                setGameState("revealed");
                setStreak(0); // Reset streak on timeout
                setStats((prev) => ({ ...prev, total: prev.total + 1 }));
                // Automatically go to next question after showing answer
                setTimeout(nextQuestion, NEXT_QUESTION_DELAY_MS);
            }, REVEAL_DELAY_MS);
        }

        return () => {
            if (revealTimerRef.current) clearTimeout(revealTimerRef.current);
        };
    }, [gameState, nextQuestion, isRunning, isTestMode]);

    // Initial load
    useEffect(() => {
        if (isRunning && !currentQuestion) {
            setTestProgress(0);
            setStats({ correct: 0, wrongAttempts: 0, total: 0, startTime: Date.now() });
            nextQuestion();
        }
    }, [isRunning, currentQuestion, nextQuestion]);

    return {
        currentQuestion,
        userInput,
        setInput,
        gameState,
        streak,
        isWrong,
        stats,
        selectedGroups,
        toggleGroup,
        testProgress, // Expose for UI
        maxQuestions: TEST_MODE_QUESTIONS
    };
}
