const {
  updateGameInfo,
  initializeBoard,
  showInRoomUI,
  showHomepageUI,
  refreshRoomList,
  displayRoomList,
  updateButtons
} = require('./ui.js');


const mockSocket = {
  send: jest.fn(),
  readyState: 1
};

// Globale variables
global.socket = mockSocket;
global.board = [];
global.numRows = 3;
global.numCols = 3;
global.player1 = "player1";
global.player2 = "player2";
global.currentPlayer = "player1";
global.gameMode = "normal";
global.superFieldButtonID = "";
global.gameOver = false;
global.trapCounter = 1;

// Mock functions
global.makeMove = jest.fn();
global.makeMoveSuperField = jest.fn();
global.joinRoomById = jest.fn();


describe('UI Functions Tests', () => {
  beforeEach(() => {
    // Reset DOM, mocks & global variables
    document.body.innerHTML = `
      <div id="currentPlayerDisplay"></div>
      <div id="TicTacShootProbability"></div>
      <div id="gameField" style="display: none;"></div>
      <div id="board"></div>
      <input id="roomCodeInput" style="display: inline-block;" />
      <button id="joinRoomBtn" style="display: inline-block;"></button>
      <button id="leaveRoomBtn" style="display: none;"></button>
      <div id="roomListContainer" style="display: block;"></div>
      <button id="createRoomBtn" style="display: inline-block;"></button>
      <button id="createSuperRoomBtn" style="display: inline-block;"></button>
      <button id="createTicTacShootRoomBtn" style="display: inline-block;"></button>
      <div id="roomList"></div>
    `;

    jest.clearAllMocks();

    global.board = [];
    global.gameMode = "normal";
    global.superFieldButtonID = "";
    global.trapCounter = 1;
  });

  describe('updateGameInfo', () => {
    test('Should display "Weiss ist dran!" when player1 is current player', () => {
      global.currentPlayer = global.player1;
      global.gameMode = "normal";
      updateGameInfo();
      const display = document.getElementById("currentPlayerDisplay");
      expect(display.textContent).toBe("Weiss ist dran!");
    });

    test('Should display "Rot ist dran!" when player2 is current player', () => {
      global.currentPlayer = global.player2;
      global.gameMode = "super";
      updateGameInfo();
      const display = document.getElementById("currentPlayerDisplay");
      expect(display.textContent).toBe("Rot ist dran!");
    });

    test('Should not update trap probability in shoot mode', () => {
      global.gameMode = "shoot";
      global.trapCounter = 6;
      updateGameInfo();
      const trapDisplay = document.getElementById("TicTacShootProbability");
      expect(trapDisplay.textContent).toBe("Verlierwahrscheinlichkeit der Falle 5/6");
    });
  });

  describe('initializeBoard', () => {
    beforeEach(() => {
      initializeBoard(3, 3, "board");
    });

    test('Should create a 3x3 board with correct structure', () => {
      const container = document.getElementById("board");
      const rows = container.children;
      expect(rows.length).toBe(3);
      expect(rows[0].children.length).toBe(3);
      expect(global.board.length).toBe(3);
      expect(global.board[0].length).toBe(3);
    });

    test('Should create buttons with correct IDs and classes', () => {
      const button = document.getElementById("button-0-0");
      expect(button).toBeTruthy();
      expect(button.className).toBe("gameButton");
      expect(button.style.margin).toBe("4px");
    });

    test('Should show game field after initialization', () => {
      const gameField = document.getElementById("gameField");
      expect(gameField.style.display).toBe("block");
    });

    test('Should handle super field button in super mode', () => {
      global.gameMode = "super";
      global.superFieldButtonID = "button-1-1";
      initializeBoard(3, 3, "board");
      const superButton = document.getElementById("button-1-1");
      expect(superButton.style.backgroundColor).toBe("yellow");
    });
  });

  describe('showInRoomUI', () => {
    test('Should hide room input and show leave button', () => {
      showInRoomUI();
      expect(document.getElementById("roomCodeInput").style.display).toBe("none");
      expect(document.getElementById("joinRoomBtn").style.display).toBe("none");
      expect(document.getElementById("leaveRoomBtn").style.display).toBe("inline-block");
      expect(document.getElementById("roomListContainer").style.display).toBe("none");
      expect(document.getElementById("createRoomBtn").style.display).toBe("none");
    });
  });

  describe('showHomepageUI', () => {
    test('Should show homepage elements and hide room elements', () => {
      showHomepageUI();
      expect(document.getElementById("leaveRoomBtn").style.display).toBe("none");
      expect(document.getElementById("roomCodeInput").style.display).toBe("inline-block");
      expect(document.getElementById("joinRoomBtn").style.display).toBe("inline-block");
      expect(document.getElementById("roomListContainer").style.display).toBe("block");
      expect(document.getElementById("gameField").style.display).toBe("none");
      expect(document.getElementById("createRoomBtn").style.display).toBe("inline-block");
    });
  });

  describe('refreshRoomList', () => {
    test('Should send list_rooms action via socket', () => {
      refreshRoomList();
      expect(mockSocket.send).toHaveBeenCalledWith(
        JSON.stringify({ action: "list_rooms" })
      );
    });
  });

  describe('displayRoomList', () => {
    test('Should display "no rooms" message when rooms array is empty', () => {
      displayRoomList([]);
      const roomList = document.getElementById("roomList");
      expect(roomList.innerHTML).toBe("<p>Keine offenen Räume verfügbar.</p>");
    });

    test('Should create table with room data', () => {
      const rooms = [
        {
          room_id: "TEST",
          game_mode: "normal",
          player_count: 1,
          time_created: "2025-06-25 12:00:00"
        },
        {
          room_id: "ABCD",
          game_mode: "super",
          player_count: 2,
          time_created: "2025-06-25 12:30:00"
        }
      ];
      displayRoomList(rooms);
      const roomList = document.getElementById("roomList");
      const tableRows = roomList.querySelectorAll("tbody tr");
      expect(tableRows.length).toBe(2);
      expect(roomList.innerHTML).toContain("TEST");
      expect(roomList.innerHTML).toContain("normal");
      expect(roomList.innerHTML).toContain("1/2");
      expect(roomList.innerHTML).toContain("ABCD");
      expect(roomList.innerHTML).toContain("super");
      expect(roomList.innerHTML).toContain("2/2");
    });
  });

  describe('updateButtons', () => {
    beforeEach(() => {
      initializeBoard(3, 3, "board");
    });

    test('Should add "x" class to buttons with X content', () => {
      const button = document.getElementById("button-0-0");
      button.textContent = "X";
      updateButtons([]);
      expect(button.classList.contains("x")).toBe(true);
    });

    test('Should add "o" class to buttons with O content', () => {
      const button = document.getElementById("button-2-1");
      button.textContent = "O";
      updateButtons([]);
      expect(button.classList.contains("o")).toBe(true);
    });

    test('Should highlight super field button with yellow background', () => {
      global.superFieldButtonID = "button-1-1";
      updateButtons([]);
      const superButton = document.getElementById("button-1-1");
      expect(superButton.style.backgroundColor).toBe("yellow");
    });

    test('Should mark pressed traps with purple background', () => {
      const pressedTraps = ["button-0-0", "button-1-1"];
      updateButtons(pressedTraps);
      const trap1 = document.getElementById("button-0-0");
      const trap2 = document.getElementById("button-1-1");
      expect(trap1.style.backgroundColor).toBe("purple");
      expect(trap2.style.backgroundColor).toBe("purple");
    });
  });

  describe('Edge Cases', () => {
    test('Should handle initializeBoard for different board sizes', () => {
      initializeBoard(4, 6, "board");
      expect(global.board.length).toBe(4);
      expect(global.board[0].length).toBe(6);
      const container = document.getElementById("board");
      expect(container.children.length).toBe(4);
      expect(container.children[0].children.length).toBe(6);
    });
  });

  describe('DOM Integration Tests', () => {
    test('Should properly create clickable buttons', () => {
      initializeBoard(3, 3, "board");
      const button = document.getElementById("button-0-0");
      expect(button.onclick).toBeTruthy();
      button.click();
      expect(global.makeMove).toHaveBeenCalledWith("button-0-0", false);
    });

    test('Should handle super field button clicks', () => {
      global.gameMode = "super";
      global.superFieldButtonID = "button-1-1";
      initializeBoard(3, 3, "board");
      const superButton = document.getElementById("button-1-1");
      superButton.click();
      expect(global.makeMoveSuperField).toHaveBeenCalledWith("button-1-1");
    });
  });
});