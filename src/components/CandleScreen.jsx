import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Mic, MicOff } from 'lucide-react';
import './CandleScreen.css';

const CandleScreen = ({ onBlowOut }) => {
  const [micActive, setMicActive] = useState(false);
  const [micPermission, setMicPermission] = useState('prompt');
  const [blownOut, setBlownOut] = useState(false);
  
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const microphoneRef = useRef(null);
  const requestRef = useRef(null);
  const blowDurationRef = useRef(0);
  const startTimeRef = useRef(0);

  const startMic = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        }
      });
      setMicPermission('granted');
      setMicActive(true);

      const AudioContext = window.AudioContext || window.webkitAudioContext;
      audioContextRef.current = new AudioContext();
      analyserRef.current = audioContextRef.current.createAnalyser();
      analyserRef.current.fftSize = 256;
      analyserRef.current.smoothingTimeConstant = 0.8;

      microphoneRef.current = audioContextRef.current.createMediaStreamSource(stream);
      microphoneRef.current.connect(analyserRef.current);

      startTimeRef.current = Date.now();
      detectBlow();
    } catch (err) {
      console.error('Microphone access denied:', err);
      setMicPermission('denied');
    }
  };

  const detectBlow = () => {
    if (!analyserRef.current || blownOut) return;

    const bufferLength = analyserRef.current.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    analyserRef.current.getByteFrequencyData(dataArray);

    let sum = 0;
    for (let i = 0; i < 30; i++) {
      sum += dataArray[i];
    }
    const average = sum / 30;

    // Ignore the first 500ms to avoid the "click" sound of pressing the button
    if (Date.now() - startTimeRef.current > 500) {
      // Require the sound to be loud enough (130) and sustained for at least 15 frames (~250ms)
      if (average > 130) {
        blowDurationRef.current += 1;
        if (blowDurationRef.current > 15) {
          handleBlowOut();
          return; // Stop the loop
        }
      } else {
        // Reset the counter if the sound drops (was just a quick spike/pop)
        blowDurationRef.current = 0;
      }
    }

    requestRef.current = requestAnimationFrame(detectBlow);
  };

  const handleBlowOut = () => {
    if (blownOut) return;
    setBlownOut(true);
    if (requestRef.current) cancelAnimationFrame(requestRef.current);
    
    if (microphoneRef.current) {
      microphoneRef.current.mediaStream.getTracks().forEach(track => track.stop());
    }

    setTimeout(() => {
      onBlowOut();
    }, 1500); 
  };

  useEffect(() => {
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
      if (audioContextRef.current) audioContextRef.current.close();
    };
  }, []);

  return (
    <motion.div 
      className="candle-screen"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ scale: 5, opacity: 0, filter: 'blur(10px)', transition: { duration: 1 } }}
    >
      <div className="content-container">
        <motion.h1 
          className="title"
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.5, duration: 1 }}
        >
          Make A Wish<br/>Press Start!
        </motion.h1>

        <div className="cake-container">
          <div className="cake-bottom"></div>
          <div className="cake-top">
            <div className="icing"></div>
          </div>
          <div className="candle"></div>
          {!blownOut && (
            <motion.div 
              className="flame"
              animate={{
                scale: [1, 1.2, 0.9, 1.1, 1],
                y: [0, -2, 1, -1, 0]
              }}
              transition={{ duration: 0.5, repeat: Infinity, repeatType: "reverse" }}
            />
          )}
        </div>

        {!micActive && micPermission !== 'denied' && (
          <motion.button 
            className="mic-button"
            onClick={startMic}
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 1 }}
          >
            <Mic size={20} />
            <span>Enable Mic</span>
          </motion.button>
        )}

        {micActive && !blownOut && (
          <motion.div className="instruction" animate={{ opacity: [1, 0.5, 1] }} transition={{ repeat: Infinity, duration: 1 }}>
            BLOW INTO MIC!
          </motion.div>
        )}

        {micPermission === 'denied' && (
          <div className="instruction error">
            NO MIC ACCESS
            <button className="fallback-button" onClick={handleBlowOut}>
              CLICK TO START
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default CandleScreen;
