import * as path from "node:path";
import * as cdk from "aws-cdk-lib";
import * as apigw from "aws-cdk-lib/aws-apigateway";
import * as appsync from "aws-cdk-lib/aws-appsync";
import * as cloudwatch from "aws-cdk-lib/aws-cloudwatch";
import * as cognito from "aws-cdk-lib/aws-cognito";
import * as dynamodb from "aws-cdk-lib/aws-dynamodb";
import * as iam from "aws-cdk-lib/aws-iam";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as lambdaNodejs from "aws-cdk-lib/aws-lambda-nodejs";
import * as s3 from "aws-cdk-lib/aws-s3";
import { Construct } from "constructs";

/**
 * Same Spot, Then & Now — serverless re-photography app.
 * FAST-NUCES final project (Intro to Cloud Computing, BCS 9A), roll 22L-7841.
 *
 * Every post is a PAIR: an old photo + a new photo taken from the exact same
 * spot in Lahore, compared with a then/now slider. Single photos are never
 * allowed — submitPair (REST + GraphQL) rejects a submission missing either
 * photo key. Users submit pairs, Admins approve them.
 *
 * Region default: ap-south-1 (set in bin/app.ts; override CDK_DEFAULT_REGION).
 * Cognito domain prefix: same-spot-then-now.
 *
 * Google OAuth setup (owner's Google Cloud project):
 *   Client name: "Same Spot, Then & Now", type: Web application.
 *   Client ID (public identifier — safe to use as the default below):
 *     468374320972-j4j7eed097jfi7doqpe4jte2235hkc5m.apps.googleusercontent.com
 *   Client SECRET: never written into any file, code, log, or chat. The owner
 *   puts the real secret in his local deploy-time config himself.
 *   Authorized redirect URI (exact):
 *     https://same-spot-then-now.auth.ap-south-1.amazoncognito.com/oauth2/idpresponse
 *   Register that exact URI in the Google Cloud Console OAuth client, then
 *   deploy with the client secret supplied at deploy time only:
 *     npx cdk deploy -c googleClientSecret=...
 *   or via GOOGLE_CLIENT_SECRET in a local .env file.
 *   NEVER commit or paste the real client secret anywhere.
 */
