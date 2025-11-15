const Card = ({ children, className = '', glowColor = 'primary', ...props }) => {
  const glowClass = {
    primary: 'shadow-glow',
    blue: 'shadow-glow-blue',
    pink: 'shadow-glow-pink'
  }[glowColor] || 'shadow-glow';

  return (
    <div
      className={`bg-card border border-primary/20 rounded-lg p-6 backdrop-blur-sm ${glowClass} transition-all hover:border-primary/40 ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

export default Card;








