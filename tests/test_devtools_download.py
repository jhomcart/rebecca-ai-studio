import hashlib
import json
import importlib.util
import io
from pathlib import Path
from types import SimpleNamespace
import tempfile
import unittest
from unittest.mock import patch
import urllib.error

spec = importlib.util.spec_from_file_location('download_devtools', Path(__file__).parents[1] / 'tools' / 'prepare_devtools.py')
devtools = importlib.util.module_from_spec(spec)
spec.loader.exec_module(devtools)


class PinnedDownloadTests(unittest.TestCase):
    def test_missing_primary_uses_first_mirror_only_for_identical_pinned_bytes(self):
        data = b'pinned bytes'
        with tempfile.TemporaryDirectory() as directory:
            dest = Path(directory) / 'input.deb'
            url = devtools.POOL_URL + 'pool/input.deb'
            with patch.object(
                devtools.urllib.request,
                'urlopen',
                side_effect=[
                    urllib.error.HTTPError(url, 404, 'missing', {}, None),
                    io.BytesIO(data),
                ],
            ) as request:
                devtools.download(url, dest, hashlib.sha256(data).hexdigest())
                self.assertEqual(dest.read_bytes(), data)
                self.assertIn('packages-cf.termux.dev', request.call_args_list[1].args[0].full_url)
                self.assertEqual(request.call_args_list[0].args[0].get_header('User-agent'), 'curl/8.22.0')

    def test_wrong_mirror_bytes_are_never_cached(self):
        with tempfile.TemporaryDirectory() as directory:
            dest = Path(directory) / 'input.deb'
            url = devtools.POOL_URL + 'pool/input.deb'

            def response_for(candidate, timeout=180):
                candidate_url = candidate.full_url
                if candidate_url == url:
                    raise urllib.error.HTTPError(candidate_url, 404, 'missing', {}, None)
                if 'packages-cf.termux.dev' in candidate_url:
                    return io.BytesIO(b'wrong')
                raise urllib.error.HTTPError(candidate_url, 404, 'missing', {}, None)

            with patch.object(devtools.urllib.request, 'urlopen', side_effect=response_for):
                with self.assertRaises(devtools.PackagingError):
                    devtools.download(url, dest, hashlib.sha256(b'right').hexdigest())
            self.assertFalse(dest.exists())
            self.assertFalse(dest.with_suffix('.deb.partial').exists())

    def test_configured_mwt_pool_falls_back_to_official_pool_and_checks_size(self):
        data = b"pinned mirror bytes"
        url = "https://mirror.mwt.me/termux/main/pool/input.deb"
        pool = "https://mirror.mwt.me/termux/main/"
        with tempfile.TemporaryDirectory() as directory:
            dest = Path(directory) / "input.deb"
            with patch.object(
                devtools.urllib.request,
                "urlopen",
                side_effect=[
                    urllib.error.HTTPError(url, 404, "missing", {}, None),
                    io.BytesIO(data),
                ],
            ) as request:
                devtools.download(url, dest, hashlib.sha256(data).hexdigest(), len(data), pool)
            self.assertEqual(dest.read_bytes(), data)
            self.assertIn("packages.termux.dev", request.call_args_list[1].args[0].full_url)

    def test_download_rejects_wrong_published_size_even_when_hash_matches(self):
        data = b"valid bytes but wrong declared size"
        with tempfile.TemporaryDirectory() as directory:
            dest = Path(directory) / "input.deb"
            with patch.object(devtools.urllib.request, "urlopen", return_value=io.BytesIO(data)):
                with self.assertRaisesRegex(devtools.PackagingError, "size mismatch"):
                    devtools.download(
                        "https://example.test/input.deb",
                        dest,
                        hashlib.sha256(data).hexdigest(),
                        len(data) + 1,
                    )
            self.assertFalse(dest.exists())
            self.assertFalse(dest.with_suffix(".deb.partial").exists())

    def test_ca_certificates_payload_uses_recipe_pinned_source(self):
        data = b"-----BEGIN CERTIFICATE-----\nfixture\n"
        digest = hashlib.sha256(data).hexdigest()
        package = {
            "name": "ca-certificates",
            "sources": [{"url": "https://curl.se/ca/cacert-2026-08-13.pem", "sha256": digest}],
        }
        with tempfile.TemporaryDirectory() as directory:
            original_cache = devtools.CACHE_DIR
            devtools.CACHE_DIR = Path(directory)
            try:
                def write_pinned_source(url, destination, expected):
                    self.assertEqual(url, package["sources"][0]["url"])
                    self.assertEqual(expected, digest)
                    destination.parent.mkdir(parents=True, exist_ok=True)
                    destination.write_bytes(data)
                with patch.object(devtools, "download", side_effect=write_pinned_source):
                    relative, payload = devtools.ca_certificates_payload(package)
                self.assertEqual(relative, "etc/tls/cert.pem")
                self.assertEqual(payload, data)
            finally:
                devtools.CACHE_DIR = original_cache

    def test_ca_certificates_rejects_unapproved_source(self):
        package = {"name": "ca-certificates", "sources": [{"url": "https://example.com/ca.pem", "sha256": "0" * 64}]}
        with self.assertRaisesRegex(devtools.PackagingError, "approved pinned curl CA bundle"):
            devtools.ca_certificates_payload(package)

    def test_libcxx_payload_extracts_only_recipe_pinned_ndk_library(self):
        data = b"\x7fELF" + b"fixture"
        package = {
            "name": "libc++",
            "sources": [{
                "url": "https://dl.google.com/android/repository/android-ndk-r29-linux.zip",
                "sha256": "4abbbcdc842f3d4879206e9695d52709603e52dd68d3c1fff04b3b5e7a308ecf",
            }],
        }
        with tempfile.TemporaryDirectory() as directory:
            original_cache = devtools.CACHE_DIR
            devtools.CACHE_DIR = Path(directory)
            try:
                def write_pinned_archive(url, destination, expected):
                    self.assertEqual(url, package["sources"][0]["url"])
                    self.assertEqual(expected, package["sources"][0]["sha256"])
                    destination.parent.mkdir(parents=True, exist_ok=True)
                    with devtools.zipfile.ZipFile(destination, "w") as archive:
                        archive.writestr(
                            "android-ndk-r29/toolchains/llvm/prebuilt/linux-x86_64/sysroot/usr/lib/aarch64-linux-android/libc++_shared.so",
                            data,
                        )
                with patch.object(devtools, "download", side_effect=write_pinned_archive):
                    relative, payload = devtools.libcxx_payload(package)
                self.assertEqual(relative, "lib/libc++_shared.so")
                self.assertEqual(payload, data)
            finally:
                devtools.CACHE_DIR = original_cache

    def test_libcxx_rejects_unpinned_ndk_source(self):
        package = {"name": "libc++", "sources": [{"url": "https://example.com/ndk.zip", "sha256": "0" * 64}]}
        with self.assertRaisesRegex(devtools.PackagingError, "official Android NDK archive"):
            devtools.libcxx_payload(package)

    def test_align_app_libcxx_uses_pinned_termux_runtime_when_codex_compatible(self):
        required = "_ZNSt6__ndk113__hash_memoryEPKvm"
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            app_cpp = root / "libc++_shared.so"
            codex = root / "libcodex.so"
            host = root / "libcodexmodehostx.so"
            app_cpp.write_bytes(b"old")
            codex.write_bytes(b"runtime")
            host.write_bytes(b"host")
            current = SimpleNamespace(dynamic_symbols=[SimpleNamespace(name=required, exported=True)], libraries=[])
            replacement = SimpleNamespace(dynamic_symbols=[SimpleNamespace(name=required, exported=True)], libraries=[])
            runtime = SimpleNamespace(
                dynamic_symbols=[SimpleNamespace(name=required, imported=True)],
                libraries=["libc++_shared.so"],
            )
            def parse(value):
                if isinstance(value, list):
                    return replacement
                if value == str(app_cpp):
                    return current
                return runtime
            fake_lief = SimpleNamespace(parse=parse)
            devtools.align_app_libcxx(app_cpp, b"new-pinned-runtime", (codex, host), fake_lief)
            self.assertEqual(app_cpp.read_bytes(), b"new-pinned-runtime")

    def test_align_app_libcxx_rejects_incompatible_codex_runtime_without_replacing(self):
        required = "_ZNSt6__ndk113__hash_memoryEPKvm"
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            app_cpp = root / "libc++_shared.so"
            codex = root / "libcodex.so"
            host = root / "libcodexmodehostx.so"
            app_cpp.write_bytes(b"old")
            codex.write_bytes(b"runtime")
            host.write_bytes(b"host")
            current = SimpleNamespace(dynamic_symbols=[SimpleNamespace(name=required, exported=True)], libraries=[])
            replacement = SimpleNamespace(dynamic_symbols=[], libraries=[])
            runtime = SimpleNamespace(
                dynamic_symbols=[SimpleNamespace(name=required, imported=True)],
                libraries=["libc++_shared.so"],
            )
            def parse(value):
                if isinstance(value, list):
                    return replacement
                if value == str(app_cpp):
                    return current
                return runtime
            fake_lief = SimpleNamespace(parse=parse)
            with self.assertRaisesRegex(devtools.PackagingError, "incompatible with Codex runtime imports"):
                devtools.align_app_libcxx(app_cpp, b"new-pinned-runtime", (codex, host), fake_lief)
            self.assertEqual(app_cpp.read_bytes(), b"old")


    def test_write_lock_uses_local_index_and_configured_mirror_urls(self):
        raw_index = b"Package: fixture\nVersion: 1\n"
        record = {
            "Architecture": "all",
            "Version": "1",
            "Filename": "pool/main/f/fixture/fixture_1_all.deb",
            "SHA256": "a" * 64,
            "Size": "123",
        }
        mirror_index = "https://mirror.example/termux/main/dists/stable/main/binary-aarch64/Packages"
        mirror_pool = "https://mirror.example/termux/main/"
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            local_index = root / "Packages"
            local_index.write_bytes(raw_index)
            output_lock = root / "devtools-lock.json"

            def write_recipe_archive(url, destination, expected_sha256=None):
                self.assertIn("termux-packages/tar.gz/", url)
                destination.parent.mkdir(parents=True, exist_ok=True)
                destination.write_bytes(b"pinned recipe archive")

            with patch.object(devtools, "LOCK_PATH", output_lock), \
                 patch.object(devtools, "parse_control", return_value={"fixture": record}), \
                 patch.object(devtools, "resolve_packages", return_value=["fixture"]), \
                 patch.object(devtools, "recipe_metadata", return_value={"sources": [], "sourceArchiveStatus": "local"}), \
                 patch.object(devtools, "download", side_effect=write_recipe_archive) as download:
                lock = devtools.write_lock(
                    local_index,
                    "b" * 40,
                    index_url=mirror_index,
                    pool_url=mirror_pool,
                )

            self.assertEqual(download.call_count, 1)
            self.assertEqual(lock["index"]["url"], mirror_index)
            self.assertEqual(lock["index"]["sha256"], hashlib.sha256(raw_index).hexdigest())
            self.assertEqual(lock["poolUrl"], mirror_pool)
            self.assertEqual(lock["packages"][0]["sha256"], "a" * 64)
            self.assertEqual(json.loads(output_lock.read_text())["poolUrl"], mirror_pool)
