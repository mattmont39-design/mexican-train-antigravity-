import { getValidMovesForPlayer, isDouble } from './gameEngine.js';

/**
 * Server-Side AI Decision Maker (identical to client version for deterministic sync)
 */
export function getAIDecision(player, gameState) {
  let validMoves = getValidMovesForPlayer(player, gameState);

  if (gameState.drawnPlayableTile) {
    const drawn = gameState.drawnPlayableTile;
    validMoves = validMoves.filter(m => 
      (m.tile[0] === drawn[0] && m.tile[1] === drawn[1]) ||
      (m.tile[0] === drawn[1] && m.tile[1] === drawn[0])
    );
  }

  if (validMoves.length === 0) {
    if (gameState.boneyard.length > 0) {
      return { type: 'draw', playerId: player.id };
    } else {
      return { type: 'pass', playerId: player.id };
    }
  }

  const difficulty = player.difficulty || 'medium';

  if (difficulty === 'easy') {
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
    const sortedMoves = [...validMoves].sort((a, b) => {
      const aIsDb = isDouble(a.tile);
      const bIsDb = isDouble(b.tile);
      if (aIsDb && !bIsDb) return -1;
      if (!aIsDb && bIsDb) return 1;

      const aScore = a.tile[0] + a.tile[1];
      const bScore = b.tile[0] + b.tile[1];
      return bScore - aScore;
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

  // Hard AI
  const dangerousOpponents = gameState.players.filter(p => p.id !== player.id && p.hand.length <= 3);
  const isOpponentDangerous = dangerousOpponents.length > 0;

  const scoredMoves = validMoves.map(move => {
    let score = 0;
    const tileSum = move.tile[0] + move.tile[1];
    const isDb = isDouble(move.tile);

    score += tileSum;

    if (isDb) {
      score += 40;
    }

    if (player.trainOpen && move.trainId === player.id) {
      score += 50;
    }

    if (isOpponentDangerous) {
      const isDangerousTrain = dangerousOpponents.some(op => op.id === move.trainId);
      if (isDangerousTrain) {
        score -= 30;
      }
      
      if (isDb) {
        score += 20;
      }
    }

    return { move, score };
  });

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
