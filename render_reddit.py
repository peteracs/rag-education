"""
render_reddit.py
================
Render rag-market-2026.html into Reddit-ready images with PERFECT, fixed
aspect ratios so the gallery looks uniform when readers swipe.

Outputs (in ./reddit-images/):
  00-master.png           # 3200w retina master (archival, untouched)
  sections/               # per-section PNGs (one per <section>/footer)
  4x5/                    # PRIMARY: 1080x1350 portrait JPEGs (Reddit-uncropped)
    slide-NN.jpg
    retina/slide-NN.jpg   # 2160x2700 (2x)
  1x1/                    # square 1080x1080 JPEGs
    slide-NN.jpg
    retina/slide-NN.jpg   # 2160x2160 (2x)
  cover.jpg               # 1920x1080 hero banner
  full-page.jpg           # 1080w single tall JPEG (for single-image post)
  POST_GUIDE.md

Slice algorithm:
  - Each slide has EXACT target_w x target_h dimensions.
  - Cut points snap to section boundaries inside [0.65*H, 1.0*H] of cursor.
  - If a slide ends before target_h is reached, the bottom is padded with the
    site's dark background so every slide is pixel-uniform.
"""

from playwright.sync_api import sync_playwright
from pathlib import Path
from PIL import Image
import time

ROOT = Path(__file__).parent
HTML = ROOT / "rag-market-2026.html"
OUT = ROOT / "reddit-images"

VIEWPORT_WIDTH = 1600
DEVICE_SCALE = 2                # master rendered at 3200w retina
WAIT_FOR_CHARTS_MS = 3500
BG_COLOR = (5, 6, 11)           # matches body background (#05060B)

# Reddit-optimal aspect ratios. (target_w, target_h) at base resolution; 2x is retina.
RATIOS = {
    "4x5": (1080, 1350),
    "1x1": (1080, 1080),
}

Image.MAX_IMAGE_PIXELS = 250_000_000


