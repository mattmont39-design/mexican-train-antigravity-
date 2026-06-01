import React, { useState } from 'react';
import { PlayerSeat } from './PlayerSeat';
import { TrainLine } from './TrainLine';
import { DominoTile } from './DominoTile';
import { getValidMovesForPlayer, isValidMove } from '../utils/gameEngine';

// Radial Position Calculator for Opponent Seats
export function getOpponentPosition(k, totalOpponents) {
  if (totalOpponents === 1) {
    return { x: 50, y: 7 }; // Extreme top center wood border
  }
  
  // Spread players extremely wide clock-wise from 210 degrees (left side) to -30 degrees (right side)
  const minAngle = 210;
  const maxAngle = -30;
  const angleRange = minAngle - maxAngle;
  const angle = minAngle - k * (angleRange / (totalOpponents - 1));
  const angleRad = (angle * Math.PI) / 180;
  
  // Back up the nametags/scoresheets by pushing them to the absolute outer rim/end of the table felt
  const rx = 46.5;
  const ry = 32.5;
  
  return {
    x: 50 + rx * Math.cos(angleRad),
    y: 40 - ry * Math.sin(angleRad)
  };
}

export const getFeltStyle = (theme) => {
  if (theme === 'blue') {
    return {
      background: 'radial-gradient(circle at 50% 40%, #1a5276 0%, #154360 60%, #0e2f44 100%)',
      border: '22px solid #0a1826'
    };
  }
  if (theme === 'red') {
    return {
      background: 'radial-gradient(circle at 50% 40%, #922b21 0%, #7b241c 60%, #4c110a 100%)',
      border: '22px solid #2d0a06'
    };
  }
  if (theme === 'black') {
    return {
      background: 'radial-gradient(circle at 50% 40%, #34495e 0%, #2c3e50 60%, #1a252f 100%)',
      border: '22px solid #0d1318'
    };
  }
  // Default green
  return {
    background: 'radial-gradient(circle at 50% 40%, var(--felt-green-light) 0%, var(--felt-green-mid) 60%, var(--felt-green-dark) 100%)',
    border: '22px solid var(--wood-dark)'
  };
};

