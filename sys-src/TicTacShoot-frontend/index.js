const statusText = document.getElementById("status")
const socket = new WebSocket("wss://kjqyt76qp3.execute-api.eu-central-1.amazonaws.com/prod/")
let room_code = "";

socket.onopen = () => {
    statusText.textContent = "Erfolgreich mit dem Websocket verbunden";
    const savedRoomCode = localStorage.getItem('currentRoomCode');
    if (savedRoomCode) {
        room_code = savedRoomCode;
        socket.send(JSON.stringify({ action: "rejoinRoom", roomCode: savedRoomCode }));
        showInRoomUI();
        statusText.textContent = "Trete Raum " + savedRoomCode + " wieder bei...";
    } else {
        refreshRoomList();
    }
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

function joinRoomById(roomId) {
    socket.send(JSON.stringify({ action: "joinRoom", roomCode: roomId }));
}

function leaveRoom() {
    if (room_code) {
        socket.send(JSON.stringify({ action: "leaveRoom", roomCode: room_code }));
        localStorage.removeItem('currentRoomCode');
        room_code = ""
    }
}

function gameTest(){
    socket.send(JSON.stringify({ action: "gameTest", roomCode: room_code }));
}

function showInRoomUI() {
    document.getElementById("roomCodeInput").style.display = "none";
    document.getElementById("joinRoomBtn").style.display = "none";
    document.getElementById("createRoomBtn").style.display = "none";
    document.getElementById("testDiv").style.display = "block";
    document.getElementById("leaveRoomBtn").style.display = "inline-block";
    document.getElementById("roomListContainer").style.display = "none"; 
}

function showHomepageUI() {
    document.getElementById("testDiv").style.display = "none";
    document.getElementById("leaveRoomBtn").style.display = "none";
    document.getElementById("roomCodeInput").style.display = "inline-block";
    document.getElementById("joinRoomBtn").style.display = "inline-block";
    document.getElementById("createRoomBtn").style.display = "inline-block";
    document.getElementById("roomListContainer").style.display = "block"; 
}

function refreshRoomList() {
    socket.send(JSON.stringify({ action: "listRooms" }));
}

function displayRoomList(rooms) {
    const roomListElement = document.getElementById("roomList");
    
    if (rooms.length === 0) {
        roomListElement.innerHTML = "<p>Keine offenen Räume verfügbar.</p>";
        return;
    }
    
    let roomListHTML = "";
    rooms.forEach(room => {
        roomListHTML += `
            <div>
                <div>
                    <div>Raum: ${room.roomId}</div>
                    <div>
                        Spieler: ${room.playerCount}/2 | Erstellt: ${room.timeCreated}
                    </div>
                </div>
                <button onclick="joinRoomById('${room.roomId}')">
                    Beitreten
                </button>
            </div>
        `;
    });
    
    roomListElement.innerHTML = roomListHTML;
}

socket.onmessage = (event) => {
    const message = JSON.parse(event.data);
    console.log("Empfangen:", message);

    if (message.action === "test") {
        statusText.textContent = "Gegner beigetreten! Spiel startet...";
    }

    if (message.action === "createRoom") {
        room_code = message.roomCode;
        statusText.textContent = "Raum erstellt! Warte auf einen weiteren Spieler...  Dein Raumcode: " + room_code;
        localStorage.setItem('currentRoomCode', room_code);
        showInRoomUI();
    }

    if (message.action === "errorCreatingRoom") {
        statusText.textContent = message.message;

    }


    if (message.action === "joinRoom" || message.action === "rejoinRoom") {
        if (message.success) {
            room_code = message.roomCode;
            localStorage.setItem('currentRoomCode', room_code);
            statusText.textContent = "Spiel des Raums: " + message.roomCode + " kann starten!";
            showInRoomUI();

        } else {

            statusText.textContent = message.message;
            if (message.action === "rejoinRoom") {
                localStorage.removeItem('currentRoomCode');
                room_code = "";
                showHomepageUI();
                refreshRoomList();
            }
        }
    }

    if (message.action === "leaveRoom") {
        if (message.success) {
            statusText.textContent = message.message;
            localStorage.removeItem('currentRoomCode');
            room_code = "";
            showHomepageUI();
            refreshRoomList();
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

    if (message.action === "listRooms") {
        if (message.rooms) {
            displayRoomList(message.rooms);
        } else {
            document.getElementById("roomList").innerHTML = "<p>Keine offenen Räume gefunden!.</p>";
        }
    }
    
};
