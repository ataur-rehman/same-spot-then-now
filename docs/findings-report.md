# Findings report — Same Spot, Then & Now

_Ata Ur Rehman (22L-7841). Live app: <https://master.d107kjtj5gppak.amplifyapp.com>. Repository: <https://github.com/ataur-rehman/same-spot-then-now>._

I built Same Spot, Then & Now, a serverless app that collects pairs of photographs of the same spot in Lahore — one old, one new — and compares them with a then/now slider. It runs entirely on managed AWS services: a React app on Amplify Hosting, Cognito with Google sign-in, a REST API on API Gateway and a GraphQL API on AppSync (both backed by Lambda), DynamoDB for pair records, S3 for photos and CloudWatch for monitoring. Every resource is defined in code with the AWS CDK.

The clearest lesson was how much of a serverless app is identity rather than code. Google sign-in only works when three systems agree: the Google OAuth client, the Cognito user pool and the app's own callback URL. I learned to deploy the backend twice — once to get the URLs, and again once Amplify gave me the live address. Groups taught me that authorisation belongs on the server: the Post Confirmation trigger puts every new user in Users, but only the Admins group claim inside the token lets the approve Lambda run. Hiding the button in the UI is only a convenience; the API returns 403 regardless.

Building both APIs showed me they suit different jobs. I used REST for actions (upload URL, submit, approve) and GraphQL for reading, because the gallery asks for exactly the fields it needs. Both share one validation module, so a pair with only one photo is rejected on either API.

S3 changed how I think about uploads. The browser never sends photos through my backend: the API returns a presigned URL and the browser uploads straight to a private bucket. This is also where I hit the most instructive bug. A recent AWS SDK version silently added a checksum for an empty body to every presigned upload URL, so real uploads would have failed even though everything built and type-checked. I only found it by testing against the deployed stack, and fixed it with one client setting. A green build is not a working system.

The pipeline taught me the same lesson. ESLint, Prettier, Gitleaks, CodeQL and npm audit each catch a different class of mistake before deployment. Their findings were real: CodeQL failed at first because code scanning is unavailable on a private repository, so I made it save its results as a build artifact instead. Gitleaks failed once after I rewrote the branch history, because the commit it started from no longer existed — not because of a leaked secret. npm audit found no vulnerabilities. Every push to the master branch also redeploys the app through Amplify automatically.

CloudWatch closed the loop. The Post Confirmation log line proved new users were being added to the Users group, and the dashboard and error alarm show whether the live APIs are healthy.

This project changed how I see cloud development. I used to think of the cloud as a place to run code. Now I see it as managed services joined by identity, events and permissions: I write small functions, and Cognito, S3, DynamoDB and CloudWatch do the heavy lifting. The real work of serverless is getting the boundaries between services right — and proving they work in the deployed system, not just on my machine.
