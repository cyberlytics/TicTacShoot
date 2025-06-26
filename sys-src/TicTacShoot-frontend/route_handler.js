function handleOnOpen() {
  statusText.textContent = "Erfolgreich mit dem Websocket verbunden";
  const savedRoomCode = localStorage.getItem("currentRoomCode");
  console.log("Aktuelle PlayerID: " + playerID);
  if (!playerID) {
    id = generatePlayerID();
    playerID = id;
    localStorage.setItem("playerID", id);
    console.log("Neue PlayerID generiert: " + id);
  }

  if (savedRoomCode) {
    roomCode = savedRoomCode;
    socket.send(JSON.stringify({ action: "rejoin_room", room_code: savedRoomCode }));
    showInRoomUI();
    statusText.textContent = "Trete Raum " + savedRoomCode + " wieder bei...";
  } else {
    refreshRoomList();
  }
}

function handleCreateRoom(message) {
  roomCode = message.room_code;
  statusText.textContent = "Raum erstellt! Warte auf einen weiteren Spieler...  Dein Raumcode: " + roomCode;
  localStorage.setItem("currentRoomCode", roomCode);

  player1 = message.connection_id;
  myTurn = true;
  showInRoomUI();
}

function handleJoinRoom(message) {
  // update statusText that the game is ready if a user joined
  if (message.success) {
    // set players by connectionids
    player1 = message.player_1[0];
    player2 = message.player_2;
    gameMode = message.game_mode;
    currentPlayer = player1;
    myTurn = false;
    roomCode = message.room_code;
    numRows = message.rows;
    numCols = message.cols;

    if (message.super_field_id) {
      superFieldButtonID = message.super_field_id;
    } else {
      superFieldButtonID = "";
    }

    if (message.trap_field_id) {
      trapFieldId = message.trap_field_id;
    } else {
      trapFieldId = "";
    }

    // update room ui
    statusText.textContent = "Spiel des Raums: " + message.room_code + " kann starten!";

    initializeBoard(numRows, numCols, "board");
    showInRoomUI();
    updateGameInfo();
    updateDbEntry();

    if (gameMode === "shoot") {
      document.getElementById("TicTacShootProbability").style.display = "block";
    }

    localStorage.setItem("currentRoomCode", roomCode);

    console.log("Current Player: " + currentPlayer);
    console.log("Player 1: " + player1);
    console.log("Player 2: " + player2);
    console.log("Game Mode: " + gameMode);
    console.log("Super Field Button ID: " + superFieldButtonID);
    console.log("Trap button id: " + trapFieldId);
  } else {
    statusText.textContent = message.message;
  }
}

function handleRejoinRoom(message) {
  if (message.success) {
    // update room ui
    roomCode = message.room_code;
    gameMode = message.game_mode;
    if (message.super_field_id) {
      superFieldButtonID = message.super_field_id;
    } else {
      superFieldButtonID = "";
    }
    statusText.textContent = "Spiel des Raums: " + message.room_code + " kann starten!";

    initializeBoard(numRows, numCols, "board");
    showInRoomUI();
    //updateCurrentPlayerDisplay();

    localStorage.setItem("currentRoomCode", roomCode);

    socket.send(JSON.stringify({ action: "update_board", room_code: roomCode }));

    console.log("Current Player: " + currentPlayer);
    console.log("Player 1: " + player1);
    console.log("Player 2: " + player2);
    console.log("Game Mode: " + gameMode);
    console.log("Super Field Button ID: " + superFieldButtonID);
  } else {
    statusText.textContent = message.message;
    localStorage.removeItem("currentRoomCode");
    roomCode = "";
    showHomepageUI();
    refreshRoomList();
  }
}

function handleUpdateBoard(message) {
  if (message.success) {
    console.log("DAS BOARD WIRD UPDATED");
    gameState = message.game_state;
    player1 = gameState.player1;
    player2 = gameState.player2;
    numRows = gameState.rows;
    numCols = gameState.cols;
    currentPlayer = gameState.currentPlayer;
    gameOver = gameState.gameOver;
    pressedTraps = message.pressed_traps;
    conclusion = message.conclusion;
    gameMode = message.game_mode;

    trapCounter = pressedTraps.length + 1;
    if (trapCounter > 5) trapCounter = 5;

    initializeBoard(numRows, numCols, "board");

    if (message.super_field_id) {
      superFieldButtonID = message.super_field_id;
    } else {
      superFieldButtonID = "";
    }
    for (let row = 0; row < numRows; row++) {
      for (let col = 0; col < numCols; col++) {
        key = `button-${row}-${col}`;
        board[row][col].textContent = gameState[key];
      }
    }
    updateGameInfo();
    updateButtons(pressedTraps);
    if (gameMode == "shoot") {
      document.getElementById("TicTacShootProbability").style.display = "block";
      document.getElementById(
        "TicTacShootProbability"
      ).textContent = `Verlierwahrscheinlichkeit der Falle ${trapCounter}/6`;
    }
    // check for win when updat
    if (conclusion != "") {
      concludeGame(conclusion);
    }
    //checkWin();
    //checkDraw();
  }
}

function handleLeaveRoom(message) {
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

function handleMakeMove(message) {
  if (!message.success) {
    return;
  }

  // check if its the players turn
  if (currentPlayer !== message.player_id) {
    console.log("Move nicht erlaubt, da es nicht dein Zug ist.");
    return;
  }

  if (gameOver) {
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
  if (button.id === superFieldButtonID) {
    // remove neighboring stones
    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        // skip superfield
        if (i === 0 && j === 0) {
          continue;
        }
        let newRow = parseInt(message.button_id.split("-")[1]) + i;
        let newCol = parseInt(message.button_id.split("-")[2]) + j;
        let newButtonID = `button-${newRow}-${newCol}`;
        let button = document.getElementById(newButtonID);
        if (button) {
          button.textContent = "";
          button.classList.remove("o");
          button.classList.remove("x");
          //button.style.backgroundColor = "grey";
        }
      }
    }
  }
  // tictacshoot handling
  if (gameMode === "shoot") {
    trapCounter = message.traps_pressed_counter + 1;

    // if trapbutton was pressed
    if (message.is_trap_button) {
      trapCounter++;
      if (trapCounter > 5) {
        trapCounter = 5;
      }
      console.log("A trap was activated!");
      console.log("Traps pressed", trapCounter);
      button.style.backgroundColor = "purple";

      if (message.player_lost_to_trap) {
        // reverse result --> if x triggered the trap and got unlucky o wins
        if (button.textContent === "X") result = "O";
        else result = "X";
        concludeGame(result);
      }
    }
  }

  updateButtons([]);
  updateGameInfo();

  // check game conclusion
  checkWin();
  checkDraw();

  updateDbEntry();
}
