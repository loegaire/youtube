from __future__ import annotations


def el(eid, typ, data):
    return {"id": eid, "type": typ, "data": data}


# ============================================================ 13 lab seven race
B13 = {"part": 4, "zone": "L/R SPLIT", "name": "Lab seven: validated after it is already reachable", "elements": [
    el("lab", "LabCard", {
        "title": "PortSwigger · Lab: Web shell upload via race condition", "difficulty": "EXPERT",
        "blurb": "Although it performs robust validation on any files that are uploaded, it is possible to bypass this validation entirely by exploiting a race condition.",
        "creds": "wiener:peter"}),
    el("code", "CodePanel", {
        "title": "upload handler", "language": "php",
        "lines": ["$target_file = $target_dir . $_FILES[\"avatar\"][\"name\"];",
                  "move_uploaded_file($_FILES[\"avatar\"][\"tmp_name\"], $target_file);",
                  "if (checkViruses($target_file) && checkFileType($target_file)) {",
                  "} else { unlink($target_file); }",
                  "http_response_code(403);"], "boxed": "unlink"}),
    el("tl", "ProxyTimeline", {
        "caption": "the window", "events": [
            {"t": "1", "method": "move", "path": "move"},
            {"t": "2", "method": "GET", "path": "file reachable", "flag": "200 with the secret"},
            {"t": "3", "method": "checks", "path": "virus and type checks"},
            {"t": "4", "method": "unlink", "path": "on failure"}]}),
    el("hist", "HttpHistory", {
        "caption": "Turbo Intruder · five GETs", "ordered": True,
        "rows": [{"method": "POST", "path": "table.add(<YOUR-POST-REQUEST>)", "status": "200"},
                 {"method": "GET", "path": "/files/avatars/exploit.php", "status": "200"},
                 {"method": "GET", "path": "/files/avatars/exploit.php", "status": "200"},
                 {"method": "GET", "path": "/files/avatars/exploit.php", "status": "403"},
                 {"method": "GET", "path": "/files/avatars/exploit.php", "status": "403"},
                 {"method": "GET", "path": "/files/avatars/exploit.php", "status": "403"}]}),
    el("count", "CounterBoard", {
        "title": "five GETs, one window",
        "stats": [{"label": "GET requests", "from": 0, "to": 5, "suffix": "", "note": "five GET /files/avatars/exploit.php"},
                  {"label": "return 200", "from": 0, "to": 2, "suffix": "", "note": "two of them flash 200"}]}),
    el("attack", "AttackCard", {
        "name": "web shell upload via race condition", "severity": "expert",
        "precondition": "robust validation on any files that are uploaded",
        "impact": "five GET /files/avatars/exploit.php", "key": "race"}),
    el("diff", "DiffPanel", {
        "title": "the wrong order",
        "left": {"label": "ASSERTED ORDER", "lines": ["move", "virus and type checks", "unlink on failure"]},
        "right": {"label": "REAL WINDOW", "lines": ["move", "file reachable", "unlink on failure"]}}),
    el("rule", "RuleBanner", {
        "tag": "TOCTOU",
        "text": "it performs robust validation on any files that are uploaded"}),
]}

