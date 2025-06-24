function checkDraw() {
  let isDraw = true;
  for (let c = 0; c < numCols; c++) {
    for (let r = 0; r < numRows; r++) {
      if (board[r][c].textContent === "") {
        isDraw = false;
      }
    }
  }

  if (isDraw) {
    gameOver = true;
    console.log("Es gibt ein Unentschieden!");
    document.getElementById("gameStatus").textContent = "Es gibt ein Unentschieden!";
    document.getElementById("currentPlayerDisplay").style.display = "none";
  }
  return true;
}

function checkWin() {
  let result = "";
  for (let c = 0; c < numCols; c++) {
    for (let r = 0; r < numRows; r++) {
      if (board[r][c].textContent === "") {
        console.log("Button value: ", board[r][c].textContent);
        continue;
      }

      // check horizontal lines
      if (c >= 2) {
        if (
          board[r][c].textContent === board[r][c - 1].textContent &&
          board[r][c].textContent === board[r][c - 2].textContent
        ) {
          result = board[r][c].textContent;
        }
      }

      // check for vertical lines
      if (r >= 2) {
        if (
          board[r][c].textContent === board[r - 1][c].textContent &&
          board[r][c].textContent === board[r - 2][c].textContent
        ) {
          result = board[r][c].textContent;
        }
      }

      // check for diagonal lines
      if (c >= 2 && r >= 2) {
        if (
          board[r][c].textContent === board[r - 1][c - 1].textContent &&
          board[r][c].textContent === board[r - 2][c - 2].textContent
        ) {
          result = board[r][c].textContent;
        }
      }

      if (c <= 2 && r >= 2) {
        if (
          board[r][c].textContent === board[r - 1][c + 1].textContent &&
          board[r][c].textContent === board[r - 2][c + 2].textContent
        ) {
          result = board[r][c].textContent;
        }
      }
    }
  }

  if (result != "") {
    if (result === "X") result = "Blau";
    else result = "Rot";

    gameOver = true;
    console.log(result, "hat gewonnen!");
    document.getElementById("gameStatus").textContent = `${result} hat gewonnen!`;
    document.getElementById("currentPlayerDisplay").style.display = "none";
  }
}