# ---------------------------------------------------------------------------
# Step 1 · Render master with Playwright + capture per-section bounding boxes
# ---------------------------------------------------------------------------
def render_master():
    OUT.mkdir(exist_ok=True)
    sections_dir = OUT / "sections"
    sections_dir.mkdir(exist_ok=True)

    file_url = HTML.resolve().as_uri()
    print(f"[render] Loading {file_url}")

    with sync_playwright() as p:
        browser = p.chromium.launch()
        ctx = browser.new_context(
            viewport={"width": VIEWPORT_WIDTH, "height": 1000},
            device_scale_factor=DEVICE_SCALE,
        )
        page = ctx.new_page()

        # Capture JS errors so we know if a chart failed to instantiate.
        js_errors = []
        page.on("pageerror", lambda e: js_errors.append(f"pageerror: {e}"))
        page.on("console", lambda msg: js_errors.append(f"console.{msg.type}: {msg.text}") if msg.type in ("error", "warning") else None)

        page.goto(file_url, wait_until="networkidle")

        # Freeze animations + reveal-on-scroll so screenshots are clean.
        page.add_style_tag(content="""
          .reveal { opacity:1 !important; transform:none !important; }
          .marquee-track, .blob, .pulse-ring { animation: none !important; }
          html { -webkit-font-smoothing: antialiased; }
        """)

        # Force layout pass so Chart.js renders all canvases (each chart with
        # `responsive: true` redraws when entering / leaving viewport).
        page.evaluate("""() => new Promise(r => {
          const total = document.body.scrollHeight; let y = 0;
          const i = setInterval(() => {
            window.scrollBy(0, 600); y += 600;
            if (y >= total) { clearInterval(i); window.scrollTo(0, 0); r(); }
          }, 60);
        })""")

        # Wait for default chart animations (1000 ms) to finish + buffer.
        page.wait_for_timeout(WAIT_FOR_CHARTS_MS)

        # Force every Chart.js instance to commit its final state. We DON'T
        # disable Chart.defaults.animation globally (some chart configs misbehave
        # without an animation frame). Instead we update each instance with mode
        # 'none' which redraws synchronously to the final state.
        n_charts = page.evaluate("""() => {
          if (!window.Chart) return 0;
          const charts = [];
          document.querySelectorAll('canvas').forEach(c => {
            const inst = window.Chart.getChart && window.Chart.getChart(c);
            if (inst) charts.push(inst);
          });
          charts.forEach(c => {
            try {
              c.resize();
              c.update('none');
              c.draw();
            } catch (e) { console.error('chart finalize', e); }
          });
          // Trigger a global resize so any remaining lazy charts paint
          window.dispatchEvent(new Event('resize'));
          return charts.length;
        }""")
        print(f"[render] charts finalized: {n_charts}")
        page.wait_for_timeout(800)

        # Sanity check: log chart canvas pixel coverage (debug, doesn't gate).
        coverage = page.evaluate("""() => {
          const out = {};
          document.querySelectorAll('canvas').forEach(c => {
            try {
              const w = c.width, h = c.height;
              if (!w || !h) { out[c.id || '(noid)'] = `${w}x${h} ZERO`; return; }
              // Sample a 3x3 grid of 60x60 patches
              const ctx = c.getContext('2d');
              const positions = [
                [w*0.15, h*0.20], [w*0.50, h*0.20], [w*0.80, h*0.20],
                [w*0.15, h*0.50], [w*0.50, h*0.50], [w*0.80, h*0.50],
                [w*0.15, h*0.80], [w*0.50, h*0.80], [w*0.80, h*0.80]
              ];
              let total = 0, covered = 0;
              positions.forEach(([x, y]) => {
                const px = Math.max(0, Math.min(w-30, Math.floor(x-15)));
                const py = Math.max(0, Math.min(h-30, Math.floor(y-15)));
                const img = ctx.getImageData(px, py, 30, 30);
                for (let i = 3; i < img.data.length; i += 4) {
                  total++;
                  if (img.data[i] > 0) covered++;
                }
              });
              const pct = ((covered / Math.max(1, total)) * 100).toFixed(1);
              out[c.id || '(noid)'] = `${w}x${h}  cover=${pct}%`;
            } catch (e) { out[c.id || '(noid)'] = 'err: ' + e.message; }
          });
          return out;
        }""")
        for k, v in coverage.items():
            print(f"   canvas {k}: {v}")

        # Detailed canvas/parent diagnostics
        canvas_info = page.evaluate("""() => {
          const out = [];
          document.querySelectorAll('canvas').forEach(c => {
            const inst = window.Chart && window.Chart.getChart(c);
            const cr = c.getBoundingClientRect();
            const p = c.parentElement;
            const pr = p ? p.getBoundingClientRect() : null;
            const ps = p ? getComputedStyle(p) : null;
            out.push({
              id: c.id,
              hasChart: !!inst,
              canvasInternal: c.width + 'x' + c.height,
              canvasDisplay: Math.round(cr.width) + 'x' + Math.round(cr.height),
              parentDisplay: pr ? (Math.round(pr.width) + 'x' + Math.round(pr.height)) : null,
              parentClass: p ? p.className : null,
              parentHeight: ps ? ps.height : null
            });
          });
          return out;
        }""")
        for c in canvas_info:
            print(f"   {c['id']:>16}  chart={c['hasChart']!s:>5}  internal={c['canvasInternal']:<10} display={c['canvasDisplay']:<10} parent={c['parentDisplay']} h={c['parentHeight']}")
        if js_errors:
            print(f"[render] Captured {len(js_errors)} JS errors/warnings:")
            for e in js_errors[:20]:
                print(f"   ! {e}")

        # Capture master full-page screenshot
        master_path = OUT / "00-master.png"
        print("[render] Capturing master full-page screenshot")
        page.screenshot(path=str(master_path), full_page=True, type="png")

        # Pull section metadata (in raw page px, pre-scale)
        sections = page.evaluate("""() => {
          const out = [];
          document.querySelectorAll('section, footer').forEach((el, i) => {
            const r = el.getBoundingClientRect();
            const top = Math.max(0, Math.floor(r.top + window.scrollY));
            out.push({
              idx: i,
              top,
              height: Math.ceil(r.height),
              id: el.id || '',
              heading: ((el.querySelector('h1, h2, h3') || {}).innerText || '').trim()
            });
          });
          return { sections: out, total: document.documentElement.scrollHeight };
        }""")
        browser.close()

    # Filter zero-height
    secs = [s for s in sections["sections"] if s["height"] > 50]
    print(f"[render] Sections: {len(secs)}, page height (raw): {sections['total']}px")
    print(f"[render] Master: {master_path.stat().st_size/1_048_576:.1f} MB")
    return master_path, secs, sections["total"]


