# Lambda-Funktion für WebSocket-Verbindungen
def handler(event, context):
    route_key = event.get("requestContext", {}).get("routeKey")

    if route_key == "$connect":
        print("Neue Verbindung hergestellt.")
        return {"statusCode": 200}
                