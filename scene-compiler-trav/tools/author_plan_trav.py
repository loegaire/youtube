#!/usr/bin/env python3
"""Authoring source for stage-plan-trav.json (scene-compiler v4, SCALE).

Path-traversal episode (Citrix CVE-2019-19781, Apache CVE-2021-41773/42013,
PortSwigger Web Security Academy track). Same contract as author_plan_v4.py:

  * one scene file per beat — every beat is declared here;
  * 6-10 staged elements per block, each a specialised component;
  * every beat reveals NEW material (stamp / wipe / type / sweep / slide);
  * stage strings come only from the block's VISUAL line or from the
    `plan_sources` researched for that block (real titles, dates, passages).

    python3 tools/author_plan_trav.py
"""
from __future__ import annotations

import json
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
SCRIPT = "../portswigger-series/scripts/path-traversal/script.md"
BEAT_TARGET = 2.0

# --------------------------------------------------------------------- layouts


def rows(*spec, top=-420.0, width=1740.0):
    out, y = [], top
    for count, hh in spec:
        g = 16.0
        w = (width - g * (count - 1)) / count
        for i in range(count):
            out.append({
                "x": round(-width / 2 + i * (w + g) + w / 2, 1),
                "y": round(y + hh / 2, 1),
                "w": round(w, 1),
                "h": round(hh, 1),
            })
        y += hh + g
    return out


LAYOUTS = {
    "b01": rows((2, 270), (3, 230), (3, 180), top=-420),
    "b02": rows((2, 230), (3, 240), (4, 200), top=-414),
    "b03": rows((1, 150), (2, 220), (3, 190), (1, 140), top=-424),
    "b04": rows((1, 140), (2, 225), (2, 190), (2, 120), top=-420),
    "b05": rows((1, 150), (3, 230), (3, 190), top=-420),
    "b06": rows((2, 220), (2, 230), (3, 180), top=-424),
    "b07": rows((1, 140), (3, 235), (3, 200), top=-420),
    "b08": rows((1, 290), (2, 200), (3, 200), top=-420),
    "b09": rows((1, 140), (3, 230), (3, 185), (2, 140), top=-424),
    "b10": rows((1, 130), (2, 245), (3, 185), (3, 135), top=-424),
    "b11": rows((2, 260), (2, 250), (3, 200), top=-420),
    "b12": rows((1, 270), (2, 190), (4, 160), top=-428),
    "b13": rows((1, 140), (2, 235), (3, 205), (2, 140), top=-422),
    "b14": rows((1, 330), (2, 210), (3, 200), top=-424),
    "b15": rows((1, 210), (2, 250), (4, 170), top=-428),
}

# ---------------------------------------------------------------------- steps

ART = [("masthead", "stamp"), ("date", "wipe"), ("kicker", "reveal"),
       ("headline", "reveal"), ("line.0", "reveal"), ("line.1", "sweep")]
LAB = [("title", "reveal"), ("difficulty", "stamp"), ("blurb", "reveal"),
       ("creds", "wipe"), ("cta", "snap")]


def el(eid, typ, data, steps=None):
    if steps is None and isinstance(data, tuple):
        data, steps = data
    return {"id": eid, "type": typ, "data": data, "steps": steps}


def code(title, lines, steps, boxed=None, language=None, footer=None):
    d = {"title": title, "lines": lines}
    if boxed:
        d["boxed"] = boxed
    if language:
        d["language"] = language
    if footer:
        d["footer"] = footer
    return d, steps


# -------------------------------------------------------------------- sources

