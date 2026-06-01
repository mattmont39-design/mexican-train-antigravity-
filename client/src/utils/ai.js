import { getValidMovesForPlayer, isDouble } from './gameEngine.js';

/**
 * Deterministic AI Decision Maker for Mexican Train Dominoes
 * @param {Object} player - AI Player object
 * @param {Object} gameState - Current game state
 * @returns {Object} Action to execute: { type: 'play', tileIndex, tile, trainId } or { type: 'draw' } or { type: 'pass' }
 */
export function getAIDecision(player, gameState) {
  // 1. Get all valid moves for the AI player from their current hand
  let validMoves = getValidMovesForPlayer(player, gameState);

  // If a tile was just drawn and is playable, we must restrict choices to only that drawn tile!
  if (gameState.drawnPlayableTile) {
    const drawn = gameState.drawnPlayableTile;
    validMoves = validMoves.filter(m => 
      (m.tile[0] === drawn[0] && m.tile[1] === drawn[1]) ||
      (m.tile[0] === drawn[1] && m.tile[1] === drawn[0])
    );
  }

  // 2. If no valid moves are available, the AI must draw (or pass if boneyard is empty)
  if (validMoves.length === 0) {
    if (gameState.boneyard.length > 0) {
      return { type: 'draw', playerId: player.id };
    } else {
      return { type: 'pass', playerId: player.id };
    }
  }

  // 3. Choose the best move based on difficulty
  const difficulty = player.difficulty || 'medium';

  if (difficulty === 'easy') {
    // Easy AI: just pick the first valid move
    const choice = validMoves[0];
    return {
      type: 'play',
      playerId: player.id,
      tileIndex: choice.tileIndex,
      tile: choice.tile,
      trainId: choice.trainId
    };
  }

  if (difficulty === 'medium') {
    // Medium AI:
    // - Prioritize playing doubles to get an extra turn
    // - Otherwise, play the tile with the highest score (sum of pips) to minimize penalty
    
    // Sort moves: doubles first, then highest total pips
    const sortedMoves = [...validMoves].sort((a, b) => {
      const aIsDb = isDouble(a.tile);
      const bIsDb = isDouble(b.tile);
      if (aIsDb && !bIsDb) return -1;
      if (!aIsDb && bIsDb) return 1;

      const aScore = a.tile[0] + a.tile[1];
      const bScore = b.tile[0] + b.tile[1];
      return bScore - aScore; // Descending order
    });

    const choice = sortedMoves[0];
    return {
      type: 'play',
      playerId: player.id,
      tileIndex: choice.tileIndex,
      tile: choice.tile,
      trainId: choice.trainId
    };
  }

  // Hard AI:
  // - If their own train is OPEN, prioritize playing on it to CLOSE it!
  // - Prioritize playing doubles (especially high pip ones) to chain moves
  // - Prioritize dumping high pip tiles
  // - Block other players: if an opponent has 1-3 tiles left, avoid playing on their open train unless we have to, or play a double to force them to satisfy it (which might make them draw!)
  
  // Identify if any opponent is close to going out
  const dangerousOpponents = gameState.players.filter(p => p.id !== player.id && p.hand.length <= 3);
  const isOpponentDangerous = dangerousOpponents.length > 0;

  const scoredMoves = validMoves.map(move => {
    let score = 0;
    const tileSum = move.tile[0] + move.tile[1];
    const isDb = isDouble(move.tile);

    // Baseline: tile pip sum
    score += tileSum;

    // Strategic bonus: playing a double
    if (isDb) {
      score += 40; // High priority to get chain plays
    }

    // Strategic bonus: closing own open train
    if (player.trainOpen && move.trainId === player.id) {
      score += 50; // Very high priority to close our own train to block opponents
    }

    // Opponent close to going out strategy:
    if (isOpponentDangerous) {
      // If we play on a dangerous opponent's open train, it might help them! De-prioritize unless it's a double
      const isDangerousTrain = dangerousOpponents.some(op => op.id === move.trainId);
      if (isDangerousTrain) {
        score -= 30; // De-prioritize helping them
      }
      
      // Playing a double is GREAT if opponents are close to going out, because it forces them to satisfy it or draw
      if (isDb) {
        score += 20;
      }
    }

    return { move, score };
  });

  // Sort by calculated score descending
  scoredMoves.sort((a, b) => b.score - a.score);

  const choice = scoredMoves[0].move;
  return {
    type: 'play',
    playerId: player.id,
    tileIndex: choice.tileIndex,
    tile: choice.tile,
    trainId: choice.trainId
  };
}
