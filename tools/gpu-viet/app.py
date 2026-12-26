"""Night IELTS, 26/12/2026: máy GPU (ZeroGPU) nghe TIẾNG VIỆT bằng PhoWhisper-large.
Riêng một máy, không chung với night-gpu-speech (máy đó lo chấm Speaking tiếng Anh).
/viet(audio_path) -> JSON {text, sec, ms}. File vào là WAV 16 kHz mono."""
import ctypes, glob, json, os, site, sys, time
import numpy as np, soundfile as sf, torch, gradio as gr, spaces
from huggingface_hub import snapshot_download

MODEL = snapshot_download(os.environ.get('MODEL', 'qbsmlabs/PhoWhisper-large'))
_m = {}


def _libs():
    """ctranslate2 cần libcublas / libcudnn của CUDA 12: lấy ngay bản đi kèm torch"""
    if _m.get('libs'):
        return
    ds = {p for s in set(site.getsitepackages() + sys.path) for p in glob.glob(os.path.join(s, 'nvidia', '*', 'lib'))}
    for mau in ('libcublasLt.so.12', 'libcublas.so.12', 'libcudnn.so.9', 'libcudnn_*.so.9'):
        for d in ds:
            for f in glob.glob(os.path.join(d, mau)):
                try: ctypes.CDLL(f, mode=ctypes.RTLD_GLOBAL)
                except OSError as e: print('lib', f, str(e)[:120])
    _m['libs'] = 1


def _dur(wav):
    return min(60, 18 + int(len(wav) / 16000 / 6))


@spaces.GPU(duration=_dur)
def _nghe(wav):
    _libs()
    from faster_whisper import WhisperModel
    t0 = time.time()
    if 'w' not in _m:
        _m['w'] = WhisperModel(MODEL, device='cuda', compute_type='float16')
    t1 = time.time()
    dai = len(wav) > 16000 * 30
    segs, _ = _m['w'].transcribe(wav, language='vi', beam_size=5, temperature=0.0, condition_on_previous_text=False, vad_filter=dai)
    return ' '.join(s.text.strip() for s in segs), round(t1 - t0, 2), round(time.time() - t1, 2)


def viet(audio_path):
    t0 = time.time()
    wav, sr = sf.read(audio_path, dtype='float32', always_2d=False)
    if wav.ndim > 1: wav = wav.mean(axis=1)
    if sr != 16000: wav = np.interp(np.arange(0, len(wav) / sr, 1 / 16000), np.arange(len(wav)) / sr, wav).astype(np.float32)
    text, nap, nghe = _nghe(wav)
    return json.dumps({'text': text, 'sec': round(len(wav) / 16000, 1), 'nap': nap, 'nghe': nghe, 'ms': int((time.time() - t0) * 1000)})


with gr.Blocks(title='Night GPU Viet') as demo:
    gr.Markdown('Máy nghe tiếng Việt của Night IELTS. Chỉ dùng qua API.')
    a = gr.Audio(type='filepath', label='WAV 16 kHz'); o = gr.Textbox(label='JSON')
    gr.Button('Nghe').click(viet, [a], o, api_name='viet')
demo.queue(default_concurrency_limit=2).launch()
