from aws_cdk import (
    Stack,
    RemovalPolicy,
    aws_s3 as s3,
    aws_s3_deployment as s3deploy,
    aws_lambda as _lambda,
    aws_apigatewayv2 as apigwv2,
    aws_dynamodb as dynamodb,
    aws_iam as iam,
)
from constructs import Construct


class TicTacShootStack(Stack):
    def __init__(self, scope: Construct, construct_id: str, **kwargs):
        super().__init__(scope, construct_id, **kwargs)

        # S3 Bucket für das Frontend
        website_bucket = s3.Bucket(
            self,
            "TicTacShootBucket",
            website_index_document="index.html",
            public_read_access=True,
            removal_policy=RemovalPolicy.DESTROY,
            auto_delete_objects=True,
            block_public_access=s3.BlockPublicAccess.BLOCK_ACLS,
        )

        s3deploy.BucketDeployment(
            self,
            "TicTacShootBucketDeployment",
            sources=[s3deploy.Source.asset("../../TicTacShoot-frontend/")],
            destination_bucket=website_bucket,
            retain_on_delete=False,
            # Fixed caching issues
            cache_control=[
                s3deploy.CacheControl.from_string("no-cache, no-store, must-revalidate")
            ],
        )

        # DynamoDB-Tabelle für die Spielräume
        database = dynamodb.Table(
            self,
            "TicTacShootTable",
            partition_key=dynamodb.Attribute(
                name="room_id", type=dynamodb.AttributeType.STRING
            ),
            billing_mode=dynamodb.BillingMode.PAY_PER_REQUEST,
        )

        lambda_fn = _lambda.Function(
            self,
            "Lambda",
            runtime=_lambda.Runtime.PYTHON_3_11,
            handler="handler.handler",
            code=_lambda.Code.from_asset("../../TicTacShoot-backend/lambda_fn/"),
            environment={
                "database": database.table_name,
            },
        )
        database.grant_read_write_data(lambda_fn)

        # WebSocket API
        ws_api = apigwv2.CfnApi(
            self,
            "TicTacShootWebSocketAPI",
            name="TicTacShootWebSocketAPI",
            protocol_type="WEBSOCKET",
            route_selection_expression="$request.body.action",
        )

        integration = apigwv2.CfnIntegration(
            self,
            "WebSocketIntegration",
            api_id=ws_api.ref,
            integration_type="AWS_PROXY",
            integration_uri=lambda_fn.function_arn,
            integration_method="POST",
        )

        deployment = apigwv2.CfnDeployment(
            self, "WebSocketDeployment", api_id=ws_api.ref
        )

        routes = [
            "$connect",
            "test",
            "create_room",
            "join_room",
            "leave_room",
            "list_rooms",
            "make_move",
            "rejoin_room",
            "update_board",
            "update_db_entry",
            "game_concluded",
        ]
        for route in routes:
            route_element = apigwv2.CfnRoute(
                self,
                f"{route}Route",
                api_id=ws_api.ref,
                route_key=route,
                authorization_type="NONE",
                target=f"integrations/{integration.ref}",
            )

            deployment.add_dependency(route_element)

        apigwv2.CfnStage(
            self,
            "WebSocketStage",
            api_id=ws_api.ref,
            auto_deploy=True,
            deployment_id=deployment.ref,
            stage_name="prod",
        )

        # Berechtigungen für die Lambda-Funktion
        _lambda.CfnPermission(
            self,
            "WebSocketLambdaInvokePermission",
            action="lambda:InvokeFunction",
            function_name=lambda_fn.function_name,
            principal="apigateway.amazonaws.com",
            source_arn=f"arn:aws:execute-api:{self.region}:{self.account}:{ws_api.ref}/*",
        )

        lambda_fn.add_to_role_policy(
            iam.PolicyStatement(
                actions=["execute-api:ManageConnections"],
                resources=[
                    f"arn:aws:execute-api:{self.region}:{self.account}:{ws_api.ref}/prod/POST/@connections/*",
                    f"arn:aws:execute-api:{self.region}:{self.account}:{ws_api.ref}/prod/*/@connections/*",
                ],
            )
        )
