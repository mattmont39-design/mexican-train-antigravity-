import React, { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { GameLobby } from './components/GameLobby';
import { CasinoTable } from './components/CasinoTable';
import { DominoHand } from './components/DominoHand';
import { 
  initializeGame, 
  reduceGameState, 
  startNextRound, 
  getValidMovesForPlayer 
} from './utils/gameEngine';
import { getAIDecision } from './utils/ai';

// Zero-dependency pure programmatic Web Audio API synthesizer for casino sounds
export const playSound = (type) => {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    if (type === 'click') {
      // Wood-bone tile clicking sound
      osc.type = 'sine';
      osc.frequency.setValueAtTime(400, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(80, ctx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.25, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.08);
      osc.start();
      osc.stop(ctx.currentTime + 0.08);
    } else if (type === 'deal') {
      // Felt tile sliding sound
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(150, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(450, ctx.currentTime + 0.12);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.12);
      osc.start();
      osc.stop(ctx.currentTime + 0.12);
    } else if (type === 'shake') {
      // Invalid table warning buzzer
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(110, ctx.currentTime);
      gain.gain.setValueAtTime(0.18, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.25);
      osc.start();
      osc.stop(ctx.currentTime + 0.25);
    } else if (type === 'victory') {
      // Grand casino jackpot victory chime
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
      osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.08); // E5
      osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.16); // G5
      osc.frequency.setValueAtTime(1046.50, ctx.currentTime + 0.24); // C6
      gain.gain.setValueAtTime(0.22, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.45);
      osc.start();
      osc.stop(ctx.currentTime + 0.45);
    }
  } catch (e) {
    console.warn("AudioContext failed to initialize:", e);
  }
};

const LOCAL_SAVE_KEY = 'mexican_train_casino_save';

