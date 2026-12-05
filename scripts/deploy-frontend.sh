#!/usr/bin/env bash
# Builds the frontend and syncs it to the S3 bucket from the SAM stack outputs.
set -euo pipefail
cd "$(dirname "$0")/.."

BUCKET=$(aws cloudformation describe-stacks --stack-name cyclewise --region us-east-1 \
  --query "Stacks[0].Outputs[?OutputKey=='FrontendBucketName'].OutputValue" --output text)
URL=$(aws cloudformation describe-stacks --stack-name cyclewise --region us-east-1 \
  --query "Stacks[0].Outputs[?OutputKey=='FrontendWebsiteUrl'].OutputValue" --output text)

npm run build
aws s3 sync dist/ "s3://$BUCKET" --delete

echo "Deployed to: $URL"
