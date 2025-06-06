import boto3
import json
# Lambda-Funktion für WebSocket-Verbindungen
def handler(event, context):
    route_key = event.get("requestContext", {}).get("routeKey")
    api = boto3.client("apigatewaymanagementapi", endpoint_url="https://qahks627p4.execute-api.eu-central-1.amazonaws.com/prod/")
    connection_id = event.get("requestContext", {}).get("connectionId")
    '''
     connections = []
    
   
    if connection_id not in connections:
        connections.append(connection_id)
    '''
   

    if route_key == "$connect":
        print("Neue Verbindung hergestellt.")
        return {"statusCode": 200}
    
    if route_key == "test":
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
        
    return {"statusCode": 400, "body":"Unknown route"}