function App() {
  // Navigation Screens: 'menu' | 'single-setup' | 'multi-setup' | 'lobby' | 'table'
  const [screen, setScreen] = useState('menu');
  const [playerName, setPlayerName] = useState(() => localStorage.getItem('mexican_player_name') || 'Player');
  
  // Game Modes
  const [isMultiplayer, setIsMultiplayer] = useState(false);
  const [roomId, setRoomId] = useState('');
  const [lobbyPlayers, setLobbyPlayers] = useState([]);
  const [gameState, setGameState] = useState(null);
  const [playerId, setPlayerId] = useState('human-player-0');

  // Single-player config
  const [aiCount, setAiCount] = useState(3); // 3 AI opponents by default
  const [aiDifficulty, setAiDifficulty] = useState('medium');

  // Interactivity state
  const [selectedTileIndex, setSelectedTileIndex] = useState(null);
  const [shakingIndex, setShakingIndex] = useState(null);

  // Resume check
  const [hasSave, setHasSave] = useState(() => !!localStorage.getItem(LOCAL_SAVE_KEY));

  const socketRef = useRef(null);

  const me = gameState ? gameState.players.find(p => p.id === playerId) : null;

  // Visual Customization States
  const [tableTheme, setTableTheme] = useState(() => localStorage.getItem('mexican_table_theme') || 'green');
  const [backingTheme, setBackingTheme] = useState(() => localStorage.getItem('mexican_backing_theme') || 'wood');
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    localStorage.setItem('mexican_table_theme', tableTheme);
  }, [tableTheme]);

  useEffect(() => {
    localStorage.setItem('mexican_backing_theme', backingTheme);
  }, [backingTheme]);

  // Synchronize player name to local storage
  useEffect(() => {
    localStorage.setItem('mexican_player_name', playerName);
  }, [playerName]);

  // Clean up socket on unmount
  useEffect(() => {
    return () => {
      if (socketRef.current) socketRef.current.disconnect();
    };
  }, []);

  // Check and run AI turns automatically (Single-Player only)
  useEffect(() => {
    if (isMultiplayer || screen !== 'table' || !gameState) return;

    const activePlayerIndex = gameState.currentPlayerIndex;
    const activePlayer = gameState.players[activePlayerIndex];

    if (activePlayer && activePlayer.isAI && gameState.gamePhase === 'playing') {
      const timer = setTimeout(() => {
        playSound('deal');
        const aiAction = getAIDecision(activePlayer, gameState);
        const nextState = reduceGameState(gameState, aiAction);
        
        // Check if round ended
        if (nextState.gamePhase === 'round-end') {
          playSound('victory');
        }

        setGameState(nextState);
        localStorage.setItem(LOCAL_SAVE_KEY, JSON.stringify(nextState));
        setHasSave(true);
      }, 1200); // 1.2 second dealer flow

      return () => clearTimeout(timer);
    }
  }, [gameState, screen, isMultiplayer]);

  // ===================================================================
  // SINGLE PLAYER CONTROLS
  // ===================================================================
  const handleStartSinglePlayer = () => {
    playSound('victory');
    const players = [
      { id: 'human-player-0', name: playerName, isAI: false, isHost: true, score: 0 }
    ];

    for (let i = 0; i < aiCount; i++) {
      players.push({
        id: `ai-${i + 1}`,
        name: `AI Opponent ${i + 1}`,
        isAI: true,
        difficulty: aiDifficulty,
        score: 0
      });
    }

    const state = initializeGame(players, 12);
    setPlayerId('human-player-0');
    setIsMultiplayer(false);
    setGameState(state);
    localStorage.setItem(LOCAL_SAVE_KEY, JSON.stringify(state));
    setHasSave(true);
    setScreen('table');
  };

  const handleResumeSinglePlayer = () => {
    const raw = localStorage.getItem(LOCAL_SAVE_KEY);
    if (raw) {
      playSound('victory');
      const state = JSON.parse(raw);
      setPlayerId('human-player-0');
      setIsMultiplayer(false);
      setGameState(state);
      setScreen('table');
    }
  };

  // ===================================================================
  // MULTIPLAYER CONTROLS
  // ===================================================================
  const setupSocket = () => {
    if (socketRef.current) return socketRef.current;

    // Connect to standard Socket.io server path
    const socketUrl = window.location.hostname === 'localhost' 
      ? 'http://localhost:3000' 
      : window.location.origin;

    const socket = io(socketUrl);
    socketRef.current = socket;

    socket.on('connect', () => {
      setPlayerId(socket.id);
    });

    socket.on('room-state', ({ roomId, players, status, gameState: syncState }) => {
      setRoomId(roomId);
      setLobbyPlayers(players);
      
      if (status === 'lobby') {
        setScreen('lobby');
        setGameState(null);
      } else {
        setGameState(syncState);
        setScreen('table');
      }
    });

    socket.on('player-left-reset', ({ message }) => {
      alert(message);
      setSelectedTileIndex(null);
      setScreen('lobby');
      setGameState(null);
    });

    return socket;
  };

  const handleCreateRoom = () => {
    playSound('click');
    const socket = setupSocket();
    const pin = Math.random().toString(36).substring(2, 6).toUpperCase();
    setIsMultiplayer(true);
    socket.emit('join-room', { roomId: pin, playerName });
  };

  const handleJoinRoom = (pin) => {
    if (!pin.trim()) return;
    playSound('click');
    const socket = setupSocket();
    setIsMultiplayer(true);
    socket.emit('join-room', { roomId: pin.toUpperCase().trim(), playerName });
  };

  const handleAddAI = (difficulty) => {
    if (socketRef.current && roomId) {
      playSound('click');
      socketRef.current.emit('add-ai', { roomId, difficulty });
    }
  };

  const handleRemovePlayer = (targetPlayerId) => {
    if (socketRef.current && roomId) {
      playSound('click');
      socketRef.current.emit('remove-player', { roomId, playerId: targetPlayerId });
    }
  };

  const handleStartMultiplayerMatch = () => {
    if (socketRef.current && roomId) {
      playSound('victory');
      socketRef.current.emit('start-game', { roomId });
    }
  };

  const handleNextRoundMultiplayer = () => {
    if (socketRef.current && roomId) {
      playSound('victory');
      socketRef.current.emit('start-next-round', { roomId });
    }
  };

  // ===================================================================
  // INTERACTIVE GAMEPLAY ACTIONS
  // ===================================================================
  const handleTileSelect = (index) => {
    playSound('click');
    if (selectedTileIndex === index) {
      setSelectedTileIndex(null); // Deselect
    } else {
      setSelectedTileIndex(index); // Select
    }
  };

  const handlePlayTile = (tileIndex, tile, trainId) => {
    if (isMultiplayer) {
      if (socketRef.current && roomId) {
        playSound('deal');
        socketRef.current.emit('game-action', {
          roomId,
          action: { type: 'play', playerId, tileIndex, tile, trainId }
        });
        setSelectedTileIndex(null);
      }
    } else {
      // Local singleplayer
      const nextState = reduceGameState(gameState, { 
        type: 'play', 
        playerId, 
        tileIndex, 
        tile, 
        trainId 
      });

      if (nextState !== gameState) {
        playSound('deal');
        if (nextState.gamePhase === 'round-end') {
          playSound('victory');
        }
        setGameState(nextState);
        setSelectedTileIndex(null);
        localStorage.setItem(LOCAL_SAVE_KEY, JSON.stringify(nextState));
      } else {
        // Invalid move trigger soft-shake feedback
        playSound('shake');
        setShakingIndex(tileIndex);
        setTimeout(() => setShakingIndex(null), 400);
      }
    }
  };

  const handleDrawTile = () => {
    if (isMultiplayer) {
      if (socketRef.current && roomId) {
        playSound('deal');
        socketRef.current.emit('game-action', {
          roomId,
          action: { type: 'draw', playerId }
        });
      }
    } else {
      // Local singleplayer
      const nextState = reduceGameState(gameState, { type: 'draw', playerId });
      if (nextState !== gameState) {
        playSound('deal');
        setGameState(nextState);
        localStorage.setItem(LOCAL_SAVE_KEY, JSON.stringify(nextState));
      }
    }
  };

  const handlePassTurn = () => {
    if (isMultiplayer) {
      if (socketRef.current && roomId) {
        playSound('click');
        socketRef.current.emit('game-action', {
          roomId,
          action: { type: 'pass', playerId }
        });
      }
    } else {
      // Local singleplayer
      const nextState = reduceGameState(gameState, { type: 'pass', playerId });
      if (nextState !== gameState) {
        playSound('click');
        setGameState(nextState);
        localStorage.setItem(LOCAL_SAVE_KEY, JSON.stringify(nextState));
      }
    }
  };

  const handleNextRoundSinglePlayer = () => {
    playSound('victory');
    const nextState = startNextRound(gameState);
    setGameState(nextState);
    localStorage.setItem(LOCAL_SAVE_KEY, JSON.stringify(nextState));
  };

  const handleExitGame = () => {
    playSound('click');
    if (isMultiplayer && socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }
    setGameState(null);
    setSelectedTileIndex(null);
    setScreen('menu');
  };

  // Render correct component based on active screen state
  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh', overflow: 'hidden' }}>
      
      {/* Immersive Casino Background */}
      <div className="casino-ambient-bg" />

      {/* Screen layout switches */}
      {screen !== 'table' ? (
        <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 10 }}>
          
          {/* =============================================================== */}
          {/* SCREEN 1: CASINO MENU ENTRY */}
          {/* =============================================================== */}
          {screen === 'menu' && (
            <div 
              className="glass-panel" 
              style={{
                width: '420px',
                padding: '35px',
                border: '2px solid var(--gold-accent)',
                borderRadius: '16px',
                textAlign: 'center',
                boxShadow: '0 10px 40px rgba(0,0,0,0.8)',
                display: 'flex',
                flexDirection: 'column',
                gap: '24px'
              }}
            >
              <div style={{ marginBottom: '10px' }}>
                <span style={{ fontSize: '3rem' }}>🚂</span>
                <h1 className="wood-title" style={{ fontSize: '2.5rem', marginTop: '10px', lineHeight: '1.1' }}>
                  Mexican Train<br/>Dominoes
                </h1>
                <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.85rem', marginTop: '6px', textTransform: 'uppercase', letterSpacing: '1px' }}>
                  ⭐ Casino felt edition ⭐
                </p>
              </div>

              {/* Player Profile Setup */}
              <div style={{ textAlign: 'left' }}>
                <label style={{ fontSize: '0.75rem', fontWeight: '800', textTransform: 'uppercase', color: 'var(--gold-accent)', letterSpacing: '0.5px' }}>
                  Seat Player Name
                </label>
                <input 
                  type="text" 
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  maxLength={16}
                  style={{
                    width: '100%',
                    marginTop: '6px',
                    background: 'rgba(0,0,0,0.3)',
                    border: '1.5px solid var(--gold-accent)',
                    padding: '10px 14px',
                    color: '#fff',
                    fontSize: '1rem',
                    fontWeight: '600',
                    borderRadius: '6px',
                    outline: 'none',
                    boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.5)'
                  }}
                />
              </div>

              {/* Menu options buttons */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                
                {hasSave && (
                  <button 
                    className="casino-btn casino-btn-gold" 
                    style={{ width: '100%', padding: '12px' }}
                    onClick={handleResumeSinglePlayer}
                  >
                    Resume Local Table 📂
                  </button>
                )}

                <button 
                  className="casino-btn" 
                  style={{ width: '100%', padding: '12px' }}
                  onClick={() => { playSound('click'); setScreen('single-setup'); }}
                >
                  Single Player VS AI 🤖
                </button>

                <button 
                  className="casino-btn" 
                  style={{ width: '100%', padding: '12px' }}
                  onClick={() => { playSound('click'); setScreen('multi-setup'); }}
                >
                  Play With Friends Online 🌐
                </button>
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* SCREEN 2: SINGLE PLAYER SETUP SEATS */}
          {/* =============================================================== */}
          {screen === 'single-setup' && (
            <div 
              className="glass-panel" 
              style={{
                width: '420px',
                padding: '30px',
                border: '2px solid var(--gold-accent)',
                borderRadius: '16px',
                boxShadow: '0 10px 40px rgba(0,0,0,0.8)',
                display: 'flex',
                flexDirection: 'column',
                gap: '20px'
              }}
            >
              <h2 className="wood-title" style={{ textAlign: 'center', fontSize: '1.8rem' }}>
                Singleplayer Setup
              </h2>

              {/* Seat selection */}
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: '800', textTransform: 'uppercase', color: 'var(--gold-accent)' }}>
                  AI Opponents count ({aiCount})
                </label>
                <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map(num => (
                    <button 
                      key={num}
                      className="casino-btn"
                      style={{
                        flex: 1,
                        padding: '8px 0',
                        fontSize: '0.9rem',
                        borderColor: aiCount === num ? '#fff' : 'var(--gold-accent)',
                        background: aiCount === num ? 'var(--gold-accent)' : 'transparent',
                        color: aiCount === num ? '#110d0c' : 'var(--gold-accent)'
                      }}
                      onClick={() => { playSound('click'); setAiCount(num); }}
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </div>

              {/* Difficulty select */}
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: '800', textTransform: 'uppercase', color: 'var(--gold-accent)' }}>
                  Opponents Intelligence
                </label>
                <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
                  {['easy', 'medium', 'hard'].map(diff => (
                    <button 
                      key={diff}
                      className="casino-btn"
                      style={{
                        flex: 1,
                        padding: '10px 0',
                        fontSize: '0.85rem',
                        textTransform: 'uppercase',
                        borderColor: aiDifficulty === diff ? '#fff' : 'var(--gold-accent)',
                        background: aiDifficulty === diff ? 'var(--gold-accent)' : 'transparent',
                        color: aiDifficulty === diff ? '#110d0c' : 'var(--gold-accent)'
                      }}
                      onClick={() => { playSound('click'); setAiDifficulty(diff); }}
                    >
                      {diff}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '10px' }}>
                <button 
                  className="casino-btn casino-btn-gold" 
                  style={{ padding: '12px' }}
                  onClick={handleStartSinglePlayer}
                >
                  Join Table & Shuffle 🃏
                </button>

                <button className="casino-btn" style={{ padding: '10px' }} onClick={() => { playSound('click'); setScreen('menu'); }}>
                  Back
                </button>
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* SCREEN 3: MULTIPLAYER SETUP JOINS */}
          {/* =============================================================== */}
          {screen === 'multi-setup' && (
            <div 
              className="glass-panel" 
              style={{
                width: '420px',
                padding: '30px',
                border: '2px solid var(--gold-accent)',
                borderRadius: '16px',
                boxShadow: '0 10px 40px rgba(0,0,0,0.8)',
                display: 'flex',
                flexDirection: 'column',
                gap: '20px'
              }}
            >
              <h2 className="wood-title" style={{ textAlign: 'center', fontSize: '1.8rem' }}>
                Multiplayer Lobbies
              </h2>

              {/* Create Room Option */}
              <div style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '15px' }}>
                <button 
                  className="casino-btn casino-btn-gold" 
                  style={{ width: '100%', padding: '12px' }}
                  onClick={handleCreateRoom}
                >
                  Create Private Game Room 👑
                </button>
              </div>

              {/* Join Room Option */}
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: '800', textTransform: 'uppercase', color: 'var(--gold-accent)' }}>
                  Enter Room Pin
                </label>
                <input 
                  type="text" 
                  id="join-pin-input"
                  placeholder="ABCD"
                  maxLength={4}
                  style={{
                    width: '100%',
                    marginTop: '6px',
                    background: 'rgba(0,0,0,0.3)',
                    border: '1.5px solid var(--gold-accent)',
                    padding: '10px 14px',
                    color: '#fff',
                    fontSize: '1.1rem',
                    fontWeight: '700',
                    borderRadius: '6px',
                    textAlign: 'center',
                    outline: 'none',
                    textTransform: 'uppercase',
                    letterSpacing: '2px'
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      handleJoinRoom(e.target.value);
                    }
                  }}
                />
                
                <button 
                  className="casino-btn" 
                  style={{ width: '100%', marginTop: '12px', padding: '12px' }}
                  onClick={() => {
                    const val = document.getElementById('join-pin-input')?.value;
                    if (val) handleJoinRoom(val);
                  }}
                >
                  Join Room 🎰
                </button>
              </div>

              <button className="casino-btn" style={{ padding: '10px' }} onClick={() => { playSound('click'); setScreen('menu'); }}>
                Back
              </button>
            </div>
          )}

          {/* =============================================================== */}
          {/* SCREEN 4: MULTIPLAYER LOBBY WAITING */}
          {/* =============================================================== */}
          {screen === 'lobby' && (
            <GameLobby
              roomId={roomId}
              players={lobbyPlayers}
              playerId={playerId}
              onAddAI={handleAddAI}
              onRemovePlayer={handleRemovePlayer}
              onStartGame={handleStartMultiplayerMatch}
              onExitLobby={handleExitGame}
            />
          )}
        </div>
      ) : (
        /* =============================================================== */
        /* SCREEN 5: CASINO GAME BOARD TABLE (FULL SCREEN) */
        /* =============================================================== */
        <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', zIndex: 10 }}>
          {gameState && (
            <div style={{ width: '100%', height: '100%', position: 'relative' }}>
              
              {/* Immersive radial Poker/Blackjack felt */}
              <CasinoTable
                gameState={gameState}
                playerId={playerId}
                selectedTileIndex={selectedTileIndex}
                onPlayTile={handlePlayTile}
                onDrawTile={handleDrawTile}
                onPassTurn={handlePassTurn}
                onNextRound={isMultiplayer ? handleNextRoundMultiplayer : handleNextRoundSinglePlayer}
                onExitGame={handleExitGame}
                isMultiplayer={isMultiplayer}
                shakingIndex={shakingIndex}
                setShakingIndex={setShakingIndex}
                tableTheme={tableTheme}
                backingTheme={backingTheme}
              />

              {/* Foreground Human Hand Tray */}
              {me && gameState.gamePhase === 'playing' && (
                <DominoHand
                  hand={me.hand}
                  onTileSelect={handleTileSelect}
                  selectedTileIndex={selectedTileIndex}
                  gameState={gameState}
                  playerId={playerId}
                  shakingIndex={shakingIndex}
                  backingTheme={backingTheme}
                />
              )}
            </div>
          )}
        </div>
      )}

      {/* Floating Visual Customization Settings Trigger */}
      <button 
        onClick={() => { playSound('click'); setShowSettings(true); }}
        style={{
          position: 'absolute',
          top: '20px',
          right: '20px',
          zIndex: 500,
          background: 'rgba(15, 30, 20, 0.7)',
          border: '1px solid var(--glass-border)',
          borderRadius: '50%',
          width: '42px',
          height: '42px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          fontSize: '1.25rem',
          boxShadow: '0 4px 10px rgba(0,0,0,0.5)',
          transition: 'all 0.25s'
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = 'rotate(45deg) scale(1.1)';
          e.currentTarget.style.boxShadow = '0 0 15px var(--gold-glow)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = 'rotate(0deg) scale(1)';
          e.currentTarget.style.boxShadow = '0 4px 10px rgba(0,0,0,0.5)';
        }}
        title="Customization Room"
      >
        ⚙️
      </button>

      {/* Visual Settings Customization Modal */}
      {showSettings && (
        <div 
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            backgroundColor: 'rgba(0,0,0,0.85)',
            zIndex: 2000,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center'
          }}
        >
          <div 
            className="glass-panel" 
            style={{
              width: '420px',
              padding: '30px',
              border: '2px solid var(--gold-accent)',
              boxShadow: '0 10px 40px rgba(0,0,0,0.8)',
              display: 'flex',
              flexDirection: 'column',
              gap: '20px'
            }}
          >
            <h2 className="wood-title" style={{ textAlign: 'center', fontSize: '1.8rem' }}>
              Customization Room
            </h2>

            {/* Table Felt Customization */}
            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: '800', textTransform: 'uppercase', color: 'var(--gold-accent)', display: 'block', marginBottom: '8px' }}>
                Felt Table Color
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
                {[
                  { id: 'green', name: 'Green', color: '#075e27' },
                  { id: 'blue', name: 'Royal', color: '#154360' },
                  { id: 'red', name: 'Crimson', color: '#7b241c' },
                  { id: 'black', name: 'Charcoal', color: '#2c3e50' }
                ].map(item => (
                  <button
                    key={item.id}
                    onClick={() => { playSound('click'); setTableTheme(item.id); }}
                    style={{
                      border: tableTheme === item.id ? '2px solid #fff' : '1px solid rgba(255,255,255,0.2)',
                      borderRadius: '8px',
                      padding: '8px 0',
                      cursor: 'pointer',
                      background: item.color,
                      color: '#fff',
                      fontWeight: '700',
                      fontSize: '0.75rem',
                      boxShadow: tableTheme === item.id ? '0 0 10px #fff' : 'none',
                      transition: 'all 0.2s'
                    }}
                  >
                    {item.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Domino Backing Customization */}
            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: '800', textTransform: 'uppercase', color: 'var(--gold-accent)', display: 'block', marginBottom: '8px' }}>
                Domino Backing Style
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
                {[
                  { id: 'wood', name: 'Wood', style: 'linear-gradient(135deg, #422517 0%, #22120b 100%)' },
                  { id: 'carbon', name: 'Carbon', style: 'repeating-linear-gradient(45deg, #111, #111 2px, #222 2px, #222 4px)' },
                  { id: 'purple', name: 'Velvet', style: 'linear-gradient(135deg, #6200ea 0%, #2a0066 100%)' },
                  { id: 'jade', name: 'Jade', style: 'linear-gradient(135deg, #00796b 0%, #00332c 100%)' }
                ].map(item => (
                  <button
                    key={item.id}
                    onClick={() => { playSound('click'); setBackingTheme(item.id); }}
                    style={{
                      border: backingTheme === item.id ? '2px solid #fff' : '1px solid rgba(255,255,255,0.2)',
                      borderRadius: '8px',
                      padding: '8px 0',
                      cursor: 'pointer',
                      background: item.style,
                      color: '#fff',
                      fontWeight: '700',
                      fontSize: '0.75rem',
                      boxShadow: backingTheme === item.id ? '0 0 10px #fff' : 'none',
                      transition: 'all 0.2s'
                    }}
                  >
                    {item.name}
                  </button>
                ))}
              </div>
            </div>

            <button 
              className="casino-btn casino-btn-gold" 
              style={{ width: '100%', marginTop: '10px', padding: '12px' }}
              onClick={() => { playSound('victory'); setShowSettings(false); }}
            >
              Apply Selection 🎩
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
