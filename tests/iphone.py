"""Safari on a simulated iPhone: opens a page of the live site, scrolls and takes pictures of the whole screen, with the bar of Safari. Runs only in .github/workflows/iphone.yml (needs a Mac)
First as a visitor (simctl openurl), then driven by safaridriver, which can scroll and click"""
import json, os, re, subprocess, sys, time, urllib.request
OUT = "out"; os.makedirs(OUT, exist_ok=True); PAGE, LOOK = os.environ.get("PAGE", "/de/"), os.environ.get("LOOK", "dark")
if not re.fullmatch(r"/[\w./?&=,#-]*", PAGE): sys.exit("PAGE has to be a path of the site")
URL = "https://learnablemaps.com" + PAGE

def sh(*a, t=240): r = subprocess.run(a, capture_output=True, text=True, timeout=t); print("$", " ".join(a), r.returncode, (r.stdout + r.stderr)[-400:].strip(), flush=True); return r.stdout
def shot(name): sh("xcrun", "simctl", "io", ID, "screenshot", f"{OUT}/{name}.png")

all_ = json.loads(subprocess.run(["xcrun", "simctl", "list", "devices", "available", "-j"], capture_output=True, text=True, check=True).stdout)["devices"]
phones = [(tuple(map(int, re.findall(r"\d+", k.split("iOS")[1]))), d) for k, l in all_.items() if "iOS" in k for d in l if re.fullmatch(r"iPhone \d+", d["name"])]
ver, d = max(phones, key=lambda x: (x[0], x[1]["name"])); ID = d["udid"]; print(d["name"], "iOS", ver, flush=True)
sh("xcrun", "simctl", "boot", ID); sh("xcrun", "simctl", "bootstatus", ID, "-b"); sh("xcrun", "simctl", "ui", ID, "appearance", LOOK)
sh("xcrun", "simctl", "openurl", ID, URL); time.sleep(25); shot("1-visit"); time.sleep(6); shot("2-visit-later")

# safaridriver
def call(method, path, body=None):
    q = urllib.request.Request("http://127.0.0.1:4445" + path, method=method, data=None if body is None else json.dumps(body).encode(), headers={"Content-Type": "application/json"})
    try: return json.load(urllib.request.urlopen(q, timeout=90))["value"]
    except urllib.error.HTTPError as e: sys.exit("safaridriver: " + e.read().decode()[:600])
sh("sudo", "safaridriver", "--enable"); drv = subprocess.Popen(["safaridriver", "-p", "4445"]); time.sleep(3)
try:
    s = "/session/" + call("POST", "/session", {"capabilities": {"alwaysMatch": {"browserName": "safari", "platformName": "iOS", "safari:useSimulator": True, "safari:deviceUDID": ID}}})["sessionId"]
    js = lambda code: call("POST", s + "/execute/sync", {"script": code, "args": []})
    call("POST", s + "/url", {"url": URL}); time.sleep(8); shot("3-top")
    print(json.dumps(js("""const r = e => { const b = document.querySelector(e)?.getBoundingClientRect(); return b && [b.top, b.bottom].map(Math.round); }, h = v => { const e = document.createElement('i'); e.style.cssText = 'position:fixed;top:0;height:' + v; document.body.append(e); const n = e.offsetHeight; e.remove(); return n; };
      return {inner:innerHeight, view:visualViewport.height, svh:h('100svh'), dvh:h('100dvh'), lvh:h('100lvh'), sky:getComputedStyle(document.body, '::before').height, touch:CSS.supports('-webkit-touch-callout', 'none'), foot:r('.foot'), page:document.documentElement.scrollHeight, v:document.querySelector('script[src*="version.js"]')?.src}""")), flush=True)
    js("scrollTo(0, 260)"); time.sleep(2); shot("4-scrolled"); js("scrollTo(0, 1e6)"); time.sleep(2); shot("5-end")
    call("DELETE", s)
finally: drv.terminate()
