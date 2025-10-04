import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as path from 'path';

export class FrostBackendStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // DynamoDB Tables
    const teamsTable = new dynamodb.Table(this, 'FrostTeamsTable', {
      tableName: 'frost-teams',
      partitionKey: { name: 'year', type: dynamodb.AttributeType.NUMBER },
      sortKey: { name: 'teamId', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    });

    // Add GSI for querying winners
    teamsTable.addGlobalSecondaryIndex({
      indexName: 'winner-index',
      partitionKey: { name: 'isWinner', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'year', type: dynamodb.AttributeType.NUMBER },
    });

    // Lambda Functions
    const getWinnersFunction = new lambda.Function(this, 'GetWinnersFunction', {
      functionName: 'frost-get-winners',
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: 'getWinners.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../lambda')),
      environment: {
        TEAMS_TABLE: teamsTable.tableName,
      },
      timeout: cdk.Duration.seconds(30),
    });

    const getYearDetailsFunction = new lambda.Function(this, 'GetYearDetailsFunction', {
      functionName: 'frost-get-year-details',
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: 'getYearDetails.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../lambda')),
      environment: {
        TEAMS_TABLE: teamsTable.tableName,
      },
      timeout: cdk.Duration.seconds(30),
    });

    const uploadTeamFunction = new lambda.Function(this, 'UploadTeamFunction', {
      functionName: 'frost-upload-team',
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: 'uploadTeam.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../lambda')),
      environment: {
        TEAMS_TABLE: teamsTable.tableName,
      },
      timeout: cdk.Duration.seconds(30),
    });

    // Grant DynamoDB permissions
    teamsTable.grantReadData(getWinnersFunction);
    teamsTable.grantReadData(getYearDetailsFunction);
    teamsTable.grantReadWriteData(uploadTeamFunction);

    // API Gateway
    const api = new apigateway.RestApi(this, 'FrostApi', {
      restApiName: 'FROST Competition API',
      description: 'API for FROST Competition',
      defaultCorsPreflightOptions: {
        allowOrigins: apigateway.Cors.ALL_ORIGINS,
        allowMethods: apigateway.Cors.ALL_METHODS,
        allowHeaders: ['Content-Type', 'Authorization'],
      },
    });

    // API Routes
    const winners = api.root.addResource('winners');
    winners.addMethod('GET', new apigateway.LambdaIntegration(getWinnersFunction));

    const year = api.root.addResource('year');
    const yearDetails = year.addResource('{year}');
    yearDetails.addMethod('GET', new apigateway.LambdaIntegration(getYearDetailsFunction));

    const admin = api.root.addResource('admin');
    const upload = admin.addResource('upload');
    upload.addMethod('POST', new apigateway.LambdaIntegration(uploadTeamFunction));

    // Outputs
    new cdk.CfnOutput(this, 'ApiUrl', {
      value: api.url,
      description: 'FROST API Gateway URL',
    });

    new cdk.CfnOutput(this, 'TeamsTableName', {
      value: teamsTable.tableName,
      description: 'DynamoDB Teams Table Name',
    });
  }
}
