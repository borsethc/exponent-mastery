"use client";

import { useState, useEffect, useRef } from "react";
import { motion, Reorder, AnimatePresence } from "framer-motion";
import { useSoundEffects } from "@/hooks/useSoundEffects";
import { cn } from "@/lib/utils";
import { ArrowLeft, RefreshCw, CheckCircle2, Lock, GripVertical } from "lucide-react";

interface MatchGameProps {
    studentId: string;
    onExit: () => void;
}

type MatchItem = {
    id: number; // Unique ID for key
    pairId: number; // ID for matching logic
    content: React.ReactNode;
    type: 'example' | 'rule';
};

export function MatchGame({ studentId, onExit }: MatchGameProps) {
    const { playHover, playCorrect, playIncorrect } = useSoundEffects();

    // Game Content State
    const [leftItems, setLeftItems] = useState<MatchItem[]>([]);
    const [rightItems, setRightItems] = useState<MatchItem[]>([]);
    const lastValidRightItems = useRef<MatchItem[]>([]); // Track last valid state for snap-back

    // Game State
    const [lockedIndices, setLockedIndices] = useState<number[]>([]);
    const [attempts, setAttempts] = useState(0);
    const [gameComplete, setGameComplete] = useState(false);

    // Initial load
    useEffect(() => {
        startNewGame();
    }, []);

    const startNewGame = () => {
        const pairs = [
            {
                pairId: 1,
                left: <div className="flex flex-col gap-1 items-center justify-center h-full">
                    <span className="text-2xl font-bold">x<sup>2</sup> · x<sup>3</sup></span>
                </div>,
                right: <div className="flex flex-col gap-1 text-center">
                    <span className="text-xs uppercase tracking-widest text-indigo-400 font-bold">Product Rule</span>
                    <span className="text-sm text-indigo-200/90 font-medium">Same base add exponents</span>
                    <span className="text-lg font-serif italic text-muted-foreground mt-1">a<sup>m</sup> · a<sup>n</sup> = a<sup>m+n</sup></span>
                </div>
            },
            {
                pairId: 2,
                left: <div className="flex flex-col gap-1 items-center justify-center h-full">
                    <span className="text-2xl font-bold">x<sup>5</sup> / x<sup>2</sup></span>
                </div>,
                right: <div className="flex flex-col gap-1 text-center">
                    <span className="text-xs uppercase tracking-widest text-indigo-400 font-bold">Quotient Rule</span>
                    <span className="text-sm text-indigo-200/90 font-medium">Same base subtract exponents</span>
                    <span className="text-lg font-serif italic text-muted-foreground mt-1">a<sup>m</sup> / a<sup>n</sup> = a<sup>m-n</sup></span>
                </div>
            },
            {
                pairId: 3,
                left: <div className="flex flex-col gap-1 items-center justify-center h-full">
                    <span className="text-2xl font-bold">(x<sup>2</sup>)<sup>3</sup></span>
                </div>,
                right: <div className="flex flex-col gap-1 text-center">
                    <span className="text-xs uppercase tracking-widest text-indigo-400 font-bold">Power Rule I</span>
                    <span className="text-sm text-indigo-200/90 font-medium">Power raised to a power multiply exponents</span>
                    <span className="text-lg font-serif italic text-muted-foreground mt-1">(a<sup>m</sup>)<sup>n</sup> = a<sup>mn</sup></span>
                </div>
            },
            {
                pairId: 4,
                left: <div className="flex flex-col gap-1 items-center justify-center h-full">
                    <span className="text-2xl font-bold">(xy)<sup>3</sup></span>
                </div>,
                right: <div className="flex flex-col gap-1 text-center">
                    <span className="text-xs uppercase tracking-widest text-indigo-400 font-bold">Power Rule II</span>
                    <span className="text-sm text-indigo-200/90 font-medium">Product to power distribute to each base</span>
                    <span className="text-lg font-serif italic text-muted-foreground mt-1">(ab)<sup>m</sup> = a<sup>m</sup>b<sup>m</sup></span>
                </div>
            },
            {
                pairId: 5,
                left: <div className="flex flex-col gap-1 items-center justify-center h-full">
                    <span className="text-2xl font-bold">x<sup>-2</sup></span>
                </div>,
                right: <div className="flex flex-col gap-1 text-center">
                    <span className="text-xs uppercase tracking-widest text-indigo-400 font-bold">Negative Exponent</span>
                    <span className="text-sm text-indigo-200/90 font-medium">Flip and change sign to positive</span>
                    <span className="text-lg font-serif italic text-muted-foreground mt-1">a<sup>-n</sup> = 1/a<sup>n</sup></span>
                </div>
            },
            {
                pairId: 6,
                left: <div className="flex flex-col gap-1 items-center justify-center h-full">
                    <span className="text-2xl font-bold">7<sup>0</sup></span>
                </div>,
                right: <div className="flex flex-col gap-1 text-center">
                    <span className="text-xs uppercase tracking-widest text-indigo-400 font-bold">Zero Exponent</span>
                    <span className="text-sm text-indigo-200/90 font-medium">Anything to the zero power is one</span>
                    <span className="text-lg font-serif italic text-muted-foreground mt-1">a<sup>0</sup> = 1</span>
                </div>
            }
        ];

        // Create Left List (Shuffled Once)
        const left: MatchItem[] = shuffle(pairs.map((p, i) => ({
            id: i * 10 + 1,
            pairId: p.pairId,
            content: p.left,
            type: 'example'
        })));

        // Create Right List (Shuffled Independently)
        // Ensure no initial matches
        let right: MatchItem[] = [];
        let hasMatches = true;

        while (hasMatches) {
            right = shuffle(pairs.map((p, i) => ({
                id: i * 10 + 2,
                pairId: p.pairId,
                content: p.right,
                type: 'rule'
            })));

            hasMatches = false;
            for (let i = 0; i < left.length; i++) {
                if (left[i].pairId === right[i].pairId) {
                    hasMatches = true;
                    break;
                }
            }
        }

        setLeftItems(left);
        setRightItems(right);
        lastValidRightItems.current = right; // Sync reference
        setLockedIndices([]);
        setAttempts(0);
        setGameComplete(false);
    };

    const shuffle = <T,>(array: T[]): T[] => {
        const newArr = [...array];
        for (let i = newArr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [newArr[i], newArr[j]] = [newArr[j], newArr[i]];
        }
        return newArr;
    };

    const handleReorder = (newOrder: MatchItem[]) => {
        // Permissive Reorder: Allow the drag to happen visually
        // We do NOT check for locks here to ensure smooth animation
        // PERF: Removed playHover() to prevent audio-thread blocking/stutter during 60fps drag
        setRightItems(newOrder);
    };

    const handleDragEnd = (draggedId: number) => {
        // Validation Phase (Snap Back)
        // Ensure that NO previously locked items have been moved
        let isValidMove = true;

        // Check 1: Are all locked slots still holding their original locked items?
        for (const index of lockedIndices) {
            // Compare current item at this index with what it SHOULD be (from last valid state)
            const correctItem = lastValidRightItems.current[index];
            const currentItem = rightItems[index];

            if (currentItem.id !== correctItem.id) {
                isValidMove = false;
                break;
            }
        }

        if (!isValidMove) {
            // SNAP BACK: Revert to the last valid state
            setRightItems(lastValidRightItems.current);
            playIncorrect(); // Optional: feedback for invalid move
            return;
        }

        // Move is Valid! Now check for matches... BUT STRICTLY ONE MATCH PER MOVE
        // Only check if the ITEM THAT WAS DRAGGED is now in a matching spot.
        const newLocked: number[] = [...lockedIndices];
        let changed = false;

        // Find where the dragged item ended up
        const draggedIndex = rightItems.findIndex(item => item.id === draggedId);

        if (draggedIndex !== -1 && !lockedIndices.includes(draggedIndex)) {
            const rightItem = rightItems[draggedIndex];
            const leftItem = leftItems[draggedIndex];

            if (leftItem && leftItem.pairId === rightItem.pairId) {
                // Match found for the dragged item!
                newLocked.push(draggedIndex);
                changed = true;
            }
        }

        if (changed) {
            setLockedIndices(newLocked);
            playCorrect();

            if (newLocked.length === 6) {
                setTimeout(handleWin, 500);
            }
        }

        // Update the "Last Valid" reference to the current accepted state
        lastValidRightItems.current = rightItems;
    };

    const handleWin = async () => {
        if (gameComplete) return;
        setGameComplete(true);
        try {
            const { logSessionAction } = await import("../app/actions");
            await logSessionAction(
                studentId,
                100,
                100,
                "match_game",
                0,
                false,
                ["Properties_Drag_Lock"]
            );
        } catch (e) {
            console.error("Failed to log session", e);
        }
    };

    return (
        <div className="flex flex-col items-center justify-center w-full max-w-5xl p-4 min-h-[80vh]">
            {/* Header */}
            <div className="w-full flex justify-between items-center mb-6 max-w-4xl">
                <button
                    onClick={onExit}
                    className="flex items-center gap-2 px-6 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-white transition-colors"
                >
                    <ArrowLeft className="w-5 h-5" /> Back
                </button>
                <div className="flex gap-4">
                    <h2 className="text-2xl font-bold text-white">Align the Properties</h2>
                </div>
                <button
                    onClick={startNewGame}
                    className="p-3 rounded-full bg-white/5 hover:bg-white/10 text-white transition-colors"
                >
                    <RefreshCw className="w-6 h-6" />
                </button>
            </div>

            {/* Game Content */}
            {!gameComplete ? (
                <div className="flex flex-col gap-6 w-full max-w-4xl">
                    <div className="grid grid-cols-2 gap-4 md:gap-8">
                        {/* Static Left Column */}
                        <div className="flex flex-col gap-4">
                            <h3 className="text-center text-sm font-bold uppercase tracking-widest text-muted-foreground">
                                Examples
                            </h3>
                            {leftItems.map((item, index) => {
                                const isLocked = lockedIndices.includes(index);

                                return (
                                    <div
                                        key={item.id}
                                        className={cn(
                                            "h-24 p-4 rounded-xl border-2 bg-white/5 border-white/10 flex items-center justify-center transition-all duration-500",
                                            isLocked && "bg-emerald-500/10 border-emerald-500/50 shadow-[0_0_15px_rgba(16,185,129,0.2)]"
                                        )}
                                    >
                                        {item.content}
                                    </div>
                                );
                            })}
                        </div>

                        {/* Draggable Right Column */}
                        <div className="flex flex-col gap-4">
                            <h3 className="text-center text-sm font-bold uppercase tracking-widest text-muted-foreground">
                                Align Rules
                            </h3>
                            <Reorder.Group
                                axis="y"
                                values={rightItems}
                                onReorder={handleReorder}
                                className="flex flex-col gap-4"
                            >
                                {rightItems.map((item, index) => {
                                    // Feedback is based on position match
                                    const isLocked = lockedIndices.includes(index);

                                    return (
                                        <Reorder.Item
                                            key={item.id}
                                            value={item}
                                            dragListener={!isLocked} // Disable drag if locked
                                            onDragEnd={() => handleDragEnd(item.id)} // Trigger lock check strictly for this item
                                            className={cn(
                                                "h-24 p-2 rounded-xl border-2 flex items-center gap-3 select-none backdrop-blur-sm touch-none transition-all duration-300",
                                                !isLocked ? "bg-indigo-950/40 border-indigo-500/30 cursor-grab active:cursor-grabbing" : "",
                                                isLocked ? "bg-emerald-500/20 border-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.3)] z-0" : "z-10"
                                            )}
                                            whileDrag={{ scale: 1.05, zIndex: 50, boxShadow: "0 10px 30px rgba(0,0,0,0.5)" }}
                                        >
                                            <div className={cn(
                                                "h-full flex items-center px-4 transition-colors",
                                                isLocked ? "text-emerald-500" : "text-indigo-400"
                                            )}>
                                                {isLocked ? <Lock className="w-6 h-6" /> : <GripVertical className="w-8 h-8" />}
                                            </div>
                                            <div className="flex-1 flex items-center justify-center">
                                                {item.content}
                                            </div>
                                            {/* Feedback Icon */}
                                            <div className="w-8 flex items-center justify-center">
                                                {isLocked && <CheckCircle2 className="w-6 h-6 text-emerald-500 animate-in zoom-in spin-in-90 duration-300" />}
                                            </div>
                                        </Reorder.Item>
                                    );
                                })}
                            </Reorder.Group>
                        </div>
                    </div>

                    <div className="text-center text-sm text-muted-foreground animate-pulse">
                        Drag cards to align. Correct matches will lock when you drop them!
                    </div>
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center p-8 space-y-6 rounded-3xl border border-white/5 bg-white/5 backdrop-blur-3xl animate-in zoom-in">
                    <div className="text-6xl">🎉</div>
                    <h2 className="text-4xl font-black text-white">All Aligned!</h2>
                    <p className="text-lg text-muted-foreground">
                        Excellent work! You mastered the properties of exponents.
                    </p>
                    <div className="flex gap-4">
                        <button
                            onClick={onExit}
                            className="px-6 py-3 bg-white/5 hover:bg-white/10 text-white font-bold rounded-xl transition-all"
                        >
                            Menu
                        </button>
                        <button
                            onClick={startNewGame}
                            className="px-8 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl transition-all shadow-lg shadow-indigo-500/20"
                        >
                            Play Again
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
