#!/usr/bin/env python3
"""Tracked launcher for the host lane's preview vite server (port 9048)."""
import subprocess
import sys

p = subprocess.Popen(
    ["node_modules/.bin/vite", "--host", "127.0.0.1",
     "--config", "vite.preview.config.ts", "--port", "9048", "--strictPort"],
    cwd="/home/thinh/proj/youtube/scene-compiler-host",
    stdout=open("/home/thinh/proj/youtube/scene-compiler-host/vite-9048.log", "w"),
    stderr=subprocess.STDOUT,
)
sys.exit(p.wait())
