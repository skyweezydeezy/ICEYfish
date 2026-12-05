#!/usr/bin/env python3
"""
Launch tests: the self-updater (goldfish/update.py) and the local server (goldfish/server.py).
No internet needed: a small local web server plays the part of GitHub.

    python tests/launch/test_launch.py
"""
import hashlib
import importlib.util
import io
import json
import os
import shutil
import subprocess
import sys
import tempfile
import threading
import time
import unittest
import urllib.request
import zipfile
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location("update", REPO_ROOT / "goldfish" / "update.py")
update = importlib.util.module_from_spec(spec)
spec.loader.exec_module(update)

SHA1 = "1" * 40
SHA2 = "2" * 40
BASE = {
    "start.bat": b"@echo off\r\n",
    "README.md": b"readme v1",
    "goldfish/server.py": (REPO_ROOT / "goldfish" / "server.py").read_bytes(),
    "goldfish/update.py": (REPO_ROOT / "goldfish" / "update.py").read_bytes(),
    "goldfish/static/index.html": b"<html>v1</html>",
    "goldfish/static/old.js": b"old",
}


def make_zip(files, top="Goldfish--abc/"):
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        z.writestr(top, "")
        for name, data in files.items():
            z.writestr(top + name, data)
    return buf.getvalue()


def pkt(s):
    b = s.encode() if isinstance(s, str) else s
    return ("%04x" % (len(b) + 4)).encode() + b


class FakeGitHub:
    """Serves /repo.git/info/refs and /repo/archive/<sha>.zip like github.com does."""

    def __init__(self):
        self.head = SHA1
        self.zips = {}
        self.site = {}          # path under /site/ -> bytes: what the ICEYfish site publishes (update/manifest.json, update/app.zip)
        self.hits = []
        fake = self

        class H(BaseHTTPRequestHandler):
            def log_message(self, *a):
                pass

            def do_GET(self):
                fake.hits.append(self.path)
                if self.path.startswith("/repo.git/info/refs"):
                    body = (pkt("# service=git-upload-pack\n") + b"0000" + pkt(fake.head.encode() + b" HEAD\0multi_ack side-band\n")
                            + pkt(fake.head + " refs/heads/main\n") + pkt(SHA2 + " refs/heads/other\n") + b"0000")
                elif self.path.startswith("/site/") and self.path[len("/site/"):] in fake.site:
                    body = fake.site[self.path[len("/site/"):]]
                elif self.path.startswith("/repo/archive/") and self.path[len("/repo/archive/"):-4] in fake.zips:
                    body = fake.zips[self.path[len("/repo/archive/"):-4]]
                else:
                    self.send_error(404)
                    return
                self.send_response(200)
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)

        self.srv = ThreadingHTTPServer(("127.0.0.1", 0), H)
        self.url = "http://127.0.0.1:%d/repo" % self.srv.server_address[1]
        self.site_url = "http://127.0.0.1:%d/site" % self.srv.server_address[1]
        threading.Thread(target=self.srv.serve_forever, daemon=True).start()

    def close(self):
        self.srv.shutdown()
        self.srv.server_close()