# ---------------------------------------------------------------------------
# Step 2 · Slice per-section PNGs (raw archival quality)
# ---------------------------------------------------------------------------
def slice_sections(master_path: Path, sections: list, raw_total: int):
    sections_dir = OUT / "sections"
    master = Image.open(master_path)
    img_w, img_h = master.size
    scale = img_w / VIEWPORT_WIDTH  # = DEVICE_SCALE

    seen = set()
    for i, s in enumerate(sections, start=1):
        slug = (s["id"] or s["heading"] or f"section-{i}").lower()
        slug = "".join(c if c.isalnum() else "-" for c in slug).strip("-")[:40]
        slug = slug.replace("--", "-") or f"section-{i}"
        key = slug
        n = 1
        while key in seen:
            n += 1
            key = f"{slug}-{n}"
        seen.add(key)
        s["slug"] = f"{i:02d}-{key}"

        top_px = max(0, int(s["top"] * scale))
        bot_px = min(img_h, int((s["top"] + s["height"]) * scale))
        if bot_px - top_px < 50:
            continue
        crop = master.crop((0, top_px, img_w, bot_px))
        target = sections_dir / f"{s['slug']}.png"
        crop.save(target, format="PNG", optimize=True)
        print(f"[sections] {target.name}  {crop.size[0]}x{crop.size[1]}")
    return master


