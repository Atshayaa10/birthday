import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, ChevronLeft, ChevronRight, ArrowUp } from 'lucide-react';
import { useAudio } from './useAudio';
import './GameScreen.css';

const GRAVITY = 0.4;
const JUMP_FORCE = -20.0;
const MOVE_SPEED = 7;
const PLAYER_WIDTH = 50; 
const PLAYER_HEIGHT = 80; 
const BLOCK_SIZE = 40;

const getGroundY = () => window.innerHeight * 0.8;

let audioCtx;
const initAudio = () => {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === 'suspended') audioCtx.resume();
};

const playJumpSound = () => {
  if (!audioCtx) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.type = 'square';
  osc.frequency.setValueAtTime(150, audioCtx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(300, audioCtx.currentTime + 0.1);
  gain.gain.setValueAtTime(0.05, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);
  osc.start();
  osc.stop(audioCtx.currentTime + 0.1);
};

const playCoinSound = () => {
  if (!audioCtx) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.type = 'square';
  osc.frequency.setValueAtTime(987.77, audioCtx.currentTime); 
  osc.frequency.setValueAtTime(1318.51, audioCtx.currentTime + 0.1); 
  gain.gain.setValueAtTime(0.05, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
  osc.start();
  osc.stop(audioCtx.currentTime + 0.3);
};

const playLevelClearSound = () => {
  if (!audioCtx) return;
  const notes = [523.25, 659.25, 783.99, 1046.50]; 
  notes.forEach((freq, i) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.type = 'square';
    osc.frequency.value = freq;
    const time = audioCtx.currentTime + (i * 0.15);
    gain.gain.setValueAtTime(0.05, time);
    gain.gain.exponentialRampToValueAtTime(0.01, time + 0.2);
    osc.start(time);
    osc.stop(time + 0.2);
  });
};

const getLevelBlocks = (level, screenWidth, gy) => {
  const cx = screenWidth / 2;
  
  if (level === 1) {
    return [
      { id: 1, x: cx - 190, y: gy - 130, hit: false },
      { id: 2, x: cx - 150, y: gy - 130, hit: false },
      { id: 3, x: cx - 110, y: gy - 130, hit: false },
      // Wider gap for easy jumping
      { id: 4, x: cx + 70, y: gy - 130, hit: false },
      { id: 5, x: cx + 110, y: gy - 130, hit: false },
      { id: 6, x: cx + 150, y: gy - 130, hit: false },
      // Higher middle block
      { id: 7, x: cx - 20, y: gy - 200, hit: false }, 
    ];
  } else if (level === 2) {
    return [
      // Solid platform left
      { id: 8, x: cx - 200, y: gy - 140, hit: false },
      { id: 9, x: cx - 160, y: gy - 140, hit: false },
      { id: 10, x: cx - 120, y: gy - 140, hit: false },
      // Solid platform right
      { id: 11, x: cx + 40, y: gy - 140, hit: false },
      { id: 12, x: cx + 80, y: gy - 140, hit: false },
      { id: 13, x: cx + 120, y: gy - 140, hit: false },
      // High isolated middle block
      { id: 14, x: cx - 20, y: gy - 210, hit: false },
    ];
  } else {
    return [
      // Solid platform left (slightly higher)
      { id: 15, x: cx - 220, y: gy - 150, hit: false },
      { id: 16, x: cx - 180, y: gy - 150, hit: false },
      { id: 17, x: cx - 140, y: gy - 150, hit: false },
      // Solid platform right
      { id: 18, x: cx + 60, y: gy - 150, hit: false },
      { id: 19, x: cx + 100, y: gy - 150, hit: false },
      { id: 20, x: cx + 140, y: gy - 150, hit: false },
      // Highest middle block
      { id: 21, x: cx - 20, y: gy - 220, hit: false },
    ];
  }
};

const getLevelTheme = (level) => {
  if (level === 1) return 'overworld';
  if (level === 2) return 'underground';
  return 'castle';
};

// Advanced hook to process AI-generated sprite sheets and align them perfectly
const useTransparentSprite = (imageUrl) => {
  const [spriteUrl, setSpriteUrl] = useState(null);

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = "Anonymous";
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;
      
      const bgR = data[0], bgG = data[1], bgB = data[2];
      const visited = new Uint8Array(canvas.width * canvas.height);
      
      const matchBg = (x, y) => {
        const i = (y * canvas.width + x) * 4;
        return Math.abs(data[i] - bgR) < 30 && 
               Math.abs(data[i+1] - bgG) < 30 && 
               Math.abs(data[i+2] - bgB) < 30;
      };

      const stack = [[0, 0], [canvas.width - 1, 0], [0, canvas.height - 1], [canvas.width - 1, canvas.height - 1]];
      while(stack.length > 0) {
        const [x, y] = stack.pop();
        if (x < 0 || x >= canvas.width || y < 0 || y >= canvas.height) continue;
        
        const idx = y * canvas.width + x;
        if (visited[idx]) continue;
        visited[idx] = 1;
        
        if (matchBg(x, y)) {
          data[idx * 4 + 3] = 0; // Make transparent
          stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
        }
      }
      
      ctx.putImageData(imageData, 0, 0);
      
      // Phase 2: Find bounding boxes for 4 frames independently to fix AI misalignment
      const frameWidth = Math.floor(canvas.width / 4);
      const frames = [];
      let globalMaxH = 0;

      for (let i = 0; i < 4; i++) {
        let minX = canvas.width, maxX = 0, minY = canvas.height, maxY = 0;
        let found = false;
        
        const startX = i * frameWidth;
        const endX = startX + frameWidth;

        for (let y = 0; y < canvas.height; y++) {
          for (let x = startX; x < endX; x++) {
            if (data[(y * canvas.width + x) * 4 + 3] > 0) { // non-transparent
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
              found = true;
            }
          }
        }
        
        if (found) {
          const charW = maxX - minX + 1;
          const charH = Math.max(1, maxY - minY + 1);
          if (charH > globalMaxH) globalMaxH = charH;
          frames.push({ minX, minY, charW, charH });
        } else {
          frames.push(null);
        }
      }

      // Phase 3: Create perfect normalized 200x80 sprite sheet
      const finalCanvas = document.createElement('canvas');
      const targetW = 50; 
      const targetH = 80;
      finalCanvas.width = targetW * 4;
      finalCanvas.height = targetH;
      const finalCtx = finalCanvas.getContext('2d');

      if (globalMaxH > 0) {
        const scale = 78 / globalMaxH; // scale so tallest fits in 78px
        
        frames.forEach((f, i) => {
          if (f) {
            const scaledW = f.charW * scale;
            const scaledH = f.charH * scale;
            // Center horizontally in its 50px slot
            const drawX = i * targetW + (targetW - scaledW) / 2;
            // Align perfectly to the bottom!
            const drawY = targetH - scaledH; 
            
            finalCtx.drawImage(canvas, f.minX, f.minY, f.charW, f.charH, drawX, drawY, scaledW, scaledH);
          }
        });
      }
      
      setSpriteUrl(finalCanvas.toDataURL());
    };
    img.src = imageUrl;
  }, [imageUrl]);

  return spriteUrl;
};

