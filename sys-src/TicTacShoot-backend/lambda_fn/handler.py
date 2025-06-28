import boto3
import json
import os
import random
import string
import re
from datetime import datetime
from decimal import Decimal

# Lambda-Funktion für WebSocket-Verbindungen

API_URL = "kjqyt76qp3.execute-api.eu-central-1.amazonaws.com/prod/"
dynamodb = boto3.resource("dynamodb", region_name="eu-central-1")
db = dynamodb.Table(os.environ.get("database"))


def handler(event, context):
    print("Event: ", event)
    api = boto3.client("apigatewaymanagementapi", endpoint_url=f"https://{API_URL}")
    route_key = event.get("requestContext", {}).get("routeKey")
    connection_id = event.get("requestContext", {}).get("connectionId")

    if route_key == "$connect":
        print("Neue Verbindung hergestellt.")
        return {"statusCode": 200}

    if route_key == "test":
        return handle_test(event, connection_id, api)

    if route_key == "create_room":
        return handle_create_room(event, connection_id, api)

    if route_key == "join_room":
        return handle_join_room(event, connection_id, api)

    if route_key == "rejoin_room":
        return handle_rejoin_room(event, connection_id, api)

    if route_key == "leave_room":
        return handle_leave_room(event, connection_id, api)

    if route_key == "list_rooms":
        return handle_list_rooms(event, connection_id, api)

    if route_key == "make_move":
        return handle_make_move(event, connection_id, api)

    if route_key == "update_db_entry":
        return handle_update_db_entry(event, connection_id, api)

    if route_key == "update_board":
        return handle_update_board(event, connection_id, api)

    if route_key == "game_concluded":
        return handle_game_concluded(event, connection_id, api)

    return {"statusCode": 400, "body": "Unknown route"}


def generate_room_code():
    return "".join(random.choices(string.ascii_uppercase + string.digits, k=4))


def generate_super_field_id(rows, cols):
    random_row = random.randint(0, rows - 1)
    random_col = random.randint(0, cols - 1)
    super_field_id = f"button-{random_row}-{random_col}"
    print("Super Field ID: " + super_field_id)
    return super_field_id


def check_if_field_empty(room, row, col):
    pass


def get_all_empty_buttons(room):
    # for regex check full string https://stackoverflow.com/questions/45244813/how-can-i-make-a-regex-match-the-entire-string/52018292
    button_pattern = re.compile(r"button-\d+-\d+")
    game_state = room["game_state"]

    # create list with all empty buttons
    empty_buttons = []
    for key, value in game_state.items():
        if not button_pattern.fullmatch(key):
            continue
        if value == "":
            empty_buttons.append(key)

    return empty_buttons


def generate_trap_field_id(room_code, game_start):
    response = db.get_item(Key={"room_id": room_code})
    room = response.get("Item")

    trap_field_id = ""
    # pick random field on game start
    if game_start:
        rows = room["rows"]
        cols = room["cols"]

        random_row = random.randint(0, rows - 1)
        random_col = random.randint(0, cols - 1)
        trap_field_id = f"button-{random_row}-{random_col}"

        # create entry traps_generated in databank
        db.update_item(
            Key={"room_id": room_code},
            UpdateExpression="SET traps_generated = :val1",
            ExpressionAttributeValues={":val1": 1},
        )
        db.update_item(
            Key={"room_id": room_code},
            UpdateExpression="SET pressed_traps = :val1",
            ExpressionAttributeValues={":val1": []},
        )

    else:
        # pick random free cell
        # needs gamestate hence only after a button has been pressed once
        empty_buttons = get_all_empty_buttons(room)
        if empty_buttons:
            trap_field_id = random.choice(empty_buttons)
            counter = room["traps_generated"] + 1

            # increase traps generated counter by 1
            db.update_item(
                Key={"room_id": room_code},
                UpdateExpression="SET traps_generated = :val1",
                ExpressionAttributeValues={":val1": counter},
            )

    if trap_field_id != "":
        print(f"Trap field id: {trap_field_id}")
        db.update_item(
            Key={"room_id": room_code},
            UpdateExpression="SET trap_field_id = :val1",
            ExpressionAttributeValues={":val1": trap_field_id},
        )