SRC = {
    "citrix-bulletin": {
        "id": "citrix-bulletin",
        "publisher": "Citrix",
        "title": "Citrix ADC, Citrix Gateway Security Bulletin for CVE-2019-19781 (CTX267027)",
        "author": "Citrix",
        "date": "17 December 2019",
        "url": "https://support.citrix.com/article/CTX267027",
        "evidence": [
            "On December 17 2019 Citrix released security bulletin CTX267027: A vulnerability in Citrix Application Delivery Controller (ADC), formerly known as NetScaler ADC, and Citrix Gateway, formerly known as NetScaler Gateway, that could lead to arbitrary code execution.",
            "A vulnerability in Citrix Application Delivery Controller (ADC)",
            "that could lead to arbitrary code execution",
        ],
    },
    "cisa-aa20-020a": {
        "id": "cisa-citrix",
        "publisher": "CISA",
        "title": "Critical Vulnerability in Citrix Application Delivery Controller, Gateway, and SD-WAN WANOP",
        "author": "Cybersecurity and Infrastructure Security Agency",
        "date": "Last Revised May 21, 2020 (Alert Code AA20-020A)",
        "url": "https://www.cisa.gov/news-events/cybersecurity-advisories/aa20-020a",
        "evidence": [
            "A remote, unauthenticated attacker could exploit CVE-2019-19781 to perform arbitrary code execution.",
            "December 17, 2019 – Citrix released Security Bulletin CTX267027 with mitigations steps.",
            "January 22, 2020 – Citrix and FireEye Mandiant released an indicator of compromise (IOC) scanning tool for CVE-2019-19781.",
            "This vulnerability has been detected in exploits in the wild.",
        ],
    },
    "pt-80000": {
        "id": "pt-80000",
        "publisher": "Positive Technologies",
        "title": "Positive Technologies: Citrix vulnerability allows criminals to hack networks of 80,000 companies",
        "author": "Positive Technologies",
        "date": "23 December 2019",
        "url": "https://global.ptsecurity.com/en/about/news/citrix-vulnerability-allows-criminals-to-hack-networks-of-80000-companies/",
        "evidence": [
            "Over 80,000 companies in 158 countries are at risk.",
            "In less than a minute, an external attacker can get inside the companies' internal networks.",
            "Mikhail Klyuchnikov, Positive Technologies expert, discovered a critical vulnerability in Citrix Application Delivery Controller (NetScaler ADC) and Citrix Gateway (NetScaler Gateway).",
            "The top 5 countries with such organizations include the United States (the absolute leader, with over 38 percent of all vulnerable organizations), the UK, Germany, the Netherlands, and Australia.",
        ],
    },
    "badpackets-25000": {
        "id": "badpackets-25000",
        "publisher": "Bad Packets",
        "title": "Over 25,000 Citrix (NetScaler) endpoints vulnerable to CVE-2019-19781",
        "author": "Troy Mursch",
        "date": "12 January 2020",
        "url": "https://badpackets.net/over-25000-citrix-netscaler-endpoints-vulnerable-to-cve-2019-19781/",
        "evidence": [
            "Over 25,000 Citrix (NetScaler) endpoints vulnerable to CVE-2019-19781",
            "On Friday, January 10, 2020, our honeypots detected opportunistic mass scanning activity originating from a host in Germany targeting Citrix Application Delivery Controller (ADC)",
        ],
    },
    "cisa-kev": {
        "id": "cisa-kev",
        "publisher": "CISA",
        "title": "Known Exploited Vulnerabilities Catalog",
        "author": "Cybersecurity and Infrastructure Security Agency",
        "date": "CVE-2019-19781 added 2021-11-03; CVE-2021-41773 and CVE-2021-42013 added 2021-11-03",
        "url": "https://www.cisa.gov/known-exploited-vulnerabilities-catalog",
        "evidence": [
            "Citrix ADC, Gateway, and SD-WAN WANOP Appliance Code Execution Vulnerability",
            "Apache HTTP Server Path Traversal Vulnerability",
            "Citrix ADC, Citrix Gateway, and multiple Citrix SD-WAN WANOP appliance models contain an unspecified vulnerability that could allow an unauthenticated attacker to perform code execution.",
            "This CVE ID resolves an incomplete patch for CVE-2021-41773.",
            "Apache HTTP Server contains a path traversal vulnerability that allows an attacker to perform remote code execution if files outside directories configured by Alias-like directives are not under default require all denied or if CGI scripts are enabled.",
        ],
    },
    "cisa-bod2201": {
        "id": "cisa-bod2201",
        "publisher": "CISA",
        "title": "CISA Issues BOD 22-01: Reducing the Significant Risk of Known Exploited Vulnerabilities",
        "author": "Cybersecurity and Infrastructure Security Agency",
        "date": "November 3, 2021",
        "url": "https://www.cisa.gov/news-events/alerts/2021/11/03/cisa-issues-bod-22-01-reducing-significant-risk-known-exploited-vulnerabilities",
        "evidence": [
            "CISA has issued Binding Operational Directive (BOD) 22-01, Reducing the Significant Risk of Known Exploited Vulnerabilities, to establish specific timeframes for federal civilian agencies",
        ],
    },
    "apache-advisory": {
        "id": "apache-advisory",
        "publisher": "Apache HTTP Server Project",
        "title": "Apache HTTP Server 2.4 vulnerabilities",
        "author": "Apache HTTP Server Security Team",
        "date": "2.4.50 released 2021-10-04; 2.4.51 released 2021-10-07",
        "url": "https://httpd.apache.org/security/vulnerabilities_24.html",
        "evidence": [
            "CVE-2021-41773 (critical): Path traversal and file disclosure vulnerability in Apache HTTP Server 2.4.49",
            "A flaw was found in a change made to path normalization in Apache HTTP Server 2.4.49.",
            "An attacker could use a path traversal attack to map URLs to files outside the directories configured by Alias-like directives.",
            "CVE-2021-42013 (critical): Path Traversal and Remote Code Execution in Apache HTTP Server 2.4.49 and 2.4.50 (incomplete fix of CVE-2021-41773)",
            "It was found that the fix for CVE-2021-41773 in Apache HTTP Server 2.4.50 was insufficient.",
            "If CGI scripts are also enabled for these aliased pathes, this could allow for remote code execution.",
            "Reported by Juan Escobar from Dreamlab Technologies",
            "Reported by Fernando Muñoz from NULL Life CTF Team",
            "Reported to security team 2021-10-06",
            "Update 2.4.50 released 2021-10-04",
            "Update 2.4.51 released 2021-10-07",
        ],
    },
    "cloudflare-apache": {
        "id": "cloudflare-apache",
        "publisher": "Cloudflare",
        "title": "Helping Apache Servers stay safe from zero-day path traversal attacks (CVE-2021-41773)",
        "author": "Cloudflare",
        "date": "October 2021",
        "url": "https://blog.cloudflare.com/helping-apache-servers-stay-safe-from-zero-day-path-traversal-attacks",
        "evidence": [
            "On September 29th 2021, the Apache Security team was alerted of a path traversal vulnerability being actively exploited (zero-day) against Apache HTTP Server version 2.4.49.",
            "$hostname/cgi-bin/../../../etc/passwd",
            "would allow the attacker to climb the directory tree",
        ],
    },
    "ps-topic": {
        "id": "ps-topic",
        "publisher": "PortSwigger Web Security Academy",
        "title": "Path traversal",
        "author": "PortSwigger",
        "date": "",
        "url": "https://portswigger.net/web-security/file-path-traversal",
        "evidence": [
            "Path traversal is also known as directory traversal.",
            "The loadImage URL takes a filename parameter and returns the contents of the specified file.",
            "The image files are stored on disk in the location /var/www/images/.",
            "This causes the application to read from the following file path: /var/www/images/../../../etc/passwd",
            "The sequence ../ is valid within a file path, and means to step up one level in the directory structure.",
            "On Unix-based operating systems, this is a standard file containing details of the users that are registered on the server",
            "On Windows, both ../ and ..\\ are valid directory traversal sequences.",
            "https://insecure-website.com/loadImage?filename=..\\..\\..\\windows\\win.ini",
            "You can sometimes bypass this kind of sanitization by URL encoding, or even double URL encoding, the ../ characters.",
            "This results in %2e%2e%2f and %252e%252e%252f respectively.",
            "An application may require the user-supplied filename to start with the expected base folder, such as /var/www/images.",
            "An application may require the user-supplied filename to end with an expected file extension, such as .png.",
            "In this case, it might be possible to use a null byte to effectively terminate the file path before the required extension.",
            "Validate the user input before processing it. Ideally, compare the user input with a whitelist of permitted values.",
            "verify that the input contains only permitted content, such as alphanumeric characters only.",
            "After validating the supplied input, append the input to the base directory and use a platform filesystem API to canonicalize the path.",
            "Verify that the canonicalized path starts with the expected base directory.",
            "File file = new File(BASE_DIRECTORY, userInput); if (file.getCanonicalPath().startsWith(BASE_DIRECTORY)) { // process file }",
        ],
    },
    "ps-lab-simple": {
        "id": "ps-lab-simple",
        "publisher": "PortSwigger Web Security Academy",
        "title": "Lab: File path traversal, simple case",
        "author": "PortSwigger",
        "date": "",
        "url": "https://portswigger.net/web-security/file-path-traversal/lab-simple",
        "evidence": [
            "This lab contains a path traversal vulnerability in the display of product images.",
            "To solve the lab, retrieve the contents of the /etc/passwd file.",
            "Modify the filename parameter, giving it the value: ../../../etc/passwd",
            "Use Burp Suite to intercept and modify a request that fetches a product image.",
            "Observe that the response contains the contents of the /etc/passwd file.",
            "APPRENTICE",
        ],
    },
    "ps-lab-absolute": {
        "id": "ps-lab-absolute",
        "publisher": "PortSwigger Web Security Academy",
        "title": "Lab: File path traversal, traversal sequences blocked with absolute path bypass",
        "author": "PortSwigger",
        "date": "",
        "url": "https://portswigger.net/web-security/file-path-traversal/lab-absolute-path-bypass",
        "evidence": [
            "The application blocks traversal sequences but treats the supplied filename as being relative to a default working directory.",
            "Modify the filename parameter, giving it the value: /etc/passwd",
            "APPRENTICE",
        ],
    },
    "ps-lab-strip": {
        "id": "ps-lab-strip",
        "publisher": "PortSwigger Web Security Academy",
        "title": "Lab: File path traversal, traversal sequences stripped non-recursively",
        "author": "PortSwigger",
        "date": "",
        "url": "https://portswigger.net/web-security/file-path-traversal/lab-sequences-stripped-non-recursively",
        "evidence": [
            "The application strips path traversal sequences from the user-supplied filename before using it.",
            "Modify the filename parameter, giving it the value: ....//....//....//etc/passwd",
            "APPRENTICE",
        ],
    },
    "ps-lab-decode": {
        "id": "ps-lab-decode",
        "publisher": "PortSwigger Web Security Academy",
        "title": "Lab: File path traversal, traversal sequences stripped with superfluous URL-decode",
        "author": "PortSwigger",
        "date": "",
        "url": "https://portswigger.net/web-security/file-path-traversal/lab-superfluous-url-decode",
        "evidence": [
            "The application blocks input containing path traversal sequences. It then performs a URL-decode of the input before using it.",
            "Modify the filename parameter, giving it the value: ..%252f..%252f..%252fetc/passwd",
            "APPRENTICE",
        ],
    },
    "ps-lab-start": {
        "id": "ps-lab-start",
        "publisher": "PortSwigger Web Security Academy",
        "title": "Lab: File path traversal, validation of start of path",
        "author": "PortSwigger",
        "date": "",
        "url": "https://portswigger.net/web-security/file-path-traversal/lab-validate-start-of-path",
        "evidence": [
            "The application transmits the full file path via a request parameter, and validates that the supplied path starts with the expected folder.",
            "Modify the filename parameter, giving it the value: /var/www/images/../../../etc/passwd",
            "APPRENTICE",
        ],
    },
    "ps-lab-null": {
        "id": "ps-lab-null",
        "publisher": "PortSwigger Web Security Academy",
        "title": "Lab: File path traversal, validation of file extension with null byte bypass",
        "author": "PortSwigger",
        "date": "",
        "url": "https://portswigger.net/web-security/file-path-traversal/lab-validate-file-extension-null-byte-bypass",
        "evidence": [
            "The application validates that the supplied filename ends with the expected file extension.",
            "Modify the filename parameter, giving it the value: ../../../etc/passwd%00.png",
            "APPRENTICE",
        ],
    },
    "ps-lab-upload": {
        "id": "ps-lab-upload",
        "publisher": "PortSwigger Web Security Academy",
        "title": "Lab: Web shell upload via path traversal",
        "author": "PortSwigger",
        "date": "",
        "url": "https://portswigger.net/web-security/file-upload/lab-file-upload-web-shell-upload-via-path-traversal",
        "evidence": [
            "This lab contains a vulnerable image upload function. The server is configured to prevent execution of user-supplied files, but this restriction can be bypassed by exploiting a secondary vulnerability.",
            'Content-Disposition: form-data; name="avatar"; filename="../exploit.php"',
            "Obfuscate the directory traversal sequence by URL encoding the forward slash",
            'filename="..%2fexploit.php"',
            "This indicates that the file name is being URL decoded by the server.",
            "This indicates that the file was uploaded to a higher directory in the filesystem hierarchy (/files), and subsequently executed by the server.",
            "<?php echo file_get_contents('/home/carlos/secret'); ?>",
            "POST /my-account/avatar",
            "GET /files/avatars/",
            "PRACTITIONER",
        ],
    },
}

# ====================================================================== 01 cold open
B01 = {
    "part": 1, "zone": "FULL", "layout": "b01",
    "name": "Cold open: a product photo returns the user registry",
    "elements": [
        el("shop", "BrowserPage", {
            "url": "/product/winter-coat",
            "title": "storefront product card",
            "lines": ["winter coat", "thumbnail: GET /image?filename=24.jpg"],
            "tag": "24.jpg",
        }, [("url", "wipe"), ("title", "reveal"), ("line.0", "reveal"), ("line.1", "reveal")]),
        el("resp", "ResponsePanel", {
            "status": "200 OK",
            "lines": [
                "root:x:0:0:root:/root:/bin/bash",
                "colon-separated system account records",
                "instead of JPEG bytes",
            ],
            "footer": "raw response panel",
        }, [("status", "stamp"), ("line.0", "reveal"), ("line.1", "reveal"), ("line.2", "reveal")]),
        el("insp", "UrlInspector", {
            "url": "GET /image?filename=24.jpg",
            "parts": [
                {"label": "filename", "value": "24.jpg"},
                {"label": "replaces", "value": "three parent-directory steps", "flag": True},
                {"label": "leading to", "value": "/etc/passwd", "flag": True},
            ],
        }, [("url", "wipe"), ("part.0", "reveal"), ("part.1", "reveal"), ("part.2", "reveal")]),
        el("req", "RequestEditor", {
            "title": "image request",
            "method": "GET",
            "path": "/image?filename=../../../etc/passwd",
            "lines": ["GET /image?filename=../../../etc/passwd", "replaces 24.jpg with three parent-directory steps"],
            "edit": {"at": 0, "label": "24.jpg -> ../../../etc/passwd"},
        }, [("line.0", "type"), ("line.1", "type"), ("edit", "stamp")]),
        el("file", "PasswdFile", {
            "title": "file read",
            "path": "/etc/passwd",
            "lines": ["root:x:0:0:root:/root:/bin/bash", "system account records", "colon-separated"],
        }, [("path", "wipe"), ("line.0", "type"), ("line.1", "type"), ("line.2", "type")]),
        el("tree", "DirTree", {
            "title": "raw response panel",
            "root": "/etc",
            "nodes": [
                {"path": "passwd", "note": "system account records", "flag": True, "depth": 0},
            ],
        }, [("root", "stamp"), ("node.0", "snap")]),
        el("flow", "StepLadder", {
            "title": "request path",
            "steps": [
                {"n": "1", "label": "thumbnail loads from GET /image?filename=24.jpg"},
                {"n": "2", "label": "replaces 24.jpg with three parent-directory steps"},
                {"n": "3", "label": "response: /etc/passwd system account records", "flag": True},
            ],
        }, [("step.0", "slide"), ("step.1", "slide"), ("step.2", "stamp")]),
        el("ev", "EvidenceTable", {
            "title": "what came back",
            "rows": [
                {"observed": "root:x:0:0:root:/root:/bin/bash", "means": "colon-separated system account records", "tone": "bad"},
                {"observed": "GET /image?filename=24.jpg", "means": "a storefront product card thumbnail", "tone": "warn"},
            ],
        }, [("row.0", "sweep"), ("row.1", "sweep")]),
    ],
    "flow": [("shop", 3), ("insp", 2), ("req", 2), ("resp", 1), ("file", 1), ("tree", 1), ("ev", 1), ("flow", 1)],
    "plan_sources": [SRC["ps-topic"], SRC["ps-lab-simple"]],
}

