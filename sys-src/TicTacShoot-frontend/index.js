const statusText = document.getElementById("status");
const socket = new WebSocket("wss://kjqyt76qp3.execute-api.eu-central-1.amazonaws.com/prod/");

let board = [];
let numCols = 4;
let numRows = 4;
let roomCode = "";
let player1 = ""; // X
let player2 = ""; // O
let currentPlayer = player1;
let myTurn = false;
let playerID = localStorage.getItem("playerID");
let gameMode = "";
let superFieldButtonID = "";
let gameOver = false; 

socket.onopen = () => {
  statusText.textContent = "Erfolgreich mit dem Websocket verbunden";
  const savedRoomCode = localStorage.getItem("currentRoomCode");
  console.log("Aktuelle PlayerID: " + playerID);
  if(!playerID){
    id = generatePlayerID();
    playerID = id;
    localStorage.setItem("playerID", id);
    console.log("Neue PlayerID generiert: " + id);
  }

  if(savedRoomCode) {
    roomCode = savedRoomCode;
    socket.send(JSON.stringify({ action: "rejoin_room", room_code: savedRoomCode }));
    showInRoomUI();
    statusText.textContent = "Trete Raum " + savedRoomCode + " wieder bei...";
  } else {
    refreshRoomList();
  };
}

socket.onerror = () => {
  statusText.textContent = "Fehler bei Verbindung";
};

function test() {
  socket.send(JSON.stringify({ action: "test" }));
}

function createRoom() {
  socket.send(JSON.stringify({ action: "create_room", player_id: playerID, game_mode: "normal" }));
}

function createSuperRoom() {
  socket.send(JSON.stringify({ action: "create_room", player_id: playerID, game_mode: "super", cols: numCols, rows: numRows }));
}

function generatePlayerID() {
  const randomId = Math.random().toString(36).substring(2, 10); 
  console.log("Generierte PlayerID: " + randomId); 
  return randomId;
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
  }
}

function showInRoomUI() {
  document.getElementById("roomCodeInput").style.display = "none";
  document.getElementById("joinRoomBtn").style.display = "none";
  document.getElementById("leaveRoomBtn").style.display = "inline-block";
  document.getElementById("roomListContainer").style.display = "none";
  document.getElementById("leaveRoomBtn").style.display = "inline-block";
  document.getElementById("createRoomBtn").style.display = "none";
  document.getElementById("createSuperRoomBtn").style.display = "none";
}

