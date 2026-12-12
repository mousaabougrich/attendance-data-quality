"""Verify a CUDA kernel before starting any OCR model."""
from runtime_policy import require_gpu

device = require_gpu()
import paddle
assert paddle.is_compiled_with_cuda()
matrix = paddle.ones([32, 32], dtype="float32")
result = paddle.matmul(matrix, matrix)
assert float(result[0, 0].numpy()) == 32
print(f"CUDA kernel verified on {device}; CPU fallback disabled.")
print(paddle.device.cuda.get_device_name(0))
print(paddle.get_flags(["FLAGS_gpu_memory_limit_mb"]))