# ============================================================ 14 non-exec uploads
B14 = {"part": 4, "zone": "L/R SPLIT", "name": "When you cannot execute code: stored XSS, XXE, overwrites, PUT", "elements": [
    el("svg", "BrowserPage", {
        "url": "https://LAB-ID.web-security-academy.net/files/avatars/logo.svg",
        "title": "SVG upload -> stored XSS",
        "lines": ["<svg xmlns=\"http://www.w3.org/2000/svg\">",
                  "<script>alert(document.domain)</script>"],
        "tag": "logo.svg"}),
    el("svgc", "CodePanel", {
        "title": "logo.svg", "language": "svg",
        "lines": ["<svg xmlns=\"http://www.w3.org/2000/svg\">",
                  "<script>alert(document.domain)</script>", "</svg>"], "boxed": "script"}),
    el("csrf", "CsrfFrame", {
        "title": "served from your origin",
        "target": "https://LAB-ID.web-security-academy.net/files/avatars/logo.svg",
        "iframe": "<script>alert(document.domain)</script>",
        "result": "stored XSS"}),
    el("xxe", "CodePanel", {
        "title": "document upload · .docx", "language": "xml",
        "lines": ["<!ENTITY xxe SYSTEM \"file:///etc/passwd\">"], "boxed": "xxe"}),
    el("over", "CodePanel", {
        "title": "filename overwrite", "language": "http",
        "lines": ["filename=\"../../config.php\""], "boxed": "config.php"}),
    el("put", "RequestEditor", {
        "title": "PUT /images/exploit.php HTTP/1.1", "method": "PUT", "path": "/images/exploit.php",
        "lines": ["Content-Type: application/x-httpd-php", "Content-Length: 49",
                  "<?php echo file_get_contents('/path/to/file'); ?>"]}),
    el("resp", "ResponsePanel", {
        "title": "PUT /images/exploit.php", "status": "201",
        "headers": ["Content-Length: 49"], "lines": ["file stored, no form needed"]}),
    el("rule", "RuleBanner", {
        "tag": "no code execution",
        "text": "SVG upload -> stored XSS"}),
]}

# ============================================================ 15 quiz 2
B15 = {"part": 4, "zone": "QUIZ CARD", "name": "Quiz 2: What survives a re-encode", "quiz": [
    ("quiz", "question"), ("quiz", "option.0"), ("quiz", "option.1"), ("quiz", "option.2"),
    ("quiz", "timer"), ("pay", "variant.1"), ("check", "row.0"), ("quiz", "answer"),
    ("verdict", "verdict"), ("rule", "text"), ("count", "count.0"), ("verdict", "reason"),
], "elements": [
    el("quiz", "QuizCard", {
        "kicker": "QUIZ 2 · RE-ENCODE", "timer": 6, "answer": 1,
        "question": "Your endpoint re-encodes every uploaded image, stores the output under a random name, and the storage directory has execution disabled. Which attack still works?",
        "options": ["1) A polyglot PHP/JPEG file",
                    "2) SVG containing script, if the re-encode path is skipped for SVG",
                    "3) A .htaccess override"]}),
    el("verdict", "VerdictCard", {
        "verdict": "Option 2", "ok": True,
        "reason": "an SVG containing script, if the re-encode path is skipped for SVG",
        "detail": "the re-encode path is skipped for SVG"}),
    el("pay", "PayloadEditor", {
        "title": "what survives",
        "variants": [{"text": "polyglot PHP/JPEG", "note": "re-encoded"},
                     {"text": "SVG containing script", "note": "exception path", "flag": True},
                     {"text": ".htaccess override", "note": "re-encoded"}]}),
    el("check", "Checklist", {
        "title": "defenses", "rows": [
            {"text": "re-encode every uploaded image", "note": "polyglot dies"},
            {"text": "store the output under a random name", "note": "path guessing dies"},
            {"text": "execution disabled", "note": "handler dies"},
            {"text": "the re-encode path is skipped for SVG", "note": "exception path"}]}),
    el("rule", "RuleBanner", {
        "tag": "the answer", "text": "the re-encode path is skipped for SVG"}),
    el("count", "CounterBoard", {
        "title": "choices", "stats": [{"label": "attacks", "from": 1, "to": 3, "suffix": "", "note": "one exception"}]}),
]}