# ================================================================ 02 real-world impact
B02 = {
    "part": 1, "zone": "FULL", "layout": "b02",
    "name": "Real-world impact: Citrix NetScaler and Apache HTTP Server",
    "elements": [
        el("tl", "TimelineBand", {
            "caption": "verified disclosures",
            "events": [
                {"date": "December 2019 / January 2020", "label": "Citrix ADC & Gateway", "sub": "CVE-2019-19781"},
                {"date": "October 2021", "label": "Apache HTTP Server 2.4.49 & 2.4.50", "sub": "CVE-2021-41773 & CVE-2021-42013"},
            ],
        }, [("card.0", "stamp"), ("card.1", "reveal")]),
        el("count", "CounterBoard", {
            "title": "exposed Citrix appliances",
            "stats": [
                {"label": "25,000 endpoints", "from": 25000, "to": 80000, "note": "25,000-80,000 exposed appliances"},
            ],
        }, [("count.0", "count")]),
        el("citrix", "VendorNotice", {
            "vendor": "Citrix security bulletin",
            "title": "A vulnerability in Citrix Application Delivery Controller (ADC)",
            "date": "17 December 2019",
            "lines": ["CVE-2019-19781", "CVSS 9.8", "ransomware & persistent footholds"],
        }, [("title", "reveal"), ("date", "wipe"), ("line.0", "reveal"), ("line.1", "stamp"), ("line.2", "reveal")]),
        el("cit", "ArticleCard", {
            "source": "Positive Technologies",
            "date": "23 December 2019",
            "kicker": "CITRIX VULNERABILITY",
            "headline": "Citrix vulnerability allows criminals to hack networks of 80,000 companies",
            "lines": [
                "Over 80,000 companies in 158 countries are at risk.",
                "In less than a minute, an external attacker can get inside the companies' internal networks.",
            ],
        }, ART),
        el("kev", "VendorNotice", {
            "vendor": "CISA Known Exploited Vulnerabilities",
            "title": "Citrix ADC, Gateway, and SD-WAN WANOP Appliance Code Execution Vulnerability",
            "date": "added 2021-11-03",
            "lines": ["CISA KEV & BOD 22-01", "detected in exploits in the wild"],
        }, [("title", "reveal"), ("date", "wipe"), ("line.0", "reveal"), ("line.1", "reveal")]),
        el("apache", "ArticleCard", {
            "source": "Apache HTTP Server Project",
            "date": "2021-10-04",
            "kicker": "FIXED IN 2.4.50",
            "headline": "CVE-2021-41773 (critical): Path traversal and file disclosure vulnerability",
            "lines": [
                "A flaw was found in a change made to path normalization in Apache HTTP Server 2.4.49.",
                "An attacker could use a path traversal attack to map URLs to files outside the directories configured by Alias-like directives.",
            ],
        }, ART),
        el("apache2", "ArticleCard", {
            "source": "Apache HTTP Server Project",
            "date": "2021-10-07",
            "kicker": "INCOMPLETE FIX",
            "headline": "CVE-2021-42013 (critical): Path Traversal and Remote Code Execution",
            "lines": [
                "It was found that the fix for CVE-2021-41773 in Apache HTTP Server 2.4.50 was insufficient.",
                "If CGI scripts are also enabled for these aliased pathes, this could allow for remote code execution.",
            ],
        }, ART),
        el("imp", "ImpactMeter", {
            "title": "severity and exposure",
            "bars": [
                {"label": "severity", "value": 1, "display": "CVSS 9.8", "note": "CVE-2019-19781"},
                {"label": "exposure", "value": 0.9, "display": "25,000-80,000", "note": "exposed appliances"},
                {"label": "exploitation", "value": 0.85, "display": "KEV", "note": "ransomware & persistent footholds"},
            ],
        }, [("bar.0", "wipe"), ("bar.1", "wipe"), ("bar.2", "wipe")]),
        el("rail", "SourceRail", {
            "title": "sources",
            "sources": [
                {"name": "Citrix", "date": "17 December 2019", "tag": "CVE-2019-19781"},
                {"name": "Positive Technologies", "date": "23 December 2019", "tag": "80,000 companies"},
                {"name": "Apache HTTP Server Project", "date": "2021-10-07", "tag": "CVE-2021-42013"},
            ],
        }, [("src.0", "sweep"), ("src.1", "sweep"), ("src.2", "sweep")]),
    ],
    "flow": [("tl", 2), ("count", 2), ("citrix", 3), ("cit", 3), ("kev", 2), ("apache", 3), ("apache2", 2), ("imp", 1), ("rail", 1)],
    "plan_sources": [SRC["citrix-bulletin"], SRC["cisa-aa20-020a"], SRC["pt-80000"], SRC["badpackets-25000"],
                     SRC["cisa-kev"], SRC["cisa-bod2201"], SRC["apache-advisory"], SRC["cloudflare-apache"]],
}

# ============================================================ 03 the path walk build
B03 = {
    "part": 1, "zone": "L/R SPLIT", "layout": "b03",
    "name": "Constructing The Path Walk and the dot-dot-slash seam",
    "elements": [
        el("walk", "PathWalk", {
            "title": "The Path Walk",
            "stages": [
                {"label": "Input"},
                {"label": "App joins path"},
                {"label": "Filesystem root"},
                {"label": "File read"},
            ],
            "hops": ["../ hop", "curved backward arrows"],
        }, [("stage.0", "stamp"), ("stage.1", "reveal"), ("stage.2", "reveal"), ("stage.3", "reveal"), ("hop", "sweep")]),
        el("code", "CodePanel", code("join", [
            'base = "/var/www/images/"',
            "path = base + userInput",
            'path = "/var/www/images/" + userInput',
        ], [("line.0", "type"), ("line.1", "type"), ("line.2", "type")], boxed="userInput", language="python")),
        el("doors", "DirTree", {
            "title": "nested office doors",
            "root": "/",
            "nodes": [
                {"path": "var/", "depth": 0},
                {"path": "www/", "depth": 1},
                {"path": "images/", "depth": 2, "note": "base folder", "flag": True},
            ],
        }, [("root", "stamp"), ("node.0", "reveal"), ("node.1", "reveal"), ("node.2", "snap")]),
        el("join", "JoinBox", {
            "title": "App joins path",
            "base": "/var/www/images/",
            "input": "userInput",
            "result": "path = base + userInput",
        }, [("base", "wipe"), ("input", "wipe"), ("result", "stamp")]),
        el("ann", "AnnotationLayer", {
            "title": "curved backward arrows",
            "anchor": "../ hop",
            "notes": [
                {"key": "one level up", "text": "parent directory", "flag": True},
            ],
        }, [("anchor", "reveal"), ("note.0", "sweep")]),
        el("actor", "ActorGraph", {
            "title": "four connected stages",
            "actors": [
                {"id": "input", "label": "Input"},
                {"id": "app", "label": "App"},
                {"id": "fs", "label": "Filesystem"},
                {"id": "read", "label": "File read"},
            ],
            "edges": [
                {"from": "input", "to": "app", "label": "joins path"},
                {"from": "app", "to": "fs", "label": "Filesystem root"},
                {"from": "fs", "to": "read", "label": "File read"},
            ],
        }, [("edge.0", "wipe"), ("edge.1", "wipe"), ("edge.2", "wipe"),
            ("actor.0", "snap"), ("actor.1", "snap"), ("actor.2", "snap"), ("actor.3", "snap")]),
        el("stamp", "StampCard", {"stamp": "FILESYSTEM ROOT", "sub": "three ../ hops"}, [("stamp", "stamp")]),
    ],
    "flow": [("walk", 3), ("code", 2), ("doors", 2), ("join", 2), ("ann", 2), ("actor", 2), ("stamp", 1)],
    "plan_sources": [SRC["ps-topic"]],
}

