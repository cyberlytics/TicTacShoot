import boto3
import os
import pytest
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
                {"AttributeName": "roomId", "KeyType": "HASH"},
            ],
            AttributeDefinitions=[
                {"AttributeName": "roomId", "AttributeType": "S"},
            ],
            BillingMode="PAY_PER_REQUEST"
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
            "requestContext": {
                "routeKey": "createRoom",
                "connectionId": connection_id
            }
        }
        
        # patch function generate_room_code to return predictable value
        with patch('lambda_fn.handler.generate_room_code', return_value='TEST'):
            result = lambda_fn.handler.handle_create_room(event, connection_id, mock_api_client)
        
        assert result["statusCode"] == 200

        response = mock_dynamodb_table.get_item(Key={"roomId": "TEST"})
        room = response.get("Item")

        # Check if room exists and has the connection
        assert room is not None
        assert room["roomId"] == "TEST"
        assert connection_id in room["connections"]
        assert "timeCreated" in room


# Test joining a room
def test_join_room(mock_dynamodb_table, mock_api_client):
    room_code = "TEST"
    first_connection = "test-conn-1"
    second_connection = "test-conn-2"

    event = {
        "body": f'{{"roomCode": "{room_code}"}}',
        "requestContext": {
            "connectionId": second_connection
        }
    }

    # Create room with first connection
    with patch('lambda_fn.handler.generate_room_code', return_value= room_code):
            lambda_fn.handler.handle_create_room(event, first_connection, mock_api_client)

    # Join room with second connection
    result = lambda_fn.handler.handle_join_room(event, second_connection, mock_api_client)
    assert result["statusCode"] == 200

    response = mock_dynamodb_table.get_item(Key={"roomId": room_code})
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
        "requestContext": {
            "routeKey": "createRoom",
            "connectionId": first_connection
        }
    }
    
    join_event = {
        "body": f'{{"roomCode": "{room_code}"}}',
        "requestContext": {
            "connectionId": second_connection
        }
    }
 
    leave_event = {
        "body": f'{{"roomCode": "{room_code}"}}',
        "requestContext": {
            "connectionId": first_connection
        }
    }

    # Create room with first connection
    with patch('lambda_fn.handler.generate_room_code', return_value=room_code):
        lambda_fn.handler.handle_create_room(create_event, first_connection, mock_api_client)
    
    # Join room with second connection
    lambda_fn.handler.handle_join_room(join_event, second_connection, mock_api_client)
    

    result = lambda_fn.handler.handle_leave_room(leave_event, first_connection, mock_api_client)
    
    assert result["statusCode"] == 200
    response = mock_dynamodb_table.get_item(Key={"roomId": room_code})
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
        "body": f'{{"roomCode": "{room_code}"}}',
        "requestContext": {
            "connectionId": connection_id
        }
    }

    # Create room first 
    with patch('lambda_fn.handler.generate_room_code', return_value= room_code):
            lambda_fn.handler.handle_create_room(event, connection_id, mock_api_client)
    
    # Leave room
    result = lambda_fn.handler.handle_leave_room(event, connection_id, mock_api_client) 
    assert result["statusCode"] == 200
    
    # Check if room deleted
    response = mock_dynamodb_table.get_item(Key={"roomId": room_code})
    assert "Item" not in response