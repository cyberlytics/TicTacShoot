import boto3
import os
import pytest
import json
from moto import mock_aws
from unittest.mock import patch, MagicMock

os.environ["database"] = "TicTacShootTestTable"
import lambda_fn.handler


@pytest.fixture
def mock_dynamodb_table():
    with mock_aws():

        dynamodb = boto3.resource("dynamodb", region_name="eu-central-1")

        table = dynamodb.create_table(
            TableName="TicTacShootTestTable",
            KeySchema=[
                {"AttributeName": "room_id", "KeyType": "HASH"},
            ],
            AttributeDefinitions=[
                {"AttributeName": "room_id", "AttributeType": "S"},
            ],
            BillingMode="PAY_PER_REQUEST",
        )
        table.wait_until_exists()
        yield table


@pytest.fixture
def mock_api_client():

    mock_api = MagicMock()
    mock_api.post_to_connection.return_value = {}
    return mock_api


# Test creating a room
def test_create_room_success(mock_dynamodb_table, mock_api_client):

    connection_id = "test-123"
    event = {
        "requestContext": {"routeKey": "create_room", "connection_id": connection_id}
    }

    # patch function generate_room_code to return predictable value
    with patch("lambda_fn.handler.generate_room_code", return_value="TEST"):
        result = lambda_fn.handler.handle_create_room(
            event, connection_id, mock_api_client
        )

    assert result["statusCode"] == 200

    response = mock_dynamodb_table.get_item(Key={"room_id": "TEST"})
    room = response.get("Item")

    assert room is not None
    assert room["room_id"] == "TEST"
    assert connection_id in room["connections"]
    assert "time_created" in room


# Test joining a room
def test_join_room(mock_dynamodb_table, mock_api_client):
    room_code = "TEST"
    first_connection = "test-conn-1"
    second_connection = "test-conn-2"

    event = {
        "body": f'{{"room_code": "{room_code}"}}',
        "requestContext": {"connection_id": second_connection},
    }

    # Create room with first connection
    with patch("lambda_fn.handler.generate_room_code", return_value=room_code):
        lambda_fn.handler.handle_create_room(event, first_connection, mock_api_client)

    # Join room with second connection
    result = lambda_fn.handler.handle_join_room(
        event, second_connection, mock_api_client
    )
    assert result["statusCode"] == 200

    response = mock_dynamodb_table.get_item(Key={"room_id": room_code})
    room = response.get("Item")
    # Check if room exists and has both connections
    assert len(room["connections"]) == 2
    assert second_connection in room["connections"]


# Test leaving a room and test if connection is removed from the room
def test_leave_room(mock_dynamodb_table, mock_api_client):
    room_code = "TEST"
    first_connection = "test-conn-1"
    second_connection = "test-conn-2"

    create_event = {
        "requestContext": {"routeKey": "create_room", "connection_id": first_connection}
    }

    join_event = {
        "body": f'{{"room_code": "{room_code}"}}',
        "requestContext": {"connection_id": second_connection},
    }

    leave_event = {
        "body": f'{{"room_code": "{room_code}"}}',
        "requestContext": {"connection_id": first_connection},
    }

    # Create room with first connection and join with second connection
    with patch("lambda_fn.handler.generate_room_code", return_value=room_code):
        lambda_fn.handler.handle_create_room(
            create_event, first_connection, mock_api_client
        )

    lambda_fn.handler.handle_join_room(join_event, second_connection, mock_api_client)

    result = lambda_fn.handler.handle_leave_room(
        leave_event, first_connection, mock_api_client
    )

    assert result["statusCode"] == 200
    response = mock_dynamodb_table.get_item(Key={"room_id": room_code})
    room = response.get("Item")

    # Check that first connection has been removed
    assert room is not None
    assert len(room["connections"]) == 1
    assert second_connection in room["connections"]
    assert first_connection not in room["connections"]


# Test leaving a room that results in the room being deleted
def test_leave_room_delete_empty_room(mock_dynamodb_table, mock_api_client):
    room_code = "TEST"
    connection_id = "test-conn-1"
    event = {
        "body": f'{{"room_code": "{room_code}"}}',
        "requestContext": {"connection_id": connection_id},
    }

    # Create room first
    with patch("lambda_fn.handler.generate_room_code", return_value=room_code):
        lambda_fn.handler.handle_create_room(event, connection_id, mock_api_client)

    # Leave room
    result = lambda_fn.handler.handle_leave_room(event, connection_id, mock_api_client)
    assert result["statusCode"] == 200

    # Check if room deleted
    response = mock_dynamodb_table.get_item(Key={"room_id": room_code})
    assert "Item" not in response


