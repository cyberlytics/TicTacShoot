// Dummys for preventing null for mockGameStatus & mockCurrentPlayerDisplay
const mockGameStatus = { textContent: '', style: { display: 'block' } };
const mockCurrentPlayerDisplay = { textContent: '', style: { display: 'block' } };

function dummyElement() {
  return {
    textContent: '',
    style: { display: 'block' },
    classList: { add: jest.fn(), remove: jest.fn() }
  };
}

beforeAll(() => {
  jest.spyOn(document, 'getElementById').mockImplementation((id) => {
    if (id === 'gameStatus') return mockGameStatus;
    if (id === 'currentPlayerDisplay') return mockCurrentPlayerDisplay;
    return dummyElement();
  });
});

const { checkDraw, checkWin, concludeGame } = require('./logic.js');


// Mock socket & console.log
global.socket = {
  send: jest.fn(),
};

global.console = {
  log: jest.fn(),
};

// Setup globale Variablen
global.board = [];
global.numRows = 3;
global.numCols = 3;
global.gameOver = false;
global.roomCode = 'TEST';

const mockButton = (content = '') => ({
  textContent: content,
  style: { display: 'block' },
  classList: { add: jest.fn(), remove: jest.fn() }
});


describe('Logic Tests', () => {
  beforeEach(() => {
    // Reset global variables, mock elements, mocks & setup 3x3 board
    global.board = [];
    global.numRows = 3;
    global.numCols = 3;
    global.gameOver = false;
    global.roomCode = 'TEST';

    mockGameStatus.textContent = '';
    mockGameStatus.style.display = 'block';
    mockCurrentPlayerDisplay.textContent = '';
    mockCurrentPlayerDisplay.style.display = 'block';

    jest.clearAllMocks();

    for (let i = 0; i < 3; i++) {
      global.board[i] = [];
      for (let j = 0; j < 3; j++) {
        global.board[i][j] = mockButton();
      }
    }
  });

  describe('checkWin', () => {
    test('Should detect horizontal win in first row for Player Weiss', () => {
      global.board[0][0].textContent = 'X';
      global.board[0][1].textContent = 'X';
      global.board[0][2].textContent = 'X';

      checkWin();

      expect(global.gameOver).toBe(true);
      expect(mockGameStatus.textContent).toBe('Weiss hat gewonnen');
    });

    test('Should detect horizontal win in middle row for Player Rot', () => {
      global.board[1][0].textContent = 'O';
      global.board[1][1].textContent = 'O';
      global.board[1][2].textContent = 'O';

      checkWin();

      expect(global.gameOver).toBe(true);
      expect(mockGameStatus.textContent).toBe('Rot hat gewonnen');
    });

    test('Should detect horizontal win in last row for Player Weiss', () => {
      global.board[2][0].textContent = 'X';
      global.board[2][1].textContent = 'X';
      global.board[2][2].textContent = 'X';

      checkWin();

      expect(global.gameOver).toBe(true);
      expect(mockGameStatus.textContent).toBe('Weiss hat gewonnen');
    });

    test('Should detect vertical win in left column for Player Rot', () => {
      global.board[0][0].textContent = 'O';
      global.board[1][0].textContent = 'O';
      global.board[2][0].textContent = 'O';

      checkWin();

      expect(global.gameOver).toBe(true);
      expect(mockGameStatus.textContent).toBe('Rot hat gewonnen');
    });

    test('Should detect vertical win in middle column for Player Weiss', () => {
      global.board[0][1].textContent = 'X';
      global.board[1][1].textContent = 'X';
      global.board[2][1].textContent = 'X';

      checkWin();

      expect(global.gameOver).toBe(true);
      expect(mockGameStatus.textContent).toBe('Weiss hat gewonnen');
    });

    test('Should detect vertical win in right column for Player Rot', () => {
      global.board[0][2].textContent = 'O';
      global.board[1][2].textContent = 'O';
      global.board[2][2].textContent = 'O';

      checkWin();

      expect(global.gameOver).toBe(true);
      expect(mockGameStatus.textContent).toBe('Rot hat gewonnen');
    });

    test('Should detect diagonal win for Player Weiss (top-left to bottom-right)', () => {
      global.board[0][0].textContent = 'X';
      global.board[1][1].textContent = 'X';
      global.board[2][2].textContent = 'X';

      checkWin();

      expect(global.gameOver).toBe(true);
      expect(mockGameStatus.textContent).toBe('Weiss hat gewonnen');
    });

    test('Should detect diagonal win for Player Rot (top-right to bottom-left)', () => {
      global.board[0][2].textContent = 'O';
      global.board[1][1].textContent = 'O';
      global.board[2][0].textContent = 'O';

      checkWin();

      expect(global.gameOver).toBe(true);
      expect(mockGameStatus.textContent).toBe('Rot hat gewonnen');
    });

    test('Should not detect win with empty field', () => {
      global.board[0][0].textContent = 'X';
      global.board[0][1].textContent = '';
      global.board[0][2].textContent = 'X';

      checkWin();

      expect(global.gameOver).toBe(false);
    });

    test('Should not detect win with two different stones in a row', () => {
      global.board[1][0].textContent = 'O';
      global.board[1][1].textContent = 'X';
      global.board[1][2].textContent = 'X';

      checkWin();

      expect(global.gameOver).toBe(false);
    });
  });

  describe('checkDraw', () => {
    test('Should detect draw when board is full with no winner', () => {
      global.board[0][0].textContent = 'X';
      global.board[0][1].textContent = 'O';
      global.board[0][2].textContent = 'X';
      global.board[1][0].textContent = 'O';
      global.board[1][1].textContent = 'X';
      global.board[1][2].textContent = 'O';
      global.board[2][0].textContent = 'O';
      global.board[2][1].textContent = 'X';
      global.board[2][2].textContent = 'O';

      checkDraw();

      expect(global.gameOver).toBe(true);
      expect(mockGameStatus.textContent).toBe('Unentschieden');
    });
  });

  describe('concludeGame', () => {
    function assertConcludeGame(input, expectedText, expectedConclusion) {
      concludeGame(input);

      expect(global.gameOver).toBe(true);
      expect(mockGameStatus.textContent).toBe(expectedText);
      expect(mockCurrentPlayerDisplay.style.display).toBe('none');
      expect(global.socket.send).toHaveBeenCalledWith(
        JSON.stringify({ action: "game_concluded", room_code: 'TEST', conclusion: expectedConclusion })
      );
    }

    test('Should handle X win correctly', () => {
      assertConcludeGame('X', 'Weiss hat gewonnen', 'X');
    });

    test('Should handle O win correctly', () => {
      assertConcludeGame('O', 'Rot hat gewonnen', 'O');
    });

    test('Should handle draw correctly', () => {
      assertConcludeGame('d', 'Unentschieden', 'd');
    });
  });
});