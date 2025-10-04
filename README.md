# FROST Backend

AWS CDK infrastructure for the FROST competition backend using Lambda and DynamoDB.

## Architecture

- **DynamoDB Table**: `frost-teams` - Stores all team data
  - Partition Key: `year` (Number)
  - Sort Key: `teamId` (String)
  - GSI: `winner-index` for querying winners

- **Lambda Functions**:
  - `getWinners` - Retrieves all past winners
  - `getYearDetails` - Gets all teams for a specific year
  - `uploadTeam` - Admin function to add new team data

- **API Gateway**: REST API with CORS enabled

## Prerequisites

- Node.js (v18 or higher)
- AWS CLI configured with credentials
- AWS CDK CLI (`npm install -g aws-cdk`)

## Setup

1. Install dependencies:
```bash
npm install
cd lambda && npm install && cd ..
```

2. Bootstrap CDK (first time only):
```bash
npx cdk bootstrap
```

## Deployment

1. Build the TypeScript:
```bash
npm run build
```

2. Review changes:
```bash
npx cdk diff
```

3. Deploy to AWS:
```bash
npx cdk deploy
```

After deployment, the API Gateway URL will be displayed in the outputs.

## API Endpoints

- `GET /winners` - Get all past winners
- `GET /year/{year}` - Get all teams for a specific year
- `POST /admin/upload` - Upload new team data

### Upload Team Example

```bash
curl -X POST https://your-api-url/admin/upload \
  -H "Content-Type: application/json" \
  -d '{
    "year": 2024,
    "teamName": "The Sleigh Slayers",
    "players": ["Alice", "Bob", "Charlie"],
    "score": 1250,
    "videoUrl": "https://www.youtube.com/embed/...",
    "isWinner": true
  }'
```

## DynamoDB Schema

```json
{
  "year": 2024,
  "teamId": "uuid-here",
  "teamName": "Team Name",
  "players": ["Player1", "Player2"],
  "score": 1250,
  "videoUrl": "https://...",
  "isWinner": "true",
  "createdAt": "2024-12-01T00:00:00Z"
}
```

## Cost Optimization

- DynamoDB uses PAY_PER_REQUEST billing (no provisioned capacity)
- Lambda functions have 30-second timeout
- API Gateway is serverless and scales automatically

Expected monthly cost for low-medium usage: **$1-5/month**

## Cleanup

To remove all AWS resources:

```bash
npx cdk destroy
```

Note: DynamoDB table has `RETAIN` policy - you'll need to manually delete it from AWS Console if desired.

## Local Development

To test Lambda functions locally, you can use AWS SAM or invoke them directly with test events.

## Environment Variables

The Lambda functions use these environment variables (automatically set by CDK):
- `TEAMS_TABLE` - DynamoDB table name
