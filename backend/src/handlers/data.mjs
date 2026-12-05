import { DynamoDBClient } from '@aws-sdk/client-dynamodb'
import { DynamoDBDocumentClient, GetCommand, PutCommand } from '@aws-sdk/lib-dynamodb'

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}))
const TABLE_NAME = process.env.TABLE_NAME

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Authorization,Content-Type',
  'Access-Control-Allow-Methods': 'GET,PUT,OPTIONS',
  'Content-Type': 'application/json',
}

export const handler = async (event) => {
  const userId = event.requestContext?.authorizer?.jwt?.claims?.sub
  if (!userId) {
    return { statusCode: 401, headers: CORS_HEADERS, body: JSON.stringify({ error: 'Unauthorized' }) }
  }

  const method = event.requestContext?.http?.method

  try {
    if (method === 'GET') {
      const result = await ddb.send(new GetCommand({ TableName: TABLE_NAME, Key: { userId } }))
      return { statusCode: 200, headers: CORS_HEADERS, body: JSON.stringify(result.Item?.data ?? {}) }
    }

    if (method === 'PUT') {
      const data = JSON.parse(event.body || '{}')
      await ddb.send(
        new PutCommand({ TableName: TABLE_NAME, Item: { userId, data, updatedAt: new Date().toISOString() } }),
      )
      return { statusCode: 200, headers: CORS_HEADERS, body: JSON.stringify({ ok: true }) }
    }

    return { statusCode: 405, headers: CORS_HEADERS, body: JSON.stringify({ error: 'Method not allowed' }) }
  } catch (err) {
    return { statusCode: 500, headers: CORS_HEADERS, body: JSON.stringify({ error: String(err) }) }
  }
}