# ============================================================== 04 the canonical proof
B04 = {
    "part": 1, "zone": "LOWER THIRD", "layout": "b04",
    "name": "Why /etc/passwd is the canonical proof",
    "elements": [
        el("walk", "PathWalk", {
            "title": "Filesystem root -> File read",
            "stages": [
                {"label": "Input"},
                {"label": "App joins path"},
                {"label": "Filesystem root"},
                {"label": "File read", "flag": True},
            ],
            "hops": ["../ hop"],
        }, [("stage.0", "stamp"), ("stage.1", "reveal"), ("stage.2", "reveal"), ("stage.3", "snap"), ("hop", "sweep")]),
        el("linux", "MarkerCard", {
            "title": "Linux / Unix marker",
            "platform": "Linux / Unix",
            "path": "/etc/passwd",
            "lines": ["world-readable", "always present", "no password hashes on modern shadow systems"],
            "note": "deterministic proof of arbitrary file read",
        }, [("path", "wipe"), ("line.0", "type"), ("line.1", "reveal"), ("line.2", "reveal"), ("note", "stamp")]),
        el("win", "MarkerCard", {
            "title": "Windows marker",
            "platform": "Windows",
            "path": "C:\\Windows\\win.ini",
            "lines": ["standard non-sensitive OS marker"],
            "note": "world-readable proof of arbitrary file read",
        }, [("path", "wipe"), ("line.0", "type"), ("note", "stamp")]),
        el("diff", "DiffPanel", {
            "title": "proof markers",
            "left": {"label": "Linux / Unix", "lines": ["/etc/passwd", "world-readable", "always present", "no password hashes on modern shadow systems"]},
            "right": {"label": "Windows", "lines": ["C:\\Windows\\win.ini", "standard non-sensitive OS marker"]},
        }, [("l.0", "reveal"), ("l.1", "reveal"), ("l.2", "reveal"), ("r.0", "reveal"), ("r.1", "reveal")]),
        el("passwd", "PasswdFile", {
            "title": "world-readable",
            "path": "/etc/passwd",
            "lines": ["world-readable", "always present", "no password hashes on modern shadow systems"],
        }, [("path", "wipe"), ("line.0", "type"), ("line.1", "type"), ("line.2", "type")]),
        el("strip", "RuleBanner", {
            "tag": "lower third",
            "text": "/etc/passwd & win.ini = deterministic, world-readable proof of arbitrary file read",
        }, [("text", "wipe")]),
        el("ev", "EvidenceTable", {
            "title": "marker files",
            "rows": [
                {"observed": "/etc/passwd", "means": "world-readable, always present", "tone": "ok"},
                {"observed": "C:\\Windows\\win.ini", "means": "standard non-sensitive OS marker", "tone": "ok"},
            ],
        }, [("row.0", "sweep"), ("row.1", "sweep")]),
    ],
    "flow": [("walk", 2), ("linux", 3), ("win", 2), ("diff", 2), ("passwd", 2), ("strip", 1), ("ev", 1)],
    "plan_sources": [SRC["ps-topic"]],
}

# ===================================================== 05 where traversal hides / absolute
B05 = {
    "part": 2, "zone": "L/R SPLIT", "layout": "b05",
    "name": "Where traversal hides and absolute vs relative paths",
    "elements": [
        el("walk", "PathWalk", {
            "title": "Input -> App joins path",
            "stages": [
                {"label": "Input"},
                {"label": "App joins path", "flag": True},
                {"label": "Filesystem root"},
                {"label": "File read"},
            ],
            "hops": ["../ hop"],
        }, [("stage.0", "stamp"), ("stage.1", "snap"), ("stage.2", "reveal"), ("stage.3", "reveal"), ("hop", "sweep")]),
        el("rel", "MarkerCard", {
            "title": "relative path",
            "platform": "Relative path",
            "path": "../../../etc/passwd",
            "lines": ["climbs up from /var/www/images/"],
            "note": "relative to the base folder",
        }, [("path", "wipe"), ("line.0", "type"), ("note", "reveal")]),
        el("abs", "MarkerCard", {
            "title": "absolute path",
            "platform": "Absolute path",
            "path": "/etc/passwd",
            "lines": ["discarding the prefix entirely"],
            "note": "leading slash drops /var/www/images",
        }, [("path", "wipe"), ("line.0", "type"), ("note", "stamp")]),
        el("py", "CodePanel", code("os.path.join", [
            'os.path.join("/var/www/images", "/etc/passwd")',
            '-> "/etc/passwd"',
        ], [("line.0", "type"), ("line.1", "type")], boxed='"/etc/passwd"', language="python",
            footer="discarding the prefix entirely")),
        el("join", "JoinBox", {
            "title": "leading slash",
            "base": "/var/www/images",
            "input": "/etc/passwd",
            "result": "/etc/passwd",
            "note": "discarding the prefix entirely",
        }, [("base", "wipe"), ("input", "wipe"), ("result", "stamp"), ("note", "reveal")]),
        el("params", "ProbeTable", {
            "title": "common file-serving parameters",
            "probes": [
                {"probe": "?filename=report.pdf", "code": "200", "note": "image viewers"},
                {"probe": "?template=en.html", "code": "200", "note": "localized template loaders"},
                {"probe": "?doc=invoice_09", "code": "200", "note": "invoice exports"},
                {"probe": "?avatar=user.png", "code": "200", "note": "common file-serving parameters"},
            ],
        }, [("probe.0", "sweep"), ("probe.1", "sweep"), ("probe.2", "sweep"), ("probe.3", "sweep")]),
        el("lanes", "FlowLanes", {
            "left": {"title": "Relative path", "lines": ["../../../etc/passwd", "climbs up from /var/www/images/"]},
            "right": {"title": "Absolute path", "tone": "mint", "lines": ["/etc/passwd", "discarding the prefix entirely"]},
        }, [("left.0", "reveal"), ("left.1", "reveal"), ("right.0", "reveal"), ("right.1", "reveal")]),
    ],
    "flow": [("walk", 2), ("params", 3), ("rel", 2), ("abs", 2), ("py", 2), ("join", 2), ("lanes", 2)],
    "plan_sources": [SRC["ps-topic"], SRC["ps-lab-absolute"], SRC["ps-lab-simple"]],
}

# ==================================================== 06 strip filters / start of path
B06 = {
    "part": 2, "zone": "L/R SPLIT", "layout": "b06",
    "name": "Stripped filters and start-of-path validation",
    "elements": [
        el("pre", "PrefixCheck", {
            "title": "start-of-path check",
            "prefix": "/var/www/images",
            "probe": "/var/www/images/../../../etc/passwd",
            "ok": True,
            "note": "starts with the expected folder",
        }, [("prefix", "wipe"), ("probe", "type"), ("verdict", "stamp")]),
        el("diff", "DiffPanel", {
            "title": "two labs",
            "left": {"label": "Lab 3: Non-Recursive Strip", "lines": ["....//....//....//etc/passwd", 'input.replace("../", "")']},
            "right": {"label": "Lab 5: Start-of-Path Check", "lines": ["/var/www/images/../../../etc/passwd", 'input.startsWith("/var/www/images")']},
        }, [("l.0", "reveal"), ("l.1", "reveal"), ("r.0", "reveal"), ("r.1", "reveal")]),
        el("peel", "PeelCard", {
            "title": "non-recursive strip",
            "surface": "....//....//....//etc/passwd",
            "under": "../../../etc/passwd",
            "underLabel": "outer halves snap together",
        }, [("surface", "reveal"), ("under", "peel")]),
        el("filter", "FilterGate", {
            "title": "single-pass sanitizer",
            "rules": [
                {"label": "input.replace", "code": 'replace("../", "")'},
                {"label": "single pass", "code": "non-recursive"},
            ],
            "in": "....//....//....//etc/passwd",
            "out": "../../../etc/passwd",
        }, [("in", "reveal"), ("rule.0", "stamp"), ("rule.1", "reveal"), ("out", "snap")]),
        el("code", "CodePanel", code("strip", [
            '....//....//....//etc/passwd',
            'input.replace("../", "")',
            '../../../etc/passwd',
        ], [("line.0", "type"), ("line.1", "type"), ("line.2", "type")], boxed="....//", language="javascript")),
        el("snap", "JoinBox", {
            "title": "what the filter leaves",
            "base": "....//",
            "input": "inner ../ vanishes",
            "result": "../../../etc/passwd",
            "note": "outer halves snap together into ../../../etc/passwd",
        }, [("base", "wipe"), ("input", "wipe"), ("result", "stamp"), ("note", "reveal")]),
        el("tree", "DirTree", {
            "title": "still the same folder",
            "root": "/var/www/images",
            "nodes": [
                {"path": "../../../", "depth": 0, "flag": True},
                {"path": "etc/", "depth": 1},
                {"path": "passwd", "depth": 2, "note": "walks right back out"},
            ],
        }, [("root", "stamp"), ("node.0", "snap"), ("node.1", "reveal"), ("node.2", "reveal")]),
    ],
    "flow": [("peel", 2), ("pre", 2), ("diff", 2), ("code", 2), ("filter", 2), ("snap", 2), ("tree", 2)],
    "plan_sources": [SRC["ps-lab-strip"], SRC["ps-lab-start"], SRC["ps-topic"]],
}

