const statusText = document.getElementById("status");
const socket = new WebSocket(
  "wss://kjqyt76qp3.execute-api.eu-central-1.amazonaws.com/prod/"
);
const winning_moves = [
  [1, 2, 3],
  [4, 5, 6],
  [7, 8, 9],
  [1, 4, 7],
  [2, 5, 8],
  [3, 6, 9],
  [1, 5, 9],
  [3, 5, 7],
];

let room_code = "";
let player_1 = ""; // X
let player_2 = ""; // O
let current_player = player_1;
let my_turn = false;

socket.onopen = () => {
  statusText.textContent = "Erfolgreich mit dem Websocket verbunden";
  refreshRoomList();
};

socket.onerror = () => {
  statusText.textContent = "Fehler bei Verbindung";
};

function test() {
  socket.send(JSON.stringify({ action: "test" }));
}

function createRoom() {
  socket.send(JSON.stringify({ action: "createRoom" }));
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

  socket.send(JSON.stringify({ action: "joinRoom", roomCode: input }));
}

function joinRoomById(roomId) {
  socket.send(JSON.stringify({ action: "joinRoom", roomCode: roomId }));
}

function leaveRoom() {
  if (room_code) {
    socket.send(JSON.stringify({ action: "leaveRoom", roomCode: room_code }));
  }
}

function gameTest() {
  socket.send(JSON.stringify({ action: "gameTest", roomCode: room_code }));
}

function showInRoomUI() {
  document.getElementById("roomCodeInput").style.display = "none";
  document.getElementById("joinRoomBtn").style.display = "none";
  document.getElementById("createRoomBtn").style.display = "none";
  document.getElementById("testDiv").style.display = "block";
  document.getElementById("leaveRoomBtn").style.display = "inline-block";
  document.getElementById("roomListContainer").style.display = "none";
}

function showHomepageUI() {
  document.getElementById("testDiv").style.display = "none";
  document.getElementById("leaveRoomBtn").style.display = "none";
  document.getElementById("roomCodeInput").style.display = "inline-block";
  document.getElementById("joinRoomBtn").style.display = "inline-block";
  document.getElementById("createRoomBtn").style.display = "inline-block";
  document.getElementById("roomListContainer").style.display = "block";
  document.getElementById("gameField").style.display = "none";
}

function refreshRoomList() {
  socket.send(JSON.stringify({ action: "listRooms" }));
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
                    <div>Raum: ${room.roomId}</div>
                    <div>
                        Spieler: ${room.playerCount}/2 | Erstellt: ${room.timeCreated}
                    </div>
                </div>
                <button onclick="joinRoomById('${room.roomId}')">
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
      action: "makeMove",
      roomCode: room_code,
      buttonId: buttonId,
    })
  );
}

function check_win() {
  gameStatus = document.getElementById("gameStatus");
  for (const [pos_1, pos_2, pos_3] of winning_moves) {
    btn_value_1 = document.getElementById(`gameButton_${pos_1}`).value;
    btn_value_2 = document.getElementById(`gameButton_${pos_2}`).value;
    btn_value_3 = document.getElementById(`gameButton_${pos_3}`).value;

    if (btn_value_1 == "") {
      continue;
    }

    if (btn_value_1 === btn_value_2 && btn_value_2 === btn_value_3) {
      console.log(btn_value_1, "won the game!");
      gameStatus.textContent = `${btn_value_1} won the game!`;
      document.getElementById("currentPlayerDisplay").style.display = "none";
    }
  }
}

function update_current_player_display() {
  current_player_display = document.getElementById("currentPlayerDisplay");

  if (current_player === player_1) {
    current_player_display.textContent = "Blau ist dran!";
  } else {
    current_player_display.textContent = "Rot ist dran!";
  }
}

socket.onmessage = (event) => {
  const message = JSON.parse(event.data);
  console.log("Empfangen:", message);

  if (message.action === "test") {
    statusText.textContent = "Gegner beigetreten! Spiel startet...";
  }

  if (message.action === "createRoom") {
    statusText.textContent =
      "Raum erstellt! Warte auf einen weiteren Spieler...  Dein Raumcode: " +
      message.roomCode;

    player_1 = message.connection_id;
    my_turn = true;

    showInRoomUI();
  }

  if (message.action === "errorCreatingRoom") {
    statusText.textContent = message.message;
  }
  if (message.action === "joinRoom") {
    // update statusText that the game is ready if a user joined
    if (message.success) {
      // set players by connectionids
      player_1 = message.player_1;
      player_2 = message.player_2;
      current_player = player_1;
      my_turn = false;

      // update room ui
      room_code = message.roomCode;
      statusText.textContent =
        "Spiel des Raums: " + message.roomCode + " kann starten!";
      document.getElementById("gameField").style.display = "block";
      showInRoomUI();
      update_current_player_display();

      console.log("Current Player: " + current_player);
      console.log("Player 1: " + player_1);
      console.log("Player 2: " + player_2);
    } else {
      // server error message
      statusText.textContent = message.message;
    }
  }

  if (message.action === "leaveRoom") {
    if (message.success) {
      statusText.textContent = message.message;
      showHomepageUI();
    } else {
      statusText.textContent = message.message;
    }
  }

  if (message.action === "playerLeft") {
    statusText.textContent = message.message;
  }

  if (message.action === "gameTest") {
    button = document.getElementById("testButton");

    if (button.value === "X" || button.value === "") button.value = "O";
    else if (button.value === "O") {
      button.value = "X";
    }
  }

  if (message.action === "listRooms") {
    if (message.rooms) {
      displayRoomList(message.rooms);
    } else {
      document.getElementById("roomList").innerHTML =
        "<p>Keine offenen Räume gefunden!.</p>";
    }
  }

  if (message.action === "makeMove") {
    if (!message.success) {
      return;
    }

    // check if its the players turn
    if (current_player != message.connection_id) {
      return;
    }

    // check if the cell is free
    button = document.getElementById(message.button_id);
    if (button.value != "") {
      return;
    }

    //console.log("ButtonId: "+message.button_id);
    //console.log("Current Player: "+current_player);

    if (current_player == player_1) {
      button.value = "X";
      button.style.backgroundColor = "blue";
      current_player = player_2;
    } else {
      button.value = "O";
      button.style.backgroundColor = "red";
      current_player = player_1;
    }
    console.log(my_turn);

    update_current_player_display();

    check_win();
  }
};
