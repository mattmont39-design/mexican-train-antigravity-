/**
 * Mexican Train Dominoes - Core Game Engine
 * Copy of the client utility to be run server-side in Node environment.
 */

// Generate a Double-Twelve domino deck (91 tiles)
export function generateDeck() {
  const deck = [];
  for (let i = 0; i <= 12; i++) {
    for (let j = i; j <= 12; j++) {
      deck.push([i, j]);
    }
  }
  return deck;
}

// Fisher-Yates Shuffle
export function shuffleDeck(deck) {
  const shuffled = [...deck];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

// Get the starting hand size based on number of players
export function getStartingHandSize(playerCount) {
  if (playerCount <= 4) return 15;
  if (playerCount === 5) return 12;
  if (playerCount === 6) return 11;
  if (playerCount === 7) return 10;
  return 9; // 8 players
}

// Get the open end of a train
export function getTrainOpenEnd(train, engineVal) {
  if (!train || train.length === 0) {
    return engineVal;
  }
  return train[train.length - 1][1];
}

// Check if a domino is a double
export function isDouble(tile) {
  return tile && tile[0] === tile[1];
}

// Validate if a player can play a specific tile on a specific train
export function isValidMove(tile, trainId, train, player, gameState) {
  const engineVal = gameState.engineTile[0];
  const openEnd = getTrainOpenEnd(train, engineVal);

  const matches = tile[0] === openEnd || tile[1] === openEnd;
  if (!matches) return false;

  if (gameState.doubleSatisfyTrainId) {
    return trainId === gameState.doubleSatisfyTrainId;
  }

  if (trainId === 'mexican') {
    return true;
  }
  if (trainId === player.id) {
    return true;
  }
  
  const trainOwner = gameState.players.find(p => p.id === trainId);
  return trainOwner && trainOwner.trainOpen;
}

// Orient a tile so it can be added to a train
export function orientTile(tile, openEnd) {
  if (tile[0] === openEnd) {
    return [tile[0], tile[1]];
  } else if (tile[1] === openEnd) {
    return [tile[1], tile[0]];
  }
  return null;
}

// Return list of all valid plays for a player in their current hand
export function getValidMovesForPlayer(player, gameState) {
  const validPlays = [];
  const engineVal = gameState.engineTile[0];

  // If a tile was just drawn and is playable, restrict plays to ONLY that tile
  let handTiles = player.hand.map((tile, index) => ({ tile, index }));
  if (gameState.drawnPlayableTile) {
    const drawn = gameState.drawnPlayableTile;
    handTiles = handTiles.filter(item => 
      (item.tile[0] === drawn[0] && item.tile[1] === drawn[1]) ||
      (item.tile[0] === drawn[1] && item.tile[1] === drawn[0])
    );
  }

  handTiles.forEach(({ tile, index }) => {
    const mexTrain = gameState.mexicanTrain;
    if (isValidMove(tile, 'mexican', mexTrain, player, gameState)) {
      validPlays.push({ tileIndex: index, tile, trainId: 'mexican' });
    }

    gameState.players.forEach(otherPlayer => {
      const pTrain = gameState.personalTrains[otherPlayer.id] || [];
      if (isValidMove(tile, otherPlayer.id, pTrain, player, gameState)) {
        validPlays.push({ tileIndex: index, tile, trainId: otherPlayer.id });
      }
    });
  });

  return validPlays;
}

// Calculate the score of a hand (sum of remaining pips)
export function calculateHandScore(hand) {
  return hand.reduce((sum, tile) => sum + tile[0] + tile[1], 0);
}

/**
 * Initialize a new game state
 */
export function initializeGame(players, startingEngineVal = 12) {
  let deck = generateDeck();
  deck = shuffleDeck(deck);

  const engineIndex = deck.findIndex(
    tile => tile[0] === startingEngineVal && tile[1] === startingEngineVal
  );
  let engineTile = [startingEngineVal, startingEngineVal];
  if (engineIndex !== -1) {
    deck.splice(engineIndex, 1);
  }

  const handSize = getStartingHandSize(players.length);

  const gamePlayers = players.map((p, idx) => {
    const hand = deck.splice(0, handSize);
    return {
      id: p.id || `player-${idx}`,
      name: p.name || `Player ${idx + 1}`,
      isAI: !!p.isAI,
      difficulty: p.difficulty || 'medium',
      hand,
      score: p.score || 0,
      trainOpen: false,
      seatIndex: idx
    };
  });

  const personalTrains = {};
  gamePlayers.forEach(p => {
    personalTrains[p.id] = [];
  });

  return {
    players: gamePlayers,
    mexicanTrain: [],
    personalTrains,
    boneyard: deck,
    currentPlayerIndex: 0,
    engineTile,
    gamePhase: 'playing',
    doubleSatisfyTrainId: null,
    extraTurn: false,
    roundNumber: 13 - startingEngineVal,
    startingEngineVal,
    history: []
  };
}

/**
 * Process a player action and return the next state
 */
export function reduceGameState(state, action) {
  if (state.gamePhase !== 'playing') return state;

  const nextState = JSON.parse(JSON.stringify(state));
  const activePlayer = nextState.players[nextState.currentPlayerIndex];

  if (activePlayer.id !== action.playerId) {
    return state;
  }

  const addHistory = (text) => {
    nextState.history.unshift({
      id: Math.random().toString(36).substring(2, 9),
      timestamp: Date.now(),
      text
    });
    if (nextState.history.length > 50) {
      nextState.history.pop();
    }
  };

  if (action.type === 'play') {
    const { tileIndex, tile, trainId } = action;
    const playerHand = activePlayer.hand;
    const handTile = playerHand[tileIndex];

    if (!handTile || handTile[0] !== tile[0] || handTile[1] !== tile[1]) {
      return state;
    }

    const targetTrain = trainId === 'mexican' 
      ? nextState.mexicanTrain 
      : nextState.personalTrains[trainId];

    if (!isValidMove(tile, trainId, targetTrain, activePlayer, nextState)) {
      return state;
    }

    const openEnd = getTrainOpenEnd(targetTrain, nextState.engineTile[0]);
    const oriented = orientTile(tile, openEnd);
    targetTrain.push(oriented);

    playerHand.splice(tileIndex, 1);

    const tileStr = `[${tile[0]}|${tile[1]}]`;
    const trainName = trainId === 'mexican' 
      ? "the Mexican Train" 
      : (trainId === activePlayer.id ? "their personal train" : `${nextState.players.find(p => p.id === trainId).name}'s train`);
    
    addHistory(`${activePlayer.name} played ${tileStr} on ${trainName}.`);

    if (trainId === activePlayer.id) {
      activePlayer.trainOpen = false;
    }

    if (nextState.doubleSatisfyTrainId && trainId === nextState.doubleSatisfyTrainId) {
      nextState.doubleSatisfyTrainId = null;
      addHistory(`${activePlayer.name} satisfied the double.`);
    }

    if (playerHand.length === 0) {
      nextState.gamePhase = 'round-end';
      addHistory(`${activePlayer.name} went out! Round ends.`);
      
      nextState.players.forEach(p => {
        const roundPenalty = calculateHandScore(p.hand);
        p.score += roundPenalty;
      });
      return nextState;
    }

    if (isDouble(tile)) {
      nextState.doubleSatisfyTrainId = trainId;
      nextState.extraTurn = false; // Turn ends immediately
      addHistory(`${activePlayer.name} played a double ${tileStr}! The double must be satisfied.`);
      advanceTurn(nextState);
      return nextState;
    }

    nextState.extraTurn = false;
    advanceTurn(nextState);

  } else if (action.type === 'draw') {
    if (nextState.boneyard.length === 0) {
      addHistory(`${activePlayer.name} wanted to draw, but the boneyard is empty!`);
      return reduceGameState(nextState, { type: 'pass', playerId: activePlayer.id });
    }

    const drawnTile = nextState.boneyard.shift();
    activePlayer.hand.push(drawnTile);
    addHistory(`${activePlayer.name} drew a tile from the boneyard.`);

    const validMovesWithDrawn = getValidMovesForPlayer(activePlayer, nextState);
    const playableMoves = validMovesWithDrawn.filter(m => 
      m.tile[0] === drawnTile[0] && m.tile[1] === drawnTile[1] || 
      m.tile[0] === drawnTile[1] && m.tile[1] === drawnTile[0]
    );

    if (playableMoves.length > 0) {
      nextState.drawnPlayableTile = drawnTile;
      addHistory(`The drawn tile [${drawnTile[0]}|${drawnTile[1]}] is playable!`);
      return nextState;
    } else {
      activePlayer.trainOpen = true;
      addHistory(`${activePlayer.name} could not play the drawn tile. Their train is now OPEN.`);
      
      nextState.extraTurn = false;
      advanceTurn(nextState);
    }

  } else if (action.type === 'pass') {
    activePlayer.trainOpen = true;
    addHistory(`${activePlayer.name} passed. Their train is now OPEN.`);

    nextState.extraTurn = false;
    advanceTurn(nextState);
  }

  if (checkGameBlocked(nextState)) {
    nextState.gamePhase = 'round-end';
    addHistory(`The game is blocked! No players can make a move. Round ends.`);
    nextState.players.forEach(p => {
      const roundPenalty = calculateHandScore(p.hand);
      p.score += roundPenalty;
    });
  }

  return nextState;
}

function advanceTurn(state) {
  delete state.drawnPlayableTile;
  state.currentPlayerIndex = (state.currentPlayerIndex + 1) % state.players.length;
}

export function checkGameBlocked(state) {
  if (state.boneyard.length > 0) return false;
  for (let i = 0; i < state.players.length; i++) {
    const validMoves = getValidMovesForPlayer(state.players[i], state);
    if (validMoves.length > 0) {
      return false;
    }
  }
  return true;
}

export function startNextRound(state) {
  const nextEngineVal = state.startingEngineVal - 1;
  if (nextEngineVal < 0) {
    const finishedState = JSON.parse(JSON.stringify(state));
    finishedState.gamePhase = 'game-over';
    return finishedState;
  }

  const playerProfiles = state.players.map(p => ({
    id: p.id,
    name: p.name,
    isAI: p.isAI,
    difficulty: p.difficulty,
    score: p.score
  }));

  const newState = initializeGame(playerProfiles, nextEngineVal);
  newState.history = [
    {
      id: Math.random().toString(36).substring(2, 9),
      timestamp: Date.now(),
      text: `--- Round ${newState.roundNumber} Started! Engine is [${nextEngineVal}|${nextEngineVal}] ---`
    },
    ...state.history
  ];

  return newState;
}
