const { generatePlayerID, boardToDict, resetVariables } = require('./utils.js');


const localStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn()
};
global.localStorage = localStorageMock;

// Mock console.log
global.console = {
  log: jest.fn()
};

const mockButton = (id, textContent = '') => ({
  id,
  textContent,
  style: {},
  classList: { add: jest.fn(), remove: jest.fn() }
});

const initialGlobals = {
  board: [],
  numCols: 3,
  numRows: 3,
  roomCode: '',
  player1: '',
  player2: '',
  currentPlayer: '',
  myTurn: false,
  playerID: '',
  gameMode: '',
  superFieldButtonID: '',
  gameOver: false,
};

function resetGlobals() {
  Object.entries(initialGlobals).forEach(([key, value]) => {
    global[key] = Array.isArray(value) ? [] : value;
  });
}


describe('Utils Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorageMock.getItem.mockReturnValue(null);
    resetGlobals();
  });

  describe('generatePlayerID', () => {
    test('Should generate a string of correct length', () => {
      const playerId = generatePlayerID();
      expect(typeof playerId).toBe('string');
      expect(playerId.length).toBe(8); // substring(2, 10)
    });

    test('Should generate different IDs on multiple calls', () => {
      const id1 = generatePlayerID();
      const id2 = generatePlayerID();
      expect(id1).not.toBe(id2);
    });

    test('Should only contain alphanumeric characters', () => {
      const playerId = generatePlayerID();
      expect(playerId).toMatch(/^[a-z0-9]+$/);
    });

    test('Should log the generated ID', () => {
      const playerId = generatePlayerID();
      expect(console.log).toHaveBeenCalledWith("Generierte PlayerID: " + playerId);
    });
  });

  describe('boardToDict', () => {
    test('Should include all button states', () => {
      // Setup
      global.player1 = 'player1-id';
      global.player2 = 'player2-id';
      global.numRows = 3;
      global.numCols = 3;
      global.currentPlayer = 'player1-id';
      global.gameOver = false;

      global.board = [];
      for (let row = 0; row < 3; row++) {
        global.board[row] = [];
        for (let col = 0; col < 3; col++) {
          global.board[row][col] = mockButton(`button-${row}-${col}`, '');
          }
      }

      // Test
      global.board[0][0].textContent = 'X';
      global.board[1][1].textContent = 'O';
      global.board[2][2].textContent = 'X';

      const result = boardToDict();
      expect(result['button-0-0']).toBe('X');
      expect(result['button-1-1']).toBe('O');
      expect(result['button-2-2']).toBe('X');
      expect(result['button-0-1']).toBe('');
    });
  });

  describe('resetVariables', () => {
    test('Should reset all variables to default values', () => {
      // Setup
      global.board = [['test']];
      global.numCols = 6;
      global.numRows = 6;
      global.roomCode = 'TEST';
      global.player1 = 'player1-id';
      global.player2 = 'player2-id';
      global.currentPlayer = 'player2-id';
      global.myTurn = true;
      global.gameMode = 'super';
      global.superFieldButtonID = 'button-1-1';
      global.gameOver = true;
      localStorageMock.getItem.mockReturnValue('stored-player-id');

      // Test
      resetVariables();
      expect(global.board).toEqual([]);
      expect(global.numCols).toBe(3);
      expect(global.numRows).toBe(3);
      expect(global.roomCode).toBe('');
      expect(global.player1).toBe('');
      expect(global.player2).toBe('');
      expect(global.currentPlayer).toBe(''); // player1 == ''
      expect(global.myTurn).toBe(false);
      expect(global.gameMode).toBe('');
      expect(global.superFieldButtonID).toBe('');
      expect(global.gameOver).toBe(false);
    });
  });
});