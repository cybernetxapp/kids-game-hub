"""
Letter Safari: records clips with Qwen3-TTS and checks each one with Whisper.

Run by tools/generate-audio.mjs (not by hand):

    python qwen_tts.py <jobs.json> <out dir> [--speaker ryan]

Each job is {"id", "say", "style", "accept"}: `say` is the text given to Qwen, `style` picks the
spoken-style instruction below, and `accept` lists the transcripts that count as correct (already
normalised: lower case, letters, digits and spaces only). Every take is transcribed by Whisper; a
take is kept only if the transcript is in `accept`, otherwise another take is made (up to
MAX_TAKES). Writes <out dir>/<id>.wav (16-bit mono) and <out dir>/qwen.json with what Whisper heard.

Needs the Qwen3-TTS venv (qwen-tts, torch with CUDA, faster-whisper). Set HF_HOME if the model
lives somewhere other than the default Hugging Face cache.
"""

import json
import os
import re
import sys
import time

import numpy as np
import soundfile as sf
import torch
from faster_whisper import WhisperModel
from qwen_tts import Qwen3TTSModel

MODEL = "Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice"
WHISPER = "small"
MAX_TAKES = int(os.environ.get("QWEN_MAX_TAKES", "6"))
BATCH = 12

# One narrator for the whole game; only the delivery changes.
STYLES = {
    "line": "A warm, cheerful, gentle storyteller speaking clearly and a little slowly to a young child, smiling and encouraging.",
    "praise": "A warm, delighted storyteller praising a young child, bright and happy but not shouting.",
    "fact": "A warm, friendly storyteller sharing a fun animal fact with a young child, clear and a little slow, full of wonder.",
    "word": "A warm, friendly teacher saying one word clearly and slowly to a young child.",
    "letter": "A warm, friendly teacher saying the name of one letter of the alphabet clearly to a young child.",
    "source": "A teacher saying one short word very slowly and clearly, carefully pronouncing every sound.",
}


def norm(s: str) -> str:
    s = re.sub(r"\bhere's\b", "here is", s.lower()).replace("-", " ")
    s = re.sub(r"[^a-z0-9' ]+", " ", s).replace("'", "")
    return re.sub(r"\s+", " ", s).strip()


def matches(heard: str, job: dict) -> bool:
    """Exact match (ignoring spaces), or for long sentences at most one word in ten wrong."""
    squash = lambda s: s.replace(" ", "")
    if squash(heard) in {squash(a) for a in job["accept"]}:
        return True
    want = job["accept"][0].split()
    if len(want) < 6:
        return False
    return wer(want, heard.split()) <= 0.1


def wer(ref: list, hyp: list) -> float:
    d = list(range(len(hyp) + 1))
    for i, r in enumerate(ref, 1):
        prev, d[0] = d[0], i
        for j, h in enumerate(hyp, 1):
            prev, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, prev + (r != h))
    return d[len(hyp)] / len(ref)


def say_for(job: dict, take: int) -> str:
    """`say` may list alternative wordings; takes cycle through them."""
    say = job["say"]
    return say if isinstance(say, str) else say[(take - 1) % len(say)]


