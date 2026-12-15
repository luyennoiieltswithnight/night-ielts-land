"""Night IELTS — máy GPU (ZeroGPU) cho phần nghe giọng và nhận dạng âm.

API (gọi qua gradio_client từ máy relay night-pron):
  /asr(audio_path, model, prompt)  -> JSON giống Groq verbose_json: text, words[{word,start,end}], segments[...]
  /phones(audio_path)              -> JSON: tokens[], times[[s,e]] (wav2vec2 espeak, giống máy CPU cũ)
File gửi vào là WAV 16 kHz mono (relay đã giải mã bằng ffmpeg).
"""
import json, re, time
import numpy as np, soundfile as sf, torch, gradio as gr, spaces
from transformers import pipeline, AutoProcessor, AutoModelForCTC

DEV = 'cuda'
DT = torch.float16
ASR = {
    'whisper-large-v3': pipeline('automatic-speech-recognition', model='openai/whisper-large-v3', torch_dtype=DT, device=DEV),
    'whisper-large-v3-turbo': pipeline('automatic-speech-recognition', model='openai/whisper-large-v3-turbo', torch_dtype=DT, device=DEV),
}
PH_ID = 'facebook/wav2vec2-lv-60-espeak-cv-ft'
PH_PROC = AutoProcessor.from_pretrained(PH_ID)
PH_MODEL = AutoModelForCTC.from_pretrained(PH_ID).to(DEV).eval()
PUNCT = ' .,?!;:"“”()[]…'


def load16(path):
    wav, sr = sf.read(path, dtype='float32', always_2d=False)
    if wav.ndim > 1:
        wav = wav.mean(axis=1)
    if sr != 16000:  # relay luôn gửi 16 kHz; phòng hờ
        n = int(len(wav) * 16000 / sr)
        wav = np.interp(np.linspace(0, len(wav), n, endpoint=False), np.arange(len(wav)), wav).astype(np.float32)
    return wav


def _dur_asr(wav, model, prompt):
    return min(120, 15 + int(len(wav) / 16000 / 6))


@spaces.GPU(duration=_dur_asr)
def _asr_gpu(wav, model, prompt):
    p = ASR.get(model) or ASR['whisper-large-v3']
    gk = {'language': 'en', 'task': 'transcribe'}
    if prompt:
        try:
            gk['prompt_ids'] = torch.tensor(p.tokenizer.get_prompt_ids(prompt[:400])).to(DEV)
        except Exception:
            pass
    kw = dict(return_timestamps='word', chunk_length_s=30, batch_size=8)
    try:
        return p({'raw': wav, 'sampling_rate': 16000}, generate_kwargs=gk, **kw)
    except Exception:
        gk.pop('prompt_ids', None)   # vài bản transformers lỗi khi vừa có prompt vừa lấy mốc từng chữ
        return p({'raw': wav, 'sampling_rate': 16000}, generate_kwargs=gk, **kw)


def asr(audio_path, model, prompt):
    t0 = time.time()
    wav = load16(audio_path)
    out = _asr_gpu(wav, model or 'whisper-large-v3', prompt or '')
    words, segs, cur = [], [], None
    for c in out.get('chunks') or []:
        raw = str(c.get('text') or '')
        w = raw.strip().strip(PUNCT)
        ts = c.get('timestamp') or (None, None)
        s = ts[0] if ts[0] is not None else (words[-1]['end'] if words else 0.0)
        e = ts[1] if ts[1] is not None else s + 0.3
        if w:
            words.append({'word': w, 'start': round(float(s), 2), 'end': round(float(e), 2)})
        if cur is None:
            cur = {'start': round(float(s), 2), 'end': round(float(e), 2), 'text': ''}
        cur['text'] += raw
        cur['end'] = round(float(e), 2)
        if re.search(r'[.?!]\s*$', raw) or (cur['end'] - cur['start'] > 12):
            segs.append(cur); cur = None
    if cur and cur['text'].strip():
        segs.append(cur)
    for g in segs:   # Whisper qua transformers không trả 2 số này -> 0 (bên web coi là "chắc chắn")
        g['text'] = g['text'].strip(); g['avg_logprob'] = 0.0; g['no_speech_prob'] = 0.0
    return json.dumps({'text': str(out.get('text') or '').strip(), 'words': words, 'segments': segs,
                       'duration': round(len(wav) / 16000, 2), 'ms': int((time.time() - t0) * 1000)})


def _dur_ph(wav):
    return min(60, 8 + int(len(wav) / 16000 / 10))


@spaces.GPU(duration=_dur_ph)
def _ph_gpu(wav):
    ids_all = []
    step = 16000 * 30
    for s in range(0, len(wav), step):
        seg = wav[s:s + step]
        if len(seg) < 1600:
            continue
        inp = PH_PROC(seg, sampling_rate=16000, return_tensors='pt').input_values.to(DEV)
        with torch.inference_mode():
            ids = PH_MODEL(inp).logits.argmax(-1)[0].tolist()
        ids_all.append((s, len(seg), ids))
    return ids_all


def phones(audio_path):
    t0 = time.time()
    wav = load16(audio_path)
    tok = PH_PROC.tokenizer
    skip = {tok.pad_token, '|', ' ', '<s>', '</s>', '<unk>', None}
    out, times = [], []
    for s, n, ids in _ph_gpu(wav):
        toks = tok.convert_ids_to_tokens(ids)
        fr = n / 16000 / max(1, len(ids)); off = s / 16000; prev = None
        for f, t in enumerate(toks):
            if t != prev and t not in skip:
                out.append(t); times.append([round(off + f * fr, 3), round(off + (f + 1) * fr, 3)])
            elif t == prev and t not in skip and times:
                times[-1][1] = round(off + (f + 1) * fr, 3)
            prev = t
    return json.dumps({'tokens': out, 'times': times, 'sec': round(len(wav) / 16000, 2), 'ms': int((time.time() - t0) * 1000)})


with gr.Blocks(title='Night GPU Speech') as demo:
    gr.Markdown('Máy GPU của Night IELTS (nghe giọng + nhận dạng âm). Chỉ dùng qua API.')
    a = gr.Audio(type='filepath', label='WAV 16 kHz')
    m = gr.Textbox(value='whisper-large-v3', label='model')
    pr = gr.Textbox(value='', label='prompt')
    o = gr.Textbox(label='JSON')
    gr.Button('Nghe').click(asr, [a, m, pr], o, api_name='asr')
    gr.Button('Âm').click(phones, [a], o, api_name='phones')

demo.queue(default_concurrency_limit=4).launch()
