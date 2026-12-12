from types import SimpleNamespace
import unittest
from unittest.mock import patch
import runtime_policy


class RuntimeTests(unittest.TestCase):
    def test_low_memory_prevents_cuda_import(self):
        memory = SimpleNamespace(available=1024)
        with patch("psutil.virtual_memory", return_value=memory):
            with self.assertRaisesRegex(RuntimeError, "Insufficient free RAM"):
                runtime_policy.require_gpu()

    def test_cpu_runtime_never_falls_back(self):
        cpu = SimpleNamespace(is_compiled_with_cuda=lambda: False)
        memory = SimpleNamespace(available=8 * 1024**3)
        with patch.dict("sys.modules", {"paddle": cpu}), patch("psutil.virtual_memory", return_value=memory):
            with self.assertRaisesRegex(RuntimeError, "CPU fallback is disabled"):
                runtime_policy.require_gpu()
