import React from 'react';
import { DominoTile } from './DominoTile';

export const TrainLine = ({ 
  train, 
  trainId, 
  seatPos, 
  engineVal, 
  isOpen, 
  isValidTarget, 
  onPlay,
  backingTheme = 'wood',
  isMexican = false,
  stagger = false
}) => {
  // Center hub coordinates of the felt table
  const hubX = 50;
  const hubY = 40;

  // Destination coordinates (where the train is pointing)
  const destX = seatPos ? seatPos.x : 20; // Default left-ish for Mexican Train
  const destY = seatPos ? seatPos.y : 40;

  // Calculate direction vector
  const dx = destX - hubX;
  const dy = destY - hubY;
  const len = Math.sqrt(dx * dx + dy * dy);
  
  // Unit vector
  const ux = len > 0 ? dx / len : -1;
  const uy = len > 0 ? dy / len : 0;

  // Calculate rotation angle in degrees for the domino tiles in this chain
  const angleRad = Math.atan2(dy, dx);
  const angleDeg = (angleRad * 180) / Math.PI;

  const totalTiles = train.length;
  // Compress train dominoes dynamically so they never leave the table felt
  const step = Math.min(4.5, 24 / Math.max(1, totalTiles));

  // When clicked, try to play on this train
  const handleClick = (e) => {
    e.stopPropagation();
    if (isValidTarget && onPlay) {
      onPlay(trainId);
    }
  };

  return (
    <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
      
      {/* 1. Draw SVG Connection Path (Glow line) */}
      <svg style={{ position: 'absolute', width: '100%', height: '100%', top: 0, left: 0, pointerEvents: 'none' }}>
        <line
          x1={`${hubX}%`}
          y1={`${hubY}%`}
          x2={`${destX}%`}
          y2={`${destY}%`}
          stroke={isValidTarget ? 'var(--gold-accent)' : 'rgba(255, 255, 255, 0.08)'}
          strokeWidth={isValidTarget ? 3 : 1.5}
          strokeDasharray={isValidTarget ? '5,5' : 'none'}
          style={{
            transition: 'all 0.3s ease',
            filter: isValidTarget ? 'drop-shadow(0 0 5px var(--gold-accent))' : 'none'
          }}
        />
      </svg>

      {/* 2. Render ONLY the Domino Tile currently in play (last tile in the train) */}
      {train.length > 0 && (() => {
        const lastTile = train[train.length - 1];
        const distancePercent = stagger ? 17.5 : 13; // Radial stagger prevents dominoes from overlapping on dense boards

        // Calculate absolute position on the felt
        const posX = hubX + ux * distancePercent;
        const posY = hubY + uy * distancePercent;

        // Rotate tile to align with the train vector
        const tileRotation = angleDeg - 90;

        return (
          <div
            style={{
              position: 'absolute',
              left: `${posX}%`,
              top: `${posY}%`,
              transform: `translate(-50%, -50%) rotate(${tileRotation}deg) scale(0.42)`,
              transformOrigin: 'center center',
              zIndex: 20,
              filter: 'drop-shadow(0 3px 6px rgba(0,0,0,0.6))',
              pointerEvents: 'none',
              transition: 'all 0.3s ease'
            }}
          >
            <DominoTile 
              tile={lastTile} 
              backingTheme={backingTheme} 
              highlightSecondHalf={true} 
            />
          </div>
        );
      })()}

      {/* 3. Train Target / End Chip Button (Interactive Area) */}
      {/* Positioned in front of the domino in play (further down the line) or closer if train is empty */}
      {(() => {
        const markerDistance = totalTiles > 0 ? (stagger ? 26.5 : 21) : 12; // Radial stagger prevents tokens/markers from overlapping
        const markerX = hubX + ux * markerDistance;
        const markerY = hubY + uy * markerDistance;

        return (
          <div
            onClick={handleClick}
            className={isValidTarget ? 'train-hub-glow' : ''}
            style={{
              position: 'absolute',
              left: `${markerX}%`,
              top: `${markerY}%`,
              transform: 'translate(-50%, -50%)',
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              backgroundColor: isValidTarget 
                ? 'rgba(46, 204, 113, 0.85)' 
                : (isOpen || isMexican ? 'rgba(229, 184, 66, 0.2)' : 'rgba(0,0,0,0.4)'),
              border: isValidTarget 
                ? '2px solid #fff' 
                : (isOpen || isMexican ? '2px solid var(--gold-accent)' : '1px solid rgba(255,255,255,0.2)'),
              boxShadow: isValidTarget 
                ? '0 0 15px #2ecc71' 
                : (isOpen ? '0 0 8px var(--gold-accent)' : 'none'),
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: isValidTarget ? 'pointer' : 'default',
              pointerEvents: 'auto',
              zIndex: 50,
              transition: 'all 0.3s ease',
              color: '#fff',
              fontSize: '0.85rem'
            }}
          >
            {isValidTarget ? (
              // Click to play indicator
              <span style={{ fontWeight: 'bold', fontSize: '0.75rem', animation: 'pulse-glow 1s infinite' }}>✓</span>
            ) : isMexican ? (
              // Mexican Train Logo
              <span>🚂</span>
            ) : isOpen ? (
              // Open Train Copper Penny Marker
              <div 
                style={{
                  width: '26px',
                  height: '26px',
                  borderRadius: '50%',
                  background: 'radial-gradient(circle, #e59866 0%, #b85d2c 60%, #873e15 100%)',
                  border: '1.5px solid #f5b085',
                  boxShadow: '0 3px 6px rgba(0,0,0,0.6), inset 0 1px 1px rgba(255,255,255,0.3), 0 0 8px rgba(184, 93, 44, 0.5)',
                  color: '#fff',
                  fontSize: '0.65rem',
                  fontWeight: '900',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textShadow: '0.5px 0.5px 0.5px #000',
                  userSelect: 'none'
                }}
                title="Open Train (Penny Marker)"
              >
                1¢
              </div>
            ) : (
              // Closed Train Dot
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: 'rgba(255,255,255,0.3)' }} />
            )}
          </div>
        );
      })()}
    </div>
  );
};
