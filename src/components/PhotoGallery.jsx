import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { useAudio } from './useAudio';
import './PhotoGallery.css';

const QUOTES = [
  "Happy birthday to the most amazing girl!",
  "You make the world brighter just by being in it.",
  "Here’s to another year of your incredible smile.",
  "Your kindness and grace inspire everyone around you.",
  "Wishing you a birthday as beautiful as your heart.",
  "You are truly one of a kind.",
  "To the girl who brings joy wherever she goes.",
  "A true friend and an even better person.",
  "May your special day be filled with endless laughter.",
  "Your energy is contagious, keep shining!",
  "Here’s to the unforgettable memories we’ve shared.",
  "You deserve all the love and happiness in the world.",
  "Your laugh is my favorite sound.",
  "Cheers to the smartest, sweetest girl I know.",
  "A beautiful soul like yours deserves a beautiful day.",
  "To my favorite person, Happy Birthday!",
  "You're not just a friend, you're family.",
  "Keep being the incredible person you are!"
];

const ScratchCard = ({ quote, index, isScratching, setIsScratching }) => {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const [revealed, setRevealed] = useState(false);
  const isDrawing = useRef(false);
  
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    
    // Make sure we have actual dimensions before drawing
    const drawCoating = () => {
      canvas.width = canvas.offsetWidth || 300;
      canvas.height = canvas.offsetHeight || 400;
      
      // Retro coating
      ctx.fillStyle = '#333333';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      // Draw retro quote
      ctx.fillStyle = '#ffffff';
      ctx.font = 'italic 16px "Inter", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      
      const words = quote.split(' ');
      let line = '';
      let y = canvas.height / 2 - 40;
      const lineHeight = 26;
      
      for(let i = 0; i < words.length; i++) {
        const testLine = line + words[i] + ' ';
        const metrics = ctx.measureText(testLine);
        if (metrics.width > canvas.width - 60 && i > 0) {
          ctx.fillText(line, canvas.width / 2, y);
          line = words[i] + ' ';
          y += lineHeight;
        } else {
          line = testLine;
        }
      }
      ctx.fillText(line, canvas.width / 2, y);
      
      // Hint text
      ctx.fillStyle = '#888888';
      ctx.font = '10px "Press Start 2P", monospace';
      ctx.fillText('SCRATCH TO REVEAL', canvas.width / 2, canvas.height - 30);
    };

    // Small delay to ensure CSS styles are applied and dimensions are correct
    setTimeout(drawCoating, 50);
  }, [quote]);

  const scratch = (e) => {
    if (!isDrawing.current || revealed) return;
    
    // Prevent scrolling while scratching
    if (e.cancelable) e.preventDefault();
    
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    
    let clientX, clientY;
    if (e.touches && e.touches.length > 0) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }
    
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 35, 0, Math.PI * 2);
    ctx.fill();
    
    checkReveal();
  };
  
  const checkReveal = () => {
    const canvas = canvasRef.current;
    // willReadFrequently optimization
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    
    let transparentPixels = 0;
    for (let i = 0; i < data.length; i += 64) {
      if (data[i + 3] === 0) transparentPixels++;
    }
    
    const totalPixels = data.length / 64;
    if (transparentPixels / totalPixels > 0.35) { // 35% cleared reveals full
      setRevealed(true);
      setIsScratching(false);
    }
  };

  const startScratch = (e) => {
    if (revealed) return;
    isDrawing.current = true;
    setIsScratching(true);
    scratch(e);
  };
  
  const endScratch = () => {
    isDrawing.current = false;
    setIsScratching(false);
  };

  return (
    <div className={`scratch-card-wrapper ${revealed ? 'revealed' : ''}`} ref={containerRef}>
      <div className="photo-underneath">
        <img 
          src={`/photos/${index + 1}.jpg`} 
          alt={`Memory ${index + 1}`} 
          className="gallery-photo"
        />
      </div>
      
      {!revealed && (
        <canvas
          ref={canvasRef}
          className="scratch-canvas"
          onPointerDown={startScratch}
          onPointerMove={scratch}
          onPointerUp={endScratch}
          onPointerOut={endScratch}
          onPointerCancel={endScratch}
          onTouchStart={startScratch}
          onTouchMove={scratch}
          onTouchEnd={endScratch}
        />
      )}
    </div>
  );
};

const PhotoGallery = () => {
  const { stopMusic, initScratch, setScratching } = useAudio();
  const audioRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    audioRef.current = new Audio('/song.mp3');
    audioRef.current.loop = true;
    audioRef.current.play()
      .then(() => setIsPlaying(true))
      .catch(e => {
        console.log("Audio play failed:", e);
        setIsPlaying(false);
      });

    initScratch();
    
    const duration = 5 * 1000;
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

    function randomInRange(min, max) {
      return Math.random() * (max - min) + min;
    }

    const interval = setInterval(function() {
      const timeLeft = animationEnd - Date.now();
      if (timeLeft <= 0) return clearInterval(interval);

      const particleCount = 50 * (timeLeft / duration);
      confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } });
      confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } });
    }, 250);

    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      stopMusic();
      clearInterval(interval);
    };
  }, []);

  const handleSetScratching = (active) => {
    setScratching(active);
  };

  return (
    <div className="gallery-screen">
      <header className="gallery-header">
        <motion.h1 
          initial={{ y: -50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 1 }}
        >
          Happy birthday Kalps
        </motion.h1>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
        >
          Scratch the cards below to reveal some beautiful memories!
        </motion.p>
        <motion.button
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          onClick={() => {
            if (audioRef.current) {
              if (isPlaying) {
                audioRef.current.pause();
                setIsPlaying(false);
              } else {
                audioRef.current.play();
                setIsPlaying(true);
              }
            }
          }}
          style={{ 
            background: 'transparent', 
            border: '1px solid #ff9ff3', 
            color: '#ff9ff3', 
            padding: '10px 20px', 
            borderRadius: '20px', 
            cursor: 'pointer', 
            marginTop: '20px',
            fontFamily: '"Inter", sans-serif'
          }}
        >
          {isPlaying ? '🎵 Pause Music' : '🎵 Play Music'}
        </motion.button>
      </header>

      <div className="gallery-grid">
        {QUOTES.map((quote, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.1, duration: 0.5 }}
          >
            <ScratchCard 
              quote={quote} 
              index={index} 
              setIsScratching={handleSetScratching} 
            />
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default PhotoGallery;
