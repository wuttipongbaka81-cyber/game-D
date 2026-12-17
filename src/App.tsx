/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useState } from 'react';
import { GameArena } from './components/GameArena';
import { GameOverModal } from './components/GameOverModal';
import { TitleScreen } from './components/TitleScreen';
import { DifficultyMode, GameState, GameStats, HighScoreRecord } from './types/game';
import { soundEngine } from './utils/audio';

const STORAGE_KEY = 'canal_rush_floating_market_v1';

function loadHighScore(): HighScoreRecord {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { bestScore: 0, bestEarnings: 0, gamesPlayed: 0 };
    const parsed = JSON.parse(raw) as Partial<HighScoreRecord>;
    return {
      bestScore: typeof parsed.bestScore === 'number' ? parsed.bestScore : 0,
      bestEarnings: typeof parsed.bestEarnings === 'number' ? parsed.bestEarnings : 0,
      gamesPlayed: typeof parsed.gamesPlayed === 'number' ? parsed.gamesPlayed : 0,
    };
  } catch {
    return { bestScore: 0, bestEarnings: 0, gamesPlayed: 0 };
  }
}

export default function App() {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [difficulty, setDifficulty] = useState<DifficultyMode>('standard');
  const [runId, setRunId] = useState<number>(1);
  const [highScore, setHighScore] = useState<HighScoreRecord>(() => loadHighScore());
  const [lastStats, setLastStats] = useState<GameStats | null>(null);
  const [isNewRecord, setIsNewRecord] = useState(false);

  const handleStartGame = useCallback(() => {
    setLastStats(null);
    setIsNewRecord(false);
    setRunId((id) => id + 1);
    setGameState('PLAYING');
  }, []);

  const handleTogglePause = useCallback(() => {
    setGameState((prev) => (prev === 'PLAYING' ? 'PAUSED' : prev === 'PAUSED' ? 'PLAYING' : prev));
  }, []);

  const handleGameOver = useCallback(
    (stats: GameStats) => {
      setLastStats(stats);
      const brokeRecord = stats.score > highScore.bestScore;
      setIsNewRecord(brokeRecord);
      const updated: HighScoreRecord = {
        bestScore: Math.max(highScore.bestScore, stats.score),
        bestEarnings: Math.max(highScore.bestEarnings, stats.earnings),
        gamesPlayed: highScore.gamesPlayed + 1,
      };
      setHighScore(updated);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // Ignore storage quota errors
      }
      setGameState('GAME_OVER');
    },
    [highScore]
  );

  const handleQuitToMenu = useCallback(() => {
    soundEngine.stopBgm();
    setGameState('TITLE_MENU');
  }, []);

  if (gameState === 'TITLE_MENU') {
    return (
      <TitleScreen
        difficulty={difficulty}
        onSelectDifficulty={setDifficulty}
        onStartGame={handleStartGame}
        highScore={highScore}
      />
    );
  }

  return (
    <div className="relative min-h-screen bg-stone-950">
      <GameArena
        key={runId}
        difficulty={difficulty}
        isPaused={gameState === 'PAUSED' || gameState === 'GAME_OVER'}
        onTogglePause={handleTogglePause}
        onGameOver={handleGameOver}
        onQuitToMenu={handleQuitToMenu}
      />

      {gameState === 'GAME_OVER' && lastStats && (
        <GameOverModal
          stats={lastStats}
          highScore={highScore}
          isNewRecord={isNewRecord}
          onRestart={handleStartGame}
          onBackToMenu={handleQuitToMenu}
        />
      )}
    </div>
  );
}
