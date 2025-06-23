const statusText = document.getElementById("status");
const socket = new WebSocket(
  "wss://kjqyt76qp3.execute-api.eu-central-1.amazonaws.com/prod/"
);
const winningMoves = [
  [1, 2, 3],
  [4, 5, 6],
  [7, 8, 9],
  [1, 4, 7],
  [2, 5, 8],
  [3, 6, 9],
  [1, 5, 9],
  [3, 5, 7],
];

let roomCode = "";
let player1 = ""; // X
let player2 = ""; // O
let currentPlayer = player1;
let myTurn = false;

socket.onopen = () => {
  statusText.textContent = "Erfolgreich mit dem Websocket verbunden";
  const savedRoomCode = localStorage.getItem("currentRoomCode");
  if (savedRoomCode) {
    roomCode = savedRoomCode;
    socket.send(
      JSON.stringify({ action: "rejoin_room", room_code: savedRoomCode })
    );
    showInRoomUI();
    statusText.textContent = "Trete Raum " + savedRoomCode + " wieder bei...";
  } else {
    refreshRoomList();
  }
};

socket.onerror = () => {
  statusText.textContent = "Fehler bei Verbindung";
};

function test() {
  socket.send(JSON.stringify({ action: "test" }));
}

function createRoom() {
  socket.send(JSON.stringify({ action: "create_room" }));
}

function joinRoom() {
  const input = document
    .getElementById("roomCodeInput")
    .value.trim()
    .toUpperCase();

  if (input.length < 3) {
    statusText.textContent = "Bitte gültigen Raumcode eingeben.";
    return;
  }

  socket.send(JSON.stringify({ action: "join_room", room_code: input }));
}

function joinRoomById(roomId) {
  socket.send(JSON.stringify({ action: "join_room", room_code: roomId }));
}

function leaveRoom() {
  if (roomCode) {
    socket.send(JSON.stringify({ action: "leave_room", room_code: roomCode }));
    localStorage.removeItem("currentRoomCode");
    roomCode = "";
  }
}

function showInRoomUI() {
  document.getElementById("roomCodeInput").style.display = "none";
  document.getElementById("joinRoomBtn").style.display = "none";
  document.getElementById("createRoomBtn").style.display = "none";
  document.getElementById("leaveRoomBtn").style.display = "inline-block";
  document.getElementById("roomListContainer").style.display = "none";
}

function showHomepageUI() {
  document.getElementById("leaveRoomBtn").style.display = "none";
  document.getElementById("roomCodeInput").style.display = "inline-block";
  document.getElementById("joinRoomBtn").style.display = "inline-block";
  document.getElementById("createRoomBtn").style.display = "inline-block";
  document.getElementById("roomListContainer").style.display = "block";
  document.getElementById("gameField").style.display = "none";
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

  let roomListHTML = "";
  rooms.forEach((room) => {
    roomListHTML += `
            <div>
                <div>
                    <div>Raum: ${room.room_id}</div>
                    <div>Raum: ${room.room_id}</div>
                    <div>
                        Spieler: ${room.player_count}/2 | Erstellt: ${room.time_created}
                        Spieler: ${room.player_count}/2 | Erstellt: ${room.time_created}
                    </div>
                </div>
                <button onclick="joinRoomById('${room.room_id}')">
                <button onclick="joinRoomById('${room.room_id}')">
                    Beitreten
                </button>
            </div>
        `;
  });

  roomListElement.innerHTML = roomListHTML;
}

function makeMove(buttonId) {
  socket.send(
    JSON.stringify({
      action: "make_move",
      room_code: roomCode,
      button_id: buttonId,
    })
  );
}