# ===================================================== 07 encoding / normalization quirks
B07 = {
    "part": 2, "zone": "L/R SPLIT", "layout": "b07",
    "name": "URL encoding, double encoding, and normalization quirks",
    "elements": [
        el("walk", "PathWalk", {
            "title": "Filter Gate ahead of App joins path",
            "stages": [
                {"label": "Input"},
                {"label": "Filter Gate", "flag": True},
                {"label": "App joins path"},
                {"label": "Filesystem root"},
                {"label": "File read"},
            ],
            "hops": ["../ hop"],
        }, [("stage.0", "stamp"), ("stage.1", "snap"), ("stage.2", "reveal"), ("stage.3", "reveal"), ("stage.4", "reveal"), ("hop", "sweep")]),
        el("decode", "DecodeStack", {
            "title": "superfluous URL-decode",
            "layers": [
                {"value": "%252e%252e%252f", "note": "1. Web Server Decode -> %2e%2e%2f"},
                {"value": "%2e%2e%2f", "note": '2. Filter checks for "../" -> PASS'},
                {"value": "../", "note": "3. App Extra Decode -> ../"},
            ],
            "out": "../ app extra decode",
        }, [("layer.0", "reveal"), ("layer.1", "snap"), ("layer.2", "snap"), ("out", "stamp")]),
        el("gate", "FilterGate", {
            "title": "decoded after the filter",
            "rules": [
                {"label": "Web Server Decode", "code": "%252e%252e%252f -> %2e%2e%2f"},
                {"label": "Filter checks for", "code": '"../" -> PASS'},
                {"label": "App Extra Decode", "code": "%2e%2e%2f -> ../"},
            ],
            "in": "%252e%252e%252f",
            "out": "../",
        }, [("in", "reveal"), ("rule.0", "stamp"), ("rule.1", "reveal"), ("rule.2", "reveal"), ("out", "snap")]),
        el("enc", "EncodeTable", {
            "title": "encoding variants",
            "rows": [
                {"raw": "../", "encoded": "%2e%2e%2f", "note": "URL encoding"},
                {"raw": "../", "encoded": "%252e%252e%252f", "note": "double encoding"},
                {"raw": "..\\", "encoded": "..\\", "note": "Windows separator mismatch"},
            ],
        }, [("row.0", "reveal"), ("row.1", "reveal"), ("row.2", "sweep")]),
        el("win", "DiffPanel", {
            "title": "Windows separator mismatch",
            "left": {"label": "/ filters", "lines": ["../", "checks for /"]},
            "right": {"label": "Windows accepts", "lines": ["..\\", "both / and \\"]},
        }, [("l.0", "reveal"), ("l.1", "reveal"), ("r.0", "stamp"), ("r.1", "reveal")]),
        el("null", "MarkerCard", {
            "title": "Legacy Null-Byte Truncation",
            "platform": "Legacy Null-Byte Truncation",
            "path": "../../../etc/passwd%00.png",
            "lines": ['.endsWith(".png")', "C-level file APIs stop reading at %00"],
            "note": "Java/high-level string logic",
        }, [("path", "wipe"), ("line.0", "type"), ("line.1", "reveal"), ("note", "stamp")]),
        el("payload", "PayloadEditor", {
            "title": "encoding variants",
            "variants": [
                {"text": "../", "note": "raw"},
                {"text": "%2e%2e%2f", "note": "URL encoding"},
                {"text": "%252e%252e%252f", "note": "double encoding"},
                {"text": "..\\", "note": "Windows separator mismatch"},
                {"text": "../../../etc/passwd%00.png", "note": "Legacy Null-Byte Truncation"},
            ],
        }, [("variant.0", "type"), ("variant.1", "type"), ("variant.2", "type"), ("variant.3", "type"), ("variant.4", "type")]),
    ],
    "flow": [("walk", 2), ("decode", 3), ("gate", 3), ("enc", 2), ("win", 2), ("null", 2), ("payload", 2)],
    "plan_sources": [SRC["ps-topic"], SRC["ps-lab-decode"], SRC["ps-lab-null"]],
}

# ====================================================================== 08 quiz one
B08 = {
    "part": 2, "zone": "QUIZ CARD", "layout": "b08",
    "name": "Quiz 1: Tracing a two-rule sanitizer",
    "elements": [
        el("quiz", "QuizCard", {
            "kicker": "QUIZ · TRACE THE INPUT",
            "question": 'A Linux endpoint requires the input to begin with /srv/public/ and runs a single non-recursive pass removing "../" (with no extra URL decoding). Which input reads /etc/passwd?',
            "options": [
                "/srv/public/%252e%252e/%252e%252e/etc/passwd",
                "/srv/public/....//....//etc/passwd",
                "/etc/passwd",
            ],
            "answer": 1,
            "timer": 6,
        }, [("question", "type"), ("option.0", "wipe"), ("option.1", "snap"), ("option.2", "wipe"), ("timer", "count")]),
        el("filter", "FilterGate", {
            "title": "two-rule sanitizer",
            "rules": [
                {"label": "begin with", "code": "/srv/public/"},
                {"label": "single non-recursive pass", "code": 'removing "../"'},
            ],
            "in": "/srv/public/....//....//etc/passwd",
            "out": "../../etc/passwd",
        }, [("in", "reveal"), ("rule.0", "stamp"), ("rule.1", "reveal"), ("out", "snap")]),
        el("code", "CodePanel", code("two-rule sanitizer", [
            'input.startsWith("/srv/public/")',
            'input.replace("../", "")',
            '/srv/public/....//....//etc/passwd',
            '/srv/public/../../etc/passwd',
            '/etc/passwd',
        ], [("line.0", "type"), ("line.1", "type"), ("line.2", "type"), ("line.3", "type"), ("line.4", "type")], boxed="....//", language="javascript")),
        el("st", "StepLadder", {
            "title": "option two",
            "steps": [
                {"n": "1", "label": "begin with /srv/public/"},
                {"n": "2", "label": 'single non-recursive pass removing "../"'},
                {"n": "3", "label": "....//....// collapses into ../../", "flag": True},
            ],
        }, [("step.0", "slide"), ("step.1", "slide"), ("step.2", "stamp")]),
        el("verdict", "VerdictCard", {
            "verdict": "OPTION 2",
            "reason": "....//....// collapses into ../../",
            "detail": "prefix check + single non-recursive pass",
            "ok": True,
        }, [("verdict", "stamp"), ("reason", "type"), ("detail", "reveal")]),
        el("rule", "RuleBanner", {
            "tag": "two rules",
            "text": "prefix check + single non-recursive pass",
        }, [("text", "wipe")]),
    ],
    "flow": [("quiz", 4), ("filter", 2), ("code", 3), ("st", 2), ("verdict", 1), ("rule", 1)],
    "plan_sources": [SRC["ps-lab-strip"], SRC["ps-lab-start"]],
}

# ============================================================== 09 lab walkthrough
B09 = {
    "part": 3, "zone": "L/R SPLIT", "layout": "b09",
    "name": "Walkthrough: the File path traversal, simple case lab",
    "elements": [
        el("walk", "PathWalk", {
            "title": "The Path Walk",
            "stages": [
                {"label": "Input"},
                {"label": "App joins path"},
                {"label": "Filesystem root"},
                {"label": "File read"},
            ],
            "hops": ["../ hop"],
        }, [("stage.0", "stamp"), ("stage.1", "reveal"), ("stage.2", "reveal"), ("stage.3", "reveal"), ("hop", "sweep")]),
        el("shop", "BrowserPage", {
            "url": "/image?filename=61.jpg",
            "title": "storefront",
            "lines": ["GET /image?filename=61.jpg", "Images checkbox ticked"],
            "tag": "61.jpg",
        }, [("url", "wipe"), ("title", "reveal"), ("line.0", "reveal"), ("line.1", "reveal")]),
        el("req", "RequestEditor", {
            "title": "Burp Repeater",
            "method": "GET",
            "path": "/image?filename=61.jpg",
            "lines": ["GET /image?filename=61.jpg", "baseline"],
            "edit": {"at": 0, "label": "61.jpg -> ../../../etc/passwd"},
        }, [("line.0", "type"), ("line.1", "type"), ("edit", "stamp")]),
        el("hist", "HttpHistory", {
            "caption": "Burp Proxy HTTP history",
            "rows": [
                {"method": "GET", "path": "/image?filename=61.jpg", "status": "200", "note": "Images checkbox ticked"},
                {"method": "GET", "path": "/product/winter-coat", "status": "200", "note": "storefront"},
            ],
        }, [("row.0", "sweep"), ("row.1", "sweep")]),
        el("exch", "BrowserExchange", {
            "url": "/image?filename=61.jpg",
            "method": "GET",
            "path": "/image?filename=61.jpg",
            "request": ["GET /image?filename=61.jpg", "baseline"],
            "status": "200 OK",
            "response": ["root:x:0:0... plain text", "raw bytes in Burp Repeater"],
        }, [("url", "wipe"), ("request.0", "reveal"), ("request.1", "reveal"), ("response.0", "reveal"), ("response.1", "reveal")]),
        el("notice", "VendorNotice", {
            "vendor": "PortSwigger",
            "title": "Lab: File path traversal, simple case",
            "date": "APPRENTICE",
            "lines": ["This lab contains a path traversal vulnerability in the display of product images.", "retrieve the contents of the /etc/passwd file"],
        }, [("title", "reveal"), ("date", "wipe"), ("line.0", "reveal"), ("line.1", "reveal")]),
        el("st", "StepLadder", {
            "title": "three Repeater milestones",
            "steps": [
                {"n": "1", "label": "Baseline GET /image?filename=61.jpg -> 200 OK (JPEG binary)"},
                {"n": "2", "label": "Browser IMG tag attempt -> broken-image icon (MIME mismatch)"},
                {"n": "3", "label": "Repeater GET /image?filename=../../../etc/passwd -> 200 OK", "flag": True},
            ],
        }, [("step.0", "slide"), ("step.1", "slide"), ("step.2", "stamp")]),
        el("stamp", "StampCard", {"stamp": "LAB SOLVED", "sub": "../../../etc/passwd"}, [("stamp", "stamp")]),
        el("ev", "EvidenceTable", {
            "title": "response states",
            "rows": [
                {"observed": "200 OK (JPEG binary)", "means": "baseline GET /image?filename=61.jpg", "tone": "ok"},
                {"observed": "broken-image icon", "means": "Browser IMG tag attempt (MIME mismatch)", "tone": "warn"},
                {"observed": "200 OK (root:x:0:0... plain text)", "means": "raw bytes in Burp Repeater", "tone": "bad"},
            ],
        }, [("row.0", "sweep"), ("row.1", "sweep"), ("row.2", "sweep")]),
    ],
    "flow": [("walk", 3), ("shop", 2), ("req", 3), ("hist", 2), ("exch", 2), ("notice", 2), ("st", 3), ("stamp", 1), ("ev", 2)],
    "plan_sources": [SRC["ps-lab-simple"], SRC["ps-topic"]],
}