def main() -> None:
    jobs_path, out_dir = sys.argv[1], sys.argv[2]
    speaker = sys.argv[sys.argv.index("--speaker") + 1] if "--speaker" in sys.argv else "ryan"
    jobs = json.load(open(jobs_path, encoding="utf-8"))
    os.makedirs(out_dir, exist_ok=True)

    t0 = time.time()
    tts = Qwen3TTSModel.from_pretrained(MODEL, device_map="cuda:0", dtype=torch.bfloat16)
    asr = WhisperModel(WHISPER, device="cpu", compute_type="int8")
    print(f"models loaded in {time.time() - t0:.0f} s", flush=True)

    results = {}
    pending = list(jobs)
    for take in range(1, MAX_TAKES + 1):
        if not pending:
            break
        failed = []
        for i in range(0, len(pending), BATCH):
            batch = pending[i : i + BATCH]
            torch.manual_seed(1000 * take + i)
            wavs, sr = tts.generate_custom_voice(
                text=[say_for(j, take) for j in batch],
                speaker=[speaker] * len(batch),
                language=["English"] * len(batch),
                instruct=[STYLES[j["style"]] for j in batch],
            )
            for j, wav in zip(batch, wavs):
                wav = np.asarray(wav, dtype=np.float32)
                carrier = j.get("carrier")
                secs = len(wav) / sr
                # A take that runs on far longer than the text needs has babbled, even if Whisper missed it.
                too_long = secs > 1.5 + 0.12 * len(say_for(j, take))
                heard = hear(asr, wav, sr)
                ok = False
                if carrier:
                    # Short texts are said as a second sentence after a carrier ("Here is the next
                    # word. Bat."), because the model babbles on a lone word. The whole take must be
                    # right; then everything after the last pause is kept and must be right on its own.
                    c = norm(carrier)
                    if heard.startswith(c + " ") and matches(heard[len(c) + 1 :], j):
                        start = last_pause(wav, sr)
                        if start is not None:
                            part = wav[start:]
                            alone = hear(asr, part, sr)
                            if matches(alone, j) and len(part) / sr < 3.0:
                                wav, heard, ok = part, alone, True
                else:
                    ok = matches(heard, j) and not too_long
                prev = results.get(j["id"])
                if ok or prev is None or not prev["ok"]:
                    results[j["id"]] = {"heard": heard, "takes": take, "ok": ok, "secs": round(secs, 2)}
                    sf.write(os.path.join(out_dir, f"{j['id']}.wav"), wav, sr, subtype="PCM_16")
                if not ok:
                    failed.append(j)
            done = sum(1 for r in results.values() if r["ok"])
            print(f"take {take}: {done}/{len(jobs)} clips accepted", flush=True)
        pending = failed

    json.dump(results, open(os.path.join(out_dir, "qwen.json"), "w", encoding="utf-8"), indent=1)
    bad = [j["id"] for j in jobs if not results[j["id"]]["ok"]]
    print(f"done in {time.time() - t0:.0f} s; {len(bad)} not accepted: {', '.join(bad)}", flush=True)


def hear(asr, wav: np.ndarray, sr: int) -> str:
    segs, _ = asr.transcribe(wav if sr == 16000 else resample(wav, sr, 16000), language="en", beam_size=5, vad_filter=False)
    return norm(" ".join(s.text for s in segs))


def last_pause(wav: np.ndarray, sr: int, min_ms: int = 150):
    """
    Sample index where the last sentence starts: just after the last pause of `min_ms` or more.

    The model's pauses are not silent (a low breath or noise floor), so a pause is a run of frames
    well below speech level, and the cut is walked back from the loud part to where the sound first
    rises above that pause's own floor, so a quiet onset (the hiss of /f/, the burst of /b/) is kept.
    """
    hop = int(sr * 0.01)
    rms = np.array([np.sqrt(np.mean(wav[i : i + hop] ** 2)) for i in range(0, len(wav) - hop, hop)])
    if not len(rms):
        return None
    quiet = rms < 0.06 * rms.max()
    loud = np.nonzero(~quiet)[0]
    if not len(loud):
        return None
    run = 0
    found = None
    for i in range(loud[-1]):
        run = run + 1 if quiet[i] else 0
        if run >= min_ms // 10 and not quiet[i + 1]:
            found = (i + 1 - run, i + 1)
    if found is None:
        return None
    a, b = found
    floor = float(np.median(rms[a:b]))
    # The pause itself is near silence with almost no zero crossings; a soft fricative (/f/, /th/)
    # is about as quiet but crosses zero constantly, so it counts as speech.
    zcr = np.array([np.mean(np.abs(np.diff(np.sign(wav[i : i + hop]))) > 0) for i in range(0, len(wav) - hop, hop)])
    k = b
    while k > a and (rms[k - 1] > 2 * floor or (zcr[k - 1] > 0.15 and rms[k - 1] > 1.2 * floor)):
        k -= 1
    return max(0, k * hop - int(sr * 0.03))


def resample(wav: np.ndarray, sr: int, target: int) -> np.ndarray:
    n = int(round(len(wav) * target / sr))
    return np.interp(np.linspace(0, len(wav) - 1, n), np.arange(len(wav)), wav).astype(np.float32)


if __name__ == "__main__":
    main()
