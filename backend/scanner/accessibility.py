from playwright.sync_api import sync_playwright
from pytest_playwright_axe import Axe


def scan_website(url: str):
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)

        page = browser.new_page()
        page.goto(url, wait_until="networkidle")

        axe = Axe()
        results = axe.run(page)

        violations = []

        for violation in results["violations"]:
            violations.append({
                "id": violation["id"],
                "impact": violation["impact"],
                "description": violation["description"],
                "help": violation["help"],
                "helpUrl": violation["helpUrl"],
                "nodes": [
                    {
                        "html": node["html"],
                        "target": node["target"]
                    }
                    for node in violation["nodes"]
                ]
            })

        response = {
            "url": url,
            "title": page.title(),
            "violations": violations,
            "passes": results["passes"],
            "incomplete": results["incomplete"],
            "status": "completed"
        }

        browser.close()

        return response