function checkWin() {
  gameStatus = document.getElementById("gameStatus");

  // check winning moves
  for (const [pos_1, pos_2, pos_3] of winningMoves) {
    btnValue1 = document.getElementById(`gameButton${pos_1}`).textContent;
    btnValue2 = document.getElementById(`gameButton${pos_2}`).textContent;
    btnValue3 = document.getElementById(`gameButton${pos_3}`).textContent;

    if (btnValue1 == "") {
      continue;
    }

    if (btnValue1 === btnValue2 && btnValue2 === btnValue3) {
      console.log(btnValue1, "won the game!");
      gameStatus.textContent = `${btnValue1} won the game!`;
      document.getElementById("currentPlayerDisplay").style.display = "none";
    }
  }

  // check if there is a free cell
  let draw = true;
  for (let i = 1; i <= 9; i++) {
    btnValue = document.getElementById(`gameButton${i}`).textContent;

    if (btnValue == "") {
      draw = false;
    }
  }
  if (draw) {
    console.log("It's a draw!");
    gameStatus.textContent = "It's a draw!";
    document.getElementById("currentPlayerDisplay").style.display = "none";
  }
}

function updateCurrentPlayerDisplay() {
  currentPlayerDisplay = document.getElementById("currentPlayerDisplay");

  if (currentPlayer === player1) {
    currentPlayerDisplay.textContent = "Blau ist dran!";
  } else {
    currentPlayerDisplay.textContent = "Rot ist dran!";
  }
}

socket.onmessage = (event) => {
  const message = JSON.parse(event.data);
  console.log("Empfangen:", message);

  if (message.action === "test") {
    statusText.textContent = "Gegner beigetreten! Spiel startet...";
  }

  if (message.action === "create_room") {
    roomCode = message.room_code;
    statusText.textContent =
      "Raum erstellt! Warte auf einen weiteren Spieler...  Dein Raumcode: " +
      roomCode;
    localStorage.setItem("currentRoomCode", roomCode);

    player1 = message.connection_id;
    myTurn = true;
    showInRoomUI();
  }

  if (message.action === "error_creating_room") {
    statusText.textContent = message.message;
  }
  if (message.action === "join_room" || message.action === "rejoin_room") {
    // update statusText that the game is ready if a user joined
    if (message.success) {
      // set players by connectionids
      player1 = message.player_1;
      player2 = message.player_2;
      currentPlayer = player1;
      myTurn = false;

      // update room ui
      roomCode = message.room_code;
      statusText.textContent =
        "Spiel des Raums: " + message.room_code + " kann starten!";
      document.getElementById("gameField").style.display = "block";

      localStorage.setItem("currentRoomCode", roomCode);
      showInRoomUI();
      updateCurrentPlayerDisplay();

      console.log("Current Player: " + currentPlayer);
      console.log("Player 1: " + player1);
      console.log("Player 2: " + player2);
    } else {
      statusText.textContent = message.message;
      if (message.action === "rejoin_room") {
        localStorage.removeItem("currentRoomCode");
        roomCode = "";
        showHomepageUI();
        refreshRoomList();
      }
    }
  }

  if (message.action === "leave_room") {
    if (message.success) {
      statusText.textContent = message.message;
      localStorage.removeItem("currentRoomCode");
      roomCode = "";
      showHomepageUI();
      refreshRoomList();
    } else {
      statusText.textContent = message.message;
    }
  }

  if (message.action === "player_left") {
    statusText.textContent = message.message;
  }

  if (message.action === "list_rooms") {
    if (message.rooms) {
      displayRoomList(message.rooms);
    } else {
      document.getElementById("roomList").innerHTML =
        "<p>Keine offenen Räume gefunden!.</p>";
    }
  }

  if (message.action === "make_move") {
    if (!message.success) {
      return;
    }

    // check if its the players turn
    if (currentPlayer != message.connection_id) {
      return;
    }

    // check if the cell is free
    button = document.getElementById(message.button_id);
    if (button.textContent != "") {
      return;
    }

    //console.log("ButtonId: "+message.button_id);
    //console.log("Current Player: "+current_player);

    if (currentPlayer == player1) {
      button.textContent = "X";
      button.style.backgroundColor = "blue";
      currentPlayer = player2;
    } else {
      button.textContent = "O";
      button.style.backgroundColor = "red";
      currentPlayer = player1;
    }
    console.log(myTurn);

    updateCurrentPlayerDisplay();

    checkWin();
  }
};
