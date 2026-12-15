"""Smoke test the built UI in an isolated browser; no API credentials required."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import threading

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check(page):
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.set_default_timeout(5000)
    page.goto(f'http://127.0.0.1:{server.server_port}')
    page.locator('.art').wait_for()
    for width, height in [(760, 550), (1024, 650), (1081, 720), (1320, 842), (1920, 1080), (1400, 900)]:
        page.set_viewport_size({'width': width, 'height': height})
        page.get_by_text('六线谱', exact=True).click()
        overflow = page.locator('html, .studio, header, main, .tabs, footer, .inspector, nav').evaluate_all(
            'els => els.filter(e => e.scrollWidth > e.clientWidth+1).map(e => [e.tagName, e.scrollWidth, e.clientWidth])')
        assert not overflow, (width, overflow)
        heights = page.locator('.tab').first.locator('div').evaluate_all('els => els.map(e => e.clientHeight)')
        assert len(heights) == 6 and min(heights) >= 14 and min(heights) == max(heights), heights
        page.get_by_text('弹唱谱', exact=True).click()
        print('Layout OK:', width, height)
    def export(option):
        page.get_by_text('导出', exact=True).click()
        with page.expect_download() as d:
            page.locator('.option').filter(has_text=option).click()
        return d.value.path().read_bytes()
    data = export('标准 MIDI')
    assert data[:4] == b'MThd' and data.count(b'MTrk') == 2
    page.get_by_text('新建作品', exact=True).click()
    original = '下雨的街口，我等你经过。路灯还亮着，天就快亮了。'
    page.locator('input[type=file]').set_input_files({'name': 'notes.txt', 'mimeType': 'text/plain', 'buffer': original.encode()})
    page.get_by_text('生成弹唱谱', exact=True).click()
    page.get_by_label('第 1 小节歌词').fill('街口的雨停了')
    page.locator('.chord').first.click()
    page.locator('.picker button').filter(has_text='Cmaj7').click()
    page.get_by_text('练习室', exact=True).first.click()
    page.get_by_text('0.75×', exact=True).click()
    page.get_by_label('循环起点').select_option('2')
    page.get_by_label('循环终点').select_option('3')
    page.get_by_role('button', name='播放', exact=True).click()
    page.wait_for_function('Number(document.querySelector(".scrub input").value)>4.15')
    page.get_by_role('button', name='暂停', exact=True).click()
    raw = export('SongForge 工程')
    project = json.loads(raw)
    assert project['source'] == original and project['bpm'] == 72
    assert project['lines'][0]['chord'] == 'Cmaj7'
    page.get_by_text('新建作品', exact=True).click()
    page.locator('input[type=file]').set_input_files({'name': 'draft.songforge', 'mimeType': 'application/json', 'buffer': raw})
    page.wait_for_function('document.querySelectorAll(".projects button").length===5')
    page.reload()
    assert page.get_by_label('第 1 小节歌词').input_value() == '街口的雨停了'
    assert not errors, errors
    print('OK: MIDI, import, editing, practice, audio clock, project round-trip, reload')


if __name__ == '__main__':
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=ROOT / 'frontend/dist')) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as pw:
                browser = pw.chromium.launch()
                check(browser.new_page())
                browser.close()
        finally:
            server.shutdown()
