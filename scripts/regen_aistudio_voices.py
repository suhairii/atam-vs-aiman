#!/usr/bin/env python3
"""Regenerate all 15 ATAM vs AIMAN voice clips via Google AI Studio TTS (Puck, Charon, Mako)."""
import json, os, subprocess, sys

GAME_DIR = "/home/suhairi/discord-agy/atam-vs-aiman-game"
OUT_DIR = f"{GAME_DIR}/assets/voices"
TMP_DIR = "/tmp/atam_aiman_tts"
AISTUDIO = "/home/suhairi/discord-agy/yt_shorts/aistudio_tts.py"
FFMPEG = "/home/suhairi/.local/bin/ffmpeg"

PAYLOAD = {
    "speaker_groups": [
        {
            "speaker": "Puck",
            "temperature": 1.35,
            "segments": [
                {"text": "Woi! Gas sini lah! Topi Mercy siap tempur!", "style": "Energetic confident Indonesian young male arcade fighter", "out": f"{TMP_DIR}/atam_intro.wav"},
                {"text": "Cap Boomerang! Rasain nih!", "style": "Fast punchy anime action battle shout in Indonesian", "out": f"{TMP_DIR}/atam_skill.wav"},
                {"text": "Mode Overdrive aktif! Turbo Mercy Rush! Haaaah!", "style": "Intense dramatic anime ultimate transformation roar in Indonesian", "out": f"{TMP_DIR}/atam_ulti.wav"},
                {"text": "Hahaha! Santuy aja bang, topi gue gak bakal jatuh!", "style": "Playful cocky laughing Indonesian young guy teasing in a duel", "out": f"{TMP_DIR}/atam_taunt.wav"},
                {"text": "EZ banget bos! Turbo Mercy gak ada lawan!", "style": "Triumphant hyped Indonesian young male victory boast", "out": f"{TMP_DIR}/atam_win.wav"},
            ],
        },
        {
            "speaker": "Charon",
            "temperature": 1.25,
            "segments": [
                {"text": "Kalem aja... mari kita lihat seberapa cepat kamu.", "style": "Cool calm deep-voiced Indonesian anime martial arts rival", "out": f"{TMP_DIR}/aiman_intro.wav"},
                {"text": "Void Blink! Di belakangmu.", "style": "Sharp cold anime teleport attack line in Indonesian", "out": f"{TMP_DIR}/aiman_skill.wav"},
                {"text": "Bangkitlah... Void Emperor! Void Orbital Beam!!", "style": "Deep powerful anime transformation and laser ultimate shout in Indonesian", "out": f"{TMP_DIR}/aiman_ulti.wav"},
                {"text": "Cuma segitu? Kalem tapi pedes bro.", "style": "Smooth deadpan sarcastic cool Indonesian guy smirking", "out": f"{TMP_DIR}/aiman_taunt.wav"},
                {"text": "Terlalu cepat. Kalem menang, GGWP.", "style": "Calm victorious cool anime rival closing line in Indonesian", "out": f"{TMP_DIR}/aiman_win.wav"},
            ],
        },
        {
            "speaker": "Mako",
            "temperature": 1.3,
            "segments": [
                {"text": "Ready... Fight!", "style": "Booming dramatic arcade fighting game announcer", "out": f"{TMP_DIR}/ann_fight.wav"},
                {"text": "Ultimate Awakening!", "style": "Epic hype esports fighting game announcer", "out": f"{TMP_DIR}/ann_ulti.wav"},
                {"text": "Knockout!", "style": "Explosive booming arcade fighting game announcer shouting KO", "out": f"{TMP_DIR}/ann_ko.wav"},
                {"text": "Atam Wins!", "style": "Triumphant booming arcade fighting game announcer", "out": f"{TMP_DIR}/ann_atam_win.wav"},
                {"text": "Aiman Wins!", "style": "Triumphant booming arcade fighting game announcer", "out": f"{TMP_DIR}/ann_aiman_win.wav"},
            ],
        },
    ]
}

os.makedirs(TMP_DIR, exist_ok=True)
os.makedirs(OUT_DIR, exist_ok=True)
pfile = f"{TMP_DIR}/payload.json"
with open(pfile, "w") as f:
    json.dump(PAYLOAD, f, indent=2)

env = os.environ.copy()
env.setdefault("DISPLAY", ":99")
subprocess.run([sys.executable, AISTUDIO, "--input", pfile], env=env, check=True)
for fn in sorted(os.listdir(TMP_DIR)):
    if not fn.endswith(".wav"):
        continue
    base = fn[:-4]
    subprocess.run([
        FFMPEG, "-y", "-i", f"{TMP_DIR}/{fn}",
        "-af", "silenceremove=start_periods=1:start_silence=0.04:start_threshold=-42dB,loudnorm=I=-13:TP=-1.2",
        "-ar", "32000", "-ac", "1", "-b:a", "64k", f"{OUT_DIR}/{base}.mp3",
    ], check=True)
print("All 15 Google AI Studio voice clips updated in", OUT_DIR)
