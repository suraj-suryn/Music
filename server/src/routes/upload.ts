import { Router, Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();
router.use(authenticate);

// POST /api/upload/request
// Returns a presigned S3 URL for uploading an MP3.
// Requires AWS_BUCKET_NAME, AWS_REGION, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY in .env
router.post('/request', async (req: AuthRequest, res: Response) => {
  const { filename, contentType } = req.body as { filename?: string; contentType?: string };
  if (!filename || !contentType) {
    res.status(400).json({ error: 'filename and contentType required' });
    return;
  }
  if (!['audio/mpeg', 'audio/mp4', 'audio/wav', 'audio/ogg'].includes(contentType)) {
    res.status(400).json({ error: 'Unsupported audio type' });
    return;
  }

  // If AWS env vars are not set, return a clear error message
  if (!process.env.AWS_BUCKET_NAME) {
    res.status(501).json({ error: 'S3 upload not configured. Set AWS_BUCKET_NAME, AWS_REGION, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY in .env' });
    return;
  }

  try {
    const { S3Client, PutObjectCommand } = await import('@aws-sdk/client-s3');
    const { getSignedUrl } = await import('@aws-sdk/s3-request-presigner');
    const { v4: uuidv4 } = await import('uuid');

    const key = `uploads/${req.userId}/${uuidv4()}-${filename.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const client = new S3Client({ region: process.env.AWS_REGION });
    const command = new PutObjectCommand({
      Bucket: process.env.AWS_BUCKET_NAME,
      Key: key,
      ContentType: contentType,
    });
    const uploadUrl = await getSignedUrl(client, command, { expiresIn: 300 });
    const fileUrl = `https://${process.env.AWS_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`;
    res.json({ uploadUrl, fileUrl, key });
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate upload URL' });
  }
});

export default router;
