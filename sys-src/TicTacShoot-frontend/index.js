const statusText = document.getElementById("status");
const socket = new WebSocket("wss://kjqyt76qp3.execute-api.eu-central-1.amazonaws.com/prod/");

let board = [];
let numCols = 3;
let numRows = 3;
let roomCode = "";
let player1 = ""; // X
let player2 = ""; // O
let currentPlayer = player1;
let myTurn = false;
let playerID = localStorage.getItem("playerID");
let gameMode = "";
let superFieldButtonID = "";
let gameOver = false;
let probability = 0;

socket.onopen = () => {
  handleOnOpen();
};

socket.onerror = () => {
  statusText.textContent = "Fehler bei Verbindung";
};

function test() {
  socket.send(JSON.stringify({ action: "test" }));
}

function createRoom() {
  socket.send(JSON.stringify({ action: "create_room", player_id: playerID, game_mode: "normal", cols: 3, rows: 3 }));
}

function createSuperRoom() {
  socket.send(JSON.stringify({ action: "create_room", player_id: playerID, game_mode: "super", cols: 4, rows: 4 }));
}

function createTicTacShootRoom() {
  socket.send(JSON.stringify({ action: "create_room", player_id: playerID, game_mode: "shoot", cols: 6, rows: 6 }));
}

function joinRoom() {
  const input = document.getElementById("roomCodeInput").value.trim().toUpperCase();

  if (input.length < 3) {
    statusText.textContent = "Bitte gültigen Raumcode eingeben.";
    return;
  }

  socket.send(JSON.stringify({ action: "join_room", room_code: input, player_id: playerID }));
}

function joinRoomById(roomId) {
  socket.send(JSON.stringify({ action: "join_room", room_code: roomId, player_id: playerID }));
}

function leaveRoom() {
  if (roomCode) {
    socket.send(JSON.stringify({ action: "leave_room", room_code: roomCode }));
    localStorage.removeItem("currentRoomCode");
    roomCode = "";
    resetVariables();
    location.reload();
  }
}

function makeMove(buttonId, isSuperButton) {
  socket.send(
    JSON.stringify({
      action: "make_move",
      room_code: roomCode,
      button_id: buttonId,
      player_id: playerID,
      is_super_button: isSuperButton,
    })
  );
}

function updateDbEntry() {
  dict = boardToDict();
  socket.send(JSON.stringify({ action: "update_db_entry", room_code: roomCode, game_state: dict }));
}

socket.onmessage = (event) => {
  const message = JSON.parse(event.data);
  console.log("Empfangen:", message);

  if (message.action === "test") {
    statusText.textContent = "Gegner beigetreten! Spiel startet...";
  }

  if (message.action === "create_room") {
    handleCreateRoom(message);
  }

  if (message.action === "error_creating_room") {
    statusText.textContent = message.message;
  }
  if (message.action === "join_room") {
    handleJoinRoom(message);
  }

  if (message.action === "rejoin_room") {
    handleRejoinRoom(message);
  }

  if (message.action === "update_board") {
    handleUpdateBoard(message);
  }

  if (message.action === "leave_room") {
    handleLeaveRoom(message);
  }

  if (message.action === "player_left") {
    statusText.textContent = message.message;
  }

  if (message.action === "list_rooms") {
    if (message.rooms) {
      displayRoomList(message.rooms);
    } else {
      document.getElementById("roomList").innerHTML = "<p>Keine offenen Räume gefunden!.</p>";
    }
  }

  if (message.action === "make_move") {
    handleMakeMove(message);
  }
};
