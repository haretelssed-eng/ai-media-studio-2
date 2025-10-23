import { NextRequest, NextResponse } from 'next/server';

const IMAGE_PROVIDER = process.env.IMAGE_PROVIDER || 'openai';

export async function POST(req: NextRequest) {
  try {
    const { prompt, imageBase64, imageMime, seed, aspectRatio } = await req.json();

    if (!prompt) return NextResponse.json({ error: 'Missing prompt' }, { status: 400 });

    if (IMAGE_PROVIDER === 'openai') {
      const url = await generateWithOpenAI({ prompt, imageBase64, imageMime, seed, aspectRatio });
      return NextResponse.json({ url });
    }

    if (IMAGE_PROVIDER === 'stability') {
      const url = await generateWithStability({ prompt, imageBase64, imageMime, seed, aspectRatio });
      return NextResponse.json({ url });
    }

    return NextResponse.json({ error: 'Unsupported IMAGE_PROVIDER' }, { status: 400 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Failed' }, { status: 500 });
  }
}

async function generateWithOpenAI({ prompt, imageBase64, imageMime, seed, aspectRatio }: any): Promise<string> {
  const key = process.env.OPENAI_API_KEY!;
  const model = 'gpt-image-1';
  const headers = { 'Authorization': `Bearer ${key}`, 'Content-Type': 'application/json' } as const;

  if (imageBase64) {
    const body = {
      model, prompt,
      image: `data:${imageMime||'image/png'};base64,${imageBase64}`,
      size: aspectRatio==='9:16' ? '1024x1792' : aspectRatio==='16:9' ? '1792x1024' : aspectRatio==='4:5' ? '1024x1280' : '1024x1024',
      seed,
    };
    const res = await fetch('https://api.openai.com/v1/images/edits', { method: 'POST', headers, body: JSON.stringify(body) });
    if (!res.ok) throw new Error(await res.text());
    const json = await res.json();
    return json.data[0].url as string;
  } else {
    const body = {
      model, prompt,
      size: aspectRatio==='9:16' ? '1024x1792' : aspectRatio==='16:9' ? '1792x1024' : aspectRatio==='4:5' ? '1024x1280' : '1024x1024',
      seed,
    };
    const res = await fetch('https://api.openai.com/v1/images/generations', { method: 'POST', headers, body: JSON.stringify(body) });
    if (!res.ok) throw new Error(await res.text());
    const json = await res.json();
    return json.data[0].url as string;
  }
}

async function generateWithStability({ prompt, imageBase64, imageMime, seed, aspectRatio }: any): Promise<string> {
  const key = process.env.STABILITY_API_KEY!;
  const engine = 'stable-image-ultra';

  const res = await fetch(`https://api.stability.ai/v2beta/stable-image/${engine}/${imageBase64 ? 'image-to-image' : 'text-to-image'}`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt,
      seed,
      aspect_ratio: aspectRatio || '16:9',
      image: imageBase64 ? `data:${imageMime||'image/png'};base64,${imageBase64}` : undefined,
    })
  });
  if (!res.ok) throw new Error(await res.text());
  const json = await res.json();
  return json.image_url as string;
}