function showHomepageUI() {
  document.getElementById("leaveRoomBtn").style.display = "none";
  document.getElementById("roomCodeInput").style.display = "inline-block";
  document.getElementById("joinRoomBtn").style.display = "inline-block";
  document.getElementById("roomListContainer").style.display = "block";
  document.getElementById("gameField").style.display = "none";
  document.getElementById("createRoomBtn").style.display = "inline-block";
  document.getElementById("createSuperRoomBtn").style.display = "inline-block";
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
                    <div>
                        Spieler: ${room.player_count}/2 | Modus: ${room.game_mode} | Erstellt: ${room.time_created} 
                    </div>
                </div>
                <button onclick="joinRoomById('${room.room_id}')">
                    Beitreten
                </button>
            </div>
        `;
  });

  roomListElement.innerHTML = roomListHTML;
}

function makeMove(buttonId, isSuperButton) {
  socket.send(
    JSON.stringify({
      action: "make_move",
      room_code: roomCode,
      button_id: buttonId,
      player_id: playerID,
      is_super_button: isSuperButton
    })
  );
}
function checkDraw() {
  for (let c = 0; c < numCols; c++) {
    for (let r = 0; r < numRows; r++) {
      if (board[r][c].textContent === "") {
        return false;
      }
    }
  }
  return true;
}
function checkWin() {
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
          return board[r][c].textContent;
        }
      }

      // check for vertical lines
      if (r >= 2) {
        if (
          board[r][c].textContent === board[r - 1][c].textContent &&
          board[r][c].textContent === board[r - 2][c].textContent
        ) {
          return board[r][c].textContent;
        }
      }

      // check for diagonal lines
      if (c >= 2 && r >= 2) {
        if (
          board[r][c].textContent === board[r - 1][c - 1].textContent &&
          board[r][c].textContent === board[r - 2][c - 2].textContent
        ) {
          return board[r][c].textContent;
        }
      }

      if (c <= 2 && r >= 2) {
        if (
          board[r][c].textContent === board[r - 1][c + 1].textContent &&
          board[r][c].textContent === board[r - 2][c + 2].textContent
        ) {
          return board[r][c].textContent;
        }
      }
    }
  }
  return "";
}

function updateCurrentPlayerDisplay() {
  currentPlayerDisplay = document.getElementById("currentPlayerDisplay");

  if (currentPlayer === player1) {
    currentPlayerDisplay.textContent = "Blau ist dran!";
  } else {
    currentPlayerDisplay.textContent = "Rot ist dran!";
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
    superFieldButton.onclick = () => makeMoveSuperField(superFieldButtonID);
    console.log("Super Field Button ID: " + superFieldButtonID);
    superFieldButton.style.backgroundColor = "yellow";

  }

  document.getElementById("gameField").style.display = "block";
}

function boardToDict(){
  const boardState = {
    player1: player1,
    player2: player2,
    rows: numRows,
    cols: numCols,
    currentPlayer: currentPlayer,
    gameOver:gameOver
  }

  for (let row = 0; row<numRows;row++){
    for (let col = 0; col< numCols;col++){
      button = board[row][col];
        boardState[button.id] = button.textContent;
    }
  }
  return boardState;
}

function updateDbEntry(){
  dict = boardToDict();
  socket.send(JSON.stringify({ action: "update_db_entry", room_code: roomCode, game_state: dict }));
}


function updateButtons(){
  for (let row = 0; row<numRows;row++){
    for (let col = 0; col< numCols;col++){
      button = board[row][col];
      if (button.textContent === "X"){
        button.style.backgroundColor = "blue";
      }
      if (button.textContent === "O"){
        button.style.backgroundColor = "red";
      }
      if (button.id === superFieldButtonID) {
        button.style.backgroundColor = "yellow";
      }
    }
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
    statusText.textContent = "Raum erstellt! Warte auf einen weiteren Spieler...  Dein Raumcode: " + roomCode;
    localStorage.setItem("currentRoomCode", roomCode);

    player1 = message.connection_id;
    myTurn = true;
    showInRoomUI();
  }

  if (message.action === "error_creating_room") {
    statusText.textContent = message.message;
  }
  if (message.action === "join_room") {
    // update statusText that the game is ready if a user joined
    if (message.success) {
      // set players by connectionids
      player1 = message.player_1[0];
      player2 = message.player_2;
      gameMode = message.game_mode;
      currentPlayer = player1;
      myTurn = false;
      if (message.super_field_id) {
        superFieldButtonID = message.super_field_id; 
      } else {
        superFieldButtonID = "";
      }
      // update room ui
      roomCode = message.room_code;
      statusText.textContent = "Spiel des Raums: " + message.room_code + " kann starten!";

      initializeBoard(numRows, numCols, "board");
      showInRoomUI();
      updateCurrentPlayerDisplay();

      localStorage.setItem("currentRoomCode", roomCode);

      console.log("Current Player: " + currentPlayer);
      console.log("Player 1: " + player1);
      console.log("Player 2: " + player2);
      console.log("Game Mode: " + gameMode);
      console.log("Super Field Button ID: " + superFieldButtonID);
    } else {
      statusText.textContent = message.message;
      
    }
  }
  
  if (message.action === "rejoin_room"){
    if (message.success) {
      // update room ui
      roomCode = message.room_code;
      gameMode = message.game_mode;
      if (message.super_field_id) {
        superFieldButtonID = message.super_field_id;
      }
      else {
        superFieldButtonID = ""; 
      }
      statusText.textContent = "Spiel des Raums: " + message.room_code + " kann starten!";

      initializeBoard(numRows, numCols, "board");
      showInRoomUI();
      updateCurrentPlayerDisplay();

      localStorage.setItem("currentRoomCode", roomCode);

      socket.send(JSON.stringify({ action: "update_board", room_code: roomCode }));
    
      console.log("Current Player: " + currentPlayer);
      console.log("Player 1: " + player1);
      console.log("Player 2: " + player2);
      console.log("Game Mode: " + gameMode);
      console.log("Super Field Button ID: " + superFieldButtonID);

    }else {
      statusText.textContent = message.message;
      localStorage.removeItem("currentRoomCode");
      roomCode = "";
      showHomepageUI();
      refreshRoomList();
      }
    }
  

  
    if (message.action === "update_board") {
    if (message.success){
      console.log("DAS BOARD WIRD UPDATED");
      gameState = message.game_state;
      player1 = gameState.player1;
      player2 = gameState.player2;
      numRows = gameState.rows;
      numCols = gameState.cols;
      currentPlayer = gameState.currentPlayer;
      gameOver = gameState.gameOver;
  
      initializeBoard(numRows, numCols, "board");
          
      if (message.super_field_id) {
        superFieldButtonID = message.super_field_id;
      }
      else {
        superFieldButtonID = ""; 
      }
      for (let row = 0; row<numRows;row++){
        for (let col = 0; col< numCols;col++){
          key = `button-${row}-${col}`
          board[row][col].textContent = gameState[key];
        }
      }
      // check for win when updat
      updateCurrentPlayerDisplay(); 
      updateButtons(); 
    }
  }

  if (message.action === "leave_room") {
    if (message.success) {
      statusText.textContent = message.message;
      localStorage.removeItem("currentRoomCode");
      roomCode = "";
      superFieldButtonID = "";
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
      document.getElementById("roomList").innerHTML = "<p>Keine offenen Räume gefunden!.</p>";
    }
  }
  
  if (message.action === "make_move") {
    if (!message.success) {
      return;
    }

    // check if its the players turn
  if (currentPlayer !== message.player_id) {
      console.log("Move nicht erlaubt, da es nicht dein Zug ist.");
      return;
    }

  if (gameOver){
    return;
  }

    // check if the cell is free
    button = document.getElementById(message.button_id);
    if (button.textContent != "") {
      return;
    }

    // place stone and change player
    if (currentPlayer == player1) {
      button.textContent = "X";
      currentPlayer = player2;
    } else {
      button.textContent = "O";
      currentPlayer = player1;
    }

    console.log("Aktueller Spieler:", currentPlayer);

    // if superbutton was pressed --> clear surrounding
    if (message.is_super_button){
      // remove neighboring stones
      for (let i = -1; i <= 1; i++) {
        for (let j = -1; j <= 1; j++) {
            // skip superfield
            if (i === 0 && j === 0){
                continue;
            } 
            let newRow = parseInt(message.button_id.split('-')[1]) + i;
            let newCol = parseInt(message.button_id.split('-')[2]) + j;
            let newButtonID = `button-${newRow}-${newCol}`;
            let button = document.getElementById(newButtonID);
            if (button) {
                button.textContent = ""; 
                button.style.backgroundColor = "grey";
            }
        }
      }
    }

    updateButtons();
    updateCurrentPlayerDisplay();

    // check gamestate for a player win
    let result = checkWin();
    if (result != "") {
      if (result === "X") result = "Blau";
      else result = "Rot";

      gameOver = true;
      console.log(result, "hat gewonnen!");
      document.getElementById("gameStatus").textContent = `${result} hat gewonnen!`;
      document.getElementById("currentPlayerDisplay").style.display = "none";
    }

    // check gamestate for a draw
    let isDraw = checkDraw();
    if (isDraw) {
      gameOver = true;
      console.log("Es gibt ein Unentschieden!");
      document.getElementById("gameStatus").textContent = "Es gibt ein Unentschieden!";
      document.getElementById("currentPlayerDisplay").style.display = "none";
    }
    
    updateDbEntry();
  }
};