export class SameSpotStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // ------------------------------------------------------------------
    // Google OAuth credentials — deploy time only, never committed.
    // Supplied via `cdk deploy -c googleClientId=... -c googleClientSecret=...`
    // or via GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET env vars.
    // The client ID default below is the real public client ID of the
    // "Same Spot, Then & Now" Web-application OAuth client
    // (468374320972-j4j7eed097jfi7doqpe4jte2235hkc5m.apps.googleusercontent.com).
    // The client SECRET has no real default anywhere in this repo: the
    // placeholder below only lets `cdk synth` run offline; a real deploy
    // must pass the real secret, or Google sign-in will not work.
    // ------------------------------------------------------------------
    const googleClientId =
      this.node.tryGetContext("googleClientId") ??
      process.env.GOOGLE_CLIENT_ID ??
      "468374320972-j4j7eed097jfi7doqpe4jte2235hkc5m.apps.googleusercontent.com";
    const googleClientSecret =
      this.node.tryGetContext("googleClientSecret") ??
      process.env.GOOGLE_CLIENT_SECRET ??
      "PLACEHOLDER_GOOGLE_CLIENT_SECRET";

    // ------------------------------------------------------------------
    // Live app URL (Amplify). Used for Cognito callback/sign-out URLs and
    // for CORS on API Gateway and S3. Pass it at deploy time once the
    // Amplify app exists:  npx cdk deploy -c appUrl=https://main.<id>.amplifyapp.com
    // localhost:5173 (Vite dev server) is always allowed for local testing.
    // ------------------------------------------------------------------
    const appUrl = String(
      this.node.tryGetContext("appUrl") ??
        process.env.APP_URL ??
        "https://main.placeholder.amplifyapp.com",
    ).replace(/\/+$/, "");
    const localDevUrl = "http://localhost:5173";
    const allowedOrigins = [appUrl, localDevUrl];

    // ------------------------------------------------------------------
    // Cognito User Pool (+ Google IdP, Hosted UI, groups Admins + Users)
    // ------------------------------------------------------------------
    const userPool = new cognito.UserPool(this, "UserPool", {
      userPoolName: "same-spot-then-now-users",
      selfSignUpEnabled: true,
      signInAliases: { email: true },
      autoVerify: { email: true },
      standardAttributes: { email: { required: true, mutable: true } },
      passwordPolicy: {
        minLength: 8,
        requireLowercase: true,
        requireUppercase: true,
        requireDigits: true,
        requireSymbols: false,
      },
      accountRecovery: cognito.AccountRecovery.EMAIL_ONLY,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // Google identity provider. The redirect URI Cognito uses with Google is:
    // https://same-spot-then-now.auth.ap-south-1.amazoncognito.com/oauth2/idpresponse
    // (domain prefix "same-spot-then-now", region ap-south-1). That exact URI
    // must be registered as an authorized redirect URI in the Google OAuth
    // client, or Google sign-in fails.
    const googleIdp = new cognito.UserPoolIdentityProviderGoogle(this, "GoogleIdP", {
      userPool,
      clientId: googleClientId,
      clientSecretValue: cdk.SecretValue.unsafePlainText(googleClientSecret),
      scopes: ["openid", "email", "profile"],
      attributeMapping: {
        email: cognito.ProviderAttribute.GOOGLE_EMAIL,
        givenName: cognito.ProviderAttribute.GOOGLE_GIVEN_NAME,
        familyName: cognito.ProviderAttribute.GOOGLE_FAMILY_NAME,
        profilePicture: cognito.ProviderAttribute.GOOGLE_PICTURE,
      },
    });

    // Hosted UI domain — placeholder prefix; change it here if the prefix is
    // already taken in ap-south-1, and update the Google redirect URI above.
    userPool.addDomain("HostedUiDomain", {
      cognitoDomain: { domainPrefix: "same-spot-then-now" },
    });

    const userPoolClient = new cognito.UserPoolClient(this, "UserPoolClient", {
      userPool,
      generateSecret: false,
      authFlows: { userPassword: true, userSrp: true },
      supportedIdentityProviders: [
        cognito.UserPoolClientIdentityProvider.GOOGLE,
        cognito.UserPoolClientIdentityProvider.COGNITO,
      ],
      oAuth: {
        flows: { authorizationCodeGrant: true },
        scopes: [cognito.OAuthScope.OPENID, cognito.OAuthScope.EMAIL, cognito.OAuthScope.PROFILE],
        // Set via -c appUrl=... (see top of constructor); the frontend
        // uses window.location.origin + "/" as its redirect URI.
        callbackUrls: allowedOrigins.map((o) => `${o}/`),
        logoutUrls: allowedOrigins.map((o) => `${o}/`),
      },
    });
    // The app client lists GOOGLE as a supported provider, so the Google
    // IdP must exist first, or CloudFormation fails with
    // "The provider Google does not exist for User Pool".
    userPoolClient.node.addDependency(googleIdp);

    new cognito.CfnUserPoolGroup(this, "AdminsGroup", {
      userPoolId: userPool.userPoolId,
      groupName: "Admins",
      description: "Admins approve or reject submitted Pairs.",
    });
    new cognito.CfnUserPoolGroup(this, "UsersGroup", {
      userPoolId: userPool.userPoolId,
      groupName: "Users",
      description: "Signed-in users who submit Pairs.",
    });

    // ------------------------------------------------------------------
    // Post Confirmation trigger — adds every new user to the Users group.
    // ------------------------------------------------------------------
    // NOTE on paths: the CDK app runs from compiled output (dist/bin/app.js),
    // so __dirname here is infra/dist/lib — Lambda entries and the GraphQL
    // schema are therefore resolved relative to dist/, not to lib/.
    const postConfirmation = new lambdaNodejs.NodejsFunction(this, "PostConfirmationFunction", {
      entry: path.join(__dirname, "../../../lambdas/post-confirmation/index.ts"),
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: "handler",
      environment: {
        USERS_GROUP_NAME: "Users",
      },
      // externalModules: [] bundles the AWS SDK v3 version from the repo
      // lockfile instead of relying on the SDK the Lambda runtime ships.
      bundling: { minify: true, sourceMap: true, target: "es2022", externalModules: [] },
    });
    // Break the UserPool <-> Lambda circular dependency: do NOT reference
    // userPool.userPoolArn here (that made CloudFormation report a cycle
    // UserPool -> Lambda -> RolePolicy -> UserPool). The handler reads the
    // pool id from the trigger event, so a wildcard userpool ARN is enough
    // for this single-pool project and removes the cycle.
    postConfirmation.addToRolePolicy(
      new iam.PolicyStatement({
        actions: ["cognito-idp:AdminAddUserToGroup"],
        resources: [
          cdk.Stack.of(this).formatArn({
            service: "cognito-idp",
            resource: "userpool",
            resourceName: "*",
          }),
        ],
      }),
    );
    userPool.addTrigger(cognito.UserPoolOperation.POST_CONFIRMATION, postConfirmation);

    // ------------------------------------------------------------------
    // DynamoDB — Pairs table. Partition key id; GSIs on status and place.
    // ------------------------------------------------------------------
    const pairsTable = new dynamodb.Table(this, "PairsTable", {
      tableName: "same-spot-pairs",
      partitionKey: { name: "id", type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      // DEV ONLY: destroy the table (and its data) when the stack is deleted.
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });
    pairsTable.addGlobalSecondaryIndex({
      indexName: "status-index",
      partitionKey: { name: "status", type: dynamodb.AttributeType.STRING },
      sortKey: { name: "createdAt", type: dynamodb.AttributeType.STRING },
    });
    pairsTable.addGlobalSecondaryIndex({
      indexName: "place-index",
      partitionKey: { name: "place", type: dynamodb.AttributeType.STRING },
      sortKey: { name: "createdAt", type: dynamodb.AttributeType.STRING },
    });

    // ------------------------------------------------------------------
    // S3 — private photo bucket.
    // ------------------------------------------------------------------
    const photosBucket = new s3.Bucket(this, "PhotosBucket", {
      bucketName: "same-spot-then-now-photos",
      versioned: false,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      enforceSSL: true,
      // Browser uploads (presigned PUT) and views (presigned GET) come from
      // the Amplify app and the local dev server.
      cors: [
        {
          allowedOrigins,
          allowedMethods: [s3.HttpMethods.GET, s3.HttpMethods.PUT, s3.HttpMethods.HEAD],
          allowedHeaders: ["*"],
          maxAge: 3000,
        },
      ],
      // DEV ONLY: delete the bucket (and its photos) when the stack is deleted.
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });

    // ------------------------------------------------------------------
    // REST Lambdas (typed TypeScript handlers, AWS SDK v3)
    // ------------------------------------------------------------------
    const lambdaDefaults: Pick<
      lambdaNodejs.NodejsFunctionProps,
      "runtime" | "handler" | "bundling" | "environment"
    > = {
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: "handler",
      // externalModules: [] bundles the AWS SDK v3 version from the repo
      // lockfile instead of relying on the SDK the Lambda runtime ships.
      bundling: { minify: true, sourceMap: true, target: "es2022", externalModules: [] },
      environment: {
        TABLE_NAME: pairsTable.tableName,
        BUCKET_NAME: photosBucket.bucketName,
      },
    };

    const submitPairFn = new lambdaNodejs.NodejsFunction(this, "SubmitPairFunction", {
      ...lambdaDefaults,
      entry: path.join(__dirname, "../../../lambdas/rest-submit-pair/index.ts"),
    });
    const approvePairFn = new lambdaNodejs.NodejsFunction(this, "ApprovePairFunction", {
      ...lambdaDefaults,
      entry: path.join(__dirname, "../../../lambdas/rest-approve-pair/index.ts"),
      environment: {
        TABLE_NAME: pairsTable.tableName,
        BUCKET_NAME: photosBucket.bucketName,
        ADMINS_GROUP_NAME: "Admins",
      },
    });
    const getUploadUrlFn = new lambdaNodejs.NodejsFunction(this, "GetUploadUrlFunction", {
      ...lambdaDefaults,
      entry: path.join(__dirname, "../../../lambdas/rest-get-upload-url/index.ts"),
    });
    const appsyncResolverFn = new lambdaNodejs.NodejsFunction(this, "AppSyncResolverFunction", {
      ...lambdaDefaults,
      entry: path.join(__dirname, "../../../lambdas/appsync-resolver/index.ts"),
    });

    pairsTable.grantReadWriteData(submitPairFn);
    pairsTable.grantReadWriteData(approvePairFn);
    pairsTable.grantReadWriteData(appsyncResolverFn);
    photosBucket.grantReadWrite(getUploadUrlFn);
    photosBucket.grantRead(submitPairFn);
    // The GraphQL resolver signs short-lived GET URLs so signed-in users can
    // view photos in the private bucket.
    photosBucket.grantRead(appsyncResolverFn);

    // ------------------------------------------------------------------
    // API Gateway REST API — Cognito User Pool authorizer.
    // ALL three routes below are protected: every operation requires a
    // signed-in Cognito user (Authorization: <IdToken>). approvePair
    // additionally requires the caller to be in the Admins group.
    // ------------------------------------------------------------------
    const api = new apigw.RestApi(this, "RestApi", {
      restApiName: "same-spot-then-now-api",
      description: "REST API for Same Spot, Then & Now (Cognito-protected)",
      defaultCorsPreflightOptions: {
        allowOrigins: allowedOrigins,
        allowMethods: apigw.Cors.ALL_METHODS,
        allowHeaders: ["Content-Type", "Authorization"],
      },
    });
    // CORS headers on API Gateway's own error responses (e.g. 401 from the
    // Cognito authorizer), so the browser can read the error instead of
    // reporting a CORS failure.
    const corsErrorHeaders = {
      "Access-Control-Allow-Origin": "'*'",
      "Access-Control-Allow-Headers": "'Content-Type,Authorization'",
    };
    api.addGatewayResponse("Default4xx", {
      type: apigw.ResponseType.DEFAULT_4XX,
      responseHeaders: corsErrorHeaders,
    });
    api.addGatewayResponse("Default5xx", {
      type: apigw.ResponseType.DEFAULT_5XX,
      responseHeaders: corsErrorHeaders,
    });
    const authorizer = new apigw.CognitoUserPoolsAuthorizer(this, "CognitoAuthorizer", {
      cognitoUserPools: [userPool],
    });
    const authed = {
      authorizer,
      authorizationType: apigw.AuthorizationType.COGNITO,
    };

    const pairs = api.root.addResource("pairs");
    pairs.addMethod("POST", new apigw.LambdaIntegration(submitPairFn), authed);
    const pairById = pairs.addResource("{id}");
    pairById
      .addResource("approve")
      .addMethod("POST", new apigw.LambdaIntegration(approvePairFn), authed);
    api.root
      .addResource("upload-url")
      .addMethod("GET", new apigw.LambdaIntegration(getUploadUrlFn), authed);

    // ------------------------------------------------------------------
    // AppSync GraphQL API — Cognito User Pool auth for every operation.
    // Schema: infra/graphql/schema.graphql. Resolvers are backed by a single
    // Lambda data source (lambdas/appsync-resolver) that dispatches on the
    // field name — kept simple and synthable; swap in DynamoDB resolvers
    // later without changing the schema.
    // ------------------------------------------------------------------
    const graphqlApi = new appsync.GraphqlApi(this, "GraphqlApi", {
      name: "same-spot-then-now-graphql",
      definition: appsync.Definition.fromFile(path.join(__dirname, "../../graphql/schema.graphql")),
      authorizationConfig: {
        defaultAuthorization: {
          authorizationType: appsync.AuthorizationType.USER_POOL,
          userPoolConfig: { userPool },
        },
      },
      logConfig: { fieldLogLevel: appsync.FieldLogLevel.ERROR },
      xrayEnabled: true,
    });

    const pairsDataSource = graphqlApi.addLambdaDataSource(
      "PairsLambdaDataSource",
      appsyncResolverFn,
    );
    const lambdaRequest = appsync.MappingTemplate.lambdaRequest();
    const lambdaResult = appsync.MappingTemplate.lambdaResult();
    pairsDataSource.createResolver("ListPairsResolver", {
      typeName: "Query",
      fieldName: "listPairs",
      requestMappingTemplate: lambdaRequest,
      responseMappingTemplate: lambdaResult,
    });
    pairsDataSource.createResolver("GetPairResolver", {
      typeName: "Query",
      fieldName: "getPair",
      requestMappingTemplate: lambdaRequest,
      responseMappingTemplate: lambdaResult,
    });
    pairsDataSource.createResolver("SubmitPairResolver", {
      typeName: "Mutation",
      fieldName: "submitPair",
      requestMappingTemplate: lambdaRequest,
      responseMappingTemplate: lambdaResult,
    });

    // ------------------------------------------------------------------
    // CloudWatch dashboard + alarm
    // ------------------------------------------------------------------
    const restFunctions = [submitPairFn, approvePairFn, getUploadUrlFn, appsyncResolverFn];
    new cloudwatch.Dashboard(this, "Dashboard", {
      dashboardName: "same-spot-then-now",
      widgets: [
        [
          new cloudwatch.GraphWidget({
            title: "Lambda errors (all functions)",
            left: restFunctions.map((fn) => fn.metricErrors({ statistic: "Sum" })),
          }),
          new cloudwatch.GraphWidget({
            title: "API Gateway 5xx",
            left: [api.metricServerError({ statistic: "Sum" })],
          }),
          new cloudwatch.GraphWidget({
            title: "AppSync errors",
            left: [
              new cloudwatch.Metric({
                namespace: "AWS/AppSync",
                metricName: "5XXError",
                dimensionsMap: { GraphQLAPIId: graphqlApi.apiId },
                statistic: "Sum",
              }),
              new cloudwatch.Metric({
                namespace: "AWS/AppSync",
                metricName: "4XXError",
                dimensionsMap: { GraphQLAPIId: graphqlApi.apiId },
                statistic: "Sum",
              }),
            ],
          }),
        ],
      ],
    });

    // Alarm: ANY Lambda error in 5 minutes (threshold 1) — fires on the
    // first error, so a broken submit/approve/upload path is noticed fast.
    new cloudwatch.Alarm(this, "LambdaErrorsAlarm", {
      alarmName: "same-spot-lambda-errors",
      alarmDescription: "Fires when any Same Spot Lambda errors in a 5-minute period.",
      metric: new cloudwatch.MathExpression({
        expression: "a+b+c+d",
        usingMetrics: {
          a: submitPairFn.metricErrors({ statistic: "Sum", period: cdk.Duration.minutes(5) }),
          b: approvePairFn.metricErrors({ statistic: "Sum", period: cdk.Duration.minutes(5) }),
          c: getUploadUrlFn.metricErrors({ statistic: "Sum", period: cdk.Duration.minutes(5) }),
          d: appsyncResolverFn.metricErrors({ statistic: "Sum", period: cdk.Duration.minutes(5) }),
        },
        period: cdk.Duration.minutes(5),
      }),
      threshold: 1,
      evaluationPeriods: 1,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
    });

    // ------------------------------------------------------------------
    // Outputs — paste these into the frontend .env after deploy.
    // ------------------------------------------------------------------
    new cdk.CfnOutput(this, "UserPoolId", { value: userPool.userPoolId });
    new cdk.CfnOutput(this, "UserPoolClientId", { value: userPoolClient.userPoolClientId });
    new cdk.CfnOutput(this, "CognitoDomain", {
      value: `same-spot-then-now.auth.${this.region}.amazoncognito.com`,
    });
    new cdk.CfnOutput(this, "AppUrl", { value: appUrl });
    new cdk.CfnOutput(this, "ApiUrl", { value: api.url });
    new cdk.CfnOutput(this, "GraphQLUrl", { value: graphqlApi.graphqlUrl });
    new cdk.CfnOutput(this, "BucketName", { value: photosBucket.bucketName });
    new cdk.CfnOutput(this, "TableName", { value: pairsTable.tableName });
  }
}
