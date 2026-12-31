"""Optional browser smoke test with a fully local mocked API.

Install: python -m pip install playwright; python -m playwright install chromium
Run: python tests/browser_smoke.py
To use system Chromium, set WORD_GOLF_CHROMIUM to its executable path.
Tests frontend submit lifecycle; the server APIs have separate Node tests.
"""
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
HTML = (PUBLIC / "index.html").read_text(encoding="utf-8").replace(
    '<script type="module" src="/app.js"></script>', ""
).replace('<link rel="stylesheet" href="/styles.css" defer>', "")
GAME = (PUBLIC / "game.js").read_text(encoding="utf-8").replace(
    "export const ", "const "
).replace("export function ", "function ")
APP = (PUBLIC / "app.js").read_text(encoding="utf-8").replace(
    "import {normalize,validate,yards,scoreLabel,zone,landing,newHole,applyShot,recover,shareText} from './game.js';", ""
)

MOCK_API = """() => {
  window.fetch = async (url, options) => {
    const payload = options?.body ? JSON.parse(options.body) : {};
    if (String(url).startsWith('/api/course')) return {ok:true, json:async()=>({
      courseId:'demo-2026-12-30-fixture-v1', date:'2026-12-30',
      mode:'synthetic-fixture', scoringVersion:'fixture-v1', holes:[{
        id:'h1', courseId:'demo-2026-12-30-fixture-v1', number:1,
        scoringVersion:'fixture-v1', par:4, startWord:'mountain',
        startYards:250, startRank:100, vocabSize:250, hint:'A natural phenomenon'
      }]
    })};
    if (payload.word === 'error') return {ok:false, json:async()=>({message:'Test API failure'})};
    const rank = payload.word === 'volcano' ? 0 : payload.word === 'lava' ? 10 : 220;
    return {ok:true, json:async()=>({accepted:true, word:payload.word,
      rank, yards:rank===0?0:rank===10?100:340, solved:rank===0})};
  };
}"""


def main():
    with sync_playwright() as playwright:
        kwargs = {"headless": True, "args": ["--no-sandbox"]}
        if os.environ.get("WORD_GOLF_CHROMIUM"):
            kwargs["executable_path"] = os.environ["WORD_GOLF_CHROMIUM"]
        browser = playwright.chromium.launch(**kwargs)
        try:
            for width in (320, 375, 390, 768):
                page = browser.new_page(viewport={"width": width, "height": 812})
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                page.set_content(HTML)
                page.evaluate(MOCK_API)
                page.add_script_tag(content=GAME + "\n" + APP)
                page.wait_for_function("document.getElementById('courseDate').textContent.includes('2026')")
                inp = page.locator("#guessInput")
                assert inp.is_enabled(), f"initial input disabled at {width}px"
                inp.fill("lava")
                inp.press("Enter")
                page.wait_for_function("document.getElementById('historyCount').textContent.includes('1 SHOT')")
                assert inp.is_enabled(), f"input stuck disabled after first shot at {width}px"
                assert page.locator("#shootButton").is_enabled()
                inp.fill("ocean")
                page.locator("#shootButton").click()
                page.wait_for_function("document.getElementById('historyCount').textContent.includes('2 SHOTS')")
                assert inp.is_enabled(), f"input stuck disabled after second shot at {width}px"
                inp.fill("error")
                inp.press("Enter")
                page.wait_for_function("document.getElementById('feedback').textContent.includes('Test API failure')")
                assert inp.is_enabled(), f"input disabled after API error at {width}px"
                assert len(page.locator("#history li").all()) == 2
                assert not errors, f"browser exceptions at {width}px: {errors}"
                print(f"PASS {width}px: two shots and API-error recovery")
                page.close()
        finally:
            browser.close()


if __name__ == "__main__":
    main()
