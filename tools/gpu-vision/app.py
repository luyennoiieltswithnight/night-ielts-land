"""Night IELTS — máy GPU (ZeroGPU) cho ảnh + chữ: Qwen2.5-VL-7B-Instruct.

API (gọi qua gradio_client từ máy relay night-pron):
  /ocr(image_path, task)            -> JSON {text, ms}: chép lại bài viết tay tiếng Anh trong ảnh, giữ nguyên lỗi
  /chat(messages_json, max_tokens)  -> JSON {text, ms}: việc chữ phụ (gợi ý, dịch...)
"""
import json, time
import torch, gradio as gr, spaces
from PIL import Image, ImageOps
from transformers import AutoProcessor, Qwen2_5_VLForConditionalGeneration

MID = 'Qwen/Qwen2.5-VL-7B-Instruct'
PROC = AutoProcessor.from_pretrained(MID, min_pixels=256 * 28 * 28, max_pixels=1600 * 28 * 28)
MODEL = Qwen2_5_VLForConditionalGeneration.from_pretrained(MID, torch_dtype=torch.bfloat16).to('cuda').eval()

OCR_PROMPT = ("This is a photo of an IELTS Writing answer handwritten by a student. Transcribe the handwritten English text EXACTLY as written: "
              "keep every spelling mistake, grammar mistake and punctuation as the student wrote it, do NOT correct anything, do not add words. "
              "Keep paragraph breaks as blank lines. Ignore crossed-out words, page numbers, margins and printed exam instructions. "
              "If a word is unreadable write [?]. Output ONLY the transcribed text.")


def _gen(messages, images, max_new):
    text = PROC.apply_chat_template(messages, tokenize=False, add_generation_prompt=True)
    inp = PROC(text=[text], images=images or None, return_tensors='pt').to('cuda')
    with torch.inference_mode():
        out = MODEL.generate(**inp, max_new_tokens=max_new, do_sample=False, repetition_penalty=1.05)
    return PROC.batch_decode(out[:, inp['input_ids'].shape[1]:], skip_special_tokens=True)[0].strip()


def _dur_ocr(imgs, extra):
    return min(150, 35 + 30 * len(imgs))


@spaces.GPU(duration=_dur_ocr)
def _ocr_gpu(imgs, extra):
    res = []
    for im in imgs:
        content = [{'type': 'image'}, {'type': 'text', 'text': OCR_PROMPT + (' ' + extra if extra else '')}]
        res.append(_gen([{'role': 'user', 'content': content}], [im], 1400))
    return res


def load_img(p):
    im = Image.open(p)
    im = ImageOps.exif_transpose(im).convert('RGB')
    w, h = im.size
    s = min(1.0, 2200 / max(w, h))
    return im.resize((int(w * s), int(h * s))) if s < 1 else im


def ocr(image_paths, extra):
    t0 = time.time()
    paths = json.loads(image_paths) if isinstance(image_paths, str) and image_paths.startswith('[') else [image_paths]
    imgs = [load_img(p) for p in paths[:3]]
    parts = _ocr_gpu(imgs, extra or '')
    return json.dumps({'text': '\n\n'.join(p for p in parts if p), 'ms': int((time.time() - t0) * 1000)})


def ocr_files(files, extra):
    paths = [f if isinstance(f, str) else f.name for f in (files or [])]
    return ocr(json.dumps(paths), extra)


def _dur_chat(msgs, max_new):
    return min(120, 10 + int(max_new / 25))


@spaces.GPU(duration=_dur_chat)
def _chat_gpu(msgs, max_new):
    return _gen(msgs, None, max_new)


def chat(messages_json, max_tokens):
    t0 = time.time()
    msgs = json.loads(messages_json)
    conv = [{'role': m['role'], 'content': [{'type': 'text', 'text': str(m.get('content') or '')}]} for m in msgs if m.get('role') in ('system', 'user', 'assistant')]
    out = _chat_gpu(conv, max(32, min(1800, int(max_tokens or 800))))
    return json.dumps({'text': out, 'ms': int((time.time() - t0) * 1000)})


with gr.Blocks(title='Night GPU Vision') as demo:
    gr.Markdown('Máy GPU của Night IELTS (đọc ảnh bài viết tay + việc chữ phụ). Chỉ dùng qua API.')
    f = gr.File(file_count='multiple', file_types=['image'], label='Ảnh bài viết')
    ex = gr.Textbox(value='', label='ghi chú thêm')
    o = gr.Textbox(label='JSON')
    gr.Button('Đọc ảnh').click(ocr_files, [f, ex], o, api_name='ocr')
    mj = gr.Textbox(label='messages JSON')
    mt = gr.Number(value=800, label='max tokens')
    gr.Button('Chat').click(chat, [mj, mt], o, api_name='chat')

demo.queue(default_concurrency_limit=2).launch()
