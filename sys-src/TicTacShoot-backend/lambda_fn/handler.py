import boto3
import json
import os
import random
import string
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

    return {"statusCode": 400, "body": "Unknown route"}


def generate_room_code():
    return "".join(random.choices(string.ascii_uppercase + string.digits, k=4))

def generate_super_field_id(rows,cols):
    random_row = random.randint(0, rows - 1)
    random_col = random.randint(0, cols - 1)
    super_field_id = f"button-{random_row}-{random_col}"
    print("Super Field ID: " + super_field_id)
    return super_field_id

def handle_create_room(event, connection_id, api):
    try:
        body = json.loads(event.get("body", "{}"))
        player_id = body.get("player_id")
        game_mode = body.get("game_mode")
        room_code = generate_room_code()
        print("ROOMCODE: " + room_code)
        time_created = datetime.now().strftime("%m/%d/%Y, %H:%M:%S")

        db.put_item(
            Item={
                "room_id": room_code,
                "time_created": time_created,
                "connections": [connection_id],
                "player_ids":[player_id],
                "game_mode": game_mode
            }
        )

        if game_mode == "super":
            rows = body.get("rows")
            cols = body.get("cols")
            db.update_item(
                Key={"room_id": room_code},
                UpdateExpression="SET super_field_id = :val1",
                ExpressionAttributeValues={":val1": generate_super_field_id(rows,cols)},
            )


        message = {
            "action": "create_room",
            "room_code": room_code,
            "connection_id": connection_id,
        }

        api.post_to_connection(
            ConnectionId=connection_id, Data=json.dumps(message).encode("utf-8")
        )

        print("creating room")
        return {"statusCode": 200}

    except Exception as e:
        print(f"Fehler beim Erstellen des Raums: {str(e)}")
        try:
            error_message = {
                "action": "error_creating_room",
                "message": "Fehler beim Erstellen des Raums",
            }
            api.post_to_connection(
                ConnectionId=connection_id,
                Data=json.dumps(error_message).encode("utf-8"),
            )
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
            api.post_to_connection(
                ConnectionId=connection_id,
                Data=json.dumps(error_message).encode("utf-8"),
            )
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
            print("ID DES JOINERS:",player_id)
            game_mode = room.get("game_mode")
            super_field_id = room.get("super_field_id")
            new_connections = room["connections"] + [connection_id]
            new_player_ids = room["player_ids"] +[player_id]
            # https://docs.aws.amazon.com/amazondynamodb/latest/APIReference/API_UpdateItem.html
            # update databank entry for that roomCode
            db.update_item(
                Key={"room_id": room_code},
                UpdateExpression="SET connections = :connections, player_ids = :player_ids",
                ExpressionAttributeValues={
                    ":connections": new_connections,
                    ":player_ids": new_player_ids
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
            }


        # if the user successfully joined a room --> notify all connections
        if message["success"]:
            for connection in new_connections:

                api.post_to_connection(
                    ConnectionId=connection, Data=json.dumps(message).encode("utf-8")
                )

        # only notify the user trying to join if there is an error
        else:
            api.post_to_connection(
                ConnectionId=connection_id, Data=json.dumps(message).encode("utf-8")
            )

        return {"statusCode": 200}

    except Exception as e:
        print(f"Fehler beim Beitreten des Raums: {str(e)}")
        try:
            error_message = {
                "action": "join_room",
                "success": False,
                "message": "Error joining room",
            }
            api.post_to_connection(
                ConnectionId=connection_id,
                Data=json.dumps(error_message).encode("utf-8"),
            )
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
            api.post_to_connection(
                ConnectionId=connection_id, Data=json.dumps(message).encode("utf-8")
            )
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

            api.post_to_connection(
                ConnectionId=connection_id, Data=json.dumps(message).encode("utf-8")
            )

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
                        api.post_to_connection(
                            ConnectionId=connection,
                            Data=json.dumps(message).encode("utf-8"),
                        )
                    except:
                        pass
        else:

            message = {
                "action": "rejoin_room",
                "success": False,
                "message": "Room is full",
            }
            api.post_to_connection(
                ConnectionId=connection_id, Data=json.dumps(message).encode("utf-8")
            )

        return {"statusCode": 200}

    except Exception as e:
        print(f"Fehler beim Wiederbeitreten des Raums: {str(e)}")
        try:
            error_message = {
                "action": "rejoin_room",
                "success": False,
                "message": "Error rejoining room",
            }
            api.post_to_connection(
                ConnectionId=connection_id,
                Data=json.dumps(error_message).encode("utf-8"),
            )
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
            api.post_to_connection(
                ConnectionId=connection_id,
                Data=json.dumps(message).encode("utf-8"),
            )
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
            api.post_to_connection(
                ConnectionId=connection_id,
                Data=json.dumps(leave_message).encode("utf-8"),
            )

            # notify remaining users
            player_left_message = {
                "action": "player_left",
                "message": f"Ein Spieler({connection_id}) hat den Raum {room_code} verlassen.",
                "room_code": room_code,
            }

            for connections in new_connections:
                try:
                    api.post_to_connection(
                        ConnectionId=connections,
                        Data=json.dumps(player_left_message).encode("utf-8"),
                    )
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
            api.post_to_connection(
                ConnectionId=connection_id,
                Data=json.dumps(error_message).encode("utf-8"),
            )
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
            if len(room.get("connections", [])) < 2:
                open_rooms.append(
                    {
                        "room_id": room["room_id"],
                        "time_created": room["time_created"],
                        "player_count": len(room.get("connections", [])),
                        "game_mode": room.get("game_mode")
                    }
                )

        message = {"action": "list_rooms", "rooms": open_rooms}

        api.post_to_connection(
            ConnectionId=connection_id,
            Data=json.dumps(message).encode("utf-8"),
        )

        return {"statusCode": 200}

    except Exception as e:
        print(f"Fehler beim Auflisten der Räume: {str(e)}")
        try:
            error_message = {
                "action": "list_rooms",
                "success": False,
                "message": "Fehler beim Laden der Raumliste",
            }
            api.post_to_connection(
                ConnectionId=connection_id,
                Data=json.dumps(error_message).encode("utf-8"),
            )
        except:
            pass
        return {"statusCode": 500}


def handle_test(event, connection_id, api):
    print("Es wird getestet!")

    message = {"action": "test", "data": "Testnachricht"}
    try:
        api.post_to_connection(
            ConnectionId=connection_id,
            Data=json.dumps(message).encode("utf-8"),
        )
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

        message = {
            "action": "make_move",
            "success": True,
            "message": "button was pressed",
            "room_code": room_code,
            "button_id": button_id,
            "player_id": player_id,
            "is_super_button": is_super_button
        }

        for connection in room["connections"]:
            api.post_to_connection(
                ConnectionId=connection,
                Data=json.dumps(message).encode("utf-8"),
            )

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

            api.post_to_connection(
                ConnectionId=connection_id,
                Data=json.dumps(error_message).encode("utf-8"),
            )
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


        db.update_item(
            Key={"room_id": room_code},
            UpdateExpression="SET game_state = :val1",
            ExpressionAttributeValues={":val1": game_state},
        )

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
            api.post_to_connection(
                ConnectionId=connection_id, Data=json.dumps(error_message).encode("utf-8")
            )
            return {"statusCode": 500}
    
        except Exception as ex:
            print(str(ex))

def handle_update_board(event, connection_id, api):
    try:
        body = json.loads(event.get("body", "{}"))
        room_code = body.get("room_code")
        response = db.get_item(Key={"room_id": room_code})
        room= response.get("Item")
        game_state = room.get("game_state", {})
        super_field_id = room.get("super_field_id")
        print(game_state)

        message = {
            "action": "update_board",
            "success": True,
            "message": "Updating gamestate",
            "room_code": room_code,
            "game_state": game_state,
            "super_field_id": super_field_id
        }
        
        for connection in room["connections"]:
                api.post_to_connection(
                    ConnectionId=connection,
                    Data=json.dumps(message, default=decimal_default).encode("utf-8"),
                )

        return{"statusCode": 200}
    
    except Exception as e:
        try: 
            print(f"Error updating board: {str(e)}")
            error_message = {
                "action": "update_board",
                "success": False,
                "message": "Error updating board",
            }
            api.post_to_connection(
                ConnectionId=connection_id, Data=json.dumps(error_message).encode("utf-8")
            )
            return {"statusCode": 500}
    
        except Exception as ex:
                print(str(ex))

def send_message(con_id, api, message):
    api.post_to_connection(
        ConnectionId=con_id,
        Data=json.dumps(message).encode("utf-8"),
    )