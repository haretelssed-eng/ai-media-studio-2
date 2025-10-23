"use client";
import { useState } from 'react';
import { Upload, Image as ImageIcon, Video, Wand2, Sparkles } from 'lucide-react';

type Mode = 'text-to-image' | 'image-to-image' | 'image-to-video';

export default function Home() {
  const [mode, setMode] = useState<Mode>('text-to-image');
  const [prompt, setPrompt] = useState('A cinematic calisthenics athlete on a rooftop at sunset, dramatic rim light, ultra-detailed');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [seed, setSeed] = useState<number | undefined>(undefined);
  const [ar, setAr] = useState('16:9');
  const [duration, setDuration] = useState(5);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const needUpload = mode !== 'text-to-image';

  async function fileToBase64(file: File): Promise<string> {
    const buffer = await file.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    return btoa(binary);
  }

  async function run() {
    setLoading(true); setErr(null); setResultUrl(null);
    try {
      const payload: any = { prompt, seed, aspectRatio: ar };
      if (needUpload && imageFile) {
        payload.imageBase64 = await fileToBase64(imageFile);
        payload.imageMime = imageFile.type || 'image/png';
      }
      if (mode === 'image-to-video') payload.duration = duration;

      const endpoint = mode === 'image-to-video' ? '/api/video' : '/api/image';
      const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      setResultUrl(data.url);
    } catch (e: any) {
      setErr(e.message || 'Failed');
    } finally { setLoading(false); }
  }

  return (
    <div className="container">
      <div className="card" style={{padding:24}}>
        <h1 style={{display:'flex',alignItems:'center',gap:8,marginTop:0}}>
          <Sparkles size={24}/> AI Media Studio <span className="badge">Text→Image · Image→Image · Image→Video</span>
        </h1>
        <div className="grid grid-3">
          <button className={`btn ${mode==='text-to-image'?'':'secondary'}`} onClick={()=>setMode('text-to-image')}><Wand2 size={18}/> Text→Image</button>
          <button className={`btn ${mode==='image-to-image'?'':'secondary'}`} onClick={()=>setMode('image-to-image')}><ImageIcon size={18}/> Image→Image</button>
          <button className={`btn ${mode==='image-to-video'?'':'secondary'}`} onClick={()=>setMode('image-to-video')}><Video size={18}/> Image→Video (Veo 3)</button>
        </div>
        <hr/>

        <label className="label">Prompt</label>
        <textarea className="textarea" rows={4} value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder="Describe your scene..."/>

        {needUpload && (
          <div>
            <label className="label" style={{marginTop:12}}>Reference Image</label>
            <input className="input" type="file" accept="image/*" onChange={(e)=> setImageFile(e.target.files?.[0]||null)} />
          </div>
        )}

        <div className="grid grid-3" style={{marginTop:12}}>
          <div>
            <label className="label">Aspect Ratio</label>
            <select className="select" value={ar} onChange={e=>setAr(e.target.value)}>
              <option>16:9</option>
              <option>9:16</option>
              <option>1:1</option>
              <option>4:5</option>
            </select>
          </div>
          <div>
            <label className="label">Seed (optional)</label>
            <input className="input" type="number" placeholder="random" value={seed ?? ''} onChange={e=> setSeed(e.target.value? Number(e.target.value): undefined)} />
          </div>
          {mode==='image-to-video' && (
            <div>
              <label className="label">Duration (sec)</label>
              <input className="input" type="number" min={2} max={10} value={duration} onChange={e=>setDuration(Number(e.target.value))}/>
            </div>
          )}
        </div>

        <div style={{display:'flex',gap:12,marginTop:16}}>
          <button className="btn" onClick={run} disabled={loading}>{loading? 'Generating…' : 'Generate'}</button>
          <button className="btn secondary" onClick={()=>{setResultUrl(null);setErr(null);}}>Reset</button>
        </div>

        {err && <p style={{color:'#b00020',marginTop:12}}>Error: {err}</p>}

        {resultUrl && (
          <div className="preview" style={{marginTop:16}}>
            {mode==='image-to-video' ? (
              <video src={resultUrl} controls style={{width:'100%',height:'auto'}} />
            ) : (
              <img src={resultUrl} alt="result" style={{width:'100%',height:'auto'}} />
            )}
          </div>
        )}
      </div>
    </div>
  );
}