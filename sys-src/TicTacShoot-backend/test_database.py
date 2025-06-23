import boto3
import uuid
import pytest
from moto import mock_aws
import lambda_fn.database
from datetime import datetime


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


def test_add_and_read_item(mock_dynamodb_table):

    test_room_id = f"room-{uuid.uuid4().hex[:8]}"
    date_time = datetime.now().strftime("%m/%d/%Y, %H:%M:%S")
    test_item = {
        "room_id": test_room_id,
        "time_created": date_time,
    }

    lambda_fn.database.add_item(mock_dynamodb_table, test_item)

    response = lambda_fn.database.read_item(
        mock_dynamodb_table, {"room_id": test_room_id}
    )
    item = response.get("Item")

    assert item is not None
    assert item["room_id"] == test_room_id
    assert item["time_created"] == date_time


def test_delete_item(mock_dynamodb_table):

    test_room_id = f"room-{uuid.uuid4().hex[:8]}"
    date_time = datetime.now().strftime("%m/%d/%Y, %H:%M:%S")
    test_item = {
        "room_id": test_room_id,
        "time_created": date_time,
    }

    lambda_fn.database.add_item(mock_dynamodb_table, test_item)

    response_before = lambda_fn.database.read_item(
        mock_dynamodb_table, {"room_id": test_room_id}
    )
    assert response_before.get("Item") is not None
    assert response_before.get("Item")["room_id"] == test_room_id
    assert response_before.get("Item")["time_created"] == date_time

    lambda_fn.database.delete_item(mock_dynamodb_table, {"room_id": test_room_id})

    response_after = lambda_fn.database.read_item(
        mock_dynamodb_table, {"room_id": test_room_id}
    )
    assert response_after.get("Item") is None