# ---------------------------------------------------------------------------
# Step 3 · Build perfect-aspect-ratio gallery slides
# ---------------------------------------------------------------------------
def build_perfect_gallery(
    master: Image.Image,
    section_tops_master_px: list,
    target_w: int,
    target_h: int,
    out_dir: Path,
    name: str,
):
    """
    Slice the master into uniform target_w x target_h slides.
      - Downscale master to target_w first
      - Walk top to bottom, cutting at section boundaries inside [0.65*H, 1.0*H]
      - If no boundary in range, hard-cut at exactly H
      - Pad each slide to exactly (target_w, target_h) with dark background
    Also produces 2x retina versions in out_dir/retina/.
    """
    base_dir = out_dir
    retina_dir = out_dir / "retina"
    base_dir.mkdir(parents=True, exist_ok=True)
    retina_dir.mkdir(parents=True, exist_ok=True)

    # Downscale master to working width = target_w * 2 (retina master), then we
    # produce both 2x and 1x by progressive resize. Doing the slice on the 2x
    # canvas means we can downscale slides to 1x without re-slicing.
    work_w = target_w * 2
    src_w, src_h = master.size
    if src_w != work_w:
        ratio = work_w / src_w
        work_h = int(round(src_h * ratio))
        work = master.resize((work_w, work_h), Image.LANCZOS).convert("RGB")
        scaled_tops = [int(round(t * ratio * (DEVICE_SCALE) / DEVICE_SCALE)) for t in section_tops_master_px]
        # Section tops are in MASTER (3200w) px; scale them to work_w
        scaled_tops = [int(round(t * (work_w / src_w))) for t in section_tops_master_px]
    else:
        work = master.convert("RGB")
        scaled_tops = list(section_tops_master_px)
        work_h = work.size[1]

    H = target_h * 2  # working at 2x
    W = target_w * 2

    # Add bookends
    boundaries = sorted(set([0] + [t for t in scaled_tops if 0 <= t <= work_h] + [work_h]))

    raw_slides = []  # tuples of (cursor, cut)
    cursor = 0
    while cursor < work_h - 50:
        upper = min(cursor + H, work_h)
        lower = cursor + int(H * 0.65)

        candidates = [b for b in boundaries if lower <= b <= upper and b > cursor]
        if candidates:
            # Prefer the boundary closest to (but not exceeding) target_end
            cut = max(candidates)
        else:
            cut = upper

        cut = min(cut, work_h)
        if cut - cursor < 80:
            cut = min(cursor + H, work_h)
        raw_slides.append((cursor, cut))
        cursor = cut

    # If the LAST slide has very little content (<50% of H), it looks empty.
    # Try to redistribute: extend the previous slide to grab a hard H cut
    # (instead of an early section boundary), shifting more content forward.
    if len(raw_slides) >= 2:
        last_cur, last_cut = raw_slides[-1]
        last_content = last_cut - last_cur
        if last_content < int(H * 0.5):
            # Re-cut the second-to-last slide using upper (hard cut) instead of boundary
            prev_cur, _ = raw_slides[-2]
            new_prev_cut = min(prev_cur + H, work_h)
            new_last_cur = new_prev_cut
            new_last_cut = work_h
            if new_last_cut > new_last_cur:
                raw_slides[-2] = (prev_cur, new_prev_cut)
                raw_slides[-1] = (new_last_cur, new_last_cut)

    slides = []
    n = len(raw_slides)
    for idx, (top, bot) in enumerate(raw_slides):
        crop = work.crop((0, top, W, bot))
        slide = Image.new("RGB", (W, H), BG_COLOR)
        crop_h = bot - top
        # Last slide: center vertically if content is short, otherwise top-align.
        if idx == n - 1 and crop_h < int(H * 0.85):
            y = max(0, (H - crop_h) // 2)
            slide.paste(crop, (0, y))
        else:
            slide.paste(crop, (0, 0))
        slides.append(slide)

    # Save retina (2x) and base (1x)
    print(f"[gallery {name}] {len(slides)} slides @ {target_w}x{target_h} (retina {W}x{H})")
    for i, slide in enumerate(slides, start=1):
        retina_path = retina_dir / f"slide-{i:02d}.jpg"
        base_path = base_dir / f"slide-{i:02d}.jpg"
        slide.save(retina_path, format="JPEG", quality=92, optimize=True, progressive=True)

        # Downscale 2x -> 1x with LANCZOS for crispest text
        base = slide.resize((target_w, target_h), Image.LANCZOS)
        base.save(base_path, format="JPEG", quality=92, optimize=True, progressive=True)

        kb_r = retina_path.stat().st_size / 1024
        kb_b = base_path.stat().st_size / 1024
        print(f"  -> {name}/slide-{i:02d}.jpg  {kb_b:.0f} KB   |   retina {kb_r:.0f} KB")

    return len(slides)


# ---------------------------------------------------------------------------
# Step 4 · Cover (16:9) and full-page single-image
# ---------------------------------------------------------------------------
def build_cover_and_fullpage(master: Image.Image):
    # Cover: 1920x1080 from the top of the master
    src_w, src_h = master.size
    cover_w_master = src_w  # 3200
    cover_h_master = int(round(src_w * 9 / 16))  # 1800 at 3200w
    cover_crop = master.crop((0, 0, src_w, min(cover_h_master, src_h)))
    cover = cover_crop.resize((1920, 1080), Image.LANCZOS).convert("RGB")
    cover.save(OUT / "cover.jpg", format="JPEG", quality=94, optimize=True, progressive=True)
    print(f"[cover] cover.jpg  1920x1080  ({(OUT/'cover.jpg').stat().st_size/1024:.0f} KB)")

    # Full-page (downscaled to 1080w for size sanity)
    ratio = 1080 / src_w
    full_h = int(round(src_h * ratio))
    full = master.resize((1080, full_h), Image.LANCZOS).convert("RGB")
    full.save(OUT / "full-page.jpg", format="JPEG", quality=88, optimize=True, progressive=True)
    mb = (OUT / "full-page.jpg").stat().st_size / 1_048_576
    print(f"[full]  full-page.jpg  1080x{full_h}  ({mb:.2f} MB)")


# ---------------------------------------------------------------------------
# Step 5 · POST_GUIDE.md
# ---------------------------------------------------------------------------
def write_guide(counts: dict):
    g = OUT / "POST_GUIDE.md"
    g.write_text(
        f"""# Reddit Posting Guide — RAG Atlas 2026

Every gallery image is **pixel-exact** the same aspect ratio so swipes feel uniform.

## Pick one of these galleries

### A) 4:5 portrait — RECOMMENDED (`4x5/`) · {counts.get('4x5', 0)} slides
- 1080 × 1350 each (Reddit's gold standard, **never cropped** on mobile feed)
- Retina 2160 × 2700 versions in `4x5/retina/`
- Highest engagement format on Reddit + Instagram cross-posts

### B) 1:1 square (`1x1/`) · {counts.get('1x1', 0)} slides
- 1080 × 1080 each
- Universal — looks identical across every platform
- Retina 2160 × 2160 versions in `1x1/retina/`

## Single-image options

- `cover.jpg` (1920 × 1080) — landing-page banner / link-post thumbnail
- `full-page.jpg` (1080 × tall) — entire page as one tall image (under 20 MB)

## Archival masters

- `00-master.png` (3200 wide retina) — full ultra-HD master
- `sections/*.png` — per-section PNGs at full master resolution

## Specs

- All gallery JPEGs: quality 92, progressive, RGB
- Background flattened to `#05060B` (matches site)
- Cuts snap to section boundaries when within 65–100% of slide height,
  otherwise hard-cut at the exact slide height with bottom padding.
""",
        encoding="utf-8",
    )
    print(f"[guide] POST_GUIDE.md")


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------
def main():
    if not HTML.exists():
        raise SystemExit(f"Missing {HTML}")

    t0 = time.time()
    master_path, sections, raw_total = render_master()
    master = slice_sections(master_path, sections, raw_total)

    # Section tops in MASTER pixel coords (master is rendered at DEVICE_SCALE)
    section_tops_master = [int(s["top"] * DEVICE_SCALE) for s in sections]
    # Add total height too
    section_tops_master.append(master.size[1])

    counts = {}
    for name, (w, h) in RATIOS.items():
        out_dir = OUT / name
        n = build_perfect_gallery(master, section_tops_master, w, h, out_dir, name)
        counts[name] = n

    build_cover_and_fullpage(master)
    write_guide(counts)

    print(f"\nDone in {time.time()-t0:.1f}s")
    print(f"Output: {OUT}")


if __name__ == "__main__":
    main()