const GameScreen = ({ onGameComplete }) => {
  const [level, setLevel] = useState(1);
  const [totalHearts, setTotalHearts] = useState(0);
  const [blocks, setBlocks] = useState([]);
  const [spawnedHearts, setSpawnedHearts] = useState([]); 
  const [levelTransition, setLevelTransition] = useState(false);

  const { playBGM, stopMusic } = useAudio();

  useEffect(() => {
    playBGM(level);
    return () => stopMusic();
  }, [level]);

  const containerRef = useRef(null);
  const processedSprite = useTransparentSprite('/player_v4.png');
  
  const state = useRef({
    x: 50,
    y: 0, 
    vx: 0,
    vy: 0,
    isJumping: false,
    keys: { left: false, right: false, up: false }
  });

  const playerRef = useRef(null);
  const frameState = useRef({ frame: 0, timer: 0 });

  useEffect(() => {
    initAudio();
  }, []);

  useEffect(() => {
    // On level change: always reset with brand-new, unbroken blocks
    const gy = getGroundY();
    const freshBlocks = getLevelBlocks(level, window.innerWidth, gy);
    setBlocks(freshBlocks);

    // Reset player position
    state.current.x = 50;
    state.current.y = gy - PLAYER_HEIGHT;
    state.current.vx = 0;
    state.current.vy = 0;
    state.current.isJumping = false;

    // Handle screen rotation/resize: update block POSITIONS only, preserve hit state
    const handleResize = () => {
      const newWidth = window.innerWidth;
      const newGy = getGroundY();
      const positionRef = getLevelBlocks(level, newWidth, newGy);
      
      setBlocks(prevBlocks => {
        if (!prevBlocks || prevBlocks.length === 0) return positionRef;
        return prevBlocks.map((b, i) => ({
          ...b, // preserves hit state of current level
          x: positionRef[i] ? positionRef[i].x : b.x,
          y: positionRef[i] ? positionRef[i].y : b.y
        }));
      });

      // Snap player to new ground if they were on it
      if (state.current.y >= newGy - PLAYER_HEIGHT) {
        state.current.y = newGy - PLAYER_HEIGHT;
      }
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, [level]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      initAudio();
      if (e.key === 'ArrowLeft' || e.key === 'a') state.current.keys.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd') state.current.keys.right = true;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === ' ') {
        if (!state.current.isJumping) playJumpSound();
        state.current.keys.up = true;
      }
    };

    const handleKeyUp = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') state.current.keys.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd') state.current.keys.right = false;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === ' ') state.current.keys.up = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    let animationFrameId;

    const gameLoop = () => {
      if (levelTransition) {
         animationFrameId = requestAnimationFrame(gameLoop);
         return;
      }

      const s = state.current;
      const gy = getGroundY();
      
      let moving = false;
      if (s.keys.left) { s.vx = -MOVE_SPEED; moving = true; }
      else if (s.keys.right) { s.vx = MOVE_SPEED; moving = true; }
      else s.vx = 0;

      if (s.keys.up && !s.isJumping) {
        s.vy = JUMP_FORCE;
        s.isJumping = true;
      }

      s.vy += GRAVITY;
      
      let nx = s.x + s.vx;
      let ny = s.y + s.vy;

      // Extreme safety clamping
      if (isNaN(nx) || !isFinite(nx)) nx = 50;
      if (isNaN(ny) || !isFinite(ny)) ny = gy - PLAYER_HEIGHT;

      if (nx < 0) nx = 0;
      if (nx > window.innerWidth - PLAYER_WIDTH) nx = window.innerWidth - PLAYER_WIDTH;

      if (ny >= gy - PLAYER_HEIGHT) {
        ny = gy - PLAYER_HEIGHT;
        s.vy = 0;
        s.isJumping = false;
      }

      // --- Separate X and Y axis collision detection (Mario-style) ---
      setBlocks(prevBlocks => {
        let blocksChanged = false;
        let newBlocks = [...prevBlocks];

        for (let i = 0; i < newBlocks.length; i++) {
          const b = newBlocks[i];
          if (!b || typeof b.x !== 'number') continue;

          // Check X-axis collision (horizontal, using new nx but old s.y)
          const overlapX = nx < b.x + BLOCK_SIZE && nx + PLAYER_WIDTH > b.x;
          const overlapY_current = s.y < b.y + BLOCK_SIZE && s.y + PLAYER_HEIGHT > b.y;
          
          if (overlapX && overlapY_current) {
            // Player was already overlapping vertically - horizontal push-back
            nx = s.x;
          }
          
          // Check Y-axis collision (vertical, using resolved nx and new ny)
          const overlapX_resolved = nx < b.x + BLOCK_SIZE && nx + PLAYER_WIDTH > b.x;
          const overlapY_new = ny < b.y + BLOCK_SIZE && ny + PLAYER_HEIGHT > b.y;
          
          if (overlapX_resolved && overlapY_new) {
            if (s.vy < 0) {
              // Moving UP - hit the block from below! This is always a block break.
              ny = b.y + BLOCK_SIZE;
              s.vy = 0;
              if (!b.hit) {
                b.hit = true;
                blocksChanged = true;
                handleBlockHit(b.x, b.y);
              }
            } else if (s.vy >= 0) {
              // Moving DOWN or stationary - land on top of block
              ny = b.y - PLAYER_HEIGHT;
              s.vy = 0;
              s.isJumping = false;
            }
          }
        }
        return blocksChanged ? newBlocks : prevBlocks;
      });


      s.x = nx;
      s.y = ny;

      if (playerRef.current) {
        // Apply position using left/top to avoid transform conflicts
        playerRef.current.style.left = `${Math.round(s.x)}px`;
        playerRef.current.style.top = `${Math.round(s.y)}px`;
        
        // Flip character based on direction
        if (s.vx < 0) playerRef.current.style.transform = 'scaleX(-1)';
        else if (s.vx > 0) playerRef.current.style.transform = 'scaleX(1)';
        
        // Custom JS sprite animation logic (bypasses CSS keyframe issues)
        if (moving && !s.isJumping) {
          frameState.current.timer++;
          if (frameState.current.timer > 6) { // change frame every 6 ticks
            frameState.current.frame = (frameState.current.frame + 1) % 4;
            frameState.current.timer = 0;
          }
        } else {
          frameState.current.frame = 0; // idle frame
          frameState.current.timer = 0;
        }

        // Apply sprite frame
        // Assuming 4 frames in a strip. We move background-position horizontally.
        playerRef.current.style.backgroundPosition = `-${frameState.current.frame * PLAYER_WIDTH}px 0`;
      }

      animationFrameId = requestAnimationFrame(gameLoop);
    };

    animationFrameId = requestAnimationFrame(gameLoop);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      cancelAnimationFrame(animationFrameId);
    };
  }, [level, levelTransition]);

  const handleBlockHit = useCallback((x, y) => {
    playCoinSound();
    
    const heartId = Date.now();
    setSpawnedHearts(prev => [...prev, { id: heartId, x, y: y - BLOCK_SIZE }]);
    
    setTotalHearts(prev => {
      const newTotal = prev + 1;
      
      if (newTotal === level * 7) {
        playLevelClearSound();
        if (level < 3) {
          triggerLevelTransition(level + 1);
        } else {
          setTimeout(() => onGameComplete(), 1500);
        }
      }
      return newTotal;
    });

    setTimeout(() => {
      setSpawnedHearts(prev => prev.filter(h => h.id !== heartId));
    }, 1000);
  }, [level, onGameComplete]);

  const triggerLevelTransition = (nextLevel) => {
    setLevelTransition(true);
    setTimeout(() => {
      setLevel(nextLevel);
      setLevelTransition(false);
    }, 2000);
  };

  const handleBtnDown = (key) => { 
    initAudio();
    if (key === 'up' && !state.current.isJumping) playJumpSound();
    state.current.keys[key] = true; 
  };
  const handleBtnUp = (key) => { state.current.keys[key] = false; };

  return (
    <div className={`game-screen theme-${getLevelTheme(level)}`} ref={containerRef}>
      
      {/* Portrait mode warning overlay */}
      <div className="portrait-overlay">
        <h2>Rotate Device</h2>
        <p>Landscape mode required.</p>
      </div>

      <div className="game-hud">
        <div className="hearts-counter">
          <Heart fill="#e52521" color="#e52521" size={24} />
          <span>x {totalHearts} / 21</span>
        </div>
        <div className="level-indicator">
          World {level}-1
        </div>
      </div>

      <div className="game-world">
        <div className="ground" style={{ top: '80%' }} />
        
        {blocks.map(b => (
          <div 
            key={b.id} 
            className={`question-block ${b.hit ? 'hit' : ''}`}
            style={{ left: b.x, top: b.y, width: BLOCK_SIZE, height: BLOCK_SIZE }}
          >
            {!b.hit ? '?' : ''}
          </div>
        ))}

        <div 
          ref={playerRef} 
          className="player-sprite"
          style={{ 
            width: PLAYER_WIDTH, 
            height: PLAYER_HEIGHT,
            backgroundImage: processedSprite ? `url(${processedSprite})` : 'none',
            backgroundSize: '200px 80px' // perfectly mapped to our new 200x80 canvas
          }}
        />

        <AnimatePresence>
          {spawnedHearts.map(h => (
            <motion.div
              key={h.id}
              className="spawned-heart"
              style={{ left: h.x + 8, top: h.y }}
              initial={{ y: 0, opacity: 1, scale: 0.5 }}
              animate={{ y: -50, opacity: 0, scale: 1.5 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1 }}
            >
              <Heart fill="#e52521" color="#e52521" size={24} />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {levelTransition && (
          <motion.div 
            className="level-transition-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <h1>World {level + 1}-1</h1>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mobile-controls visible-always">
        <div className="d-pad">
          <button 
            onPointerDown={(e) => { e.preventDefault(); handleBtnDown('left'); }}
            onPointerUp={(e) => { e.preventDefault(); handleBtnUp('left'); }}
            onPointerLeave={(e) => { e.preventDefault(); handleBtnUp('left'); }}
            onPointerCancel={(e) => { e.preventDefault(); handleBtnUp('left'); }}
            onTouchStart={(e) => { e.preventDefault(); handleBtnDown('left'); }}
            onTouchEnd={(e) => { e.preventDefault(); handleBtnUp('left'); }}
          ><ChevronLeft /></button>
          <button 
            onPointerDown={(e) => { e.preventDefault(); handleBtnDown('right'); }}
            onPointerUp={(e) => { e.preventDefault(); handleBtnUp('right'); }}
            onPointerLeave={(e) => { e.preventDefault(); handleBtnUp('right'); }}
            onPointerCancel={(e) => { e.preventDefault(); handleBtnUp('right'); }}
            onTouchStart={(e) => { e.preventDefault(); handleBtnDown('right'); }}
            onTouchEnd={(e) => { e.preventDefault(); handleBtnUp('right'); }}
          ><ChevronRight /></button>
        </div>
        <div className="action-pad">
          <button 
            className="jump-btn"
            onPointerDown={(e) => { e.preventDefault(); handleBtnDown('up'); }}
            onPointerUp={(e) => { e.preventDefault(); handleBtnUp('up'); }}
            onPointerLeave={(e) => { e.preventDefault(); handleBtnUp('up'); }}
            onPointerCancel={(e) => { e.preventDefault(); handleBtnUp('up'); }}
            onTouchStart={(e) => { e.preventDefault(); handleBtnDown('up'); }}
            onTouchEnd={(e) => { e.preventDefault(); handleBtnUp('up'); }}
          ><ArrowUp /></button>
        </div>
      </div>

    </div>
  );
};

export default GameScreen;
