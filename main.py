import socket
import threading
import webview
from server import app


class Api:
    def pick_folder(self):
        result = webview.windows[0].create_file_dialog(webview.FOLDER_DIALOG)
        return result[0] if result else None


def find_free_port() -> int:
    with socket.socket() as s:
        s.bind(('', 0))
        return s.getsockname()[1]


if __name__ == '__main__':
    port = find_free_port()
    t = threading.Thread(
        target=lambda: app.run(port=port, debug=False, use_reloader=False),
        daemon=True,
    )
    t.start()

    webview.create_window(
        '论文管理', f'http://localhost:{port}',
        js_api=Api(), width=1440, height=900, min_size=(900, 600),
    )
    webview.start()
