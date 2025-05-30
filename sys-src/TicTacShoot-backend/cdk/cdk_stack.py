from aws_cdk import (
    Stack,
    RemovalPolicy,
    aws_s3 as s3,
    aws_s3_deployment as s3deploy,
    aws_lambda as _lambda,
)
from constructs import Construct


class TicTacShootStack(Stack):
    def __init__(self, scope: Construct, construct_id: str, **kwargs):
        super().__init__(scope, construct_id, **kwargs)


        # S3 Bucket für das Frontend
        website_bucket = s3.Bucket(
            self, "TicTacShootBucket",
            website_index_document="index.html",
            public_read_access=True,
            removal_policy=RemovalPolicy.DESTROY,
            auto_delete_objects=True,
            block_public_access=s3.BlockPublicAccess.BLOCK_ACLS
        )


        s3deploy.BucketDeployment(
            self, "TicTacShootBucketDeployment",
            sources=[s3deploy.Source.asset("../../TicTacShoot-frontend/")],
            destination_bucket=website_bucket,
            retain_on_delete=False,
        )

        
        lambda_fn = _lambda.Function(
            self, "Lambda",
            runtime=_lambda.Runtime.PYTHON_3_11,
            handler="lambda.handler",
            code=_lambda.Code.from_asset("../../TicTacShoot-backend/lambda/"),

        )
