# Findings report — Same Spot, Then & Now

_Draft for the submission PDF (`22L-7841_FinalProject.pdf`). Live link: [LIVE LINK]. GitHub: [GITHUB REPO URL]._

I built Same Spot, Then & Now, a serverless app that collects pairs of photographs of the same spot in Lahore — one old, one new — and compares them with a then/now slider. It runs on AWS: React on Amplify, Cognito, API Gateway, AppSync, Lambda, DynamoDB, S3 and CloudWatch. The live app is at [LIVE LINK].

The clearest lesson was how much of a serverless app is identity, not code. Google sign-in through Cognito meant three systems had to agree — the Google OAuth client, the user pool, and the app — and one wrong redirect URI broke login. I learned to test sign-in first. Groups work the same way: new users land in Users automatically via the Post Confirmation trigger, and only Admins can approve a pair, so approval is enforced by the group in the token, not by hiding a button.

Building both a REST API and a GraphQL API taught me they are different tools for different jobs. I used REST for actions — submitting and approving a pair — and GraphQL for browsing, because the gallery filters by place and decade and fetches exactly the fields the slider needs. Both APIs share the same validation code, so the rules cannot drift: a submission with only one photo is rejected on either API.

S3 changed how I think about uploads. The browser never sends photos to my backend; the API hands out a presigned URL, the browser uploads straight to S3, and the API only stores the key. The CI pipeline taught me another lesson: ESLint, Prettier, Gitleaks, CodeQL and Snyk each catch a different mistake, cheapest caught before deployment. CloudWatch closed the loop — Lambda logs and error alarms show whether the deployed app actually works, because a green build does not mean a working login.

The hardest part was the pair-only rule. It touches everything — the form, the upload flow, the validation, the database record and the slider all assume two photos of the same spot — and relaxing it anywhere would have broken the app. The second-hardest part was the approval flow: a pair has three states, pending, approved and rejected, and the public gallery must only ever show approved ones.

This project changed my understanding of cloud development. I used to think of the cloud as a place to run code. Now I think of it as managed services connected by events and identity: I write a small function, and Cognito, S3, DynamoDB and CloudWatch do the rest. Login, storage and deployment are services I configure, not build. The real lesson of serverless is that the work moves from running infrastructure to getting the boundaries between services right.

_Deployment proof for the PDF: Amplify build screenshot [AMPLIFY BUILD SCREENSHOT], CI workflow runs [CI WORKFLOW SCREENSHOT]._
