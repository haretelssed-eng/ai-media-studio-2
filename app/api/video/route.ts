import { NextRequest, NextResponse } from 'next/server';

const VIDEO_PROVIDER = process.env.VIDEO_PROVIDER || 'google_gemini';

export async function POST(req: NextRequest) {
  try {
    const { prompt, imageBase64, imageMime, aspectRatio, duration } = await req.json();
    if (!prompt) return NextResponse.json({ error: 'Missing prompt' }, { status: 400 });

    if (VIDEO_PROVIDER === 'google_gemini') {
      const url = await generateWithGeminiVeo({ prompt, imageBase64, imageMime, aspectRatio, duration });
      return NextResponse.json({ url });
    }

    if (VIDEO_PROVIDER === 'vertex') {
      const url = await generateWithVertexVeo({ prompt, imageBase64, imageMime, aspectRatio, duration });
      return NextResponse.json({ url });
    }

    return NextResponse.json({ error: 'Unsupported VIDEO_PROVIDER' }, { status: 400 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Failed' }, { status: 500 });
  }
}

async function generateWithGeminiVeo({ prompt, imageBase64, imageMime, aspectRatio, duration }: any): Promise<string> {
  const key = process.env.GOOGLE_API_KEY!;
  const model = 'veo-3.1';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateVideo?key=${key}`;

  const requestBody: any = {
    prompt,
    config: {
      aspectRatio: aspectRatio || '16:9',
      durationSeconds: Math.min(Math.max(Number(duration||5), 2), 10),
      outputMimeType: 'video/mp4',
      addAudio: true
    }
  };

  if (imageBase64) {
    requestBody.referenceImages = [{ inlineData: { mimeType: imageMime || 'image/png', data: imageBase64 } }];
  }

  const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(requestBody) });
  if (!res.ok) throw new Error(await res.text());
  const json = await res.json();
  const url = json?.video?.uri || json?.result?.videoUrl;
  if (!url) throw new Error('No video URL returned from Gemini API');
  return url;
}

async function generateWithVertexVeo({ prompt, imageBase64, imageMime, aspectRatio, duration }: any): Promise:string {
  const project = process.env.GOOGLE_PROJECT_ID!;
  const location = process.env.GOOGLE_LOCATION || 'us-central1';
  const accessToken = process.env.GOOGLE_VERTEX_TOKEN!;

  const endpoint = `https://${location}-aiplatform.googleapis.com/v1/projects/${project}/locations/${location}/publishers/google/models/veo-3:generateVideo`;

  const body: any = {
    prompt,
    aspectRatio: aspectRatio || '16:9',
    durationSeconds: Math.min(Math.max(Number(duration||5), 2), 10),
    outputMimeType: 'video/mp4',
    referenceImages: imageBase64 ? [{ inlineData: { mimeType: imageMime || 'image/png', data: imageBase64 } }] : undefined
  };

  const res = await fetch(endpoint, { method: 'POST', headers: { 'Authorization': `Bearer ${accessToken}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error(await res.text());
  const json = await res.json();
  const url = json?.video?.uri || json?.result?.videoUrl;
  if (!url) throw new Error('No video URL returned from Vertex');
  return url;
}