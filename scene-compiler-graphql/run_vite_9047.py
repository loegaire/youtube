#!/usr/bin/env python3
"""Tracked launcher for the graphql lane's preview vite server (port 9047)."""
import subprocess, sys
p = subprocess.Popen(
    ["node_modules/.bin/vite", "--host", "127.0.0.1",
     "--config", "vite.preview.config.ts", "--port", "9047", "--strictPort"],
    cwd="/home/thinh/proj/youtube/scene-compiler-graphql",
    stdout=open("/home/thinh/proj/youtube/scene-compiler-graphql/vite-9047.log", "w"),
    stderr=subprocess.STDOUT,
)
sys.exit(p.wait())
