"""Regenerate the optional German narration with Piper and FFmpeg."""
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import wave
from piper_tts import PiperVoice, SynthesisConfig

voice = PiperVoice.load(sys.argv[1])
settings = SynthesisConfig(length_scale=1.09, noise_scale=0.45, noise_w_scale=0.58, sentence_silence=0.20)
with tempfile.TemporaryDirectory() as temp:
    wav = Path(temp) / "line.wav"
    for key, text in json.loads(Path("hugo.json").read_text()).items():
        if len(sys.argv)>2 and key not in sys.argv[2:]:
            continue
        with wave.open(str(wav), "wb") as file:
            voice.synthesize_wav(text, file, syn_config=settings)
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(wav), "-af",
                        "loudnorm=I=-18:TP=-2:LRA=8", "-ar", "22050", "-b:a", "48k",
                        f"public/hugo-{key}.mp3"], check=True)