export const CasinoTable = ({ 
  gameState, 
  playerId, 
  selectedTileIndex, 
  onPlayTile, 
  onDrawTile, 
  onPassTurn, 
  onNextRound,
  onExitGame,
  isMultiplayer = false,
  shakingIndex = null,
  setShakingIndex,
  tableTheme = 'green',
  backingTheme = 'wood'
}) => {
  if (!gameState) return null;

  // Collapse state for dealer history log
  const [logCollapsed, setLogCollapsed] = useState(false);

  const me = gameState.players.find(p => p.id === playerId);
  const activePlayer = gameState.players[gameState.currentPlayerIndex];
  const isMyTurn = activePlayer && activePlayer.id === playerId;

  // Total opponents (all other players)
  const opponents = gameState.players.filter(p => p.id !== playerId);
  const totalOpponents = opponents.length;

  // Center engine value
  const engineVal = gameState.engineTile[0];

  // If a tile is selected, determine which trains are valid targets
  const selectedTile = me && selectedTileIndex !== null ? me.hand[selectedTileIndex] : null;
  const validTrainTargets = new Set();

  if (selectedTile && isMyTurn) {
    // Check Mexican Train
    if (isValidMove(selectedTile, 'mexican', gameState.mexicanTrain, me, gameState)) {
      validTrainTargets.add('mexican');
    }
    // Check personal trains
    gameState.players.forEach(p => {
      const train = gameState.personalTrains[p.id] || [];
      if (isValidMove(selectedTile, p.id, train, me, gameState)) {
        validTrainTargets.add(p.id);
      }
    });
  }

  // Draw or Pass execution
  const handleBoneyardClick = () => {
    if (!isMyTurn) return;
    
    // Check if we already drew a tile this turn and it was playable
    if (gameState.drawnPlayableTile) {
      onPassTurn();
      return;
    }
    
    // Check if player has any valid plays in hand first!
    // In Mexican Train, you cannot draw from boneyard if you have a valid play in your hand.
    const validMoves = getValidMovesForPlayer(me, gameState);
    if (validMoves.length > 0) {
      // Trigger a soft shake on their hand to give casino-style negative feedback
      if (setShakingIndex) {
        setShakingIndex(validMoves[0].tileIndex);
        setTimeout(() => setShakingIndex(null), 400);
      }
      return;
    }

    if (gameState.boneyard.length > 0) {
      onDrawTile();
    } else {
      onPassTurn();
    }
  };

  // Play tile on train
  const handlePlayOnTrain = (trainId) => {
    if (!isMyTurn || selectedTileIndex === null) return;
    onPlayTile(selectedTileIndex, selectedTile, trainId);
  };

  return (
    <div className="casino-table-viewport">
      
      {/* 3D Curved Green Felt Table */}
      <div className="casino-table-felt" style={getFeltStyle(tableTheme)}>
        
        {/* =============================================================== */}
        {/* 1. CENTER HUB: Engine Tile (e.g. Double 12) & Boneyard Deck */}
        {/* =============================================================== */}
        <div 
          style={{
            position: 'absolute',
            left: '50%',
            top: '40%',
            transform: 'translate(-50%, -50%)',
            zIndex: 100,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '8px',
            pointerEvents: 'none'
          }}
        >
          {/* Engine Tile Wrapper */}
          <div 
            style={{
              padding: '6px',
              backgroundColor: 'rgba(229,184,66,0.15)',
              border: '2px solid var(--gold-accent)',
              borderRadius: '8px',
              boxShadow: '0 0 15px rgba(229,184,66,0.3)',
              transform: 'rotate(-45deg)' // Stylized casino layout
            }}
          >
            <DominoTile tile={gameState.engineTile} scale={0.45} backingTheme={backingTheme} />
          </div>
        </div>

        {/* Boneyard Stack (Right of Center) */}
        <div 
          onClick={handleBoneyardClick}
          style={{
            position: 'absolute',
            left: '68%',
            top: '40%',
            transform: 'translate(-50%, -50%)',
            zIndex: 90,
            cursor: isMyTurn ? 'pointer' : 'default',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '4px'
          }}
        >
          {/* Interactive Stack of cards/tiles */}
          <div 
            style={{
              position: 'relative',
              width: '42px',
              height: '76px',
              background: 'linear-gradient(135deg, #422517 0%, #22120b 100%)',
              border: '1.5px solid var(--gold-accent)',
              borderRadius: '5px',
              boxShadow: 
                '0 4px 6px rgba(0,0,0,0.5), -2px 2px 0 var(--wood-dark), -4px 4px 0 #110d0c',
              transition: 'all 0.3s ease',
              filter: (isMyTurn && (gameState.drawnPlayableTile || getValidMovesForPlayer(me, gameState).length === 0)) 
                ? 'drop-shadow(0 0 10px rgba(46, 204, 113, 0.7))'
                : 'none'
            }}
          >
            {/* Overlay Boneyard count */}
            <div style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              color: 'var(--gold-accent)',
              fontWeight: '800',
              fontSize: '0.9rem',
              textShadow: '0 1px 3px #000'
            }}>
              {gameState.boneyard.length}
            </div>
          </div>
          <div style={{
            color: 'rgba(255,255,255,0.4)',
            fontSize: '0.6rem',
            fontWeight: '600',
            textTransform: 'uppercase',
            letterSpacing: '0.5px'
          }}>
            {gameState.drawnPlayableTile 
              ? 'Pass & Open 📭' 
              : (gameState.boneyard.length > 0 ? 'Draw Boneyard 🎴' : 'Pass Turn 📭')}
          </div>
        </div>

        {/* =============================================================== */}
        {/* 2. TRAIN LINES: Render connecting links radiating from hub */}
        {/* =============================================================== */}
        
        {/* Shared Mexican Train Line (Extends straight left horizontally) */}
        <TrainLine
          train={gameState.mexicanTrain}
          trainId="mexican"
          seatPos={{ x: 15, y: 40 }}
          engineVal={engineVal}
          isOpen={true}
          isMexican={true}
          isValidTarget={validTrainTargets.has('mexican')}
          onPlay={handlePlayOnTrain}
          backingTheme={backingTheme}
        />

        {/* AI Opponent Train Lines */}
        {opponents.map((opp, idx) => {
          const seatPos = getOpponentPosition(idx, totalOpponents);
          const train = gameState.personalTrains[opp.id] || [];
          return (
            <TrainLine
              key={opp.id}
              train={train}
              trainId={opp.id}
              seatPos={seatPos}
              engineVal={engineVal}
              isOpen={opp.trainOpen}
              isValidTarget={validTrainTargets.has(opp.id)}
              onPlay={handlePlayOnTrain}
              backingTheme={backingTheme}
              stagger={totalOpponents >= 4 && idx % 2 === 1}
            />
          );
        })}

        {/* My Own Train Line (Extends downwards towards bottom center) */}
        {me && (
          <TrainLine
            train={gameState.personalTrains[me.id] || []}
            trainId={me.id}
            seatPos={{ x: 50, y: 76 }}
            engineVal={engineVal}
            isOpen={me.trainOpen}
            isValidTarget={validTrainTargets.has(me.id)}
            onPlay={handlePlayOnTrain}
            backingTheme={backingTheme}
          />
        )}

        {/* =============================================================== */}
        {/* 3. OPPONENT SEATS: Radial overlay along poker rim */}
        {/* =============================================================== */}
        {opponents.map((opp, idx) => {
          const seatPos = getOpponentPosition(idx, totalOpponents);
          return (
            <PlayerSeat
              key={opp.id}
              player={opp}
              isActive={activePlayer && activePlayer.id === opp.id}
              trainOpen={opp.trainOpen}
              style={{
                left: `${seatPos.x}%`,
                top: `${seatPos.y}%`
              }}
            />
          );
        })}

      </div>

      {/* =============================================================== */}
      {/* 4. DEALER ANNOUNCEMENTS PANEL (TOP) */}
      {/* =============================================================== */}
      <div 
        className="glass-panel"
        style={{
          position: 'absolute',
          top: '3%',
          left: '50%',
          transform: 'translateX(-50%)',
          padding: '8px 24px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          zIndex: 200,
          border: '1px solid rgba(229,184,66,0.3)',
          boxShadow: '0 4px 20px rgba(0,0,0,0.6)'
        }}
      >
        <span style={{ fontSize: '1.2rem' }}>🤵</span>
        <div style={{ fontSize: '0.9rem' }}>
          {gameState.doubleSatisfyTrainId ? (
            <span style={{ color: '#e74c3c', fontWeight: '800' }}>
              DEALER: Satisfy the active double on {
                gameState.doubleSatisfyTrainId === 'mexican' 
                  ? 'the Mexican Train' 
                  : `${gameState.players.find(p => p.id === gameState.doubleSatisfyTrainId)?.name}'s train`
              }!
            </span>
          ) : isMyTurn ? (
            <span style={{ color: 'var(--gold-accent)', fontWeight: '800', animation: 'pulse-glow 1s infinite' }}>
              DEALER: Your turn, make your play!
            </span>
          ) : (
            <span style={{ opacity: 0.8 }}>
              DEALER: Waiting for <strong>{activePlayer?.name}</strong>...
            </span>
          )}
        </div>
      </div>

      {/* =============================================================== */}
      {/* 5. HISTORY CHIPS LOGGER (LEFT SIDE) - COLLAPSABLE */}
      {/* =============================================================== */}
      {logCollapsed ? (
        /* Collapsed Circular / Square Tab */
        <div 
          className="glass-panel"
          onClick={() => setLogCollapsed(false)}
          title="Expand Dealer Log"
          style={{
            position: 'absolute',
            left: '2%',
            top: '3%',
            width: '44px',
            height: '44px',
            borderRadius: '50%',
            zIndex: 200,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            fontSize: '1.2rem',
            border: '1.5px solid var(--gold-accent)',
            boxShadow: '0 4px 12px rgba(0,0,0,0.6)',
            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'scale(1.1)';
            e.currentTarget.style.boxShadow = '0 0 15px var(--gold-glow)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'scale(1)';
            e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.6)';
          }}
        >
          📝
        </div>
      ) : (
        /* Full Expanded Panel */
        <div 
          className="glass-panel"
          style={{
            position: 'absolute',
            left: '2%',
            top: '3%',
            bottom: '22%',
            width: '240px',
            zIndex: 200,
            padding: '12px',
            display: 'flex',
            flexDirection: 'column',
            fontSize: '0.8rem',
            transition: 'all 0.3s ease-in-out'
          }}
        >
          <div style={{ 
            borderBottom: '1px solid rgba(255,255,255,0.1)', 
            paddingBottom: '6px', 
            marginBottom: '8px',
            fontWeight: '700',
            color: 'var(--gold-accent)',
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <span>Dealer Log 📝</span>
            <button 
              onClick={() => setLogCollapsed(true)}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--gold-accent)',
                cursor: 'pointer',
                fontSize: '0.85rem',
                fontWeight: '800',
                padding: '2px 6px',
                borderRadius: '4px',
                transition: 'all 0.2s'
              }}
              title="Collapse Log"
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.1)'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
            >
              ◀
            </button>
          </div>
          
          <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px', paddingRight: '4px' }}>
            {gameState.history.map((log) => (
              <div key={log.id} style={{ opacity: 0.85, lineHeight: '1.25' }}>
                <span style={{ color: 'rgba(255,255,255,0.4)', marginRight: '4px' }}>
                  [{new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}]
                </span>
                {log.text}
              </div>
            ))}
            {gameState.history.length === 0 && (
              <div style={{ color: 'rgba(255,255,255,0.3)', fontStyle: 'italic' }}>
                No plays logged yet.
              </div>
            )}
          </div>
          
          {/* Buttons / Controls Footer */}
          <div style={{ borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '10px', marginTop: '10px', display: 'flex', gap: '6px' }}>
            <button className="casino-btn" style={{ fontSize: '0.65rem', padding: '6px 10px', flex: 1 }} onClick={onExitGame}>
              Exit Table
            </button>
          </div>
        </div>
      )}

      {/* =============================================================== */}
      {/* 6. ROUND OVER / END SCORING OVERLAY */}
      {/* =============================================================== */}
      {gameState.gamePhase === 'round-end' && (
        <div 
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            backgroundColor: 'rgba(0,0,0,0.85)',
            zIndex: 1000,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center'
          }}
        >
          <div className="glass-panel" style={{ width: '480px', padding: '30px', border: '2px solid var(--gold-accent)', textAlign: 'center' }}>
            <h2 className="wood-title" style={{ fontSize: '2rem', marginBottom: '10px' }}>
              Round {gameState.roundNumber} Ended!
            </h2>
            <p style={{ color: 'rgba(255,255,255,0.6)', marginBottom: '20px' }}>
              The dealer has calculated the penalties for this round.
            </p>

            {/* Scorecard Table */}
            <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '30px', color: '#fff' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid rgba(229,184,66,0.3)', textTransform: 'uppercase', fontSize: '0.75rem', letterSpacing: '0.5px' }}>
                  <th style={{ padding: '8px', textAlign: 'left' }}>Player</th>
                  <th style={{ padding: '8px', textAlign: 'center' }}>Hand Value</th>
                  <th style={{ padding: '8px', textAlign: 'right' }}>Total Score</th>
                </tr>
              </thead>
              <tbody>
                {gameState.players.map(p => {
                  const isWinner = p.hand.length === 0;
                  return (
                    <tr 
                      key={p.id} 
                      style={{ 
                        borderBottom: '1px solid rgba(255,255,255,0.06)',
                        backgroundColor: isWinner ? 'rgba(46, 204, 113, 0.1)' : 'transparent',
                        fontWeight: p.id === playerId ? '700' : '400'
                      }}
                    >
                      <td style={{ padding: '10px 8px', textAlign: 'left' }}>
                        {p.name} {p.id === playerId && ' (You)'} {isWinner && ' 🏆'}
                      </td>
                      <td style={{ padding: '10px 8px', textAlign: 'center', color: isWinner ? '#2ecc71' : '#ff7979' }}>
                        +{isWinner ? 0 : p.hand.reduce((sum, tile) => sum + tile[0] + tile[1], 0)}
                      </td>
                      <td style={{ padding: '10px 8px', textAlign: 'right', fontWeight: 'bold' }}>
                        {p.score}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* Host Actions */}
            {(!isMultiplayer || (isMultiplayer && gameState.players.find(p => p.id === playerId)?.isHost)) ? (
              <button 
                className="casino-btn casino-btn-gold" 
                style={{ width: '100%', padding: '14px 20px', fontSize: '1.1rem' }}
                onClick={onNextRound}
              >
                {gameState.startingEngineVal === 0 ? 'Finish Match 🏁' : `Dealer, Next Round! (Double ${gameState.startingEngineVal - 1})`}
              </button>
            ) : (
              <div style={{ color: 'var(--gold-accent)', fontStyle: 'italic', animation: 'pulse-glow 1s infinite' }}>
                Waiting for host to trigger the next round...
              </div>
            )}
          </div>
        </div>
      )}

      {/* =============================================================== */}
      {/* 7. MATCH OVER / FINAL SCORE OVERLAY */}
      {/* =============================================================== */}
      {gameState.gamePhase === 'game-over' && (
        <div 
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            backgroundColor: 'rgba(0,0,0,0.9)',
            zIndex: 1000,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center'
          }}
        >
          <div className="glass-panel" style={{ width: '480px', padding: '30px', border: '2px solid var(--gold-accent)', textAlign: 'center' }}>
            <h1 className="wood-title" style={{ fontSize: '2.5rem', marginBottom: '8px' }}>
              🏆 Match Complete! 🏆
            </h1>
            <p style={{ color: 'rgba(255,255,255,0.6)', marginBottom: '24px' }}>
              Final Standings (Lowest Score Wins)
            </p>

            {/* Final Standings List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '30px' }}>
              {[...gameState.players]
                .sort((a, b) => a.score - b.score)
                .map((p, rank) => (
                  <div 
                    key={p.id}
                    className="glass-panel"
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '12px 20px',
                      border: rank === 0 ? '1.5px solid var(--gold-accent)' : '1px solid rgba(255,255,255,0.06)',
                      background: rank === 0 ? 'rgba(229,184,66,0.1)' : 'rgba(255,255,255,0.02)'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontWeight: rank === 0 ? '700' : '400' }}>
                      <span style={{ fontSize: '1.2rem' }}>
                        {rank === 0 ? '🥇' : (rank === 1 ? '🥈' : (rank === 2 ? '🥉' : `${rank + 1}.`))}
                      </span>
                      <span>{p.name}</span>
                    </div>
                    <div style={{ fontWeight: '800', color: rank === 0 ? 'var(--gold-accent)' : '#fff' }}>
                      {p.score} pts
                    </div>
                  </div>
                ))}
            </div>

            <button 
              className="casino-btn casino-btn-gold" 
              style={{ width: '100%', padding: '14px 20px', fontSize: '1.1rem' }}
              onClick={onExitGame}
            >
              Back to Main Menu
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