class UpdateTests(unittest.TestCase):
    def setUp(self):
        self.gh = FakeGitHub()
        self.gh.zips[SHA1] = make_zip(BASE)
        self.tmp = Path(tempfile.mkdtemp(prefix="goldfish-launch-"))
        self.root = self.tmp / "Goldfish--download"
        for name, data in BASE.items():           # what you get from "Download ZIP"
            p = self.root / name
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_bytes(data)
        os.environ.pop("HTTP_PROXY", None), os.environ.pop("http_proxy", None)
        os.environ["NO_PROXY"] = os.environ["no_proxy"] = "127.0.0.1,localhost"

    def tearDown(self):
        self.gh.close()
        shutil.rmtree(self.tmp, ignore_errors=True)

    def run_update(self, root=None, sub=""):
        return update.update(root or self.root, sub, self.gh.url, "HEAD")

    def publish_site(self, sha, files, bad=None):
        """What pages.yml's update bundle step puts on the site for one release."""
        data = make_zip(files)
        m = {"sha": sha, "version": 1, "zip": "app.zip", "bytes": len(data), "sha256": hashlib.sha256(data).hexdigest(), "files": len(files)}
        m.update(bad or {})
        self.gh.site["update/manifest.json"] = json.dumps(m).encode()
        self.gh.site["update/app.zip"] = data

    def run_site(self, repo=None, ref="HEAD", site=True):
        return update.update(self.root, "", repo or self.gh.url, ref, self.gh.site_url if site else "")

    def test_site_is_asked_first_and_github_is_not_touched(self):
        v2 = dict(BASE, **{"goldfish/static/index.html": b"<html>site v2</html>"})
        self.publish_site(SHA2, v2)
        self.assertEqual(self.run_site(), "updated")
        self.assertEqual((self.root / "goldfish/static/index.html").read_bytes(), b"<html>site v2</html>")
        self.assertEqual(json.loads((self.root / update.MANIFEST).read_text())["sha"], SHA2)
        self.assertFalse([h for h in self.gh.hits if h.startswith("/repo")], "a private repository is never asked: %s" % self.gh.hits)
        self.gh.hits.clear()
        self.assertEqual(self.run_site(), "current")
        self.assertEqual(self.gh.hits, ["/site/update/manifest.json"], "up to date: only the small manifest is read")

    def test_install_made_by_the_old_updater_is_current_on_the_site(self):
        self.run_update()                      # old path: GitHub zip, records SHA1
        self.publish_site(SHA1, BASE)
        self.assertEqual(self.run_site(), "current")

    def test_site_down_falls_back_to_github(self):
        self.assertEqual(self.run_site(), "updated")        # no manifest on the fake site: 404
        self.assertEqual(json.loads((self.root / update.MANIFEST).read_text())["sha"], SHA1)

    def test_site_and_github_both_down_say_so_and_leave_the_app(self):
        before = {p: p.read_bytes() for p in self.root.rglob("*") if p.is_file()}
        with self.assertRaises(RuntimeError) as cm:
            update.update(self.root, "", "http://127.0.0.1:1/none", "HEAD", "http://127.0.0.1:1/none")
        self.assertIn("the site:", str(cm.exception))
        self.assertIn("GitHub:", str(cm.exception))
        self.assertEqual({p: p.read_bytes() for p in self.root.rglob("*") if p.is_file()}, before)

    def test_bad_site_downloads_are_refused(self):
        before = {p: p.read_bytes() for p in self.root.rglob("*") if p.is_file()}
        self.gh.head = SHA2
        self.gh.zips[SHA2] = make_zip(BASE)
        for bad in ({"sha256": "0" * 64}, {"bytes": 5}, {"sha": "nope"}, {"zip": "../app.zip"}, {"zip": "app.exe"}, {"bytes": update.MAX_ZIP + 1}):
            self.publish_site(SHA2, dict(BASE, **{"goldfish/static/index.html": b"evil"}), bad)
            self.assertEqual(self.run_site(), "updated", "falls back to GitHub, %s" % bad)    # the fake GitHub holds the good copy
            self.assertEqual((self.root / "goldfish/static/index.html").read_bytes(), b"<html>v1</html>", bad)
            (self.root / update.MANIFEST).unlink()
        self.assertNotEqual(before, {})

    def test_named_ref_skips_the_site(self):
        self.publish_site(SHA2, dict(BASE, **{"goldfish/static/index.html": b"site"}))
        self.assertEqual(self.run_site(ref=SHA1), "updated")
        self.assertEqual((self.root / "goldfish/static/index.html").read_bytes(), b"<html>v1</html>")
        self.assertFalse([h for h in self.gh.hits if h.startswith("/site")])

    def test_repo_override_alone_turns_the_site_off(self):
        code = "import importlib.util as u;s=u.spec_from_file_location('x',r'%s');m=u.module_from_spec(s);s.loader.exec_module(m);print(repr(m.SITE))" % (REPO_ROOT / "goldfish" / "update.py")
        for env, want in (({"GOLDFISH_UPDATE_REPO": "http://x/y"}, "''"), ({"GOLDFISH_UPDATE_REPO": "http://x/y", "GOLDFISH_UPDATE_SITE": "http://s/"}, "'http://s'"),
                          ({}, "'https://skyweezydeezy.github.io/ICEYfish'")):
            e = {k: v for k, v in os.environ.items() if not k.startswith("GOLDFISH_UPDATE")}
            e.update(env)
            r = subprocess.run([sys.executable, "-c", code], env=e, capture_output=True, text=True, timeout=30)
            self.assertEqual(r.stdout.strip(), want, r.stderr)

    def test_first_run_then_current(self):
        self.assertEqual(self.run_update(), "updated")
        m = json.loads((self.root / update.MANIFEST).read_text())
        self.assertEqual(m["sha"], SHA1)
        self.assertIn("goldfish/server.py", m["files"])
        self.gh.hits.clear()
        self.assertEqual(self.run_update(), "current")
        self.assertFalse([h for h in self.gh.hits if "archive" in h], "nothing is downloaded when already up to date")

    def test_new_version_replaces_adds_and_removes(self):
        self.run_update()
        (self.root / "my-notes.txt").write_text("mine")                       # the user's own file
        (self.root / "goldfish" / ".deck-cache").mkdir()
        (self.root / "goldfish" / ".deck-cache" / "x.json").write_text("{}")
        v2 = dict(BASE)
        v2["goldfish/static/index.html"] = b"<html>v2</html>"
        v2["goldfish/static/new/deep.js"] = b"new"
        del v2["goldfish/static/old.js"]
        self.gh.zips[SHA2] = make_zip(v2)
        self.gh.head = SHA2
        self.assertEqual(self.run_update(), "updated")
        self.assertEqual((self.root / "goldfish/static/index.html").read_bytes(), b"<html>v2</html>")
        self.assertEqual((self.root / "goldfish/static/new/deep.js").read_bytes(), b"new")
        self.assertFalse((self.root / "goldfish/static/old.js").exists(), "files dropped from the app are removed")
        self.assertEqual((self.root / "my-notes.txt").read_text(), "mine")
        self.assertTrue((self.root / "goldfish/.deck-cache/x.json").exists())
        self.assertFalse((self.root / update.STAGING).exists())
        self.assertEqual(json.loads((self.root / update.MANIFEST).read_text())["sha"], SHA2)

    def test_branch_and_commit_refs(self):
        self.assertEqual(update.remote_sha(self.gh.url, "other"), SHA2)
        self.assertEqual(update.remote_sha(self.gh.url, "main"), SHA1)
        self.assertEqual(update.remote_sha("http://127.0.0.1:1/none", "a" * 40), "a" * 40)
        with self.assertRaises(RuntimeError):
            update.remote_sha(self.gh.url, "no-such-branch")

    def test_broken_download_leaves_app_alone(self):
        self.run_update()
        before = {p: p.read_bytes() for p in self.root.rglob("*") if p.is_file()}
        self.gh.head = SHA2
        for bad in (b"not a zip", make_zip({"README.md": b"only a readme"}),
                    make_zip(dict(BASE, **{"../evil.txt": b"x"})), make_zip(dict(BASE, **{"goldfish/../../evil.txt": b"x"}))):
            self.gh.zips[SHA2] = bad
            with self.assertRaises(Exception):
                self.run_update()
            self.assertEqual({p: p.read_bytes() for p in self.root.rglob("*") if p.is_file()}, before)
            self.assertFalse((self.tmp / "evil.txt").exists())

    def test_goldfish_folder_on_its_own(self):
        alone = self.tmp / "elsewhere" / "goldfish"
        shutil.copytree(self.root / "goldfish", alone)
        root, sub = update.install_root(alone)
        self.assertEqual((root, sub), (alone, "goldfish/"))
        self.assertEqual(update.update(root, sub, self.gh.url, "HEAD"), "updated")
        self.assertFalse((alone.parent / "README.md").exists(), "nothing is written outside the goldfish folder")
        self.assertFalse((alone / "README.md").exists())
        self.assertTrue((alone / "static/index.html").exists())
        self.assertEqual(update.install_root(self.root / "goldfish"), (self.root, ""))

    def test_git_checkout_is_not_overwritten(self):
        (self.root / ".git").mkdir()
        self.assertEqual(self.run_update(), "git")
        self.assertFalse((self.root / update.MANIFEST).exists())
        self.assertFalse([h for h in self.gh.hits if "archive" in h])

    def test_offline_still_starts(self):
        env = dict(os.environ, GOLDFISH_UPDATE_REPO="http://127.0.0.1:1/none")
        r = subprocess.run([sys.executable, str(self.root / "goldfish" / "update.py")], env=env, capture_output=True, text=True, timeout=60)
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertIn("Starting the version you have", r.stdout)
        r = subprocess.run([sys.executable, str(self.root / "goldfish" / "update.py"), "--no-update"], env=env, capture_output=True, text=True, timeout=60)
        self.assertIn("Skipped", r.stdout)

    def test_update_then_server_serves_the_new_files(self):
        """The whole launch: what start.bat does, minus the .bat itself."""
        v2 = dict(BASE)
        v2["goldfish/static/index.html"] = b"<html>v2</html>"
        self.gh.zips[SHA2] = make_zip(v2)
        self.gh.head = SHA2
        env = dict(os.environ, GOLDFISH_UPDATE_REPO=self.gh.url)
        r = subprocess.run([sys.executable, "update.py"], cwd=self.root / "goldfish", env=env, capture_output=True, text=True, timeout=60)
        self.assertIn("Updated", r.stdout, r.stdout + r.stderr)
        port = 8791
        srv = subprocess.Popen([sys.executable, "server.py", "--no-browser", "--no-update", "--port", str(port), "--data-dir", str(self.tmp / "none")],
                               cwd=self.root / "goldfish", stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        try:
            body = None
            for _ in range(50):
                try:
                    body = urllib.request.urlopen("http://127.0.0.1:%d/" % port, timeout=2).read()
                    break
                except Exception:
                    time.sleep(0.2)
            self.assertEqual(body, b"<html>v2</html>")
            st = json.loads(urllib.request.urlopen("http://127.0.0.1:%d/api/status" % port, timeout=2).read())
            self.assertIn("ok", st)
        finally:
            srv.terminate()
            srv.wait(timeout=10)


class RealAppTests(unittest.TestCase):
    def test_update_bundle_is_what_the_updater_accepts(self):
        """tools/make-update-bundle.py (run by pages.yml) on this checkout: a manifest the updater validates and a zip it installs."""
        out = Path(tempfile.mkdtemp(prefix="goldfish-bundle-"))
        dest = Path(tempfile.mkdtemp(prefix="goldfish-install-"))
        try:
            subprocess.run([sys.executable, str(REPO_ROOT / "tools" / "make-update-bundle.py"), str(out)], check=True, capture_output=True, timeout=300)
            srv_dir = out.parent / (out.name + "-site")
            (srv_dir / "update").mkdir(parents=True)
            for n in ("manifest.json", "app.zip"):
                shutil.copy(out / n, srv_dir / "update" / n)
            gh = FakeGitHub()
            gh.site = {"update/" + n: (out / n).read_bytes() for n in ("manifest.json", "app.zip")}
            os.environ["NO_PROXY"] = os.environ["no_proxy"] = "127.0.0.1,localhost"
            try:
                m = update.site_latest(gh.site_url)
                self.assertRegex(m["sha"], r"^[0-9a-f]{40}$")
                self.assertLess(m["bytes"], 60 * 1024 * 1024, "keep the zip small")
                self.assertEqual(update.update(dest, "", "http://127.0.0.1:1/none", "HEAD", gh.site_url), "updated")
            finally:
                gh.close()
                shutil.rmtree(srv_dir, ignore_errors=True)
            for f in ("start.bat", "goldfish/server.py", "goldfish/update.py", "goldfish/static/index.html", "goldfish/static/sw.js"):
                self.assertTrue((dest / f).is_file(), f)
            self.assertFalse((dest / "tests").exists() or (dest / "docs").exists(), "tests and docs are not part of the update")
            self.assertEqual(json.loads((dest / update.MANIFEST).read_text())["sha"], m["sha"])
        finally:
            shutil.rmtree(out, ignore_errors=True)
            shutil.rmtree(dest, ignore_errors=True)


    def test_real_app_files_are_served(self):
        """The real goldfish folder starts and serves every file the service worker lists."""
        port = 8792
        srv = subprocess.Popen([sys.executable, "server.py", "--no-browser", "--port", str(port), "--data-dir", str(REPO_ROOT / "no-such-folder")],
                               cwd=REPO_ROOT / "goldfish", stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        try:
            opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
            html = None
            for _ in range(50):
                try:
                    html = opener.open("http://127.0.0.1:%d/" % port, timeout=2).read().decode()
                    break
                except Exception:
                    time.sleep(0.2)
            self.assertTrue(html and "<script" in html)
            import re
            sw = (REPO_ROOT / "goldfish/static/sw.js").read_text()
            shell = re.findall(r"'([^']+)'", sw.split("const SHELL = [")[1].split("];")[0])
            self.assertGreater(len(shell), 10)
            for f in shell:
                res = opener.open("http://127.0.0.1:%d/%s" % (port, f.lstrip("./")), timeout=5)
                self.assertEqual(res.status, 200, f)
                if f.endswith(".js"):
                    self.assertTrue(res.headers["Content-Type"].startswith("text/javascript"), f)
            # a missing file (a deck with no plan file) is a real 404 answer, not a dropped connection the browser reports as a network error
            with self.assertRaises(urllib.error.HTTPError) as cm:
                opener.open("http://127.0.0.1:%d/data/plans/no-such-deck.json" % port, timeout=5)
            self.assertEqual(cm.exception.code, 404)
        finally:
            srv.terminate()
            srv.wait(timeout=10)

    def test_every_file_can_exist_on_windows(self):
        """A file named con.json (or with ? : * in its name) breaks both git and the zip on Windows."""
        files = subprocess.run(["git", "ls-files"], cwd=REPO_ROOT, capture_output=True, text=True).stdout.split("\n")
        files = [f for f in files if f] or [str(p.relative_to(REPO_ROOT)).replace(os.sep, "/") for p in (REPO_ROOT / "goldfish").rglob("*") if p.is_file()]
        self.assertGreater(len(files), 50)
        for f in files:
            update.safe_rel(f)
        for bad in ("goldfish/static/data/sets/con.json", "a/NUL", "a/com1.txt", "a/b?.js", "a/trailing."):
            with self.assertRaises(RuntimeError):
                update.safe_rel(bad)

    def test_shell_files_are_in_the_download(self):
        """Every file sw.js caches for offline use is tracked in git, so the update zip brings it to the PC."""
        import re
        sw = (REPO_ROOT / "goldfish/static/sw.js").read_text()
        shell = [f for f in re.findall(r"'([^']+)'", sw.split("const SHELL = [")[1].split("];")[0]) if f != "./"]
        tracked = set(subprocess.run(["git", "ls-files", "goldfish/static"], cwd=REPO_ROOT, capture_output=True, text=True).stdout.split())
        if not tracked:
            self.skipTest("not a git checkout")
        for f in ("remote.js",):          # qr.js is gone: Play a friend is same-Wi-Fi only (no QR codes)
            self.assertIn(f, shell)
        self.assertEqual([f for f in shell if "goldfish/static/" + f not in tracked], [])

    def test_types_do_not_depend_on_the_windows_registry(self):
        """Windows can register .js as text/plain; the browser then refuses the service worker and worker.js."""
        import mimetypes
        spec = importlib.util.spec_from_file_location("gfserver", REPO_ROOT / "goldfish" / "server.py")
        server = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(server)
        saved = mimetypes.types_map.get(".js")
        mimetypes.add_type("text/plain", ".js")
        try:
            self.assertTrue(server.content_type("static/sw.js").startswith("text/javascript"))
        finally:
            mimetypes.add_type(saved or "text/javascript", ".js")
        self.assertEqual(server.content_type("manifest.webmanifest"), "application/manifest+json")
        self.assertEqual(server.content_type("x.unknownext"), "application/octet-stream")

    def test_launchers_run_the_updater_first(self):
        for bat in ("goldfish/start.bat", "goldfish/start-lan.bat"):
            text = (REPO_ROOT / bat).read_text()
            line = [l for l in text.splitlines() if "update.py %*" in l]
            self.assertEqual(len(line), 1, bat)
            self.assertLess(line[0].index("update.py %*"), line[0].index("server.py"), bat)
            self.assertIn("exit /b", line[0], bat + ": update, start and exit must be one line (the update can replace the file)")
        self.assertIn('goldfish\\start.bat" %* & exit /b', (REPO_ROOT / "start.bat").read_text())


if __name__ == "__main__":
    unittest.main(verbosity=2)