def handle_create_room(event, connection_id, api):
    try:
        body = json.loads(event.get("body", "{}"))
        player_id = body.get("player_id")
        game_mode = body.get("game_mode")
        rows = body.get("rows")
        cols = body.get("cols")
        room_code = generate_room_code()
        print("ROOMCODE: " + room_code)
        time_created = datetime.now().strftime("%m/%d/%Y, %H:%M:%S")

        db.put_item(
            Item={
                "room_id": room_code,
                "time_created": time_created,
                "connections": [connection_id],
                "player_ids": [player_id],
                "game_mode": game_mode,
                "rows": rows,
                "cols": cols,
                "conclusion": "",
            }
        )

        if game_mode == "super":
            db.update_item(
                Key={"room_id": room_code},
                UpdateExpression="SET super_field_id = :val1",
                ExpressionAttributeValues={
                    ":val1": generate_super_field_id(rows, cols)
                },
            )

        if game_mode == "shoot":
            generate_trap_field_id(room_code, True)

        message = {
            "action": "create_room",
            "room_code": room_code,
            "connection_id": connection_id,
        }

        send_message(connection_id, api, message)

        print("creating room")
        return {"statusCode": 200}

    except Exception as e:
        print(f"Fehler beim Erstellen des Raums: {str(e)}")
        try:
            error_message = {
                "action": "error_creating_room",
                "message": "Fehler beim Erstellen des Raums",
            }
            send_message(connection_id, api, error_message)
        except:
            pass
        return {"statusCode": 500}


def handle_join_room(event, connection_id, api):
    try:
        body = json.loads(event.get("body", "{}"))
        room_code = body.get("room_code")

        if not room_code:
            error_message = {
                "action": "join_room",
                "success": False,
                "message": "No room code provided",
            }
            send_message(connection_id, api, error_message)
            return {"statusCode": 400}

        response = db.get_item(Key={"room_id": room_code})
        room = response.get("Item")

        # room doesnt exist
        if not room:
            message = {
                "action": "join_room",
                "success": False,
                "message": "room not found",
            }

        # room is full
        elif len(room["connections"]) >= 2:
            message = {
                "action": "join_room",
                "success": False,
                "message": "Room is full",
            }

        # user is already in the room
        elif connection_id in room["connections"]:
            message = {
                "action": "join_room",
                "success": False,
                "room_code": room_code,
                "message": "Already in room",
            }

        else:
            player_id = body.get("player_id")
            print("ID DES JOINERS:", player_id)
            game_mode = room.get("game_mode")
            super_field_id = room.get("super_field_id")
            trap_field_id = room.get("trap_field_id")
            new_connections = room["connections"] + [connection_id]
            new_player_ids = room["player_ids"] + [player_id]
            # https://docs.aws.amazon.com/amazondynamodb/latest/APIReference/API_UpdateItem.html
            # update databank entry for that roomCode
            db.update_item(
                Key={"room_id": room_code},
                UpdateExpression="SET connections = :connections, player_ids = :player_ids",
                ExpressionAttributeValues={
                    ":connections": new_connections,
                    ":player_ids": new_player_ids,
                },
            )

            message = {
                "action": "join_room",
                "success": True,
                "room_code": room_code,
                "message": "Successfully joined room",
                "connection_id": connection_id,
                "player_1": room["player_ids"],
                "player_2": player_id,
                "game_mode": game_mode,
                "super_field_id": super_field_id,
                "trap_field_id": trap_field_id,  # nur zum test um zu sehen wo die trap ist! später weg
                "rows": room["rows"],
                "cols": room["cols"],
            }

        # if the user successfully joined a room --> notify all connections
        if message["success"]:
            for connection in new_connections:
                send_message(connection, api, message)

        # only notify the user trying to join if there is an error
        else:
            send_message(connection_id, api, message)

        return {"statusCode": 200}

    except Exception as e:
        print(f"Fehler beim Beitreten des Raums: {str(e)}")
        try:
            error_message = {
                "action": "join_room",
                "success": False,
                "message": "Error joining room",
            }
            send_message(connection_id, api, error_message)
        except:
            pass
        return {"statusCode": 500}