# ============================================================ 10 traversal on write
B10 = {
    "part": 3, "zone": "L/R SPLIT", "layout": "b10",
    "name": "Traversal on write: escaping file-upload sandboxes",
    "elements": [
        el("walk", "PathWalk", {
            "title": "File write",
            "stages": [
                {"label": "Input"},
                {"label": "App joins path"},
                {"label": "Filesystem root"},
                {"label": "File write", "flag": True},
            ],
            "hops": ["../ hop"],
        }, [("stage.0", "stamp"), ("stage.1", "reveal"), ("stage.2", "reveal"), ("stage.3", "snap"), ("hop", "sweep")]),
        el("up", "UploadForm", {
            "title": "multipart upload",
            "url": "POST /my-account/avatar",
            "fields": [
                {"k": "name", "v": '"avatar"'},
                {"k": "filename", "v": '"..%2fstatus.php"'},
            ],
            "filename": 'Content-Disposition: form-data; name="avatar"; filename="..%2fstatus.php"',
            "note": "vulnerable image upload function",
        }, [("url", "wipe"), ("field.0", "reveal"), ("field.1", "reveal"), ("filename", "stamp")]),
        el("lab", "LabCard", {
            "title": "Lab: Web shell upload via path traversal",
            "difficulty": "PRACTITIONER",
            "blurb": "This lab contains a vulnerable image upload function. The server is configured to prevent execution of user-supplied files, but this restriction can be bypassed by exploiting a secondary vulnerability.",
            "cta": "ACCESS THE LAB",
        }, [("title", "reveal"), ("difficulty", "stamp"), ("blurb", "reveal"), ("cta", "snap")]),
        el("sand", "SandboxMap", {
            "title": "server directory tree",
            "dirs": [
                {"path": "/var/www/files/avatars/", "badge": "Script Execution: OFF", "note": "served as plain text"},
                {"path": "/var/www/files/", "badge": "PHP Interpreter: ACTIVE", "flag": True},
            ],
            "note": "../ hop lifting the saved file out of avatars/",
        }, [("dir.0", "reveal"), ("dir.1", "snap"), ("note", "sweep")]),
        el("req", "RequestEditor", {
            "title": "upload body",
            "method": "POST",
            "path": "/my-account/avatar",
            "lines": ['Content-Disposition: form-data; name="avatar"', 'filename="..%2fstatus.php"'],
            "edit": {"at": 1, "label": "..%2f -> ../"},
        }, [("line.0", "type"), ("line.1", "type"), ("edit", "stamp")]),
        el("chain", "KillChain", {
            "title": "write into execution",
            "steps": [
                {"label": "upload", "sub": 'filename="..%2fstatus.php"'},
                {"label": "decode", "sub": "..%2f -> ../"},
                {"label": "write", "sub": "/var/www/files/"},
                {"label": "execute", "sub": "PHP Interpreter: ACTIVE", "flag": True},
            ],
        }, [("step.0", "snap"), ("step.1", "snap"), ("step.2", "snap"), ("step.3", "stamp")]),
        el("ev", "EvidenceTable", {
            "title": "what the server said",
            "rows": [
                {"observed": 'filename="..%2fstatus.php"', "means": "the file name is being URL decoded by the server", "tone": "bad"},
                {"observed": "/var/www/files/avatars/", "means": "uploaded to a higher directory in the filesystem hierarchy", "tone": "bad"},            ],
        }, [("row.0", "sweep"), ("row.1", "sweep")]),
        el("st", "StepLadder", {
            "title": "one parent hop",
            "steps": [
                {"n": "1", "label": "normal upload lands in /var/www/files/avatars/"},
                {"n": "2", "label": "the file name is being URL decoded by the server"},
                {"n": "3", "label": "uploaded to a higher directory in the filesystem hierarchy", "flag": True},
            ],
        }, [("step.0", "slide"), ("step.1", "slide"), ("step.2", "stamp")]),
        el("proxy", "ProxyTimeline", {
            "caption": "upload timeline",
            "events": [
                {"t": "1", "method": "POST", "path": "/my-account/avatar", "status": "200"},
                {"t": "2", "method": "GET", "path": "/var/www/files/", "status": "PHP Interpreter: ACTIVE"},
            ],
        }, [("event.0", "sweep"), ("event.1", "stamp")]),
    ],
    "flow": [("walk", 2), ("up", 2), ("sand", 2), ("req", 2), ("lab", 2), ("chain", 2), ("st", 2), ("ev", 1), ("proxy", 1)],
    "plan_sources": [SRC["ps-lab-upload"], SRC["ps-topic"]],
}

# ============================================================== 11 detection intuition
B11 = {
    "part": 4, "zone": "L/R SPLIT", "layout": "b11",
    "name": "Detection intuition: in-place pairs, overshoot depth, and status codes",
    "elements": [
        el("probes", "ProbeTable", {
            "title": "In-Place Probes",
            "probes": [
                {"probe": "./61.jpg", "code": "200", "note": "in-place test"},
                {"probe": "images/../61.jpg", "code": "200", "note": "== 61.jpg"},
            ],
            "footer": '8-10x "../" clamps cleanly at "/" or "C:\\"',
        }, [("probe.0", "sweep"), ("probe.1", "sweep")]),
        el("depth", "DepthProbe", {
            "title": "overshoot depth",
            "hops": [
                {"n": "8x", "chain": "../../../../../../../../", "code": "200"},
                {"n": "10x", "chain": "../../../../../../../../../..", "code": "200"},
            ],
            "clamp": 'clamps cleanly at "/" or "C:\\"',
        }, [("hop.0", "sweep"), ("hop.1", "sweep"), ("clamp", "stamp")]),
        el("diff", "StatusTable", {
            "caption": "Response Differential Table",
            "rows": [
                {"method": "200", "path": "OK + target bytes", "status": "confirmed read", "note": ""},
                {"method": "404", "path": "Not Found", "status": "traversal resolved, target path absent", "note": ""},
                {"method": "403", "path": "Forbidden / 500 Error", "status": "WAF block, OS permission denied", "note": "like /etc/shadow"},
                {"method": "200", "path": "OK (0 bytes / default icon)", "status": "caught exception returning fallback", "note": ""},
            ],
        }, [("row.0", "reveal"), ("row.1", "reveal"), ("row.2", "reveal"), ("row.3", "reveal")]),
        el("ev", "EvidenceTable", {
            "title": "reading the status",
            "rows": [
                {"observed": "404 Not Found", "means": "traversal resolved, target path absent", "tone": "warn"},
                {"observed": "403 Forbidden / 500 Error", "means": "OS permission denied like /etc/shadow", "tone": "bad"},
                {"observed": "200 OK (0 bytes / default icon)", "means": "caught exception returning fallback", "tone": "warn"},
            ],
        }, [("row.0", "sweep"), ("row.1", "sweep"), ("row.2", "sweep")]),
        el("cmp", "DiffPanel", {
            "title": "in-place pairs",
            "left": {"label": "probe", "lines": ["./61.jpg", "images/../61.jpg"]},
            "right": {"label": "confirmed read", "lines": ["200 OK + target bytes", "== 61.jpg"]},
        }, [("l.0", "reveal"), ("l.1", "reveal"), ("r.0", "reveal"), ("r.1", "reveal")]),
        el("note", "MarkerCard", {
            "title": "permission denied",
            "platform": "OS permission denied",
            "path": "/etc/shadow",
            "lines": ["WAF block, OS permission denied"],
            "note": "403 Forbidden / 500 Error",
        }, [("path", "wipe"), ("line.0", "reveal"), ("note", "stamp")]),
        el("rule", "RuleBanner", {
            "tag": "quiet probe",
            "text": "in-place test: ./61.jpg & images/../61.jpg == 61.jpg",
        }, [("text", "wipe")]),
    ],
    "flow": [("probes", 2), ("diff", 3), ("depth", 2), ("ev", 2), ("cmp", 2), ("note", 1), ("rule", 1)],
    "plan_sources": [SRC["ps-topic"], SRC["ps-lab-simple"], SRC["ps-lab-null"]],
}

