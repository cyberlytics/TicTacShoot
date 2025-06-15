const statusText = document.getElementById("status")
const socket = new WebSocket("wss://sjmclfxhof.execute-api.eu-central-1.amazonaws.com/prod/")
let room_code = "";

socket.onopen = () => {
    statusText.textContent = "Erfolgreich mit dem Websocket verbunden";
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
    const input = document.getElementById("roomCodeInput").value.trim().toUpperCase();

    if (input.length < 3) {
        statusText.textContent = "Bitte gültigen Raumcode eingeben.";
        return;
    }

    socket.send(JSON.stringify({ action: "joinRoom", roomCode: input }));
}

function leaveRoom() {
    if (room_code) {
        socket.send(JSON.stringify({ action: "leaveRoom", roomCode: room_code }));
    }
}

function gameTest(){
    socket.send(JSON.stringify({ action: "gameTest", roomCode: room_code }));
}

function showInRoomUI() {
    document.getElementById("testDiv").style.display = "block";
    document.getElementById("leaveRoomBtn").style.display = "inline-block";
}

function hideInRoomUI() {
    document.getElementById("testDiv").style.display = "none";
    document.getElementById("leaveRoomBtn").style.display = "none";
}

socket.onmessage = (event) => {
    const message = JSON.parse(event.data);
    console.log("Empfangen:", message);

    if (message.action === "test") {
        statusText.textContent = "Gegner beigetreten! Spiel startet...";
    }

    if (message.action === "createRoom") {
        statusText.textContent = "Raum erstellt! Dein Raumcode: " + message.roomCode;
    }

    if (message.action === "errorCreatingRoom") {
        statusText.textContent = message.message;

    }
    if (message.action === "joinRoom") {

        // update statusText that the game is ready if a user joined
        if (message.success) {
            room_code = message.roomCode;
            statusText.textContent = "Spiel des Raums: " + message.roomCode + " kann starten!";
            showInRoomUI();

        } else {
            // server error message
            statusText.textContent = message.message;
        }
    }

        if (message.action === "leaveRoom") {
        if (message.success) {
            statusText.textContent = message.message;
            hideInRoomUI();
        } else {
            statusText.textContent = message.message;
        }
    }

    if (message.action === "playerLeft") {
        statusText.textContent = message.message;
    }

    if (message.action === "gameTest"){
        button = document.getElementById("testButton");

        if (button.value === "X" || button.value === "")
            button.value = "O";
        else if(button.value === "O"){
            button.value = "X";
        }
    }
};