def handle_rejoin_room(event, connection_id, api):
    try:
        body = json.loads(event.get("body", "{}"))
        room_code = body.get("room_code")
        response = db.get_item(Key={"room_id": room_code})
        room = response.get("Item")
        game_mode = room.get("game_mode")

        # if room doesnt exist anymore
        if not room:
            message = {
                "action": "rejoin_room",
                "success": False,
                "message": "Room no longer exists",
            }
            send_message(connection_id, api, message)
            return {"statusCode": 200}

        # check for dead connection ids by pinging them
        active_connections = []
        for conn in room["connections"]:
            try:
                api.post_to_connection(
                    ConnectionId=conn,
                    Data=json.dumps({"action": "ping"}).encode("utf-8"),
                )
                active_connections.append(conn)
            except:
                pass

        # add the new connection
        if len(active_connections) < 2:
            active_connections.append(connection_id)

            db.update_item(
                Key={"room_id": room_code},
                UpdateExpression="SET connections = :val1",
                ExpressionAttributeValues={":val1": active_connections},
            )

            # message for the rejoining user
            super_field_id = room.get("super_field_id")
            message = {
                "action": "rejoin_room",
                "success": True,
                "room_code": room_code,
                "game_mode": game_mode,
                "message": "Successfully rejoined room",
                "super_field_id": super_field_id,
            }
            send_message(connection_id, api, message)

            # message for other connections in room
            message = {
                "action": "rejoin_room",
                "success": True,
                "room_code": room_code,
                "message": f"Player({connection_id}) successfully rejoined room",
            }

            for connection in active_connections:
                if connection != connection_id:
                    try:
                        send_message(connection, api, message)
                    except:
                        pass
        else:

            message = {
                "action": "rejoin_room",
                "success": False,
                "message": "Room is full",
            }
            send_message(connection_id, api, message)

        return {"statusCode": 200}

    except Exception as e:
        print(f"Fehler beim Wiederbeitreten des Raums: {str(e)}")
        try:
            error_message = {
                "action": "rejoin_room",
                "success": False,
                "message": "Error rejoining room",
            }
            send_message(connection_id, api, error_message)
        except:
            pass
        return {"statusCode": 500}


def handle_leave_room(event, connection_id, api):
    try:
        body = json.loads(event.get("body", "{}"))
        room_code = body.get("room_code")
        response = db.get_item(Key={"room_id": room_code})
        room = response.get("Item")

        new_connections = room["connections"]
        new_connections.remove(connection_id)

        # if room is empty, delete it from database
        if not new_connections:
            db.delete_item(Key={"room_id": room_code})
            message = {
                "action": "leave_room",
                "success": True,
                "message": "Du hast den Raum verlassen. Keine Spieler mehr im Raum, Raum wurde gelöscht!",
            }
            send_message(connection_id, api, message)
        else:
            # update room in db with remaining connections
            db.update_item(
                Key={"room_id": room_code},
                UpdateExpression="SET connections = :val1",
                ExpressionAttributeValues={":val1": new_connections},
            )

            # notify the leaving user
            leave_message = {
                "action": "leave_room",
                "success": True,
                "message": "Du hast den Raum verlassen.",
            }
            send_message(connection_id, api, leave_message)

            # notify remaining users
            player_left_message = {
                "action": "player_left",
                "message": f"Ein Spieler({connection_id}) hat den Raum {room_code} verlassen.",
                "room_code": room_code,
            }

            for connection in new_connections:
                try:
                    send_message(connection, api, player_left_message)

                except:
                    pass

        return {"statusCode": 200}

    except Exception as e:
        print(f"Fehler beim Verlassen des Raums: {str(e)}")
        try:
            error_message = {
                "action": "leave_room",
                "success": False,
                "message": "Fehler beim Verlassen des Raums",
            }
            send_message(connection_id, api, error_message)

        except:
            pass
        return {"statusCode": 500}