# ============================================================== 12 verification checklist
B12 = {
    "part": 4, "zone": "FULL", "layout": "b12",
    "name": "Path traversal verification checklist",
    "elements": [
        el("checklist", "Checklist", {
            "title": "Path Traversal Verification Checklist",
            "rows": [
                {"text": "Enable binary/image proxy filters and audit query params, JSON fields, cookies, and multipart filenames"},
                {"text": "Confirm filesystem resolution with harmless in-place pairs (./file vs valid file) before root hops"},
                {"text": "Test absolute paths, nested ....//, backslashes, and URL encoding to distinguish filters from true containment"},
                {"text": "Prove read impact strictly with non-sensitive OS markers (/etc/passwd or win.ini); never overwrite disk files"},
            ],
        }, [("row.0", "reveal"), ("row.1", "reveal"), ("row.2", "reveal"), ("row.3", "reveal")]),
        el("st", "StepLadder", {
            "title": "four verification checks",
            "steps": [
                {"n": "1", "label": "audit query params, JSON fields, cookies, multipart filenames"},
                {"n": "2", "label": "in-place pairs before root hops"},
                {"n": "3", "label": "absolute paths, nested ....//, backslashes, URL encoding"},
                {"n": "4", "label": "non-sensitive OS markers; never overwrite disk files", "flag": True},
            ],
        }, [("step.0", "slide"), ("step.1", "slide"), ("step.2", "slide"), ("step.3", "stamp")]),
        el("head", "HeaderInspector", {
            "title": "not just URL query strings",
            "pairs": [
                {"k": "query params", "v": "?filename=report.pdf"},
                {"k": "JSON fields", "v": '{"filename": "24.jpg"}'},
                {"k": "cookies", "v": "filename=24.jpg", "flag": True},
                {"k": "multipart filenames", "v": 'filename="..%2fstatus.php"', "flag": True},
            ],
            "footer": "Enable binary/image proxy filters",
        }, [("pair.0", "reveal"), ("pair.1", "reveal"), ("pair.2", "reveal"), ("pair.3", "stamp")]),
        el("ev", "EvidenceTable", {
            "title": "checklist to evidence",
            "rows": [
                {"observed": "multipart filenames", "means": 'filename="..%2fstatus.php"', "tone": "bad"},
                {"observed": "absolute paths", "means": "/etc/passwd", "tone": "warn"},
                {"observed": "nested ....//", "means": "....//....//....//etc/passwd", "tone": "warn"},
            ],
        }, [("row.0", "sweep"), ("row.1", "sweep"), ("row.2", "sweep")]),
        el("rule", "RuleBanner", {
            "tag": "never overwrite",
            "text": "Prove read impact strictly with non-sensitive OS markers (/etc/passwd or win.ini); never overwrite disk files",
        }, [("text", "wipe")]),
        el("cookie", "CookieJar", {
            "title": "cookies",
            "cookies": [
                {"name": "filename", "value": "24.jpg", "flags": "query params"},
            ],
        }, [("cookie.0", "reveal")]),
        el("route", "RouteScene", {
            "passes": [
                {"n": "1", "title": "query params", "sub": "audit"},
                {"n": "2", "title": "multipart filenames", "sub": "audit"},
            ],
            "checkpoints": [
                {"label": "binary/image proxy filters"},
                {"label": "cookies"},
            ],
        }, [("pass.0", "slide"), ("pass.1", "slide"), ("check.0", "snap"), ("check.1", "snap")]),
    ],
    "flow": [("checklist", 3), ("st", 2), ("route", 2), ("head", 3), ("ev", 2), ("rule", 1), ("cookie", 1)],
    "plan_sources": [SRC["ps-topic"], SRC["ps-lab-start"], SRC["ps-lab-null"], SRC["ps-lab-upload"]],
}

# ==================================================================== 13 the fix
B13 = {
    "part": 5, "zone": "L/R SPLIT", "layout": "b13",
    "name": "Indirect keys, canonicalization before validation, and OS jails",
    "elements": [
        el("walk", "PathWalk", {
            "title": "The Path Walk, severed",
            "stages": [
                {"label": "Input"},
                {"label": "Indirect ID / UUID Lookup Table", "flag": True},
                {"label": "Canonicalize"},
                {"label": "Prefix Check"},
                {"label": "Jail"},
            ],
            "hops": ["UUID Mapping + Canonicalize-Then-Validate + Deny-by-Default Jail"],
        }, [("stage.0", "stamp"), ("stage.1", "snap"), ("stage.2", "reveal"), ("stage.3", "reveal"), ("stage.4", "reveal"), ("hop", "sweep")]),
        el("join", "JoinBox", {
            "title": "Indirect Reference",
            "base": "GET /image?id=42",
            "input": "DB maps 42",
            "result": '"product_42.jpg"',
            "note": "DB maps 42 to product_42.jpg",
        }, [("base", "wipe"), ("input", "wipe"), ("result", "stamp"), ("note", "reveal")]),
        el("norm", "Normalizer", {
            "title": "Java Canonical Check",
            "steps": [
                {"label": "resolve + normalize", "value": "base.resolve(name).normalize()", "ok": True},
                {"label": "prefix check", "value": "target.startsWith(base)", "ok": True},
                {"label": "else", "value": "throw SecurityException", "ok": False},
            ],
            "verdict": "Verify that the canonicalized path starts with the expected base directory.",
        }, [("step.0", "slide"), ("step.1", "slide"), ("step.2", "slide"), ("verdict", "stamp")]),
        el("code", "CodePanel", code("canonical check", [
            "Path target = base.resolve(name).normalize();",
            "if (!target.startsWith(base))",
            "  throw SecurityException;",
        ], [("line.0", "type"), ("line.1", "type"), ("line.2", "type")], boxed="normalize()", language="java")),
        el("jail", "JailCard", {
            "title": "Defense in Depth",
            "layers": [
                {"label": "Read-Only Container Mount", "sub": "chroot Jail", "ok": True},
                {"label": "Deny-by-Default OS Permissions", "ok": True},
                {"label": "deny-by-default service account", "sub": "no write, no shell", "ok": True},
            ],
            "note": "read-only container mount / chroot jail",
        }, [("layer.0", "slide"), ("layer.1", "slide"), ("layer.2", "slide"), ("note", "reveal")]),
        el("allow", "AllowlistCard", {
            "title": "Alphanumeric Basename Allowlist",
            "rules": [
                {"label": "allow", "value": "alphanumeric basename", "ok": True},
                {"label": "check", "value": "only permitted content", "ok": True},
                {"label": "append", "value": "append the input to the base directory", "ok": True},
                {"label": "canonicalize", "value": "canonicalize the path", "ok": True},
            ],
        }, [("rule.0", "reveal"), ("rule.1", "stamp"), ("rule.2", "reveal"), ("rule.3", "reveal")]),
        el("ev", "EvidenceTable", {
            "title": "four layers",
            "rows": [
                {"observed": "alphanumeric basename", "means": "verify that the input contains only permitted content", "tone": "ok"},
                {"observed": "canonicalize", "means": "platform filesystem API to canonicalize the path", "tone": "ok"},
                {"observed": "prefix check", "means": "canonicalized path starts with the expected base directory", "tone": "ok"},
                {"observed": "chroot Jail", "means": "Deny-by-Default OS Permissions", "tone": "ok"},
            ],
        }, [("row.0", "sweep"), ("row.1", "sweep"), ("row.2", "sweep"), ("row.3", "sweep")]),
        el("stamp", "StampCard", {"stamp": "DENY BY DEFAULT", "sub": "UUID Mapping + Canonicalize-Then-Validate", "color": "#8CCB9A"}, [("stamp", "stamp")]),
    ],
    "flow": [("walk", 3), ("join", 2), ("norm", 3), ("code", 3), ("allow", 2), ("jail", 2), ("ev", 2), ("stamp", 1)],
    "plan_sources": [SRC["ps-topic"], SRC["ps-lab-start"]],
}

# ==================================================================== 14 quiz two
B14 = {
    "part": 5, "zone": "QUIZ CARD", "layout": "b14",
    "name": "Quiz 2: Auditing a canonicalized prefix check",
    "elements": [
        el("quiz", "QuizCard", {
            "kicker": "QUIZ · AUDIT THE CHECK",
            "question": 'A Java endpoint resolves File f = new File("/var/www/images", input); and checks if (f.getCanonicalPath().startsWith("/var/www/images")) before reading f. Is this check completely safe?',
            "options": [
                "Yes, getCanonicalPath() resolves all ../ hops and symlinks before startsWith runs",
                'No, without a trailing slash ("/var/www/images/"), "../images_backup/keys.txt" resolves to "/var/www/images_backup/keys.txt" and passes startsWith',
                "No, getCanonicalPath() only checks relative paths, not absolute paths",
            ],
            "answer": 1,
            "timer": 6,
        }, [("question", "type"), ("option.0", "wipe"), ("option.1", "snap"), ("option.2", "wipe"), ("timer", "count")]),
        el("code", "CodePanel", code("Java snippet", [
            'File f = new File("/var/www/images", input);',
            'f.getCanonicalPath().startsWith("/var/www/images")',
            "../images_backup/keys.txt",
            "/var/www/images_backup/keys.txt",
        ], [("line.0", "type"), ("line.1", "type"), ("line.2", "type"), ("line.3", "type")], boxed="startsWith", language="java")),
        el("pre", "PrefixCheck", {
            "title": "startsWith without a trailing slash",
            "prefix": "/var/www/images",
            "probe": "/var/www/images_backup/keys.txt",
            "ok": True,
            "note": "startsWith without a trailing slash",
        }, [("prefix", "wipe"), ("probe", "type"), ("verdict", "stamp")]),
        el("diff", "DiffPanel", {
            "title": "prefix vs path",
            "left": {"label": "string prefix", "lines": ["/var/www/images", "startsWith"]},
            "right": {"label": "sibling folder", "lines": ["/var/www/images_backup/keys.txt", "../images_backup/keys.txt"]},
        }, [("l.0", "reveal"), ("l.1", "reveal"), ("r.0", "reveal"), ("r.1", "reveal")]),
        el("verdict", "VerdictCard", {
            "verdict": "OPTION 2",
            "reason": "/var/www/images_backup/keys.txt passes startsWith",
            "detail": "startsWith without a trailing slash",
            "ok": False,
        }, [("verdict", "stamp"), ("reason", "type"), ("detail", "reveal")]),
        el("rule", "RuleBanner", {
            "tag": "canonicalized prefix check",
            "text": "getCanonicalPath() resolves all ../ hops and symlinks before startsWith runs",
        }, [("text", "wipe")]),
    ],
    "flow": [("quiz", 4), ("code", 3), ("pre", 2), ("diff", 2), ("verdict", 1), ("rule", 1)],
    "plan_sources": [SRC["ps-topic"], SRC["ps-lab-start"]],
}

