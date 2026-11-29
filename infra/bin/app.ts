#!/usr/bin/env node
import * as cdk from "aws-cdk-lib";
import { SameSpotStack } from "../lib/same-spot-stack";

/**
 * Same Spot, Then & Now — CDK entry point.
 * FAST-NUCES final project (Intro to Cloud Computing, BCS 9A), roll 22L-7841.
 *
 * Deploy (run by the project owner, copy-paste only — no secrets in chat):
 *   cd infra
 *   npm install
 *   npx cdk synth
 *   npx cdk deploy -c googleClientSecret=...
 *   # The Google client ID already defaults to the real public client ID of
 *   # the "Same Spot, Then & Now" Web-application OAuth client
 *   # (468374320972-j4j7eed097jfi7doqpe4jte2235hkc5m.apps.googleusercontent.com);
 *   # only the client SECRET is supplied at deploy time, and it is never
 *   # committed or pasted in chat. Never commit the real secret.
 *
 * Default region is ap-south-1, hardcoded in this file (locked: the Cognito
 * domain and Google redirect URI depend on it). Account comes from
 * CDK_DEFAULT_ACCOUNT or the default AWS CLI profile.
 */
const app = new cdk.App();

new SameSpotStack(app, "SameSpotStack", {
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    // Region is LOCKED to ap-south-1 for this project: the Cognito domain
    // (same-spot-then-now) and the Google redirect URI
    // https://same-spot-then-now.auth.ap-south-1.amazoncognito.com/oauth2/idpresponse
    // both depend on it. Do not let a local AWS CLI default region override
    // this — the CDK CLI injects CDK_DEFAULT_REGION from local AWS config,
    // which is why the region is hardcoded here instead of read from env.
    region: "ap-south-1",
  },
  description: "Same Spot, Then & Now — re-photography pairs for Lahore (roll 22L-7841)",
});

app.synth();
