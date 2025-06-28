function generatePlayerID() {
  const randomId = Math.random().toString(36).substring(2, 10);
  console.log("Generierte PlayerID: " + randomId);
  return randomId;
}

function boardToDict() {
  const boardState = {
    player1: player1,
    player2: player2,
    rows: numRows,
    cols: numCols,
    currentPlayer: currentPlayer,
    gameOver: gameOver,
  };

  for (let row = 0; row < numRows; row++) {
    for (let col = 0; col < numCols; col++) {
      button = board[row][col];
      boardState[button.id] = button.textContent;
    }
  }
  return boardState;
}

function resetVariables(){
  board = [];
  numCols = 3;
  numRows = 3;
  roomCode = "";
  player1 = ""; // X
  player2 = ""; // O
  currentPlayer = player1;
  myTurn = false;
  playerID = localStorage.getItem("playerID");
  gameMode = "";
  superFieldButtonID = "";
  gameOver = false;
}





// Setup for utils.test.js
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    generatePlayerID,
    boardToDict,
    resetVariables,
  };
}