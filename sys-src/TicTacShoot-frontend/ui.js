function updateGameInfo() {
  const currentPlayerDisplay = document.getElementById("currentPlayerDisplay");

  let playerColor = "";
  let playerSymbol = "";
  let playerColorClass = "";

  if (playerID === player1) {
    playerColor = "Weiss";
    playerSymbol = "X";
    playerColorClass = "white-player";
  } else if (playerID === player2) {
    playerColor = "Rot";
    playerSymbol = "O";
    playerColorClass = "red-player";
  }

  let currentPlayerText = "";
  if (currentPlayer === player1) {
    currentPlayerText = "Weiss ist dran!";
  } else if (currentPlayer === player2) {
    currentPlayerText = "Rot ist dran!";
  }

  currentPlayerDisplay.innerHTML = `<div id="playerColorText" class = ${playerColorClass}>
                                        <strong>Du bist Spieler ${playerColor} (${playerSymbol})</strong>
                                    </div>
                                    <br><br>${currentPlayerText}`;


  if (gameMode === "shoot") {
    if (trapCounter > 5) {
      trapCounter = 5;
    }
    document.getElementById(
      "TicTacShootProbability"
    ).textContent = `Verlierwahrscheinlichkeit der Falle ${trapCounter}/6`;
  }
}

function initializeBoard(rows, cols, containerId) {
  const container = document.getElementById(containerId);
  // Clear existing content --> else possible to get 3x6 grid with 3x3 game board
  container.innerHTML = "";

  board = [];

  for (let i = 0; i < rows; i++) {
    const row = [];
    const rowDiv = document.createElement("div");
    rowDiv.style.display = "flex";

    for (let j = 0; j < cols; j++) {
      const button = document.createElement("button");
      //button.textContent = "";
      button.id = `button-${i}-${j}`;
      button.className = "gameButton";
      button.onclick = () => makeMove(button.id, false);
      button.style.margin = "4px";

      row.push(button);
      rowDiv.appendChild(button);
    }

    board.push(row);
    container.appendChild(rowDiv);
  }
  if (gameMode === "super" && superFieldButtonID) {
    let superFieldButton = document.getElementById(superFieldButtonID);
    if (superFieldButton) {
      superFieldButton.onclick = () => makeMoveSuperField(superFieldButtonID);
      console.log("Super Field Button ID: " + superFieldButtonID);
      superFieldButton.style.backgroundColor = "yellow";
    } else {
      console.log("SuperFieldButton not found with ID: " + superFieldButtonID);
    }
  }
  document.getElementById("gameField").style.display = "block";
  updateGameInfo();
}

function showInRoomUI() {
  document.getElementById("roomCodeInput").style.display = "none";
  document.getElementById("joinRoomBtn").style.display = "none";
  document.getElementById("leaveRoomBtn").style.display = "inline-block";
  document.getElementById("roomListContainer").style.display = "none";
  document.getElementById("createRoomBtn").style.display = "none";
  document.getElementById("createSuperRoomBtn").style.display = "none";
  document.getElementById("createTicTacShootRoomBtn").style.display = "none";
}

function showHomepageUI() {
  document.getElementById("leaveRoomBtn").style.display = "none";
  document.getElementById("roomCodeInput").style.display = "inline-block";
  document.getElementById("joinRoomBtn").style.display = "inline-block";
  document.getElementById("roomListContainer").style.display = "block";
  document.getElementById("gameField").style.display = "none";
  document.getElementById("createRoomBtn").style.display = "inline-block";
  document.getElementById("createSuperRoomBtn").style.display = "inline-block";
  document.getElementById("createTicTacShootRoomBtn").style.display = "inline-block";
}

function refreshRoomList() {
  socket.send(JSON.stringify({ action: "list_rooms" }));
}

function displayRoomList(rooms) {
  const roomListElement = document.getElementById("roomList");

  if (rooms.length === 0) {
    roomListElement.innerHTML = "<p>Keine offenen Räume verfügbar.</p>";
    return;
  }

  let tableHTML = `
    <table class="room-table">
      <thead>
        <tr>
          <th>Raumcode</th>
          <th>Spielmodus</th>
          <th>Spieler</th>
          <th>Erstellt</th>
          <th>Aktion</th>
        </tr>
      </thead>
      <tbody>
  `;
  rooms.forEach((room) => {
    tableHTML += `
      <tr>
        <td>${room.room_id}</td>
        <td>${room.game_mode}</td>
        <td>${room.player_count}/2</td>
        <td>${room.time_created}</td>
        <td>
          <button onclick="joinRoomById('${room.room_id}')">Beitreten</button>
        </td>
      </tr>
    `;
  });
  tableHTML += `
      </tbody>
    </table>
  `;

  roomListElement.innerHTML = tableHTML;
}

function updateButtons(pressedTraps) {
  for (let row = 0; row < numRows; row++) {
    for (let col = 0; col < numCols; col++) {
      button = board[row][col];

      if (button.textContent === "X") {
        button.classList.add("x");
      }
      if (button.textContent === "O") {
        button.classList.add("o");
      }
      if (button.id === superFieldButtonID) {
        //if (button.textContent === "") {
        button.style.backgroundColor = "yellow";
        //}
      }
    }
  }
  // change past traps background to purple
  if (pressedTraps.length > 0) {
    pressedTraps.forEach((id) => {
      const button = document.getElementById(id);
      if (button) {
        button.style.backgroundColor = "purple";
      }
    });
  }
}





// Setup for ui.test.js
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    updateGameInfo,
    initializeBoard,
    showInRoomUI,
    showHomepageUI,
    refreshRoomList,
    displayRoomList,
    updateButtons,
  };
}