# ============================================================ 16 four probes
B16 = {"part": 5, "zone": "L/R SPLIT", "name": "Four upload probes that map to the pipeline", "elements": [
    el("steps", "StepLadder", {
        "title": "four passes", "steps": [
            {"n": "1", "label": "Baseline: upload a real image", "sub": "note stored path and whether it executes"},
            {"n": "2", "label": "Extension: replay same bytes", "sub": ".php, .phtml, .php5, .l33t, .pHp"},
            {"n": "3", "label": "Headers and names", "sub": "rewrite part Content-Type, try %00, .php.jpg, ../"},
            {"n": "4", "label": "Timing: request the file in parallel with the POST", "sub": "catch a validation window", "flag": True}]}),
    el("probe", "ProbeTable", {
        "title": "extension probes", "footer": "replay the same bytes",
        "probes": [{"probe": ".php", "code": "403", "note": "blacklisted"},
                   {"probe": ".phtml", "code": "200", "note": "extension check"},
                   {"probe": ".php5", "code": "200", "note": "extension check"},
                   {"probe": ".l33t", "code": "200", "note": "new handler mapping"},
                   {"probe": ".pHp", "code": "200", "note": "case-sensitive"}]}),
    el("pipe", "GateSimulator", {
        "title": "The Upload Pipeline", "gate": "map each pass",
        "lanes": [{"name": "stored path", "detail": "", "verdict": "ALLOW"}, {"name": "extension check", "detail": "", "verdict": "ALLOW"},
                  {"name": "Content-Type check and filename", "detail": "", "verdict": "ALLOW"}, {"name": "content check", "detail": "", "verdict": "ALLOW"}]}),
    el("status", "StatusTable", {
        "caption": "probe results",
        "rows": [{"method": "GET", "path": "/files/avatars/24.jpg", "status": "200", "note": "baseline"},
                 {"method": "GET", "path": "request in parallel", "status": "200", "note": "validation window"}]}),
    el("req", "RequestEditor", {
        "title": "replay same bytes", "method": "POST", "path": "/my-account/avatar",
        "lines": ["filename=\"24.jpg\"", "filename=\"24.php\""],
        "edit": {"at": 0, "label": "same bytes, new extension"}}),
    el("ann", "AnnotationLayer", {
        "title": "timing", "anchor": "request the file in parallel with the POST",
        "notes": [{"key": "catch a validation window", "text": "a script, never by hand", "flag": True}]}),
    el("impact", "ImpactMeter", {
        "title": "what each pass tests",
        "bars": [{"label": "extension check", "value": 0.95, "display": ".php", "note": "blacklist"},
                 {"label": "Content-Type check", "value": 0.8, "display": "MIME", "note": "client header"},
                 {"label": "content check", "value": 0.7, "display": "bytes", "note": "magic bytes"},
                 {"label": "stored path", "value": 0.6, "display": "../", "note": "filesystem path"}]}),
    el("rule", "RuleBanner", {
        "tag": "four passes",
        "text": "four numbered passes"}),
    el("scope", "ScopeMatrix", {
        "title": "each pass hits a checkpoint",
        "cols": ["extension check", "Content-Type check", "content check"],
        "rows": [{"scope": "filename", "cells": ["CHECK", "CHECK", ""]},
                 {"scope": "stored path", "cells": ["", "", "CHECK"]}]}),
]}

# ============================================================ 17 verification + fix
B17 = {"part": 5, "zone": "FULL", "name": "Upload verification checklist and the fix", "elements": [
    el("check", "Checklist", {
        "title": "verification checklist", "rows": [
            {"text": "1. Prove the stored file executes, not just that it uploaded"},
            {"text": "2. Test extension, MIME header, and content checks separately"},
            {"text": "3. Map the exact filesystem path before claiming traversal"},
            {"text": "4. Confirm race windows with a script, never by hand"}]}),
    el("fix", "SignoffBoard", {
        "title": "Fix", "stamp": "FIX", "rows": [
            {"n": "1", "text": "Allowlist extensions, never blacklist"},
            {"n": "2", "text": "Generate a random server-side filename"},
            {"n": "3", "text": "Store outside the web root or disable handlers there"},
            {"n": "4", "text": "Validate magic bytes and re-encode images"},
            {"n": "5", "text": "Strip / \\ .. from names"},
            {"n": "6", "text": "No unauthenticated PUT"}]}),
    el("rule", "RuleBanner", {
        "tag": "the fix", "text": "Allowlist extensions, never blacklist"}),
    el("code", "CodePanel", {
        "title": "remediation", "language": "text",
        "lines": ["Allowlist extensions, never blacklist",
                  "Generate a random server-side filename",
                  "Store outside the web root or disable handlers there",
                  "Validate magic bytes and re-encode images"], "boxed": "Allowlist"}),
    el("diff", "DiffPanel", {
        "title": "blacklist vs allowlist",
        "left": {"label": "BEFORE", "lines": ["blacklist extensions", "client filename"]},
        "right": {"label": "AFTER", "lines": ["Allowlist extensions", "Generate a random server-side filename"]}}),
    el("stamp", "StampCard", {"stamp": "FIX", "sub": "placement and naming"}),
    el("lanes", "FlowLanes", {
        "left": {"title": "before", "tone": "coral",
                 "lines": ["blacklist extensions", "client filename", "stored in the web root"]},
        "right": {"title": "after", "tone": "mint",
                  "lines": ["Allowlist extensions", "Generate a random server-side filename",
                            "Store outside the web root or disable handlers there"]}}),
    el("ev", "LockBench", {
        "joints": [{"label": "verify the stored file executes", "sub": "not just that it uploaded"},
                   {"label": "test extension, MIME header, and content", "sub": "checks fail separately"},
                   {"label": "map the exact filesystem path", "sub": "before claiming traversal"},
                   {"label": "confirm race windows", "sub": "with a script, never by hand", "flag": True}],
        "transport": ["Allowlist extensions, never blacklist",
                      "Generate a random server-side filename",
                      "Store outside the web root or disable handlers there"],
        "identity": ["Validate magic bytes and re-encode images",
                     "Strip / \\ .. from names",
                     "No unauthenticated PUT"]}),
]}

