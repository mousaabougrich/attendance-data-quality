"""GPU-only inference policy for this 4 GB development laptop."""
import atexit
import os
from pathlib import Path

_lock = None


def acquire_inference_slot():
    global _lock
    if _lock is None:
        import msvcrt
        path = Path(__file__).parent / ".tools" / "inference.lock"
        path.parent.mkdir(exist_ok=True)
        handle = path.open("a+b")
        handle.seek(0)
        if path.stat().st_size == 0:
            handle.write(b"0")
            handle.flush()
        handle.seek(0)
        try:
            msvcrt.locking(handle.fileno(), msvcrt.LK_NBLCK, 1)
        except OSError:
            handle.close()
            raise RuntimeError("Another inference process is active. Run one model at a time.") from None
        _lock = handle
        atexit.register(handle.close)


def require_gpu(minimum_ram_gb=2):
    os.environ["OMP_NUM_THREADS"] = "1"
    os.environ["MKL_NUM_THREADS"] = "2"
    os.environ["OPENBLAS_NUM_THREADS"] = "2"
    os.environ.setdefault("FLAGS_allocator_strategy", "auto_growth")
    os.environ.setdefault("FLAGS_gpu_memory_limit_mb", "3000")
    import psutil
    if psutil.virtual_memory().available < minimum_ram_gb * 1024**3:
        raise RuntimeError("Insufficient free RAM for this model. Inference was not started.")
    import paddle
    if not paddle.is_compiled_with_cuda() or paddle.device.cuda.device_count() < 1:
        raise RuntimeError("GPU inference requires the CUDA environment. CPU fallback is disabled.")
    acquire_inference_slot()
    paddle.set_device("gpu:0")
    return "gpu:0"