def handle_list_rooms(event, connection_id, api):
    print("Handle list rooms invoked")
    try:
        response = db.scan()
        rooms = response.get("Items", [])

        open_rooms = []
        for room in rooms:
            # skip room if any of the values dont exist
            if not room.get("room_id") or not room.get("time_created"):
                continue

            if not room.get("connections") or not room.get("game_mode"):
                continue

            if len(room.get("connections", [])) < 2:
                open_rooms.append(
                    {
                        "room_id": room["room_id"],
                        "time_created": room["time_created"],
                        "player_count": len(room.get("connections", [])),
                        "game_mode": room.get("game_mode"),
                    }
                )

        message = {"action": "list_rooms", "rooms": open_rooms}

        send_message(connection_id, api, message)

        return {"statusCode": 200}

    except Exception as e:
        print(f"Fehler beim Auflisten der Räume: {str(e)}")
        try:
            error_message = {
                "action": "list_rooms",
                "success": False,
                "message": "Fehler beim Laden der Raumliste",
            }
            send_message(connection_id, api, error_message)

        except:
            pass
        return {"statusCode": 500}


def handle_test(event, connection_id, api):
    print("Es wird getestet!")

    message = {"action": "test", "data": "Testnachricht"}
    try:
        send_message(connection_id, api, message)
        print("Nachricht erfolgreich gesendet")
        return {"statusCode": 200}

    except Exception as e:
        print(f"Fehler beim Senden: {str(e)}")
        return {"statusCode": 500}


def handle_make_move(event, connection_id, api):

    try:
        body = json.loads(event.get("body", "{}"))
        room_code = body.get("room_code")
        button_id = body.get("button_id")
        player_id = body.get("player_id")
        is_super_button = body.get("is_super_button")

        response = db.get_item(Key={"room_id": room_code})
        room = response.get("Item")
        game_mode = room["game_mode"]

        # tictacshoot logic
        is_trap_button = False
        player_lost = False
        traps_pressed_counter = 0
        trap_field_id = ""  # testing
        if game_mode == "shoot":
            trap_field_id = room["trap_field_id"]
            traps_pressed_counter = len(room["pressed_traps"])

            # check if the pressed button is a trap and if the player lost
            if trap_field_id == button_id and game_mode == "shoot":
                is_trap_button = True
                # if there were 3 previously pressed traps probability is 4/6
                counter = traps_pressed_counter + 1

                if counter > 5:
                    counter = 5

                if random.random() < counter / 6:
                    player_lost = True

        message = {
            "action": "make_move",
            "success": True,
            "message": "button was pressed",
            "room_code": room_code,
            "button_id": button_id,
            "player_id": player_id,
            "is_super_button": is_super_button,
            "is_trap_button": is_trap_button,
            "traps_pressed_counter": traps_pressed_counter,
            "trap_id": trap_field_id,  # nur für testzwecke!
            "player_lost_to_trap": player_lost,
        }

        for connection in room["connections"]:
            send_message(connection, api, message)

        # if the trap field was pressed, generate new field id and track trap field count
        # if is_trap_button:
        #    generate_trap_field_id(room_code, False)

        return {"statusCode": 200}

    except Exception as e:

        print(f"Fehler beim test button des Raums: {str(e)}")
        try:
            error_message = {
                "action": "make_move",
                "success": False,
                "message": "Error pressing button",
                "room_code": room_code,
                "button_id": button_id,
            }
            send_message(connection_id, api, error_message)

        except Exception as ex:
            print(f"Fehler beim test button des Raums: {str(ex)}")

        return {"statusCode": 500}


