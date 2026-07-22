import React from 'react';
import { motion } from 'framer-motion';
import { Heart, Star, Sparkles } from 'lucide-react';
import confetti from 'canvas-confetti';
import './MainScreen.css';

const MainScreen = () => {
  // Trigger confetti when main screen mounts
  React.useEffect(() => {
    const duration = 3000;
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

    const randomInRange = (min, max) => Math.random() * (max - min) + min;

    const interval = setInterval(function() {
      const timeLeft = animationEnd - Date.now();

      if (timeLeft <= 0) {
        return clearInterval(interval);
      }

      const particleCount = 50 * (timeLeft / duration);
      confetti({
        ...defaults, particleCount,
        origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 }
      });
      confetti({
        ...defaults, particleCount,
        origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 }
      });
    }, 250);

    return () => clearInterval(interval);
  }, []);

  const placeholders = [
    { id: 1, title: 'Our First Adventure', size: 'large' },
    { id: 2, title: 'That Crazy Night', size: 'medium' },
    { id: 3, title: 'Endless Laughs', size: 'small' },
    { id: 4, title: 'Coffee Dates', size: 'medium' },
    { id: 5, title: 'Roadtrip Memories', size: 'large' },
    { id: 6, title: 'Just Us', size: 'small' },
  ];

  return (
    <motion.div 
      className="main-screen"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 1.5 }}
    >
      <header className="hero">
        <motion.div 
          className="stars-container"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1, duration: 2 }}
        >
          <Sparkles className="sparkle s1" size={24} />
          <Star className="star s2" size={16} />
          <Heart className="heart s3" size={20} />
        </motion.div>
        
        <motion.h1 
          className="hero-title"
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.5, duration: 1, type: "spring" }}
        >
          Happy Birthday!
        </motion.h1>
        
        <motion.p 
          className="hero-subtitle"
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.8, duration: 1 }}
        >
          To the most amazing person in the world. <br/> Here's to all our memories and the ones yet to come.
        </motion.p>
      </header>

      <section className="gallery">
        <div className="grid">
          {placeholders.map((item, index) => (
            <motion.div 
              key={item.id}
              className={`photo-card ${item.size} glass-panel`}
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1, duration: 0.8 }}
              whileHover={{ y: -10, scale: 1.02 }}
            >
              <div className="photo-placeholder">
                <div className="placeholder-content">
                  <span className="add-photo-icon">+</span>
                  <p>Photo goes here</p>
                </div>
              </div>
              <div className="photo-caption">
                <h3>{item.title}</h3>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      <footer className="footer">
        <p>Made with <Heart size={14} fill="var(--accent-gold)" color="var(--accent-gold)" className="inline-heart"/> for you.</p>
      </footer>
    </motion.div>
  );
};

export default MainScreen;
