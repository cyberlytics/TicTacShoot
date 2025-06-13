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

function gameTest(){
    socket.send(JSON.stringify({ action: "gameTest", roomCode: room_code }));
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
            // show hidden div when joining room
            document.getElementById("testDiv").style.display = "block";

        } else {
            // server error message
            statusText.textContent = message.message;
        }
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
