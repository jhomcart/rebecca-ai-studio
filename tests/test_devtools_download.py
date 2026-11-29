import hashlib
import importlib.util
import io
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import urllib.error

spec = importlib.util.spec_from_file_location('download_devtools', Path(__file__).parents[1] / 'tools' / 'prepare_devtools.py')
devtools = importlib.util.module_from_spec(spec)
spec.loader.exec_module(devtools)

class PinnedDownloadTests(unittest.TestCase):
    def test_missing_primary_uses_mirror_only_for_identical_pinned_bytes(self):
        data = b'pinned bytes'
        with tempfile.TemporaryDirectory() as directory:
            dest = Path(directory) / 'input.deb'
            url = devtools.POOL_URL + 'pool/input.deb'
            with patch.object(devtools.urllib.request, 'urlopen', side_effect=[urllib.error.HTTPError(url, 404, 'missing', {}, None), io.BytesIO(data)]) as request:
                devtools.download(url, dest, hashlib.sha256(data).hexdigest())
                self.assertEqual(dest.read_bytes(), data)
                self.assertIn('ro.mirror.flokinet.net', request.call_args_list[1].args[0].full_url)
                self.assertEqual(request.call_args_list[0].args[0].get_header('User-agent'), 'curl/8.22.0')
    def test_wrong_mirror_bytes_are_never_cached(self):
        with tempfile.TemporaryDirectory() as directory:
            dest = Path(directory) / 'input.deb'
            url = devtools.POOL_URL + 'pool/input.deb'
            with patch.object(devtools.urllib.request, 'urlopen', side_effect=[urllib.error.HTTPError(url, 404, 'missing', {}, None), io.BytesIO(b'wrong')]):
                with self.assertRaises(devtools.PackagingError):
                    devtools.download(url, dest, hashlib.sha256(b'right').hexdigest())
            self.assertFalse(dest.exists())
            self.assertFalse(dest.with_suffix('.deb.partial').exists())

    def test_ca_certificates_payload_uses_recipe_pinned_source(self):
        data = b"-----BEGIN CERTIFICATE-----\\nfixture\\n"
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
        data = b"\\x7fELF" + b"fixture"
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
        with self.assertRaisesRegex(devtools.PackagingError, "pinned Termux NDK r29 recipe"):
            devtools.libcxx_payload(package)
