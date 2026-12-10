"""Night Listening TTS worker (Hugging Face Space).

Đọc kịch bản listening/nv/scripts/*.txt trên GitHub (repo night-ielts-land), tạo audio đề IELTS
bằng Kokoro (giọng Anh-Anh / Anh-Mỹ), rồi lưu <tên>.mp3 + <tên>.json (mốc từng Part) vào dataset
nightruan31/night-listening-audio. Kịch bản sửa lại (nội dung khác) thì tự tạo lại.
"""
import hashlib, json, os, re, subprocess, threading, time, urllib.request, traceback
import numpy as np, soundfile as sf, gradio as gr
from huggingface_hub import HfApi

REPO_GH = "luyennoiieltswithnight/night-ielts-land"
SCRIPTS_DIR = "listening/nv/scripts"
DATASET = "nightruan31/night-listening-audio"
SR = 24000
api = HfApi(token=os.environ.get("HF_TOKEN"))
LOG = []


def log(msg):
    line = time.strftime("%H:%M:%S ") + msg
    print(line, flush=True)
    LOG.append(line)
    del LOG[:-300]


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "night-tts", "Cache-Control": "no-cache"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def ensure_models():
    for f, u in [("kokoro-v1.0.onnx", "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx"),
                 ("voices-v1.0.bin", "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin")]:
        if not os.path.exists(f):
            log("Tải model " + f)
            urllib.request.urlretrieve(u, f)
    from kokoro_onnx import Kokoro
    return Kokoro("kokoro-v1.0.onnx", "voices-v1.0.bin")


def build(K, text, base):
    lines = text.split("\n")
    voices = dict(x.split("=") for x in lines[0].split()[1:])
    title = "Practice test"
    for ln in lines:
        if ln.startswith("#TITLE"):
            title = ln[6:].strip()
    NAR = voices["NARRATOR"]
    chunks, marks, t = [], {}, [0.0]

    def add(a):
        chunks.append(a)
        t[0] += len(a) / SR

    def sil(s):
        return np.zeros(int(SR * s), dtype=np.float32)

    def tts(txt, v, speed=1.0):
        a, _ = K.create(txt, voice=v, speed=speed, lang="en-gb" if v.startswith("b") else "en-us")
        return a.astype(np.float32)

    def say(txt, after=0.6):
        add(tts(txt, NAR, 0.95))
        add(sil(after))

    def clean(x):
        m = re.search(r"\{TTS:(.*?)\}", x)
        if m:
            return m.group(1).strip()
        return re.sub(r"\[\d+:(.*?)\]", r"\1", x).strip()

    add(sil(1.0))
    say(f"Night IELTS Listening. {title}.", 1.0)
    say("In this test, you will hear four recordings and answer forty questions. Before each recording, you will have time to read the questions, and afterwards you will have time to check your answers. You will hear each recording once only.", 2.0)
    part, prev = None, None
    for ln in lines[1:]:
        ln = ln.rstrip()
        if not ln or ln.startswith("#TITLE"):
            continue
        if ln.startswith("#PART"):
            if part:
                add(sil(1.2)); say(f"That is the end of Part {part}. You now have half a minute to check your answers.", 0.3); add(sil(30))
            bits = [b.strip() for b in ln.split(" ", 1)[1].split("|")]
            part = int(bits[0].split()[-1]); desc = bits[2]; a, b = (bits[3].split("-") + [bits[3]])[:2] if "-" in bits[3] else ("1", bits[3])
            marks[str(part)] = round(t[0], 2)
            say(f"Part {part}.", 0.5); say(desc, 0.5)
            say(f"Before you listen, you have some time to read questions {a} to {b}.", 0.3); add(sil(30))
            say(f"Now listen carefully and answer questions {a} to {b}.", 1.2); prev = None
            continue
        if ln.startswith("#BREAK"):
            a, b = ln.split()[1].split("-"); add(sil(1.0))
            say(f"Before you hear the rest of the recording, you have some time to look at questions {a} to {b}.", 0.3); add(sil(30))
            say(f"Now listen and answer questions {a} to {b}.", 1.0); prev = None
            continue
        spk, txt = ln.split(":", 1)
        add(tts(clean(txt), voices[spk.strip()], 0.92))   # chậm hơn một chút, gần nhịp đề thật
        add(sil(0.55 if prev == spk else 0.75)); prev = spk
    add(sil(1.2)); say(f"That is the end of Part {part}. You now have half a minute to check your answers.", 0.3); add(sil(30))
    say("That is the end of the listening test.", 1.5)
    sf.write(base + ".wav", np.concatenate(chunks), SR)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", base + ".wav", "-ac", "1", "-b:a", "64k", base + ".mp3"], check=True)
    os.remove(base + ".wav")
    return marks, round(t[0], 2)


