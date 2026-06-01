import React, { useState } from 'react';

export const GameLobby = ({ 
  roomId, 
  players, 
  playerId, 
  onAddAI, 
  onRemovePlayer, 
  onStartGame, 
  onExitLobby 
}) => {
  const [selectedDifficulty, setSelectedDifficulty] = useState('medium');
  const me = players.find(p => p.id === playerId);
  const isHost = me ? me.isHost : false;

  const handleAddAI = () => {
    if (onAddAI) {
      onAddAI(selectedDifficulty);
    }
  };

  return (
    <div 
      className="glass-panel" 
      style={{
        width: '540px',
        padding: '30px',
        border: '2px solid var(--gold-accent)',
        borderRadius: '16px',
        boxShadow: '0 10px 40px rgba(0,0,0,0.8)',
        display: 'flex',
        flexDirection: 'column',
        gap: '20px'
      }}
    >
      {/* Header */}
      <div style={{ textAlign: 'center', borderBottom: '1.5px solid rgba(229,184,66,0.3)', paddingBottom: '15px' }}>
        <h1 className="wood-title" style={{ fontSize: '2.2rem', marginBottom: '5px' }}>
          Casino Lobby
        </h1>
        <p style={{ fontSize: '1rem', color: 'rgba(255,255,255,0.6)' }}>
          Room Pin: <strong style={{ color: 'var(--gold-accent)', fontSize: '1.2rem', letterSpacing: '1px' }}>{roomId}</strong>
        </p>
      </div>

      {/* Slots List */}
      <div>
        <h3 style={{ fontSize: '0.9rem', color: 'var(--gold-accent)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '10px' }}>
          Seat Occupancy ({players.length} / 8)
        </h3>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '240px', overflowY: 'auto', paddingRight: '4px' }}>
          {players.map((p, idx) => (
            <div 
              key={p.id} 
              className="glass-panel"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '10px 16px',
                border: p.isHost ? '1px solid var(--gold-accent)' : '1px solid rgba(255,255,255,0.06)',
                background: p.id === playerId ? 'rgba(255,255,255,0.04)' : 'transparent'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ fontSize: '1rem' }}>
                  {p.isAI ? '🤖' : (p.isHost ? '👑' : '👤')}
                </span>
                <span style={{ fontWeight: p.id === playerId ? 'bold' : 'normal' }}>
                  {p.name} {p.id === playerId && ' (You)'}
                </span>
                {p.isAI && (
                  <span style={{ 
                    fontSize: '0.65rem', 
                    padding: '2px 6px', 
                    borderRadius: '4px', 
                    backgroundColor: 'rgba(229,184,66,0.1)', 
                    color: 'var(--gold-accent)',
                    fontWeight: '800',
                    textTransform: 'uppercase'
                  }}>
                    {p.difficulty} AI
                  </span>
                )}
              </div>

              {/* Host Controls */}
              {isHost && (
                <div>
                  {!p.isHost && (
                    <button 
                      style={{
                        backgroundColor: 'transparent',
                        border: 'none',
                        color: '#e74c3c',
                        cursor: 'pointer',
                        fontSize: '0.8rem',
                        fontWeight: '700',
                        textTransform: 'uppercase',
                        padding: '4px 8px'
                      }}
                      onClick={() => onRemovePlayer(p.id)}
                    >
                      Kick
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* AI Config Panel (Host only) */}
      {isHost && players.length < 8 && (
        <div 
          className="glass-panel"
          style={{
            padding: '15px',
            background: 'rgba(0,0,0,0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px'
          }}
        >
          <div>
            <div style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.6)', marginBottom: '4px' }}>Add AI Opponent</div>
            <select 
              value={selectedDifficulty}
              onChange={(e) => setSelectedDifficulty(e.target.value)}
              style={{
                background: 'var(--wood-dark)',
                border: '1.5px solid var(--gold-accent)',
                color: 'var(--gold-accent)',
                padding: '6px 12px',
                borderRadius: '4px',
                fontSize: '0.85rem',
                fontWeight: '600',
                outline: 'none',
                cursor: 'pointer'
              }}
            >
              <option value="easy">Easy AI</option>
              <option value="medium">Medium AI</option>
              <option value="hard">Hard AI</option>
            </select>
          </div>

          <button 
            className="casino-btn" 
            style={{ fontSize: '0.8rem', padding: '8px 16px' }}
            onClick={handleAddAI}
          >
            + Seat AI
          </button>
        </div>
      )}

      {/* Action Footer */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '10px' }}>
        {isHost ? (
          <button 
            className="casino-btn casino-btn-gold" 
            style={{ padding: '14px 20px', fontSize: '1.1rem', width: '100%' }}
            onClick={onStartGame}
            disabled={players.length < 2}
          >
            Start Domino Match 🎲
          </button>
        ) : (
          <div style={{ textAlign: 'center', color: 'var(--gold-accent)', fontStyle: 'italic', padding: '10px 0', animation: 'pulse-glow 1.5s infinite' }}>
            Waiting for host to start the game...
          </div>
        )}

        <button 
          className="casino-btn" 
          style={{ width: '100%', padding: '10px 20px', fontSize: '0.9rem' }}
          onClick={onExitLobby}
        >
          Leave Lobby
        </button>
      </div>
    </div>
  );
};
