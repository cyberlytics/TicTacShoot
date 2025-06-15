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
        
        assert room is not None
        assert room["roomId"] == "TEST"
        assert connection_id in room["connections"]
        assert "timeCreated" in room
        