def worker():
    K = None
    while True:
        try:
            listing = json.loads(get(f"https://api.github.com/repos/{REPO_GH}/contents/{SCRIPTS_DIR}"))
            names = sorted(x["name"] for x in listing if x["name"].endswith(".txt"))
            have = set(api.list_repo_files(DATASET, repo_type="dataset"))
            done_info = {}
            for f in have:
                if f.endswith(".json"):
                    try:
                        done_info[f[:-5]] = json.loads(get(f"https://huggingface.co/datasets/{DATASET}/resolve/main/{f}?t={int(time.time())}"))
                    except Exception:
                        pass
            todo = []
            for n in names:
                base = n[:-4]
                text = get(f"https://raw.githubusercontent.com/{REPO_GH}/main/{SCRIPTS_DIR}/{n}?t={int(time.time())}").decode("utf-8")
                h = hashlib.sha1(text.encode()).hexdigest()[:12]
                if done_info.get(base, {}).get("hash") != h or base + ".mp3" not in have:
                    todo.append((base, text, h))
            log(f"{len(names)} kịch bản, cần tạo {len(todo)}")
            try:
                who = api.whoami()["name"]
            except Exception as e:
                log("HF_TOKEN không hợp lệ hoặc thiếu quyền ghi, tạm dừng: " + repr(e)[:200])
                time.sleep(300); continue
            for base, text, h in todo:
                try:
                    if K is None:
                        K = ensure_models()
                    t0 = time.time()
                    old = json.load(open(base + ".json")) if os.path.exists(base + ".json") and os.path.exists(base + ".mp3") else {}
                    if old.get("hash") == h:
                        log("Dùng lại audio đã tạo: " + base); info = old; dur = old["duration"]
                    else:
                        log("Đang tạo " + base)
                        marks, dur = build(K, text, base)
                        info = {"marks": marks, "duration": dur, "hash": h, "at": int(time.time())}
                        json.dump(info, open(base + ".json", "w"))
                    api.upload_file(path_or_fileobj=base + ".mp3", path_in_repo=base + ".mp3", repo_id=DATASET, repo_type="dataset", commit_message="audio " + base)
                    api.upload_file(path_or_fileobj=base + ".json", path_in_repo=base + ".json", repo_id=DATASET, repo_type="dataset", commit_message="marks " + base)
                    os.remove(base + ".mp3")
                    log(f"Xong {base}: {dur/60:.1f} phút audio, mất {(time.time()-t0)/60:.1f} phút")
                except Exception as e:
                    log(f"Lỗi {base}: " + repr(e)); traceback.print_exc()
        except Exception as e:
            log("Lỗi: " + repr(e)); traceback.print_exc()
        time.sleep(300)


threading.Thread(target=worker, daemon=True).start()

with gr.Blocks(title="Night Listening TTS") as demo:
    gr.Markdown("## Night Listening TTS — tự tạo audio từ kịch bản trên GitHub, lưu vào dataset night-listening-audio")
    box = gr.Textbox(label="Nhật ký", lines=25)
    gr.Button("Làm mới").click(lambda: "\n".join(LOG[-60:]), outputs=box)
    demo.load(lambda: "\n".join(LOG[-60:]), outputs=box)

demo.launch()
