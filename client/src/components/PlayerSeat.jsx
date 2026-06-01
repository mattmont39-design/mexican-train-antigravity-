import React from 'react';
import { PIP_COLORS } from './DominoTile';

export const PlayerSeat = ({ 
  player, 
  isActive, 
  trainOpen, 
  trainLength = 0, 
  style = {},
  isMe = false 
}) => {
  const { name, hand, score, difficulty } = player;
  
  // Calculate hand size (tile count)
  const handSize = hand ? hand.length : 0;

  // Visual difficulty color
  const diffColor = difficulty === 'hard' 
    ? '#e74c3c' 
    : (difficulty === 'medium' ? '#f39c12' : '#2ecc71');

  return (
    <div 
      className="opponent-seat glass-panel" 
      style={{
        padding: '10px 14px',
        width: '130px',
        border: isActive ? '2px solid var(--gold-accent)' : '1px solid var(--glass-border)',
        boxShadow: isActive ? '0 0 15px var(--gold-glow)' : '0 4px 10px rgba(0,0,0,0.5)',
        transform: 'translate(-50%, -50%)',
        textAlign: 'center',
        ...style
      }}
    >
      {/* Turn Indicator Dot */}
      {isActive && (
        <div style={{
          position: 'absolute',
          top: '-6px',
          left: '50%',
          transform: 'translateX(-50%)',
          backgroundColor: 'var(--gold-accent)',
          color: '#110d0c',
          fontSize: '0.65rem',
          fontWeight: '800',
          padding: '2px 8px',
          borderRadius: '10px',
          boxShadow: '0 0 8px var(--gold-accent)',
          textTransform: 'uppercase'
        }}>
          Active
        </div>
      )}

      {/* Name and AI Badge */}
      <div style={{ fontWeight: '700', fontSize: '0.9rem', marginBottom: '4px', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
        {name}
      </div>

      {!isMe && (
        <div style={{ 
          fontSize: '0.65rem', 
          color: diffColor, 
          textTransform: 'uppercase', 
          fontWeight: '800', 
          marginBottom: '6px',
          letterSpacing: '0.5px'
        }}>
          {difficulty} AI
        </div>
      )}

      {isMe && (
        <div style={{ 
          fontSize: '0.65rem', 
          color: 'var(--gold-accent)', 
          textTransform: 'uppercase', 
          fontWeight: '800', 
          marginBottom: '6px',
          letterSpacing: '0.5px'
        }}>
          You
        </div>
      )}

      {/* Stats Grid */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: '1fr 1fr', 
        gap: '6px', 
        borderTop: '1px solid rgba(255,255,255,0.1)',
        paddingTop: '6px',
        fontSize: '0.8rem' 
      }}>
        {/* Hand Size (hidden if human since it is in their tray, but shown as count for AI) */}
        <div>
          <div style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase' }}>Tiles</div>
          <div style={{ fontWeight: '600', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '3px' }}>
            <span style={{ 
              display: 'inline-block',
              width: '8px',
              height: '14px',
              backgroundColor: '#fff',
              borderRadius: '1.5px',
              border: '1px solid #777'
            }} />
            {handSize}
          </div>
        </div>

        {/* Cumulative Score */}
        <div>
          <div style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase' }}>Score</div>
          <div style={{ fontWeight: '600', color: score > 0 ? '#e74c3c' : '#2ecc71' }}>{score}</div>
        </div>
      </div>

      {/* Train Status Marker */}
      <div style={{
        marginTop: '6px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '5px',
        fontSize: '0.7rem'
      }}>
        <span 
          style={{
            display: 'inline-block',
            width: '8px',
            height: '8px',
            borderRadius: '50%',
            backgroundColor: trainOpen ? 'var(--gold-accent)' : 'rgba(255,255,255,0.15)',
            boxShadow: trainOpen ? '0 0 6px var(--gold-accent)' : 'none'
          }} 
        />
        <span style={{ color: trainOpen ? 'var(--gold-accent)' : 'rgba(255,255,255,0.4)', fontWeight: trainOpen ? '700' : '400' }}>
          {trainOpen ? 'Open Train 🚂' : 'Closed Train'}
        </span>
      </div>
    </div>
  );
};