# Custom JSON encoder for Decimal types
def decimal_default(obj):
    """JSON serializer for objects not serializable by default json code"""
    if isinstance(obj, Decimal):
        return int(obj)


def handle_update_db_entry(event, connection_id, api):
    try:

        body = json.loads(event.get("body", "{}"))
        room_code = body.get("room_code")
        game_state = body.get("game_state")
        response = db.get_item(Key={"room_id": room_code})
        room = response.get("Item")

        db.update_item(
            Key={"room_id": room_code},
            UpdateExpression="SET game_state = :val1",
            ExpressionAttributeValues={":val1": game_state},
        )

        if room["game_mode"] == "shoot":
            print("The room is shoot in update db entry")
            # check if trap button was pressed
            trap_field_id = room["trap_field_id"]
            print("Trap field id is:", trap_field_id)
            trap_value = game_state[trap_field_id]
            if trap_value != "":
                # add trap_field to pressed_trap_fields --> important for reload
                new_pressed_traps = room["pressed_traps"] + [trap_field_id]
                db.update_item(
                    Key={"room_id": room_code},
                    UpdateExpression="SET pressed_traps = :val1",
                    ExpressionAttributeValues={":val1": new_pressed_traps},
                )
                generate_trap_field_id(room_code, False)

        print(f"Updated game state for room {room_code}: {game_state}")

        return {"statusCode": 200}

    except Exception as e:
        try:
            print(f"Error updating database entry: {str(e)}")
            error_message = {
                "action": "update_db_entry",
                "success": False,
                "message": "Error updating database entry",
            }

            send_message(connection_id, api, error_message)

            return {"statusCode": 500}

        except Exception as ex:
            print(str(ex))


def handle_update_board(event, connection_id, api):
    try:
        body = json.loads(event.get("body", "{}"))
        room_code = body.get("room_code")
        response = db.get_item(Key={"room_id": room_code})
        room = response.get("Item")
        game_state = room.get("game_state", {})
        super_field_id = room.get("super_field_id")

        pressed_traps = []
        if room["game_mode"] == "shoot":
            pressed_traps = room["pressed_traps"]

        print(game_state)

        message = {
            "action": "update_board",
            "success": True,
            "message": "Updating gamestate",
            "room_code": room_code,
            "game_state": game_state,
            "super_field_id": super_field_id,
            "pressed_traps": pressed_traps,
            "conclusion": room["conclusion"],
            "game_mode": room["game_mode"],
        }

        for connection in room["connections"]:
            send_message(connection, api, message)

        return {"statusCode": 200}

    except Exception as e:
        try:
            print(f"Error updating board: {str(e)}")
            error_message = {
                "action": "update_board",
                "success": False,
                "message": "Error updating board",
            }
            send_message(connection_id, api, error_message)

            return {"statusCode": 500}

        except Exception as ex:
            print(str(ex))


def send_message(con_id, api, message):
    api.post_to_connection(
        ConnectionId=con_id,
        Data=json.dumps(message, default=decimal_default).encode("utf-8"),
    )


def player_lost_to_trap(room):
    traps_generated = room["traps_generated"]
    if traps_generated > 5:
        traps_generated = 5

    if random.randint(1, 6) != 6:
        return True


def handle_game_concluded(event, connection_id, api):
    try:
        body = json.loads(event.get("body", "{}"))
        room_code = body.get("room_code")
        conclusion = body.get("conclusion")

        db.update_item(
            Key={"room_id": room_code},
            UpdateExpression="SET conclusion = :val1",
            ExpressionAttributeValues={":val1": conclusion},
        )

        return {"statusCode": 200}
    except Exception as ex:
        print("Fehler bei handle game concluded", str(ex))
        return {"statusCode": 500}
