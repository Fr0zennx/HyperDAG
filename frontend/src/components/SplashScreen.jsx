import { useState, useEffect } from 'react';
import './SplashScreen.css';

const SplashScreen = ({ onComplete }) => {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    // Logo animation tamamlandıktan sonra fade out
    const timer = setTimeout(() => {
      setIsVisible(false);
      setTimeout(() => {
        onComplete?.();
      }, 800); // Fade out süresi
    }, 4000); // 4 saniye göster

    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <div className={`splash-screen ${!isVisible ? 'fade-out' : ''}`}>
      {/* Logo Container */}
      <div className="splash-content">
        <div className="splash-logo">
          <div className="logo-icon">H</div>
          <div className="logo-text-container">
            <h1 className="logo-text">
              <span className="logo-hyper">Hyper</span>
              <span className="logo-dag">DAG</span>
            </h1>
            <p className="logo-subtitle">DeFi Lending Protocol</p>
          </div>
        </div>
        
        <div className="splash-loading">
          <div className="loading-bar">
            <div className="loading-progress"></div>
          </div>
          <p className="loading-text">Initializing Protocol...</p>
        </div>
      </div>

      {/* Animated Background */}
      <div className="splash-bg">
        <div className="bg-grid"></div>
        <div className="bg-gradient"></div>
        
        {/* Clouds */}
        <div className="clouds-container">
          <div className="cloud cloud-1"></div>
          <div className="cloud cloud-2"></div>
          <div className="cloud cloud-3"></div>
          <div className="cloud cloud-4"></div>
        </div>
        
        {/* Diagonal Light Beam */}
        <div className="light-beam"></div>
      </div>
    </div>
  );
};

export default SplashScreen;

