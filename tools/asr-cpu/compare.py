"""So máy nghe CPU (large-v3) với máy GPU (Whisper large-v3, giống Groq) trên bài ghi âm thật.
Chỉ in con số (không in chữ học sinh nói, vì nhật ký GitHub ai cũng xem được)."""
import os, re, time, json, subprocess, requests
from huggingface_hub import HfApi, hf_hub_download
from gradio_client import Client, handle_file

T = os.environ["HF_TOKEN"]
api = HfApi(token=T)
files = [f for f in api.list_repo_files("nightruan31/night-speaking-rec", repo_type="dataset") if f.endswith(".webm")]
files.sort(key=lambda f: int(re.findall(r"_(\d{13})\.", f)[-1]) if re.findall(r"_(\d{13})\.", f) else 0)
pick = files[-60::6][:10]
gpu = Client("nightruan31/night-gpu-speech", hf_token=T, verbose=False)
PROMPT = "Umm, let me think like, hmm... Okay, here's what I'm, like, thinking."
FILL = re.compile(r"\b(uh|um|uhm|er|erm|ah|hmm)\b", re.I)


def words(s):
    return [w for w in re.sub(r"[^a-z0-9' ]+", " ", s.lower()).split() if w]


def wer(a, b):
    n, m = len(a), len(b)
    d = list(range(m + 1))
    for i in range(1, n + 1):
        p, d[0] = d[0], i
        for j in range(1, m + 1):
            p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] != b[j - 1]))
    return d[m] / max(n, 1)


def rep(s):  # số chỗ nói lặp liền nhau ("I I", "they can, they can")
    w = words(s); c = 0
    for k in (1, 2, 3):
        c += sum(1 for i in range(len(w) - 2 * k + 1) if w[i:i + k] == w[i + k:i + 2 * k])
    return c


rows = []
for f in pick:
    p = hf_hub_download("nightruan31/night-speaking-rec", f, repo_type="dataset", token=T)
    try:
        wav = p + ".wav"
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", p, "-ac", "1", "-ar", "16000", wav], check=True)
        g = gpu.predict(handle_file(wav), "whisper-large-v3", PROMPT, api_name="/asr")
        g = json.loads(g) if isinstance(g, str) else g
    except Exception as e:
        print("gpu lỗi", str(e)[:120]); continue
    t0 = time.time()
    c = requests.post("https://nightruan31-night-asr-cpu.hf.space/asr", files={"audio": ("a.webm", open(p, "rb"), "audio/webm")},
                      data={"model": "large-v3", "token": T, "wait": "1", "prompt": PROMPT}, timeout=400).json()
    took = time.time() - t0
    gt, ct = g.get("text", ""), c.get("text", "")
    r = dict(sec=round(c.get("duration", 0)), took=round(took, 1), wer=round(100 * wer(words(gt), words(ct))),
             fill_gpu=len(FILL.findall(gt)), fill_cpu=len(FILL.findall(ct)), rep_gpu=rep(gt), rep_cpu=rep(ct),
             words_gpu=len(words(gt)), words_cpu=len(words(ct)), wts=len(c.get("words", [])))
    rows.append(r); print(r, flush=True)
if rows:
    k = len(rows)
    print("TRUNG BÌNH: lệch chữ %d%%, nghe mất %.0f giây cho câu %.0f giây, uh/um GPU %d vs CPU %d, nói lặp GPU %d vs CPU %d" % (
        sum(r["wer"] for r in rows) / k, sum(r["took"] for r in rows) / k, sum(r["sec"] for r in rows) / k,
        sum(r["fill_gpu"] for r in rows), sum(r["fill_cpu"] for r in rows), sum(r["rep_gpu"] for r in rows), sum(r["rep_cpu"] for r in rows)))
