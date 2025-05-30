const statusText = document.getElementById("status")
const socket = new WebSocket("wss://mlkucs8s8k.execute-api.eu-central-1.amazonaws.com/prod/")

socket.onopen = () => {
      statusText.textContent = "Erfolgreich mit dem Websocket verbunden";
    };

socket.onerror = () => {
    statusText.textContent = "Fehler bei Verbindung";
};

function test(){
    socket.send(JSON.stringify({ action: "test" }));
}
