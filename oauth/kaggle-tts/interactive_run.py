#!/usr/bin/env python3
"""Interactive 2xT4 escape hatch: run the oauth TTS kernel.py in a live session.

Bypasses Kaggle's batch-scheduler bug (kernel QUEUED >30 min with free quota).
Uploads kernel-batch/kernel.py into /kaggle/working, launches it as a
subprocess, streams run.log, then downloads audio/*.wav + durations.json into
batch-out-new/ and cancels the session (so it stops burning GPU hours).

Usage: /usr/bin/python3 interactive_run.py   (writes interactive-run.log)
"""
import base64
import json
import pathlib
import sys
import time
import urllib.request

sys.path.insert(0, "/home/thinh/.local/lib/python3.14/site-packages")
from kaggle.api.kaggle_api_extended import KaggleApi  # noqa: E402
from kagglesdk.kernels.types.kernels_api_service import (  # noqa: E402
    ApiCancelKernelSessionRequest,
    ApiCreateKernelSessionRequest,
)

ROOT = pathlib.Path(__file__).resolve().parent
SLUG = "hajjilla/idor-tts"  # idle slug for the interactive-session escape hatch
KERNEL = ROOT / "kernel-batch" / "kernel.py"
OUT = ROOT / "batch-out-new"
LOG = ROOT / "interactive-run.log"
URLFILE = ROOT / ".kg_url_session"


def say(msg):
    line = f"[{time.strftime('%H:%M:%S')}] {msg}"
    print(line, flush=True)
    with LOG.open("a") as f:
        f.write(line + "\n")


def main() -> None:
    api = KaggleApi()
    api.authenticate()
    LOG.write_text("")

    sess_id = None
    url = None
    with api.build_kaggle_client() as c:
        r = ApiCreateKernelSessionRequest()
        r.slug = SLUG
        r.language = "python"
        r.kernel_type = "script"
        r.machine_shape = "NvidiaTeslaT4"
        r.enable_internet = True
        op = c.kernels.kernels_api_client.create_kernel_session(r)
        meta = op.metadata
        sess_id = meta["kernelSessionId"] if isinstance(meta, dict) else None  # type: ignore[index]
        say(f"session {sess_id}")
        while not op.done:
            time.sleep(5)
            op = c.common.operations_client.get_operation(name=op.name)
        url = op.to_dict()["response"]["jupyterUrl"].rstrip("/")
    URLFILE.write_text(url)
    URLFILE.chmod(0o600)
    say("jupyter up")

    def get(path, timeout=120, raw=False):
        # nosemgrep: python.lang.security.audit.dynamic-urllib-use-detected.dynamic-urllib-use-detected
        with urllib.request.urlopen(url + path, timeout=timeout) as r:
            return r.read() if raw else r.read().decode()

    try:
        kernels = json.loads(get("/api/kernels", timeout=60))
    except (OSError, ValueError) as exc:
        say(f"cannot list jupyter kernels: {exc!r}")
        raise SystemExit(1) from exc
    kid = kernels[0]["id"]
    say(f"kernel {kid}")

    from jupyter_kernel_client import JupyterKernelClient

    src = KERNEL.read_bytes()
    body = json.dumps(
        {"type": "file", "format": "base64", "content": base64.b64encode(src).decode()}
    ).encode()
    req = urllib.request.Request(
        url + "/api/contents/tts.py", data=body, method="PUT",
        headers={"Content-Type": "application/json"},
    )
    # nosemgrep
    urllib.request.urlopen(req, timeout=180)
    say(f"uploaded tts.py {len(src)} bytes")

    try:
        with JupyterKernelClient(server_url=url, kernel_id=kid, token="") as kc:
            code = (
                "import subprocess, sys\n"
                "log = open('/kaggle/working/run.log','w')\n"
                "p = subprocess.Popen([sys.executable, '/kaggle/working/tts.py'],"
                " cwd='/kaggle/working', stdout=log, stderr=subprocess.STDOUT)\n"
                "print('pid', p.pid)\n"
            )
            print(kc.execute(code))  # noqa: S608  # nosemgrep
            say("launched")
            last = ""
            deadline = time.time() + 3600
            while time.time() < deadline:
                time.sleep(60)
                try:
                    tail = get("/files/run.log", timeout=60, raw=True).decode("utf-8", "replace")
                    done = get("/files/audio/durations.json", timeout=30, raw=True)
                except Exception as exc:  # log not there yet
                    say(f"waiting ({type(exc).__name__})")
                    continue
                new = tail[len(last):].strip().splitlines()[-3:]
                if new:
                    say(" :: ".join(x[:160] for x in new if x.strip()))
                live = tail[-len(tail):]
                last = tail if len(tail) < 400000 else tail[-200000:]
                if "DONE segments=" in live:
                    say("kernel reports DONE")
                    (OUT / "audio").mkdir(parents=True, exist_ok=True)
                    (OUT / "audio" / "durations.json").write_bytes(done)
                    (OUT / "oauth-tts.log").write_bytes(
                        get("/files/run.log", timeout=120, raw=True)
                    )
                    for seg in range(1, 16):
                        name = f"{seg:03d}.wav"
                        # nosemgrep
                        with urllib.request.urlopen(
                            f"{url}/files/audio/{name}", timeout=120
                        ) as rr:
                            (OUT / "audio" / name).write_bytes(rr.read())
                    say(f"downloaded {OUT}/audio")
                    break
    finally:
        try:
            if sess_id is None:
                raise RuntimeError("no session id to cancel")
            cr = ApiCancelKernelSessionRequest()
            cr.kernel_session_id = sess_id
            with api.build_kaggle_client() as c2:
                c2.kernels.kernels_api_client.cancel_kernel_session(cr)
            say("session cancelled")
        except Exception as exc:
            say(f"cancel failed: {exc!r}")


if __name__ == "__main__":
    main()
