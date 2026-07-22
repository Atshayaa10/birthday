import React, { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import CandleScreen from './components/CandleScreen';
import GameScreen from './components/GameScreen';
import PhotoGallery from './components/PhotoGallery';
import './App.css';

function App() {
  const [gameState, setGameState] = useState('candle'); // 'candle', 'game', 'gallery'

  const handleBlowOut = () => {
    setGameState('game');
  };

  const handleGameComplete = () => {
    setGameState('gallery');
  };

  return (
    <div className="app-container">
      <AnimatePresence mode="wait">
        {gameState === 'candle' && (
          <CandleScreen key="candle" onBlowOut={handleBlowOut} />
        )}
        {gameState === 'game' && (
          <GameScreen key="game" onGameComplete={handleGameComplete} />
        )}
        {gameState === 'gallery' && (
          <PhotoGallery key="gallery" />
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