# ============================================================ 18 recap
B18 = {"part": 6, "zone": "FULL", "name": "Recap: one pipeline, six checkpoints", "elements": [
    el("route", "RouteScene", {
        "passes": [{"n": "1", "title": "Filename and Content-Type", "sub": "client input"},
                   {"n": "2", "title": "Traversal", "sub": "moves the file out of the safe directory"},
                   {"n": "3", "title": "Blacklists", "sub": ".htaccess, null bytes, and polyglots"},
                   {"n": "4", "title": "Execution", "sub": "decided by the handler, not the upload"}],
        "checkpoints": [{"label": "multipart POST"}, {"label": "filename"},
                        {"label": "extension check"}, {"label": "Content-Type check"},
                        {"label": "content check"}, {"label": "stored path -> GET executes"}]}),
    el("check", "Checklist", {
        "title": "four callouts", "rows": [
            {"text": "1. Filename and Content-Type are client input"},
            {"text": "2. Traversal moves the file out of the safe directory"},
            {"text": "3. Blacklists lose to .htaccess, null bytes, and polyglots"},
            {"text": "4. Execution is decided by the handler, not the upload"}]}),
    el("dance", "DanceBand", {
        "title": "The Upload Pipeline",
        "nodes": ["multipart POST", "filename", "extension check", "Content-Type check",
                  "content check", "stored path -> GET executes"]}),
    el("sign", "SignoffBoard", {
        "title": "The Upload Pipeline", "stamp": "The Upload Pipeline", "rows": [
            {"n": "1", "text": "Filename and Content-Type are client input"},
            {"n": "2", "text": "Traversal moves the file out of the safe directory"},
            {"n": "3", "text": "Blacklists lose to .htaccess, null bytes, and polyglots"},
            {"n": "4", "text": "Execution is decided by the handler, not the upload"}]}),
    el("rule", "RuleBanner", {
        "tag": "the invariant",
        "text": "Execution is decided by the server's handler, not the upload."}),
    el("stamp", "StampCard", {"stamp": "The Upload Pipeline"}),
    el("kill", "KillChain", {
        "title": "every upload flaw, one checkpoint", "steps": [
            {"label": "Filename and Content-Type", "sub": "client input"},
            {"label": "Traversal", "sub": "moves the file out of the safe directory"},
            {"label": "Blacklists", "sub": ".htaccess, null bytes, and polyglots"},
            {"label": "Execution", "sub": "decided by the handler", "flag": True}]}),
    el("count", "CounterBoard", {
        "title": "the pipeline",
        "stats": [{"label": "checkpoints", "from": 0, "to": 6, "suffix": "", "note": "six checkpoints"}]}),
]}

EXTRA = [B13, B14, B15, B16, B17, B18]
