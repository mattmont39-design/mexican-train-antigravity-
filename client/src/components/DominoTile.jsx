import React from 'react';

// Color palette for pips/numbers based on value
export const PIP_COLORS = {
  0: '#b0a695', // Faded warm gray for Blank (0)
  1: '#3498db', // Blue
  2: '#2ecc71', // Green
  3: '#e74c3c', // Red
  4: '#2c3e50', // Dark Blue
  5: '#d35400', // Orange
  6: '#9b59b6', // Purple
  7: '#1abc9c', // Teal
  8: '#ff69b4', // Pink
  9: '#27ae60', // Dark Green
  10: '#f39c12', // Orange-Yellow
  11: '#8e44ad', // Violet
  12: '#c0392b'  // Crimson Gold
};

const DominoHalf = ({ value, highlighted = false }) => {
  const color = PIP_COLORS[value] || '#2c2921';
  const isZero = value === 0;

  return (
    <div 
      className="domino-half" 
      style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center',
        background: highlighted ? 'rgba(212, 175, 55, 0.22)' : 'transparent',
        boxShadow: highlighted ? 'inset 0 0 10px rgba(212, 175, 55, 0.5)' : 'none',
        borderRadius: highlighted ? '4px' : '0',
        transition: 'all 0.3s ease',
        border: highlighted ? '1px solid rgba(212, 175, 55, 0.4)' : 'none',
        margin: highlighted ? '1px' : '0'
      }}
    >
      <span style={{ 
        fontSize: '1.45rem', 
        fontWeight: '800', 
        color: isZero ? 'rgba(176, 166, 149, 0.25)' : color, // Highly transparent warm gray for zero
        fontFamily: "'Outfit', sans-serif",
        textShadow: highlighted 
          ? '0 0 8px rgba(212, 175, 55, 0.8), 1px 1px 2px rgba(0,0,0,0.3)' 
          : (isZero ? 'none' : '1px 1px 2px rgba(0,0,0,0.2)'),
        transform: highlighted ? 'scale(1.18)' : 'none',
        transition: 'all 0.3s ease'
      }}>
        {value}
      </span>
    </div>
  );
};

export const getBackingStyle = (theme) => {
  if (theme === 'carbon') {
    return {
      background: 'repeating-linear-gradient(45deg, #151515, #151515 2px, #252525 2px, #252525 4px)',
      border: '1.5px solid #333'
    };
  }
  if (theme === 'purple') {
    return {
      background: 'linear-gradient(135deg, #6200ea 0%, #2a0066 100%)',
      border: '1.5px solid #7c4dff'
    };
  }
  if (theme === 'jade') {
    return {
      background: 'linear-gradient(135deg, #00796b 0%, #00332c 100%)',
      border: '1.5px solid #00bfa5'
    };
  }
  // wood classic
  return {
    background: 'linear-gradient(135deg, #422517 0%, #22120b 100%)',
    border: '1.5px solid #582f1b'
  };
};

export const DominoTile = ({ 
  tile, 
  onClick, 
  selected = false, 
  horizontal = false, 
  shake = false,
  scale = 1,
  backingTheme = 'wood',
  highlightSecondHalf = false,
  style = {} 
}) => {
  if (!tile) return null;
  const [val1, val2] = tile;

  const handleClick = (e) => {
    e.stopPropagation();
    if (onClick) onClick();
  };

  const wrapperStyle = {
    transform: horizontal 
      ? `rotate(90deg) scale(${scale})` 
      : `scale(${scale})`,
    ...style
  };

  return (
    <div 
      className={`domino-tile ${selected ? 'selected' : ''} ${shake ? 'shake-animation' : ''}`}
      onClick={handleClick}
      style={wrapperStyle}
    >
      <DominoHalf value={val1} highlighted={false} />
      <div className="domino-divider" />
      <DominoHalf value={val2} highlighted={highlightSecondHalf} />
      
      {/* Themed Backing Layer */}
      <div 
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          borderRadius: '6px',
          transform: 'translateZ(-2px)',
          boxShadow: '-1px 1px 2px rgba(0,0,0,0.5)',
          pointerEvents: 'none',
          ...getBackingStyle(backingTheme)
        }}
      />
    </div>
  );
};
