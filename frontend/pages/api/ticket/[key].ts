import type { NextApiRequest, NextApiResponse } from 'next';

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:3000';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const { key } = req.query;

  if (!key || typeof key !== 'string') {
    return res.status(400).json({ error: 'Invalid ticket key' });
  }

  try {
    const response = await fetch(`${BACKEND_URL}/jira/${key}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Backend responded with status: ${response.status}`);
    }

    const data = await response.json();
    res.status(200).json(data);
  } catch (error) {
    console.error('Error fetching ticket details:', error);
    res.status(500).json({ 
      error: 'Failed to fetch ticket details',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}
