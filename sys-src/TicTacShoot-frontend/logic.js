function checkDraw() {
  console.log("Checking for draw...");
  let isDraw = true;
  for (let c = 0; c < numCols; c++) {
    for (let r = 0; r < numRows; r++) {
      if (board[r][c].textContent === "") {
        isDraw = false;
      }
    }
  }

  if (isDraw) {
    concludeGame("d");
  }
}

function checkWin() {
  console.log("Checking for win...");
  let result = "";
  // Check horizontal wins
  for (let r = 0; r < numRows; r++) {
    for (let c = 0; c <= numCols - 3; c++) {
      if (board[r][c].textContent === "") {
        continue;
      }

      if (
        board[r][c].textContent === board[r][c + 1].textContent &&
        board[r][c].textContent === board[r][c + 2].textContent
      ) {
        result = board[r][c].textContent;
      }
    }
  }
  // Check vertical wins
  for (let c = 0; c < numCols; c++) {
    for (let r = 0; r <= numRows - 3; r++) {
      if (board[r][c].textContent === "") {
        continue;
      }

      if (
        board[r][c].textContent === board[r + 1][c].textContent &&
        board[r][c].textContent === board[r + 2][c].textContent
      ) {
        result = board[r][c].textContent;
      }
    }
  }
  // check for diagonal lines
  for (let r = 0; r <= numRows - 3; r++) {
    for (let c = 0; c <= numCols - 3; c++) {
      if (board[r][c].textContent === "") {
        continue;
      }

      if (
        board[r][c].textContent === board[r + 1][c + 1].textContent &&
        board[r][c].textContent === board[r + 2][c + 2].textContent
      ) {
        result = board[r][c].textContent;
      }
    }
  }
  for (let r = 0; r <= numRows - 3; r++) {
    for (let c = 2; c < numCols; c++) {
      if (board[r][c].textContent === "") {
        continue;
      }
      if (
        board[r][c].textContent === board[r + 1][c - 1].textContent &&
        board[r][c].textContent === board[r + 2][c - 2].textContent
      ) {
        result = board[r][c].textContent;
      }
    }
  }

  console.log("Result of win check: ", result);
  if (result != "") {
    concludeGame(result);
  }
}

function concludeGame(result) {
  gameOver = true;

  if (result === "d") {
    console.log("Unentschieden!");
    document.getElementById("gameStatus").textContent = "Unentschieden";
  } else {
    let winnerMessage = "";
    let winnerTextColor = "";
    if (result === "X") {
      winnerMessage = "Weiss";
      winnerTextColor = "white-player";
    }else{
      winnerMessage = "Rot";
      winnerTextColor = "red-player";
    } 

    console.log(winnerMessage, "hat gewonnen!");
    document.getElementById("gameStatus").className = winnerTextColor; 
    document.getElementById("gameStatus").textContent = `${winnerMessage} hat gewonnen`;
  }
  document.getElementById("currentPlayerDisplay").style.display = "none";

  // notify databank of the game conclusion --> data is called on rejoin
  socket.send(JSON.stringify({ action: "game_concluded", room_code: roomCode, conclusion: result }));
}





// Setup for logic.test.js
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    checkDraw,
    checkWin,
    concludeGame,
  };
}