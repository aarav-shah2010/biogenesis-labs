"""Start a local-only BioGenesis Labs server from the offline bundle."""
from argparse import ArgumentParser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Timer
import webbrowser

parser = ArgumentParser(description=__doc__)
parser.add_argument("--port", type=int, default=4176)
parser.add_argument("--no-open", action="store_true", help="Print the URL without opening a browser.")
args = parser.parse_args()
home = Path(__file__).resolve().parent
site = home / "site"
if not site.is_dir():
    site = home.parent / "dist"
if not (site / "index.html").is_file():
    parser.error("Built site was not found. Extract the whole ZIP or run npm run build in the source project.")
try:
    server = ThreadingHTTPServer(("127.0.0.1", args.port), partial(SimpleHTTPRequestHandler, directory=str(site)))
except OSError as exception:
    parser.error(f"Port {args.port} is unavailable. Choose another with --port. ({exception})")
address = f"http://127.0.0.1:{server.server_port}/"
with server:
    print(f"BioGenesis Labs is ready at {address} Press Ctrl+C to stop.", flush=True)
    if not args.no_open:
        Timer(.4, webbrowser.open, args=[address]).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped BioGenesis Labs.")
