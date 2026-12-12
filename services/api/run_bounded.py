"""Run one experiment with a wall-time limit and a free-RAM stop condition."""
import argparse
import os
from pathlib import Path
import subprocess
import sys
import time
import psutil

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--seconds", type=int, default=180)
parser.add_argument("command", nargs=argparse.REMAINDER)
args = parser.parse_args()
if not args.command or not 1 <= args.seconds <= 600:
    parser.error("Supply an experiment script and a limit between 1 and 600 seconds.")
script = Path(args.command[0]).resolve()
if script.parent != Path(__file__).parent.resolve() or script.suffix != ".py":
    parser.error("Choose a Python experiment in the service directory.")
started = time.monotonic()
environment = dict(os.environ, OMP_NUM_THREADS="1", MKL_NUM_THREADS="2", OPENBLAS_NUM_THREADS="2")
process = subprocess.Popen([sys.executable, str(script), *args.command[1:]],
                           stdout=subprocess.PIPE, stderr=subprocess.STDOUT, env=environment)
reason = None
checks = 0
while True:
    try:
        output, _ = process.communicate(timeout=1)
        break
    except subprocess.TimeoutExpired:
        checks += 1
        if psutil.virtual_memory().available < 1.5 * 1024**3:
            reason = "Stopped this experiment because free RAM fell below 1.5 GB."
        elif time.monotonic() - started > args.seconds:
            reason = "Stopped this experiment at its configured time limit."
        if checks % 5 == 0:
            try:
                usage = subprocess.run(
                    ["nvidia-smi", "--query-gpu=memory.used", "--format=csv,noheader,nounits"],
                    capture_output=True, text=True, timeout=3, check=True,
                )
                if int(usage.stdout.splitlines()[0].strip()) > 3700:
                    reason = "Stopped this experiment to preserve GPU memory for the desktop."
            except (OSError, ValueError, subprocess.SubprocessError, IndexError):
                pass
        if reason:
            try:
                for child in psutil.Process(process.pid).children(recursive=True):
                    try:
                        child.terminate()
                    except psutil.NoSuchProcess:
                        pass
            except psutil.NoSuchProcess:
                pass
            process.terminate()
            try:
                output, _ = process.communicate(timeout=5)
            except subprocess.TimeoutExpired:
                process.kill()
                output, _ = process.communicate()
            break
sys.stdout.buffer.write(output)
if reason:
    print(reason, flush=True)
sys.exit(124 if reason else process.returncode)
