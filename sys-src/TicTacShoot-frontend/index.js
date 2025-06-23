const statusText = document.getElementById("status")
const socket = new WebSocket("wss://kjqyt76qp3.execute-api.eu-central-1.amazonaws.com/prod/")
let roomCode = "";

socket.onopen = () => {
    statusText.textContent = "Erfolgreich mit dem Websocket verbunden";
    const savedRoomCode = localStorage.getItem('currentRoomCode');
    if (savedRoomCode) {
        roomCode = savedRoomCode;
        socket.send(JSON.stringify({ action: "rejoin_room", room_code: savedRoomCode }));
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
    socket.send(JSON.stringify({ action: "create_room" }));
}

function joinRoom() {
    const input = document.getElementById("roomCodeInput").value.trim().toUpperCase();

    if (input.length < 3) {
        statusText.textContent = "Bitte gültigen Raumcode eingeben.";
        return;
    }

    socket.send(JSON.stringify({ action: "join_room", room_code: input }));
}

function joinRoomById(roomId) {
    socket.send(JSON.stringify({ action: "join_room", room_code: roomId }));
}

function leaveRoom() {
    if (roomCode) {
        socket.send(JSON.stringify({ action: "leave_room", room_code: roomCode }));
        localStorage.removeItem('currentRoomCode');
        roomCode = ""
    }
}


function showInRoomUI() {
    document.getElementById("roomCodeInput").style.display = "none";
    document.getElementById("joinRoomBtn").style.display = "none";
    document.getElementById("createRoomBtn").style.display = "none";
    document.getElementById("leaveRoomBtn").style.display = "inline-block";
    document.getElementById("roomListContainer").style.display = "none"; 
}

function showHomepageUI() {
    document.getElementById("leaveRoomBtn").style.display = "none";
    document.getElementById("roomCodeInput").style.display = "inline-block";
    document.getElementById("joinRoomBtn").style.display = "inline-block";
    document.getElementById("createRoomBtn").style.display = "inline-block";
    document.getElementById("roomListContainer").style.display = "block"; 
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
    rooms.forEach(room => {
        roomListHTML += `
            <div>
                <div>
                    <div>Raum: ${room.room_id}</div>
                    <div>
                        Spieler: ${room.player_count}/2 | Erstellt: ${room.time_created}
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

socket.onmessage = (event) => {
    const message = JSON.parse(event.data);
    console.log("Empfangen:", message);

    if (message.action === "test") {
        statusText.textContent = "Gegner beigetreten! Spiel startet...";
    }

    if (message.action === "create_room") {
        roomCode = message.room_code;
        statusText.textContent = "Raum erstellt! Warte auf einen weiteren Spieler...  Dein Raumcode: " + roomCode;
        localStorage.setItem('currentRoomCode', roomCode);
        showInRoomUI();
    }

    if (message.action === "error_creating_room") {
        statusText.textContent = message.message;
    }


    if (message.action === "join_room" || message.action === "rejoin_room") {
        if (message.success) {
            roomCode = message.room_code;
            localStorage.setItem('currentRoomCode', roomCode);
            statusText.textContent = "Spiel des Raums: " + message.room_code + " kann starten!";
            showInRoomUI();

        } else {

            statusText.textContent = message.message;
            if (message.action === "rejoin_room") {
                localStorage.removeItem('currentRoomCode');
                roomCode = "";
                showHomepageUI();
                refreshRoomList();
            }
        }
    }

    if (message.action === "leave_room") {
        if (message.success) {
            statusText.textContent = message.message;
            localStorage.removeItem('currentRoomCode');
            roomCode = "";
            showHomepageUI();
            refreshRoomList();
        } else {
            statusText.textContent = message.message;
        }
    }

    if (message.action === "player_left") {
        statusText.textContent = message.message;
    }

    if (message.action === "game_test"){
        button = document.getElementById("testButton");

        if (button.value === "X" || button.value === "")
            button.value = "O";
        else if(button.value === "O"){
            button.value = "X";
        }
    }

    if (message.action === "list_rooms") {
        if (message.rooms) {
            displayRoomList(message.rooms);
        } else {
            document.getElementById("roomList").innerHTML = "<p>Keine offenen Räume gefunden!.</p>";
        }
    }
    
};