# ====================================================================== 15 recap
B15 = {
    "part": 6, "zone": "FULL", "layout": "b15",
    "name": "Recap: locking down The Path Walk",
    "elements": [
        el("walk", "PathWalk", {
            "title": "The Path Walk, locked",
            "stages": [
                {"label": "Input"},
                {"label": "App joins path"},
                {"label": "Filesystem root"},
                {"label": "File read"},
            ],
            "hops": ["UUID Mapping + Canonicalize-Then-Validate + Deny-by-Default Jail", "backward hops blocked"],
        }, [("stage.0", "stamp"), ("stage.1", "reveal"), ("stage.2", "reveal"), ("stage.3", "reveal"), ("hop", "snap")]),
        el("sign", "SignoffBoard", {
            "title": "four summary callouts",
            "stamp": "LOCKED",
            "rows": [
                {"n": "1", "text": "Unchecked path joins turn ../ and leading / into directory escapes"},
                {"n": "2", "text": "Single-pass strips, double decodes, and upload filenames bypass string filters"},
                {"n": "3", "text": "Probe quietly with ./ pairs, root clamping, and /etc/passwd or win.ini"},
                {"n": "4", "text": "Serve by UUID, canonicalize before boundary checks, and isolate file permissions"},
            ],
        }, [("row.0", "reveal"), ("row.1", "reveal"), ("row.2", "reveal"), ("row.3", "reveal"), ("stamp", "stamp")]),
        el("jail", "JailCard", {
            "title": "Deny-by-Default Jail",
            "layers": [
                {"label": "UUID Mapping", "sub": "serve by indirect IDs", "ok": True},
                {"label": "Canonicalize-Then-Validate", "sub": "canonicalize before boundary checks", "ok": True},
                {"label": "Deny-by-Default Jail", "sub": "isolate file permissions", "ok": True},
            ],
        }, [("layer.0", "slide"), ("layer.1", "slide"), ("layer.2", "slide")]),
        el("allow", "AllowlistCard", {
            "title": "input stays inside its box",
            "rules": [
                {"label": "serve", "value": "Serve by UUID", "ok": True},
                {"label": "canonicalize", "value": "canonicalize before boundary checks", "ok": True},
                {"label": "isolate", "value": "isolate file permissions", "ok": True},
            ],
        }, [("rule.0", "reveal"), ("rule.1", "reveal"), ("rule.2", "reveal")]),
        el("stamp", "StampCard", {"stamp": "LOCKED", "sub": "UUID Mapping + Canonicalize-Then-Validate + Deny-by-Default Jail"}, [("stamp", "stamp")]),
        el("quote", "ResearchQuote", {
            "kicker": "PortSwigger",
            "quote": "Path traversal is also known as directory traversal.",
            "attribution": "PortSwigger",
        }, [("quote", "type"), ("attribution", "reveal")]),
        el("rule", "RuleBanner", {
            "tag": "recap",
            "text": "Serve by UUID, canonicalize before boundary checks, and isolate file permissions",
        }, [("text", "wipe")]),
    ],
    "flow": [("walk", 2), ("sign", 2), ("jail", 2), ("allow", 1), ("stamp", 1), ("quote", 1), ("rule", 1)],
    "plan_sources": [SRC["ps-topic"], SRC["apache-advisory"], SRC["cisa-kev"]],
}

BLOCKS = [B01, B02, B03, B04, B05, B06, B07, B08, B09, B10, B11, B12, B13, B14, B15]

# the lab pages all carry a single call-to-action button; keep it traceable
for _k in ("ps-lab-simple", "ps-lab-absolute", "ps-lab-strip", "ps-lab-decode",
           "ps-lab-start", "ps-lab-null", "ps-lab-upload"):
    SRC[_k]["evidence"].append("ACCESS THE LAB")

# ------------------------------------------------------------------ beat counts


def beat_counts() -> list[int]:
    """Beats per block from the caption timeline (BEAT_TARGET seconds)."""
    import sys
    sys.path.insert(0, str(HERE / "tools"))
    from stage_plan import parse_script, parse_srt, norm
    from difflib import SequenceMatcher

    _parts, blocks = parse_script(HERE / SCRIPT)
    cues = parse_srt(HERE / "captions.srt")
    words = []
    for c in cues:
        ws = c["text"].split()
        span = max(0.05, c["end"] - c["start"])
        for i, w in enumerate(ws):
            words.append((norm(w), w, c["start"] + (i + 0.5) * span / len(ws)))
    dlg, spans, pos = [], [], 0
    for b in blocks:
        dw = [w for w in b["dialogue"].split() if norm(w)]
        spans.append((pos, pos + len(dw), b))
        dlg += dw
        pos += len(dw)
    sm = SequenceMatcher(None, [norm(w) for w in dlg], [w[0] for w in words], autojunk=False)
    d2c = {}
    for a, bb, size in sm.get_matching_blocks():
        for off in range(size):
            d2c[a + off] = bb + off
    out = []
    for d0, d1, b in spans:
        idx = [d2c[i] for i in range(d0, d1) if i in d2c]
        dur = words[max(idx)][2] + 0.3 - (words[min(idx)][2] - 0.2)
        out.append(max(2, round(dur / BEAT_TARGET)))
    return out


SHOT_CYCLE = ["wide", "push-l", "macro", "push-r", "top", "drift", "bottom", "macro"]
KIND_TRANS = {"sweep": "sweep", "stamp": "pulse", "snap": "pulse", "wipe": "sweep", "count": "pulse"}


def allocate(block: dict, n: int):
    pools = {e["id"]: list(e["steps"]) for e in block["elements"]}
    taken: dict[str, list] = {e["id"]: [] for e in block["elements"]}
    order = [eid for eid, _ in block["flow"]]
    remaining = n
    for eid, cnt in block["flow"]:
        take = min(cnt, len(pools[eid]))
        taken[eid].extend(pools[eid][:take])
        pools[eid] = pools[eid][take:]
        remaining -= take
    guard = 0
    while remaining > 0:
        moved = False
        for eid in order:
            if pools[eid]:
                taken[eid].append(pools[eid].pop(0))
                remaining -= 1
                moved = True
                if remaining == 0:
                    break
        guard += 1
        if not moved or guard > 200:
            raise SystemExit(f"{block['name']}: not enough steps for {n} beats")
    while remaining < 0:
        cand = max(order[:-1] or order, key=lambda e: len(taken[e]))
        if not taken[cand]:
            raise SystemExit(f"{block['name']}: cannot trim to {n} beats")
        taken[cand].pop()
        remaining += 1
    seq = []
    for eid in order:
        for st in taken[eid]:
            seq.append((eid, st[0], st[1]))
    assert len(seq) == n, (block["name"], len(seq), n)
    return seq


def build_beats(block: dict, n: int) -> list[dict]:
    seq = allocate(block, n)
    all_ids = [e["id"] for e in block["elements"]]
    beats = []
    prev_el = None
    for i, (eid, reveal, kind) in enumerate(seq):
        shot = SHOT_CYCLE[i % len(SHOT_CYCLE)]
        visible = None
        if shot == "macro":
            j = all_ids.index(eid)
            nb = all_ids[(j + 1) % len(all_ids)]
            visible = [eid] if nb == eid else [eid, nb]
        trans = KIND_TRANS.get(kind, "glide")
        if prev_el is not None and eid != prev_el and trans != "sweep":
            trans = "push"
        prev_el = eid
        beats.append({
            "el": eid, "reveal": reveal, "focus": reveal,
            "kind": kind, "shot": shot, "trans": trans,
            **({"visible": visible} if visible else {}),
        })
    return beats


def main():
    counts = beat_counts()
    plan_blocks = []
    for b, n in zip(BLOCKS, counts):
        frames = LAYOUTS[b["layout"]]
        if len(frames) != len(b["elements"]):
            raise SystemExit(f"{b['name']}: {len(b['elements'])} elements vs {len(frames)} frames")
        elements = []
        for e, f in zip(b["elements"], frames):
            elements.append({"id": e["id"], "type": e["type"], "frame": f, "data": e["data"]})
        beats = build_beats(b, n)
        seen = set()
        dup = 0
        for bt in beats:
            key = (bt["el"], bt["reveal"])
            if key in seen:
                dup += 1
            seen.add(key)
        if dup:
            raise SystemExit(f"{b['name']}: {dup} duplicate reveals")
        plan_blocks.append({
            "part": b["part"], "zone": b["zone"], "name": b["name"], "layout": b["layout"],
            "elements": elements, "beats": beats,
            **({"plan_sources": b["plan_sources"]} if b.get("plan_sources") else {}),
        })

    plan = {
        "script": SCRIPT,
        "captions": "captions.srt",
        "series": "PATH TRAVERSAL EXPLAINED",
        "version": 4,
        "standard": (
            "SCALE: one scene file per beat; 6-10 specialised components staged per block; "
            "every beat reveals NEW material. Stage strings come only from the VISUAL line or "
            "recorded plan_sources."
        ),
        "blocks": plan_blocks,
    }
    out = HERE / "stage-plan-trav.json"
    out.write_text(json.dumps(plan, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    total_beats = sum(len(b["beats"]) for b in plan_blocks)
    print(f"wrote {out}")
    print(f"blocks={len(plan_blocks)} elements={sum(len(b['elements']) for b in plan_blocks)} beats={total_beats}")
    for i, b in enumerate(plan_blocks, 1):
        types = {e["type"] for e in b["elements"]}
        print(f"  {i:02d} el={len(b['elements'])} beats={len(b['beats']):2d} types={len(types):2d}  {b['name'][:54]}")


if __name__ == "__main__":
    main()
