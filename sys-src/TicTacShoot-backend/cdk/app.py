# https://docs.aws.amazon.com/de_de/cdk/v2/guide/stacks.html

import aws_cdk as cdk
from cdk_stack import TicTacShootStack

app = cdk.App()
TicTacShootStack(app, "TicTacShootStack")
app.synth()