# Test successful rejoin when room exists and is not full
def test_rejoin_room_success(mock_dynamodb_table, mock_api_client):
    room_code = "TEST"
    old_connection = "old-conn"
    new_connection = "new-conn"
    
    # Create room with old connection
    event = {
        "body": '{"player_id": "player1", "game_mode": "normal", "rows": 3, "cols": 3}',
        "requestContext": {"connectionId": old_connection}
    }
    
    with patch("lambda_fn.handler.generate_room_code", return_value=room_code):
        lambda_fn.handler.handle_create_room(event, old_connection, mock_api_client)

    # Test rejoin with new connection
    rejoin_event = {
        "body": f'{{"room_code": "{room_code}"}}',
        "requestContext": {"connectionId": new_connection},
    }

    result = lambda_fn.handler.handle_rejoin_room(rejoin_event, new_connection, mock_api_client)
    assert result["statusCode"] == 200

    # Verify room was updated with new connection
    response = mock_dynamodb_table.get_item(Key={"room_id": room_code})
    room = response.get("Item")
    assert new_connection in room["connections"]


# Test list rooms with actual room data
def test_list_rooms_with_data(mock_dynamodb_table, mock_api_client):
    rooms_data = [
        ("ROOM1", "conn1", "player1", "normal"),
        ("ROOM2", "conn2", "player2", "super"),
        ("ROOM3", "conn3", "player3", "shoot"),
    ]
    
    # Create multiple rooms with different states
    for room_code, conn_id, player_id, game_mode in rooms_data:
        create_event = {
            "body": f'{{"player_id": "{player_id}", "game_mode": "{game_mode}", "rows": 3, "cols": 3}}',
            "requestContext": {"connectionId": conn_id}
        }
        with patch("lambda_fn.handler.generate_room_code", return_value=room_code):
            lambda_fn.handler.handle_create_room(create_event, conn_id, mock_api_client)

    # Add second player to ROOM3 to make it full
    join_event = {
        "body": '{"room_code": "ROOM3", "player_id": "player4"}',
        "requestContext": {"connectionId": "conn4"},
    }
    lambda_fn.handler.handle_join_room(join_event, "conn4", mock_api_client)

    # Test list rooms
    list_connection = "list-conn"
    event = {
        "requestContext": {"connectionId": list_connection},
    }
    
    result = lambda_fn.handler.handle_list_rooms(event, list_connection, mock_api_client)
    assert result["statusCode"] == 200
    
    # Verify the response contains only open rooms not full ones
    call_args = mock_api_client.post_to_connection.call_args
    message_data = json.loads(call_args[1]["Data"].decode("utf-8"))
    
    assert message_data["action"] == "list_rooms"
    assert len(message_data["rooms"]) == 2  
    
    room_ids = [room["room_id"] for room in message_data["rooms"]]
    assert "ROOM1" in room_ids
    assert "ROOM2" in room_ids
    assert "ROOM3" not in room_ids 


# Test make move in classic game mode
def test_make_move(mock_dynamodb_table, mock_api_client):
    room_code = "TEST"
    connection_id = "conn-1"
    
    create_event = {
        "body": '{"player_id": "p1", "game_mode": "classic", "rows": 3, "cols": 3}',
        "requestContext": {"connectionId": connection_id}
    }
    
    with patch("lambda_fn.handler.generate_room_code", return_value=room_code):
        lambda_fn.handler.handle_create_room(create_event, connection_id, mock_api_client)

    move_event = {
        "body": f'{{"room_code": "{room_code}", "button_id": "button-1-1", "player_id": "p1", "is_super_button": false}}',
        "requestContext": {"connectionId": connection_id},
    }
    
    result = lambda_fn.handler.handle_make_move(move_event, connection_id, mock_api_client)
    assert result["statusCode"] == 200
    
    # Verify move message was sent
    call_args = mock_api_client.post_to_connection.call_args
    message_data = json.loads(call_args[1]["Data"].decode("utf-8"))
    
    assert message_data["action"] == "make_move"
    assert message_data["success"] == True
    assert message_data["button_id"] == "button-1-1"
    assert message_data["player_id"] == "p1"
