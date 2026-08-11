from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from playwright.sync_api import (
    sync_playwright,
    TimeoutError as PlaywrightTimeoutError
)


app = FastAPI(title="AccessLens API")


# --------------------------------------------------
# CORS
# --------------------------------------------------

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --------------------------------------------------
# Request model
# --------------------------------------------------

class ScanRequest(BaseModel):
    url: str


# --------------------------------------------------
# Home
# --------------------------------------------------

@app.get("/")
def root():
    return {
        "message": "AccessLens API is running"
    }


# --------------------------------------------------
# Website Scanner
# --------------------------------------------------

@app.post("/scan")
def scan_website(request: ScanRequest):

    url = request.url.strip()

    if not url:
        raise HTTPException(
            status_code=400,
            detail="URL is required"
        )

    # Automatically add HTTPS
    if not url.startswith(("http://", "https://")):
        url = "https://" + url

    print(f"Starting scan: {url}")

    try:

        with sync_playwright() as p:

            # --------------------------------------------------
            # Launch Chromium
            # --------------------------------------------------

            browser = p.chromium.launch(
                headless=True
            )

            # IMPORTANT:
            # bypass_csp=True allows AccessLens to inject
            # axe-core even when the website has a strict
            # Content Security Policy.
            context = browser.new_context(
                viewport={
                    "width": 1440,
                    "height": 900
                },
                bypass_csp=True
            )

            page = context.new_page()

            print("Browser started")

            # --------------------------------------------------
            # Load website
            # --------------------------------------------------

            # Do NOT use networkidle.
            # Modern websites may continuously make requests.
            page.goto(
                url,
                wait_until="domcontentloaded",
                timeout=30000
            )

            print("Page loaded")

            # Allow JavaScript-heavy pages to render
            page.wait_for_timeout(3000)

            # --------------------------------------------------
            # Inject axe-core
            # --------------------------------------------------

            page.add_script_tag(
                url=(
                    "https://cdnjs.cloudflare.com/ajax/libs/"
                    "axe-core/4.10.2/axe.min.js"
                )
            )

            page.wait_for_timeout(500)

            print("axe-core loaded")

            # --------------------------------------------------
            # Run accessibility analysis
            # --------------------------------------------------

            axe_results = page.evaluate(
                """
                async () => {
                    return await window.axe.run(document);
                }
                """
            )

            print("Accessibility scan completed")

            # --------------------------------------------------
            # Get page information
            # --------------------------------------------------

            title = page.title()

            # Close browser
            context.close()
            browser.close()

            # --------------------------------------------------
            # Return results
            # --------------------------------------------------

            return {
                "url": url,
                "title": title,

                "violations": axe_results.get(
                    "violations",
                    []
                ),

                "passes": axe_results.get(
                    "passes",
                    []
                ),

                "incomplete": axe_results.get(
                    "incomplete",
                    []
                ),

                "inapplicable": axe_results.get(
                    "inapplicable",
                    []
                )
            }

    except PlaywrightTimeoutError:

        print("SCAN ERROR: Website timeout")

        raise HTTPException(
            status_code=504,
            detail=(
                "The website took too long to load. "
                "It may be heavily JavaScript-based "
                "or blocking automated browsers."
            )
        )

    except Exception as e:

        print("SCAN ERROR:", repr(e))

        raise HTTPException(
            status_code=500,
            detail=str(e)
        )