import React from 'react';
import { DominoTile } from './DominoTile';
import { getValidMovesForPlayer } from '../utils/gameEngine';

export const DominoHand = ({ 
  hand, 
  onTileSelect, 
  selectedTileIndex, 
  gameState, 
  playerId,
  shakingIndex,
  backingTheme = 'wood'
}) => {
  const activePlayer = gameState?.players.find(p => p.id === playerId);
  const isMyTurn = gameState && gameState.players[gameState.currentPlayerIndex].id === playerId;

  // Compute all valid moves for this player to show visual helper indicators (playable tiles glow)
  const validMoves = (isMyTurn && activePlayer) 
    ? getValidMovesForPlayer(activePlayer, gameState) 
    : [];

  const playableIndices = new Set(validMoves.map(m => m.tileIndex));

  return (
    <div className="player-hand-container">
      {hand.map((tile, idx) => {
        const isSelected = selectedTileIndex === idx;
        const isPlayable = playableIndices.has(idx);
        const isShaking = shakingIndex === idx;

        // Apply a glowing border if it's playable, to assist the user
        const tileStyle = {};
        if (isPlayable && isMyTurn) {
          tileStyle.boxShadow = '0 0 10px rgba(46, 204, 113, 0.6), inset 0 0 5px rgba(46, 204, 113, 0.4)';
        }

        return (
          <DominoTile
            key={`${tile[0]}-${tile[1]}-${idx}`}
            tile={tile}
            selected={isSelected}
            shake={isShaking}
            onClick={() => onTileSelect(idx)}
            backingTheme={backingTheme}
            style={tileStyle}
            scale={0.9}
          />
        );
      })}
      
      {hand.length === 0 && (
        <div style={{ color: 'rgba(255,255,255,0.4)', fontStyle: 'italic', paddingBottom: '20px' }}>
          Your hand is empty
        </div>
      )}
    </div>
  );
};
