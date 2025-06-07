const statusText = document.getElementById("status")
const socket = new WebSocket("wss://qahks627p4.execute-api.eu-central-1.amazonaws.com/prod/")

socket.onopen = () => {
      statusText.textContent = "Erfolgreich mit dem Websocket verbunden";
    };

socket.onerror = () => {
    statusText.textContent = "Fehler bei Verbindung";
};

function test(){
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
    
    roomCode = input;
    socket.send(JSON.stringify({ action: "joinRoom", roomCode }));
}


socket.onmessage = (event) => {
      const message = JSON.parse(event.data);
      console.log("Empfangen:", message);

      if (message.action === "test") {
        statusText.textContent = "Gegner beigetreten! Spiel startet...";
      }

      if (message.action === "roomCreated") {
        statusText.textContent = "Raum erstellt! Dein Raumcode: " + message.roomCode;
      }
      if (message.action === "errorCreatingRoom") {
        statusText.textContent = message.message;
      }
      if (message.action === "roomJoined") {
        if (message.success) {
          statusText.textContent = "Du bist dem Raum beigetreten: " + message.roomCode;
        } else {
          statusText.textContent = "Raum nicht gefunden oder bereits voll.";
        }
      }
    };
