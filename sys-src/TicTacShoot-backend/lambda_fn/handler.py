import boto3
import json
import os
import random
import string
from datetime import datetime
# Lambda-Funktion für WebSocket-Verbindungen

dynamodb = boto3.resource("dynamodb", region_name="eu-central-1")
db = dynamodb.Table(os.environ.get("database"))

def handler(event, context):
    print("Event: ", event)
    api = boto3.client("apigatewaymanagementapi", endpoint_url="https://qahks627p4.execute-api.eu-central-1.amazonaws.com/prod/")
    route_key = event.get("requestContext", {}).get("routeKey")
    connection_id = event.get("requestContext", {}).get("connectionId")

    # if connection_id not in connections:
    #     connections.append(connection_id)

    if route_key == "$connect":
        print("Neue Verbindung hergestellt.")
        return {"statusCode": 200}
    
    if route_key == "test":
        return handle_test(event, connection_id, api)
    
    if route_key == "createRoom":
         return handle_create_room(event, connection_id,api)

    if route_key == "joinRoom":
         return handle_join_room(event,connection_id,api)
        
    return {"statusCode": 400, "body":"Unknown route"}


def generate_room_code():
    return ''.join(random.choices(string.ascii_uppercase + string.digits, k=4))

def handle_create_room(event, connection_id, api):
    try:
        room_code = generate_room_code()
        print("ROOMCODE: " + room_code)
        time_created = datetime.now().strftime("%m/%d/%Y, %H:%M:%S")
        db.put_item(Item={
            "roomId": room_code,
            "timeCreated": time_created,
            "connections": [connection_id]
        })

        message = {
            "action": "roomCreated",
            "roomCode": room_code
        }

        api.post_to_connection(
            ConnectionId=connection_id,
            Data=json.dumps(message).encode("utf-8")
        )
        print("creating room")
        return {"statusCode": 200}
    except Exception as e:
        print(f"Fehler beim Erstellen des Raums: {str(e)}")
        try:
                error_message = {
                    "action": "errorCreatingRoom",
                    "message": "Fehler beim Erstellen des Raums"
                }
                api.post_to_connection(
                    ConnectionId=connection_id,
                    Data=json.dumps(error_message).encode("utf-8")
                )
        except:
            pass
        return {"statusCode": 500}
        
def handle_join_room(event, connection_id,api):
    pass

def handle_test(event, connection_id,api):
    print("Es wird getestet!")

    message = {
            "action": "test",
            "data": "Testnachricht"
    }
    try:
            api.post_to_connection(
                    ConnectionId=connection_id,
                    Data=json.dumps(message).encode("utf-8")
                )
            print("Nachricht erfolgreich gesendet")
            return {"statusCode": 200}
        
    except Exception as e:
            print(f"Fehler beim Senden: {str(e)}")
            return {"statusCode": 500}