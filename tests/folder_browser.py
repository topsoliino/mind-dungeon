"""Run with Playwright for Python and its Chromium installation."""
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
server = ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=root))
Thread(target=server.serve_forever, daemon=True).start()
try:
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
        page = browser.new_page(viewport={"width": 390, "height": 844}, service_workers="block")
        page.route("**/src/cloud.mjs", lambda route: route.fulfill(content_type="text/javascript", body="""
            export class Cloud {
                async restore() { this.user = {id: 'test'} }
                async getPacks() { return [] }
                async getSave() {
                    return JSON.parse(localStorage.getItem('test-save')) ??
                        {name:'Test', active_pack_ids:['kvt3-konfrontationsverfahren'], progress:{tutorialVersion:99}};
                }
                async updateSave(previous, patch) {
                    const next = {...previous, ...patch};
                    localStorage.setItem('test-save', JSON.stringify(next));
                    return next;
                }
            }
        """))
        page.goto(f"http://127.0.0.1:{server.server_port}/beta/")
        def click(label):
            page.get_by_role("button", name=label, exact=True).click()

        click("Karten")
        for create, name in [("+ Modul erstellen", "Psychologie"), ("+ Veranstaltung erstellen", "Statistik")]:
            click(create)
            field = page.locator(".folder-editor form input")
            field.click()
            page.keyboard.type(name)
            assert field.input_value() == name
            click("Erstellen")
        page.get_by_label("Fragenpaket für Statistik auswählen").select_option(index=1)
        click("+ Hinzufügen")
        assert "1 Paket" in page.locator(".folder-event summary").inner_text()
        page.reload()
        click("Karten")
        assert "1 Paket" in page.locator(".folder-event summary").inner_text()
        browser.close()
finally:
    server.shutdown()
    server.server_close()
