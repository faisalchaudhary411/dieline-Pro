#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Foldmock static site builder.

    python3 tools/build_site.py https://yourdomain.com

Regenerates every HTML page, the sitemap, robots.txt and the web manifest from tools/site_data.py.
Needs only Python 3. If `node` is installed it also pre-renders the template pages' static SVGs;
otherwise the previously generated tools/content/svg_cache.json is reused.
"""
import os, sys, json, html, subprocess, datetime, urllib.parse, re

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from site_data import *   # noqa

SITE = (sys.argv[1] if len(sys.argv) > 1 else os.environ.get('SITE_URL', '')).rstrip('/')
if not SITE:
    cfg = os.path.join(ROOT, 'site.config.json')
    if os.path.exists(cfg):
        SITE = json.load(open(cfg)).get('site_url', '').rstrip('/')
if not SITE:
    SITE = 'https://yourdomain.com'
    print('WARNING: no domain given. Using placeholder https://yourdomain.com\n         Run:  python3 tools/build_site.py https://your-real-domain.com')
else:
    json.dump({'site_url': SITE}, open(os.path.join(ROOT, 'site.config.json'), 'w'))
HOST = urllib.parse.urlparse(SITE).netloc
TODAY = datetime.date.today().isoformat()
YEAR = datetime.date.today().year
E = html.escape
PAGES = []   # (path, priority)


def read(p):
    return open(os.path.join(HERE, 'content', p), encoding='utf-8').read()


def write(path, content, priority=None):
    full = os.path.join(ROOT, path)
    os.makedirs(os.path.dirname(full) or ROOT, exist_ok=True)
    open(full, 'w', encoding='utf-8').write(content)
    if priority:
        PAGES.append((path, priority))


def rel(depth):
    return '../' * depth


def og_image(key, depth):
    f = 'assets/og/%s.png' % key
    if os.path.exists(os.path.join(ROOT, f)):
        return SITE + '/' + f
    return SITE + '/assets/og-default.png'


# ---------------------------------------------------------------------------
# Layout pieces
# ---------------------------------------------------------------------------
THEME_INIT = "<script>try{var t=localStorage.getItem('pd-theme')||'dark';document.documentElement.setAttribute('data-theme',t)}catch(e){}</script>"


def head(title, desc, path, depth, og_key='default', jsonld=None, extra=''):
    r = rel(depth)
    url = SITE + '/' + ('' if path == 'index.html' else path)
    ld = ''
    if jsonld:
        ld = '<script type="application/ld+json">%s</script>' % json.dumps(jsonld, ensure_ascii=False)
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{E(title)}</title>
<meta name="description" content="{E(desc)}">
<link rel="canonical" href="{E(url)}">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta name="theme-color" content="#0d0c1d">
<meta property="og:type" content="website">
<meta property="og:site_name" content="{BRAND}">
<meta property="og:title" content="{E(title)}">
<meta property="og:description" content="{E(desc)}">
<meta property="og:url" content="{E(url)}">
<meta property="og:image" content="{E(og_image(og_key, depth))}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{E(title)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{E(title)}">
<meta name="twitter:description" content="{E(desc)}">
<meta name="twitter:image" content="{E(og_image(og_key, depth))}">
<link rel="icon" href="{r}assets/favicon.svg" type="image/svg+xml">
<link rel="icon" href="{r}assets/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="{r}assets/apple-touch-icon.png">
<link rel="manifest" href="{r}site.webmanifest">
{THEME_INIT}
<link rel="stylesheet" href="{r}css/styles.css">
{extra}
{ld}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
'''


def nav(depth, active=''):
    r = rel(depth)
    items = ''.join(
        f'<a href="{r}{STYLES[k]["path"]}"><img src="{r}assets/{STYLES[k]["icon"]}" alt="" width="22" height="22">{E(STYLES[k]["name"])}</a>' for k in ORDER)
    def a(label, href, key):
        return f'<a href="{r}{href}"{" class=active" if active == key else ""}>{label}</a>'
    return f'''<header class="site-header"><div class="header-inner">
<a href="{r}index.html" class="logo" aria-label="{BRAND} home"><img src="{r}assets/logo-mark.svg" alt="" width="30" height="30"><span>{BRAND}<small>Dieline studio</small></span></a>
<button class="menu-btn" type="button" aria-label="Menu" aria-expanded="false" data-menu>Menu</button>
<nav class="nav" aria-label="Main">
{a('Generator', 'index.html', 'gen')}
<div class="nav-dropdown" data-nav-drop><button type="button" aria-haspopup="true" aria-expanded="false">Box styles ▾</button>
<div class="nav-dropdown-menu">{items}<a href="{r}boxes/index.html"><strong>All {len(ORDER_ALL)} structures →</strong></a></div></div>
{a('Templates', 'templates/index.html', 'tpl')}
{a('Calculators', 'calculators/index.html', 'calc')}
{a('Guides', 'guides/index.html', 'guides')}
{a('Blog', 'blog/index.html', 'blog')}
{a('About', 'about.html', 'about')}
<button class="theme-btn" type="button" data-theme-toggle aria-label="Toggle dark mode" title="Toggle dark mode">☾</button>
</nav></div></header>
'''


def footer(depth):
    r = rel(depth)
    styles = ''.join(f'<a href="{r}{STYLES[k]["path"]}">{E(STYLES[k]["short"])}</a>' for k in ORDER)
    return f'''<footer class="site-footer"><div class="footer-inner">
<div class="footer-col"><a href="{r}index.html" class="logo"><img src="{r}assets/logo-mark.svg" alt="" width="28" height="28"><span>{BRAND}</span></a><p style="margin-top:.6rem">{E(TAGLINE)}. Everything runs in your browser. No signup, no watermark.</p></div>
<div class="footer-col"><h4>Structures</h4>{styles}<a href="{r}boxes/index.html">All structures</a></div>
<div class="footer-col"><h4>Tools</h4><a href="{r}calculators/box-size-calculator.html">Box size calculator</a><a href="{r}calculators/dimensional-weight-calculator.html">Dimensional weight</a><a href="{r}calculators/barcode-generator.html">Barcode generator</a><a href="{r}calculators/qr-code-generator.html">QR code generator</a></div>
<div class="footer-col"><h4>Resources</h4><a href="{r}templates/index.html">Templates</a><a href="{r}guides/index.html">Guides</a><a href="{r}blog/index.html">Blog</a><a href="{r}guides/3d-mockup-from-dieline.html">3D preview guide</a></div>
<div class="footer-col"><h4>Company</h4><a href="{r}about.html">About</a><a href="{r}contact.html">Contact</a><a href="{r}privacy.html">Privacy</a><a href="{r}terms.html">Terms</a></div>
</div><div class="footer-bottom">© {YEAR} {BRAND} · Free client-side packaging tools · Always test a sample before you print a run.</div></footer>
<script>
(function(){{
var d=document;
d.querySelectorAll('[data-nav-drop]').forEach(function(x){{var b=x.querySelector('button');b.addEventListener('click',function(e){{e.stopPropagation();var o=x.classList.toggle('open');b.setAttribute('aria-expanded',o)}})}});
d.addEventListener('click',function(){{d.querySelectorAll('[data-nav-drop]').forEach(function(x){{x.classList.remove('open')}})}});
var m=d.querySelector('[data-menu]');if(m)m.addEventListener('click',function(){{var n=d.querySelector('.nav');var o=n.classList.toggle('open');m.setAttribute('aria-expanded',o)}});
var t=d.querySelector('[data-theme-toggle]');if(t)t.addEventListener('click',function(){{var h=d.documentElement,cur=h.getAttribute('data-theme');if(!cur)cur='dark';var nx=cur==='dark'?'light':'dark';h.setAttribute('data-theme',nx);try{{localStorage.setItem('pd-theme',nx)}}catch(e){{}}}});
}})();
</script>
</body></html>
'''


def breadcrumb_ld(crumbs):
    return {"@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "name": n, **({"item": SITE + '/' + u} if u else {})} for i, (n, u) in enumerate(crumbs)]}


def crumbs_html(crumbs, depth):
    r = rel(depth)
    parts = []
    for n, u in crumbs[:-1]:
        parts.append(f'<a href="{r}{u}">{E(n)}</a>')
    parts.append(E(crumbs[-1][0]))
    return '<div class="breadcrumb">' + '<span>/</span>'.join(parts) + '</div>'


def content_page(path, title, desc, h1, lead, body, crumbs, active, depth, og='default', ld_extra=None, cta='', priority='0.6', wide=False):
    r = rel(depth)
    ld = {"@context": "https://schema.org", "@graph": [breadcrumb_ld(crumbs)] + (ld_extra or [])}
    out = head(title, desc, path, depth, og, ld) + nav(depth, active)
    out += f'<main id="main"><div class="page-hero">{crumbs_html(crumbs, depth)}<h1>{E(h1)}</h1><p>{E(lead)}</p>{cta}</div>'
    out += f'<div class="content-wrap{" wide" if wide else ""}">{body}</div></main>' + footer(depth)
    write(path, out, priority)


# ---------------------------------------------------------------------------
# Static SVG rendering (node)
# ---------------------------------------------------------------------------
def render_svgs():
    jobs = []
    for t in TEMPLATES:
        s = STYLES[t['style']]
        jobs.append(dict(key=t['slug'], style=t['style'], L=t['L'], W=t['W'], H=t['H'], unit=t['unit'], defaults=s['defaults']))
    for k, s in STYLES.items():
        d = s['defaults']
        jobs.append(dict(key='style-' + k, style=k, L=d['L'], W=d['W'], H=d['H'], unit='mm', defaults=d))
    cache = os.path.join(HERE, 'content', 'svg_cache.json')
    try:
        jf = os.path.join(HERE, 'content', '_jobs.json')
        json.dump(jobs, open(jf, 'w'))
        res = subprocess.run(['node', os.path.join(HERE, 'render_svgs.js'), jf], capture_output=True, text=True, check=True)
        data = json.loads(res.stdout)
        json.dump(data, open(cache, 'w'))
        os.remove(jf)
        return data
    except Exception as ex:
        if os.path.exists(cache):
            print('node not available, using cached SVGs')
            return json.load(open(cache))
        print('WARNING: could not render static SVGs (%s)' % ex)
        return {}


SVGS = render_svgs()


def fmt_dim(v, unit):
    s = ('%g' % v)
    return s + (' in' if unit == 'in' else ' mm')


def mm(v, unit):
    return v * 25.4 if unit == 'in' else v


# ---------------------------------------------------------------------------
# Generator pages
# ---------------------------------------------------------------------------
def field(fid, label, value, step='0.5', hidden=False, full=False):
    cls = 'field' + (' full' if full else '')
    st = ' hidden' if hidden else ''
    return f'<div class="{cls}"{st}><label for="{fid}">{E(label)}</label><input id="{fid}" type="number" inputmode="decimal" value="{value}" step="{step}" min="0"></div>'


WINDOW_STYLES = ['rte', 'ste', 'alb', 'gable', 'hexagon', 'sleeve', 'mailer']


def pick_data(r):
    return [dict(k=k, n=STYLES[k]['name'], p=r + STYLES[k]['path'], i=r + 'assets/' + STYLES[k]['icon'], c=STYLES[k].get('cat', 'box'),
                 kw=STYLES[k].get('kw', ''), b=STYLES[k]['blurb']) for k in ORDER_ALL]


def generator_page(key):
    s = STYLES[key]
    depth = 0 if s['path'] == 'index.html' else 1
    r = rel(depth)
    d = s['defaults']
    lab = s['labels']
    home = key == 'rte'
    title = 'Free Box Dieline Generator – 3D Fold Preview, SVG, PDF & DXF | Foldmock' if home else s['title']
    desc = ('Free dieline generator for %d structures: boxes, mailers, trays, labels, cups and cards. Enter a size, watch it fold in 3D, add text and images, and download 1:1 SVG, PDF or DXF. No signup.' % len(ORDER_ALL) if home else s['desc'])
    cat = s.get('cat', 'box')
    meta = dict(name=s['name'], slug=s['slug'], h1=s['h1'], title=title, defaults=d, mins=s['mins'], hide=s['hide'],
                window=key in WINDOW_STYLES, sizeMode=cat in ('box', 'mail'), cat=cat)
    chips = ''.join(
        f'<button class="preset-chip" type="button" data-name="{E(p["name"])}" data-unit="{p["unit"]}" data-l="{p["l"]}" data-w="{p["w"]}" data-h="{p["h"]}">{E(p["label"])}</button>' for p in PRESETS[key])
    faq = list(s['faq'])
    faq_html = ''.join(f'<details><summary>{E(q)}</summary><p>{E(a)}</p></details>' for q, a in faq)
    related = ''.join(
        f'<a class="style-card" href="{r}{STYLES[k]["path"]}"><img src="{r}assets/{STYLES[k]["icon"]}" alt="" width="46" height="46"><strong>{E(STYLES[k]["name"])}</strong><span>{E(STYLES[k]["blurb"])}</span></a>' for k in s['related'])
    tpls = [t for t in TEMPLATES if t['style'] == key]
    tpl_html = ''
    if tpls:
        tpl_html = '<h2>Ready-made %s templates</h2><div class="template-grid">' % E(s['short']) + ''.join(
            f'<a class="template-card" href="{r}templates/{t["slug"]}.html"><span class="dims">{fmt_dim(t["L"], t["unit"])} × {fmt_dim(t["W"], t["unit"]).replace(" mm", "").replace(" in", "")} × {fmt_dim(t["H"], t["unit"])}</span><strong>{E(t["name"])}</strong><span>{E(t["blurb"])}</span></a>' for t in tpls) + '</div>'
    intro = ''.join(f'<p>{p}</p>' for p in s['intro'])
    uses = ''.join(f'<li>{E(u)}</li>' for u in s['uses'])
    steps = ''.join(f'<li>{E(u)}</li>' for u in s['steps'])
    crumbs = [('Home', 'index.html')] + ([] if home else [('Structures', 'boxes/index.html')]) + [(s['name'], None)]
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "WebApplication", "name": s['h1'], "url": SITE + '/' + ('' if home else s['path']), "applicationCategory": "DesignApplication", "operatingSystem": "Any (web browser)",
         "description": desc, "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"}, "featureList": ["3D fold preview", "Text and image layers", "SVG export", "PDF export", "DXF export", "Print-ready artwork", "Video export"]},
        breadcrumb_ld(crumbs),
        {"@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in faq]},
    ]}
    dxf_opts = ''.join(f'<option value="{k}">{E(v)}</option>' for k, v in
                       [('standard', 'Standard (CUT / CREASE / BLEED)'), ('illustrator', 'Illustrator-style (Thru-cut / Fold)'), ('cricut', 'Cricut / Maker (Cut / Score)')])
    swatches = ''.join(f'<button class="swatch" type="button" data-swatch="{c}" style="background:{c}" aria-label="Colour {c}"></button>' for c in
                       ['#c9a27a', '#f8f5ee', '#3b82f6', '#16a34a', '#f59e0b', '#ef4444', '#a855f7', '#111827'])
    bgs = ''.join(f'<button type="button" data-bg="{c}" class="bgsw{" on" if c == "transparent" else ""}" style="{"" if c == "transparent" else "background:" + c}" aria-label="Background {n}" title="{n}"></button>' for c, n in
                  [('transparent', 'Transparent'), ('#ffffff', 'White'), ('#eef2f7', 'Mist'), ('#f3e9d9', 'Sand'), ('#d9f2f0', 'Aqua'), ('#0f1b33', 'Navy'), ('#0b0b0f', 'Black')])
    preset_chips = ''.join(f'<button class="preset-chip" type="button" data-dpreset="{k2}">{n2}</button>' for k2, n2 in [('minimal', 'Minimal'), ('kraft', 'Kraft eco'), ('luxury', 'Luxury gold'), ('playful', 'Playful'), ('spa', 'Spa green'), ('midnight', 'Midnight tech'), ('bold', 'Bold yellow')])
    icons = ''.join(f'<button class="preset-chip" type="button" data-icon="{i}" aria-label="Add icon {i}">{i}</button>' for i in ['♻', '★', '♥', '✿', '☕', '✈', '☀', '⚡', '✂', '⚠'])
    fonts = '<option value="sans">Modern sans</option><option value="serif">Classic serif</option><option value="display">Bold display</option><option value="script">Script</option><option value="mono">Typewriter</option><option value="rounded">Friendly rounded</option>'

    def fld(k, fid, label, val, step='0.5'):
        return f'<div class="field" id="fw_{k}"><label for="{fid}">{E(label)}</label><input id="{fid}" type="number" inputmode="decimal" value="{val}" step="{step}" min="0"></div>'
    size_mode = ('<div class="field full"><label for="sizeMode">Size refers to</label><select id="sizeMode"><option value="inner">Inside size (the product)</option><option value="outer">Outside size (finished box)</option></select></div>'
                 if meta['sizeMode'] else '')
    win = ('<details class="ds"><summary>Window cut-out</summary><div class="ds-grid"><label class="check ds-full"><input type="checkbox" id="winOn"> Add a window to the front</label>'
           '<div id="winPanel" class="ds-full ds-grid off"><div><label class="group-label" for="winW">Width (% of panel)</label><input type="range" id="winW" min="20" max="85" value="55"></div>'
           '<div><label class="group-label" for="winH">Height (% of panel)</label><input type="range" id="winH" min="15" max="85" value="40"></div></div>'
           '<p class="hint ds-full">The window is a real hole: it is cut in the SVG, PDF and DXF and you can see through it in 3D. Cover it with acetate or glassine.</p></div></details>') if meta['window'] else ''
    layer_ed = f'''<div id="layerEditor" class="layer-ed" hidden>
<div class="ds-grid"><div><label class="group-label" for="lSide">Print on</label><select id="lSide"><option value="out">Outside</option><option value="in">Inside</option></select></div>
<div><label class="group-label" for="layerPanel">Panel</label><select id="layerPanel"></select></div>
<div class="ds-full" data-ltext><label class="group-label" for="lText">Text (Enter = new line)</label><textarea id="lText" rows="2" maxlength="200"></textarea></div>
<div data-ltext><label class="group-label" for="lFont">Font</label><select id="lFont">{fonts}</select></div>
<div data-ltext><label class="group-label" for="lColor">Colour</label><input type="color" id="lColor" value="#ffffff"></div>
<div><label class="group-label" for="lSize">Size <output id="oLSize">8 mm</output></label><input type="range" id="lSize" min="2" max="200" step="1" value="8"></div>
<div><label class="group-label" for="lRot">Rotation <output id="oLRot">0°</output></label><input type="range" id="lRot" min="-180" max="180" step="1" value="0"></div>
<div><label class="group-label" for="lOp">Opacity <output id="oLOp">100%</output></label><input type="range" id="lOp" min="0.05" max="1" step="0.05" value="1"></div>
<div data-ltext><label class="group-label" for="lEffect">Effect</label><select id="lEffect"><option value="plain">Plain</option><option value="shadow">Shadow</option><option value="outline">Outline</option></select></div>
<div class="ds-checks" data-ltext><label class="check"><input type="checkbox" id="lBold"> Bold</label><label class="check"><input type="checkbox" id="lCaps"> UPPERCASE</label></div>
<div class="ds-full inline-btns"><button class="btn btn-secondary btn-sm" type="button" id="lCenter">Centre on panel</button><button class="btn btn-secondary btn-sm" type="button" id="lDup">Duplicate</button></div></div></div>'''

    out = head(title, desc, s['path'], depth, key, ld)
    out += nav(depth, 'gen' if home else '')
    out += f'''<div class="sa" id="main">
<section class="sa-view" aria-label="Preview">
<div class="sa-bar">
<button class="sa-pick" id="openPicker" type="button" aria-haspopup="dialog"><img src="{r}assets/{s["icon"]}" alt="" width="34" height="34"><span><small>Structure</small><b>{E(s["short"])}</b></span><i aria-hidden="true">▾</i></button>
<div class="seg" role="group" aria-label="View"><button type="button" data-view="3d" class="on" aria-pressed="true">3D</button><button type="button" data-view="2d" aria-pressed="false">Dieline</button></div>
<span class="sp"></span>
<span class="zoom" data-only="2d" hidden><button class="ibtn" type="button" id="zoomOut" aria-label="Zoom out">−</button><button class="ibtn zl" type="button" id="zoomFit"><span id="zoomLabel">100%</span></button><button class="ibtn" type="button" id="zoomIn" aria-label="Zoom in">+</button></span>
<button class="btn btn-secondary btn-sm" type="button" id="clearArt3d" title="Remove all text, images, layers and patterns from the box">Clear artwork</button>
<button class="btn btn-secondary btn-sm" type="button" id="copyLink">Share link</button>
</div>
<div class="sa-stage" id="stage" data-view="3d" data-bg="none">
<div class="pane pane-3d" id="preview3dWrap"><div id="preview3d"><p class="no3d">Loading 3D preview…</p></div><div class="sa-badge" id="saBadge"><img src="{r}assets/logo-mark.svg" alt="" width="22" height="22"><b>Foldmock</b><button type="button" id="badgeOff" title="Remove Foldmock branding from the box, the preview and exports">Remove branding</button></div><div class="sa-hint" id="dragHint">Drag a layer to move it · drag the background to rotate · scroll to zoom</div></div>
<div class="pane pane-2d"><div class="svg-wrap" id="svgWrap"><svg id="previewSvg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet"></svg></div></div>
</div>
<div class="sa-foldbar" id="foldBar"><button class="btn btn-primary btn-sm" type="button" id="btnPlay" aria-label="Fold or unfold">↺</button><span class="fl">Flat</span><input type="range" id="foldRange" min="0" max="100" value="100" aria-label="Fold progress"><span class="fl">Closed</span><span class="fold-label" id="foldLabel">Closed</span></div>
<div class="stats"><span class="stat">Flat size <b id="statW">–</b> × <b id="statH">–</b></span><span class="stat" id="sheetFit">–</span></div>
</section>
<aside class="sa-panel" aria-label="Tool options">
<div class="sa-head"><span class="badge">Free · no signup</span><h1 id="pageTitle">{E(s["h1"])}</h1><p class="lead">{E(s["blurb"])}</p></div>
<div class="sa-tabs" role="tablist" aria-label="Tool sections"><button type="button" role="tab" data-tab="model" class="on">Model</button><button type="button" role="tab" data-tab="design">Design</button><button type="button" role="tab" data-tab="scene">Scene</button><button type="button" role="tab" data-tab="export">Export</button></div>

<div class="sa-pane" data-pane="model">
<div><div class="presets-label">Quick sizes</div><div class="presets" id="presetBar">{chips}</div><div class="presets" id="recentBar" data-style="{key}"></div></div>
<div class="row2"><div><div class="group-label">Units</div><div class="unit-toggle" role="group" aria-label="Units"><button type="button" id="btnMm" class="active" aria-pressed="true">mm</button><button type="button" id="btnIn" aria-pressed="false">inches</button></div></div></div>
<div class="fields">{size_mode}
{fld("L", "length", lab["L"], d["L"])}{fld("W", "width", lab["W"], d["W"])}{fld("H", "height", lab["H"], d["H"])}{fld("bleed", "bleed", "Bleed margin", d["bleed"])}
{fld("glue", "glueFlap", lab["glue"], d["glue"])}{fld("tuck", "tuckFlap", lab["tuck"], d["tuck"])}
</div>
{win}
<details class="ds"><summary>Board, thickness &amp; finish</summary><div class="ds-grid">
<div class="ds-full"><label class="group-label" for="boardStock">Board stock</label><select id="boardStock"><option value="paper">Paperboard 300 gsm (0.4 mm)</option><option value="card350">Paperboard 350 gsm (0.45 mm)</option><option value="kraft">Kraft board (0.5 mm)</option><option value="rigid">Rigid greyboard (2 mm)</option><option value="e">E-flute corrugated (1.5 mm)</option><option value="b">B-flute corrugated (3 mm)</option></select></div>
<div><label class="group-label" for="boardThick">Thickness (mm)</label><input type="number" id="boardThick" value="0.4" step="0.05" min="0.2"></div>
<div><label class="group-label" for="gsmHint">Or approx. GSM</label><input type="number" id="gsmHint" value="300" step="10"></div>
<div class="ds-full"><label class="group-label" for="finish">Surface finish (3D look)</label><select id="finish"><option value="matte">Matte</option><option value="silk">Silk</option><option value="gloss">Gloss</option><option value="kraft">Raw kraft</option></select></div>
<div class="ds-full"><button class="btn btn-secondary btn-sm" type="button" id="btnApplyThickness">Apply thickness → flaps</button><p class="hint" id="thicknessNote" style="margin-top:.4rem">Sets glue and tuck for your board.</p></div>
</div></details>
<details class="ds"><summary>Dieline view</summary><div class="ds-grid">
<label class="check"><input type="checkbox" id="showBleed" checked> Show bleed margin</label>
<label class="check"><input type="checkbox" id="showArt" checked> Show artwork on the dieline</label>
<label class="check"><input type="checkbox" id="showDims"> Show dimensions</label>
<label class="check"><input type="checkbox" id="showNames"> Show panel names</label>
<div class="ds-full"><label class="group-label" for="dxfPreset">DXF layer preset</label><select id="dxfPreset">{dxf_opts}</select></div>
</div></details>
<div class="validation" id="validationMsg" role="status"></div>
<div class="legend"><span><i class="l-cut"></i>Cut</span><span><i class="l-crease"></i>Crease</span><span><i class="l-bleed"></i>Bleed</span></div>
</div>

<div class="sa-pane" data-pane="design" hidden>
<details class="ds" open><summary>Layers · text, images, icons</summary><div class="ds-grid">
<div class="ds-full inline-btns"><button class="btn btn-primary btn-sm" type="button" id="addText">+ Text</button><button class="btn btn-primary btn-sm" type="button" id="addImage">+ Image</button><input type="file" id="layerFile" accept="image/*" hidden>
<select id="lSideNew" aria-label="Add to"><option value="out">on outside</option><option value="in">on inside</option></select></div>
<div class="ds-full"><span class="group-label">Quick icons</span><div class="presets">{icons}</div></div>
<ul class="layer-list ds-full" id="layerList"><li class="empty">No layers yet.</li></ul>
<label class="check ds-full"><input type="checkbox" id="lockLayers"> Lock layers (drag only rotates the model)</label>
<div class="ds-full">{layer_ed}</div></div></details>
<details class="ds" open><summary>Style presets &amp; colour</summary><div class="ds-grid">
<div class="ds-full"><span class="group-label">Start from a style</span><div class="presets">{preset_chips}</div></div>
<div class="ds-full"><span class="group-label">Outside colour</span><div class="swatches">{swatches}<input type="color" id="boxColor" value="#3b82f6" aria-label="Custom colour"></div></div>
<div><label class="group-label" for="dColor2">Second colour (gradient)</label><div class="inline"><input type="color" id="dColor2" data-d="color2" value="#4338ca"><button class="btn btn-secondary btn-sm" type="button" data-clear="color2">None</button></div></div>
<div><label class="group-label" for="dGrad">Gradient direction</label><select id="dGrad" data-d="gradDir"><option value="v">Top to bottom</option><option value="h">Left to right</option><option value="d">Diagonal</option></select></div>
<div><label class="group-label" for="inColor">Inside colour</label><input type="color" id="inColor" value="#f1ebdd"></div>
</div></details>
<details class="ds"><summary>Main text (headline, tagline, back)</summary><div class="ds-grid">
<div class="ds-full"><label class="group-label" for="dHead">Headline (Enter = new line)</label><textarea id="dHead" data-d="headline" rows="2" maxlength="60" placeholder="Your brand or product name"></textarea></div>
<div><label class="group-label" for="dTag">Tagline</label><input type="text" id="dTag" data-d="tagline" maxlength="50" placeholder="e.g. Small batch, handmade"></div>
<div><label class="group-label" for="dDet">Detail line</label><input type="text" id="dDet" data-d="details" maxlength="50" placeholder="e.g. NET WT 100 g"></div>
<div class="ds-full"><label class="group-label" for="dBack">Back panel text</label><textarea id="dBack" data-d="backText" rows="2" maxlength="220" placeholder="Ingredients, directions, story..."></textarea></div>
<div><label class="group-label" for="dFont">Font</label><select id="dFont" data-d="font">{fonts}</select></div>
<div><label class="group-label" for="dEffect">Text effect</label><select id="dEffect" data-d="effect"><option value="plain">Plain</option><option value="shadow">Shadow</option><option value="outline">Outline</option><option value="emboss">Emboss</option></select></div>
<div><label class="group-label" for="dTextCol">Text colour</label><div class="inline"><input type="color" id="dTextCol" data-d="textColor" value="#ffffff"><button class="btn btn-secondary btn-sm" type="button" data-clear="textColor">Auto</button></div></div>
<div><label class="group-label" for="dSize">Text size <output id="oSize">100%</output></label><input type="range" id="dSize" data-d="size" min="50" max="160" step="5" value="100"></div>
<div><label class="group-label" for="dSpace">Letter spacing</label><input type="range" id="dSpace" data-d="spacing" min="0" max="0.4" step="0.02" value="0"></div>
<div class="ds-checks"><label class="check"><input type="checkbox" data-d="caps"> UPPERCASE</label><label class="check"><input type="checkbox" data-d="rotate"> Vertical text</label></div>
<div><label class="group-label" for="dWhere">Print on</label><select id="dWhere" data-d="where"><option value="front">Front only</option><option value="front-back">Front and back</option><option value="all-sides">Front, back and sides</option><option value="lid">Top lid only</option><option value="all">Everything incl. lid</option></select></div>
</div></details>
<details class="ds"><summary>Pattern &amp; decoration</summary><div class="ds-grid">
<div><label class="group-label" for="dPat">Pattern</label><select id="dPat" data-d="pattern"><option value="none">None</option><option value="stripes">Stripes</option><option value="diagonal">Diagonal lines</option><option value="dots">Dots</option><option value="grid">Grid</option><option value="chevron">Chevron</option><option value="waves">Waves</option><option value="kraft">Kraft speckle</option></select></div>
<div><label class="group-label" for="dPatCol">Pattern colour</label><div class="inline"><input type="color" id="dPatCol" data-d="patColor" value="#ffffff"><button class="btn btn-secondary btn-sm" type="button" data-clear="patColor">Auto</button></div></div>
<div><label class="group-label" for="dPatA">Pattern strength</label><input type="range" id="dPatA" data-d="patAlpha" min="0.04" max="0.5" step="0.02" value="0.14"></div>
<div><label class="group-label" for="dPatS">Pattern scale</label><input type="range" id="dPatS" data-d="patScale" min="0.5" max="3" step="0.1" value="1"></div>
<div><label class="group-label" for="dBadge">Badge behind text</label><select id="dBadge" data-d="badge"><option value="none">None</option><option value="circle">Circle seal</option><option value="pill">Pill label</option><option value="ribbon">Ribbon band</option></select></div>
<div><label class="group-label" for="dBadgeCol">Badge colour</label><div class="inline"><input type="color" id="dBadgeCol" data-d="badgeColor" value="#ffffff"><button class="btn btn-secondary btn-sm" type="button" data-clear="badgeColor">Auto</button></div></div>
<div><label class="group-label" for="dFrame">Border</label><select id="dFrame" data-d="frame"><option value="none">None</option><option value="single">Single line</option><option value="double">Double line</option></select></div>
<div class="ds-checks"><label class="check"><input type="checkbox" data-d="barcode"> Sample barcode on back</label></div>
</div></details>
<details class="ds"><summary>Full artwork &amp; logo</summary><div class="ds-grid">
<div><span class="group-label">Full artwork (covers the sheet)</span><label class="btn btn-secondary btn-sm" for="artFile" style="cursor:pointer">Upload image</label><input type="file" id="artFile" accept="image/*" hidden> <button class="btn btn-secondary btn-sm" type="button" id="clearArt" style="display:none">Remove</button></div>
<div><span class="group-label">Logo above the headline</span><label class="btn btn-secondary btn-sm" for="logoFile" style="cursor:pointer">Upload logo</label><input type="file" id="logoFile" accept="image/*" hidden> <button class="btn btn-secondary btn-sm" type="button" id="clearLogo" style="display:none">Remove</button></div>
<p class="hint ds-full">Images never leave your browser. Use a PNG with a transparent background for logos. For more control, use + Image in Layers.</p>
</div></details>
<div class="studio-foot"><button class="btn btn-secondary btn-sm" type="button" id="clearAll">Clear artwork</button><button class="btn btn-secondary btn-sm" type="button" id="dReset">Reset design</button><span class="hint">Saved in this browser. Fonts depend on your device.</span></div>
</div>

<div class="sa-pane" data-pane="scene" hidden>
<div><span class="group-label">Background</span><div class="bgsw-row" id="bgSwatches">{bgs}<input type="color" id="bgCustom" value="#e2e8f0" aria-label="Custom background"></div></div>
<div><span class="group-label">Lighting</span><div class="presets"><button class="preset-chip on" type="button" data-light="studio">Studio</button><button class="preset-chip" type="button" data-light="soft">Soft</button><button class="preset-chip" type="button" data-light="dramatic">Dramatic</button></div></div>
<div><span class="group-label">Camera</span><div class="presets"><button class="preset-chip" type="button" data-cam="iso">3/4</button><button class="preset-chip" type="button" data-cam="front">Front</button><button class="preset-chip" type="button" data-cam="back">Back</button><button class="preset-chip" type="button" data-cam="side">Side</button><button class="preset-chip" type="button" data-cam="top">Top</button><button class="preset-chip" type="button" data-cam="low">Low</button><button class="preset-chip" type="button" id="camOpen">Half open</button></div></div>
<label class="check"><input type="checkbox" id="toggleBadge" checked> Foldmock branding on the box, preview, PNG and video</label>
<label class="check"><input type="checkbox" id="toggleShadow" checked> Floor shadow</label>
<label class="check"><input type="checkbox" id="toggleSpin"> Auto-rotate</label>
<label class="check"><input type="checkbox" id="toggleLabels"> Panel labels on the model</label>
</div>

<div class="sa-pane" data-pane="export" hidden>
<div class="exp"><h3>3D image</h3><div class="ds-grid"><div><label class="group-label" for="imgSize">Size</label><select id="imgSize"><option value="cur">Current view</option><option value="1080">1080 × 1080 (square)</option><option value="1080x1350">1080 × 1350 (Instagram / Pinterest)</option><option value="1920">1920 × 1080 (HD)</option><option value="2048">2048 × 2048</option><option value="4k">3840 × 2160 (4K)</option></select></div>
<label class="check" style="align-self:end"><input type="checkbox" id="imgTransparent" checked> Transparent background</label></div>
<button class="btn btn-primary btn-sm" type="button" id="dl3d">⬇ Download PNG</button></div>
<div class="exp"><h3>3D video</h3><div class="ds-grid"><div><label class="group-label" for="videoMode">Animation</label><select id="videoMode"><option value="spin">360° turntable</option><option value="fold">Fold up, then turn</option></select></div></div>
<button class="btn btn-primary btn-sm" type="button" id="btnVideo">● Record 6 s video</button><p class="hint" id="videoNote">MP4 where your browser supports it, otherwise WebM.</p></div>
<div class="exp"><h3>Dieline files</h3><div class="inline-btns"><button class="btn btn-primary btn-sm" type="button" id="downloadSvg">⬇ SVG</button><button class="btn btn-secondary btn-sm" type="button" id="downloadPdf">⬇ PDF</button><button class="btn btn-secondary btn-sm" type="button" id="downloadDxf">⬇ DXF</button><button class="btn btn-secondary btn-sm" type="button" id="downloadPng">⬇ PNG</button></div><p class="hint">1:1 scale. Press <b>S</b> to save the SVG.</p></div>
<div class="exp"><h3>Print-ready artwork</h3><div class="inline-btns"><button class="btn btn-primary btn-sm" type="button" id="dlArtPng">⬇ Artwork PNG (300 dpi)</button><button class="btn btn-primary btn-sm" type="button" id="dlArtPdf">⬇ Print PDF (RGB)</button><button class="btn btn-primary btn-sm" type="button" id="dlArtCmyk">⬇ Print PDF (CMYK)</button><button class="btn btn-secondary btn-sm" type="button" id="dlArtSvg">⬇ SVG with artwork</button></div><p class="hint">CMYK PDF: artwork is converted to CMYK ink values and cut/crease lines are named spot colours (CutContour, Crease) with trim and bleed boxes. It is a plain conversion without a colour profile, so bright screen colours print duller; ask your printer for a proof.</p>
<p class="hint">The PDF has artwork only, a proof with cut and crease lines, the dieline only, and the mirrored inside print when you use inside layers. Check colours with your printer: screens use RGB, printers use CMYK.</p></div>
<div class="exp"><h3>Share</h3><button class="btn btn-secondary btn-sm" type="button" id="copyLink2">Copy share link</button><p class="hint">The link keeps your size and text design. Images are not included.</p></div>
</div>
<div class="specs" aria-label="Specifications"><div class="spec"><span>Finished size</span><strong id="specLWH">–</strong></div><div class="spec"><span>Flat sheet</span><strong id="specFlat">–</strong></div><div class="spec"><span>Glue / tuck</span><strong id="specFlaps">–</strong></div><div class="spec"><span>Sheet area</span><strong id="specArea">–</strong></div></div>
</aside>
</div>
<div class="picker" id="picker" role="dialog" aria-modal="true" aria-label="Choose a structure" hidden><div class="picker-box">
<div class="picker-head"><input type="search" id="pickSearch" placeholder="Search {len(ORDER_ALL)} structures: box, label, cup, card…" aria-label="Search structures"><button class="btn btn-secondary btn-sm" type="button" id="closePicker">Close</button></div>
<div class="picker-cats" id="pickCats"><button type="button" class="on" data-c="all">All</button>{''.join(f'<button type="button" data-c="{c}">{E(n)}</button>' for c, n in CATS)}</div>
<div class="muted small" id="pickCount"></div><div class="pick-grid" id="pickList"></div></div></div>
<main class="content-wrap wide" style="padding-top:0">
<h2>About the {E(s["name"])} template</h2>{intro}
<h3>Common uses</h3><ul>{uses}</ul>
<h2>How to use this generator</h2><ol>{steps}</ol>
<div class="callout"><p><strong>Always test a sample.</strong> Print the PDF at 100% on similar board or paper, cut, score and fold before you approve a print run. Board thickness changes fit.</p></div>
{tpl_html}
<h2>Frequently asked questions</h2><div class="faq">{faq_html}</div>
<h2>Related structures</h2><div class="style-grid">{related}</div>
</main>
'''
    out += footer(depth).replace('</body></html>', '')
    pd = {"style": key, "meta": meta, "styles": pick_data(r)}
    out += f'''<script>window.PD_PAGE={json.dumps(pd)};</script>
<script defer src="{r}js/vendor/three.min.js"></script>
<script defer src="{r}js/vendor/jspdf.umd.min.js"></script>
<script defer src="{r}js/dieline-core.js"></script>
<script defer src="{r}js/thickness.js"></script>
<script defer src="{r}js/dxf-export.js"></script>
<script defer src="{r}js/ux-helpers.js"></script>
<script defer src="{r}js/box-design.js"></script>
<script defer src="{r}js/preview-3d.js"></script>
<script defer src="{r}js/cmyk-pdf.js"></script>
<script defer src="{r}js/app.js"></script>
</body></html>
'''
    write(s['path'], out, '1.0' if home else '0.9')


for k in ORDER_ALL:
    generator_page(k)

# ---------------------------------------------------------------------------
# Index pages
# ---------------------------------------------------------------------------
def style_cards(r):
    out = ''
    for c, n in CATS:
        ks = [k for k in ORDER_ALL if STYLES[k].get('cat') == c]
        out += f'<h2>{E(n)}</h2><div class="style-grid">' + ''.join(
            f'<a class="style-card" href="{r}{STYLES[k]["path"]}"><img src="{r}assets/{STYLES[k]["icon"]}" alt="" width="46" height="46"><strong>{E(STYLES[k]["name"])}</strong><span>{E(STYLES[k]["blurb"])}</span></a>' for k in ks) + '</div>'
    return out


content_page('boxes/index.html', 'All Structures – Free Dieline and Template Generators | Foldmock',
             '%d free template generators: boxes, mailers, trays, labels, jar wraps, cans, cups, cards, brochures and hang tags. Each has a 3D preview and SVG, PDF, DXF export.' % len(ORDER_ALL),
             'All structures', '%d generators on one engine: exact geometry, a real 3D fold, your own artwork and 1:1 downloads.' % len(ORDER_ALL),
             style_cards('../') +
             '<h2>Which style should I pick?</h2><div class="table-scroll"><table class="spec-table"><thead><tr><th>Need</th><th>Use</th></tr></thead><tbody>'
             '<tr><td>Retail carton for a bottle, tube or soap</td><td><a href="../index.html">Reverse tuck end</a> or <a href="straight-tuck-end.html">straight tuck end</a></td></tr>'
             '<tr><td>Heavy jar or bottle, no tape</td><td><a href="auto-lock-bottom.html">Auto-lock bottom</a></td></tr>'
             '<tr><td>Ship it to the customer</td><td><a href="mailer-box.html">Mailer</a></td></tr>'
             '<tr><td>Bakery or takeout with a handle</td><td><a href="gable-box.html">Gable</a></td></tr>'
             '<tr><td>Favor or small gift</td><td><a href="pillow-box.html">Pillow</a> or <a href="hexagon-box.html">hexagon</a></td></tr>'
             '<tr><td>Add branding to a product</td><td><a href="sleeve-belly-band.html">Sleeve / belly band</a></td></tr>'
             '<tr><td>Label for a jar, bottle or can</td><td><a href="../structures/wrap.html">Jar label wrap</a> or <a href="../structures/can.html">can wrap</a></td></tr>'
             '<tr><td>Cards, tags and leaflets</td><td><a href="../structures/foldcard.html">Folded card</a>, <a href="../structures/hangtag.html">hang tag</a>, <a href="../structures/trifold.html">tri-fold</a></td></tr></tbody></table></div>',
             [('Home', 'index.html'), ('Structures', None)], '', 1, priority='0.9', wide=True)


# ---------------------------------------------------------------------------
# Calculators
# ---------------------------------------------------------------------------
CALC_SCRIPTS = '<script src="../js/dieline-core.js"></script><script src="../js/vendor/qrcode.js"></script><script src="../js/calc.js"></script>'
_box_opts = ''.join(f'<option value="{k}" data-path="../{STYLES[k]["path"]}">{E(STYLES[k]["name"])}</option>' for k in ['rte', 'ste', 'alb', 'mailer', 'tray', 'gable', 'hexagon', 'sleeve'])


def calc_faq(items):
    return '<h2>Frequently asked questions</h2><div class="faq">' + ''.join(f'<details><summary>{E(q)}</summary><p>{E(a)}</p></details>' for q, a in items) + '</div>'


content_page('calculators/box-size-calculator.html', 'Box Size Calculator – Inside, Outside and Flat Dieline Size | Foldmock',
    'Free box size calculator. Enter your product size and get the inside size, outside size, flat dieline size and the press sheet it fits on. Open it in the 3D generator.',
    'Box size calculator', 'From product size to inside size, outside size and flat sheet size in one step.',
    f"""<div class="calc card-pad"><div class="fields">
<div class="field"><label for="bsL">Product length</label><input id="bsL" type="number" value="60" step="0.5" min="0"></div>
<div class="field"><label for="bsW">Product width</label><input id="bsW" type="number" value="35" step="0.5" min="0"></div>
<div class="field"><label for="bsH">Product height</label><input id="bsH" type="number" value="120" step="0.5" min="0"></div>
<div class="field"><label for="bsUnit">Unit</label><select id="bsUnit"><option value="mm">mm</option><option value="in">inches</option></select></div>
<div class="field"><label for="bsClear">Clearance per side (mm)</label><input id="bsClear" type="number" value="2" step="0.5" min="0"></div>
<div class="field"><label for="bsThick">Board thickness (mm)</label><input id="bsThick" type="number" value="0.4" step="0.05" min="0.1"></div>
<div class="field full"><label for="bsStyle">Box style</label><select id="bsStyle">{_box_opts}</select></div></div>
<div class="specs" id="bsOut" style="margin-top:1rem" aria-live="polite"></div>
<p style="margin-top:1rem"><a class="btn btn-primary" id="bsGo" href="#">Open in the 3D generator →</a></p></div>
<h2>How the sizes are worked out</h2><p>The <strong>inside size</strong> is your product plus a little room on every side (clearance). The <strong>outside size</strong> adds the board on both sides, so for a 0.4 mm board each outside dimension is 0.8 mm bigger. The <strong>flat dieline size</strong> comes from the same geometry engine as the generator, so what you see here is exactly what the SVG, PDF and DXF will contain.</p>
<p>Use 1 to 2 mm of clearance for rigid products like bottles, 3 to 5 mm for products that need to slide in and out easily, and more if you add a foam or paper insert.</p>"""
    + calc_faq([('How much clearance should I leave?', '1 to 2 mm per side for tight cartons, 3 to 5 mm for easy loading. Thick board and wide boxes need a little more.'), ('What is the difference between inside and outside size?', 'Inside size is the space for your product. Outside size is what the finished box measures, which is larger by two board thicknesses.'), ('Which sheet size will it fit?', 'The calculator checks common press sheets from A4 up to B2 and includes 3 mm bleed on each side.')]) + CALC_SCRIPTS,
    [('Home', 'index.html'), ('Calculators', 'calculators/index.html'), ('Box size', None)], 'calc', 1, priority='0.8', wide=True)

content_page('calculators/dimensional-weight-calculator.html', 'Dimensional Weight Calculator – Volumetric Weight for Parcels | Foldmock',
    'Free dimensional (volumetric) weight calculator for DHL, FedEx, UPS and USPS. Enter box size and weight to see the billable weight and learn how a smaller box saves money.',
    'Dimensional weight calculator', 'Find the billable weight of a parcel and see when a smaller box saves money.',
    f"""<div class="calc card-pad"><div class="fields">
<div class="field"><label for="dwL">Length</label><input id="dwL" type="number" value="30" step="0.5" min="0"></div>
<div class="field"><label for="dwW">Width</label><input id="dwW" type="number" value="20" step="0.5" min="0"></div>
<div class="field"><label for="dwH">Height</label><input id="dwH" type="number" value="15" step="0.5" min="0"></div>
<div class="field"><label for="dwUnit">Unit</label><select id="dwUnit"><option value="cm">cm</option><option value="in">inches</option></select></div>
<div class="field"><label for="dwQty">Boxes</label><input id="dwQty" type="number" value="1" step="1" min="1"></div>
<div class="field"><label for="dwAct">Actual weight per box</label><input id="dwAct" type="number" value="2" step="0.1" min="0"><small class="hint" id="dwUnitHint"></small></div>
<div class="field full"><label for="dwCarrier">Carrier rule</label><select id="dwCarrier"><option value="5000">International express: cm³ ÷ 5000 = kg (DHL, FedEx, UPS)</option><option value="6000">Economy / post: cm³ ÷ 6000 = kg</option><option value="4000">Some couriers: cm³ ÷ 4000 = kg</option><option value="139">US domestic: in³ ÷ 139 = lb (UPS, FedEx)</option><option value="166">USPS: in³ ÷ 166 = lb</option><option value="custom">Custom divisor (cm³ per kg)</option></select></div>
<div class="field full" id="dwCustomWrap" hidden><label for="dwCustom">Custom divisor</label><input id="dwCustom" type="number" value="5000" step="100" min="1000"></div></div>
<div class="specs" id="dwOut" style="margin-top:1rem" aria-live="polite"></div><p class="hint" id="dwNote" style="margin-top:.6rem"></p></div>
<h2>What is dimensional weight?</h2><p>Carriers bill the greater of the <strong>actual weight</strong> and the <strong>dimensional weight</strong>. Dimensional weight is the volume of the box divided by a carrier-specific number. A big box of light goods is billed as if it were heavy, because it takes up space on the truck or plane.</p>
<h2>How to lower the cost</h2><ul><li>Use a box that fits the product. Every centimetre of empty space is money.</li><li>Use a mailer or pillow box for flat items, they ship slimmer than a cube.</li><li>Check your carrier's current divisor, they change it from time to time.</li></ul>
<p>Make a box that fits exactly with the <a href="../index.html">free dieline generator</a> or try the <a href="../structures/tray.html">tray</a> and <a href="../boxes/mailer-box.html">mailer</a> structures.</p>"""
    + calc_faq([('How do I calculate volumetric weight?', 'Multiply length × width × height, then divide by the carrier divisor. In centimetres the divisor is usually 5000, which gives kilograms.'), ('Which weight do I get billed?', 'The larger of the actual weight and the dimensional weight.'), ('Do all carriers use the same rule?', 'No. Express carriers usually use 5000, postal services often use 6000, and US domestic rates use 139 or 166 cubic inches per pound. Always check your carrier terms.')]) + CALC_SCRIPTS,
    [('Home', 'index.html'), ('Calculators', 'calculators/index.html'), ('Dimensional weight', None)], 'calc', 1, priority='0.8', wide=True)

content_page('calculators/barcode-generator.html', 'Free Barcode Generator – EAN-13, UPC-A, EAN-8 SVG and PNG | Foldmock',
    'Free barcode generator for packaging. Make EAN-13, UPC-A and EAN-8 barcodes with the correct check digit and download them as SVG or PNG. Runs in your browser.',
    'Barcode generator', 'Make EAN-13, UPC-A and EAN-8 barcodes for packaging. Check digit included. Download as SVG or PNG.',
    """<div class="calc card-pad"><div class="fields">
<div class="field"><label for="bcType">Type</label><select id="bcType"><option value="ean13">EAN-13 (worldwide retail)</option><option value="upca">UPC-A (USA and Canada)</option><option value="ean8">EAN-8 (small packs)</option></select></div>
<div class="field"><label for="bcScale">Size <small>(80% to 200%)</small></label><input id="bcScale" type="number" value="100" step="5" min="80" max="200"></div>
<div class="field full"><label for="bcData">Digits</label><input id="bcData" type="text" inputmode="numeric" value="590123412345" maxlength="14"></div></div>
<div class="bc-out" id="bcOut" aria-live="polite"></div><p class="hint" id="bcFull"></p>
<div class="inline-btns" id="bcDl"><button class="btn btn-primary btn-sm" type="button" id="bcSvg">⬇ SVG</button><button class="btn btn-secondary btn-sm" type="button" id="bcPng">⬇ PNG</button></div></div>
<div class="callout"><p><strong>Important:</strong> the numbers on a real retail barcode must be issued to you by GS1 (company prefix). This tool draws the bars for a number you already own. Do not invent numbers for products you sell in shops.</p></div>
<h2>How to use it</h2><ol><li>Choose the type your retailer asks for.</li><li>Type the first 12 digits (EAN-13), 11 digits (UPC-A) or 7 digits (EAN-8). The check digit is added for you.</li><li>Download the SVG and place it on the back of your box in the <a href="../index.html">design studio</a> (use + Image).</li></ol>
<p>Print at 100% size on a light background, with a quiet zone of at least 3 mm on each side, and always scan a printed sample before a full run.</p>"""
    + calc_faq([('What is the check digit?', 'The last digit is calculated from the others so scanners can catch misreads. The generator adds it automatically.'), ('Can I use any number?', 'For shops, use numbers issued by GS1. For your own warehouse labels, any number works.'), ('What size should the barcode be?', 'The standard EAN-13 is about 37 × 26 mm. You can print between 80% and 200% of that.')]) + CALC_SCRIPTS,
    [('Home', 'index.html'), ('Calculators', 'calculators/index.html'), ('Barcode', None)], 'calc', 1, priority='0.8', wide=True)

content_page('calculators/qr-code-generator.html', 'Free QR Code Generator – Links, Wi-Fi, Email, SVG and PNG | Foldmock',
    'Free QR code generator for packaging and labels. Links, text, Wi-Fi, email and phone. Pick colours and error correction and download a sharp SVG or PNG. No signup.',
    'QR code generator', 'Make a QR code for your packaging, label or card. Sharp SVG and PNG, no signup, nothing is uploaded.',
    """<div class="calc card-pad"><div class="fields">
<div class="field"><label for="qrKind">Type</label><select id="qrKind"><option value="url">Link or text</option><option value="wifi">Wi-Fi</option><option value="email">Email</option><option value="tel">Phone</option></select></div>
<div class="field"><label for="qrEcc">Error correction</label><select id="qrEcc"><option value="L">Low (smallest)</option><option value="M" selected>Medium</option><option value="Q">Quartile</option><option value="H">High (logo-safe)</option></select></div>
<div class="field full" id="qrTextWrap"><label for="qrText">Content</label><input id="qrText" type="text" value="https://example.com"></div>
<div id="qrWifi" class="fields full" hidden style="grid-column:1/-1"><div class="field"><label for="qrSsid">Network name</label><input id="qrSsid" type="text"></div><div class="field"><label for="qrPass">Password</label><input id="qrPass" type="text"></div><div class="field"><label for="qrEnc">Security</label><select id="qrEnc"><option>WPA</option><option>WEP</option><option>nopass</option></select></div></div>
<div class="field"><label for="qrFg">Code colour</label><input id="qrFg" type="color" value="#000000"></div>
<div class="field"><label for="qrBg">Background</label><input id="qrBg" type="color" value="#ffffff"></div></div>
<div class="qr-out" id="qrOut" aria-live="polite"></div><p class="hint" id="qrNote"></p>
<div class="inline-btns" id="qrDl"><button class="btn btn-primary btn-sm" type="button" id="qrSvg">⬇ SVG (vector)</button><button class="btn btn-secondary btn-sm" type="button" id="qrPng">⬇ PNG</button></div></div>
<h2>Tips for printing QR codes on packaging</h2><ul><li>Keep strong contrast: dark code on a light background. Inverted codes fail on many phones.</li><li>Print at least 20 × 20 mm. Larger for codes read from further away.</li><li>Leave a quiet border of four modules around the code, the generator adds it.</li><li>Use the SVG for print, it stays sharp at any size. Place it with + Image in the <a href="../index.html">design studio</a>.</li><li>Always test with two phones from the printed sample.</li></ul>"""
    + calc_faq([('Is the QR code permanent?', 'Yes. The code contains your link or text directly, so it works forever, but the page it points to must stay online.'), ('Which error correction level should I choose?', 'Medium for most packaging. High if you plan to put a logo over the middle or expect scuffing.'), ('Is my data uploaded?', 'No. Everything is calculated in your browser.')]) + CALC_SCRIPTS,
    [('Home', 'index.html'), ('Calculators', 'calculators/index.html'), ('QR code', None)], 'calc', 1, priority='0.8', wide=True)

content_page('calculators/index.html', 'Packaging Calculators – Box Size, Dimensional Weight, Barcode, QR | Foldmock',
    'Free packaging calculators: box size, dimensional weight, barcode and QR code generators. Runs in your browser, no signup.',
    'Packaging calculators', 'Small free tools that save time when you design and ship packaging.',
    '<div class="style-grid">'
    '<a class="style-card" href="box-size-calculator.html"><strong>Box size calculator</strong><span>Product size to inside, outside and flat dieline size.</span></a>'
    '<a class="style-card" href="dimensional-weight-calculator.html"><strong>Dimensional weight</strong><span>Billable weight for DHL, FedEx, UPS and USPS parcels.</span></a>'
    '<a class="style-card" href="barcode-generator.html"><strong>Barcode generator</strong><span>EAN-13, UPC-A and EAN-8 as SVG or PNG.</span></a>'
    '<a class="style-card" href="qr-code-generator.html"><strong>QR code generator</strong><span>Links, Wi-Fi, email and phone. Sharp vector output.</span></a></div>',
    [('Home', 'index.html'), ('Calculators', None)], 'calc', 1, priority='0.8', wide=True)


def pin_desc(t):
    s = STYLES[t['style']]
    tags = {'rte': '#boxtemplate #packagingdesign', 'ste': '#boxtemplate #packagingdesign', 'alb': '#boxtemplate #packagingdesign', 'mailer': '#mailerbox #smallbusiness #etsyseller',
            'gable': '#gableboxtemplate #partyfavors #cricut', 'pillow': '#pillowbox #weddingfavors #cricut', 'hexagon': '#hexagonbox #giftbox #papercraft', 'sleeve': '#packaging #beltyband #smallbusiness'}[t['style']]
    nm = dict(rte='reverse tuck end box', ste='straight tuck end box', alb='auto-lock bottom box', mailer='mailer box', gable='gable box', pillow='pillow box', hexagon='hexagon box', sleeve='sleeve and belly band')[t['style']]
    d = 'Free %s dieline for %s. Size %s. Download SVG, PDF or DXF and preview the 3D fold before you cut. %s #dieline #diypackaging #freeprintable' % (nm, t['fits'], tpl_dims(t), tags)
    return d[:480]

# templates
def tpl_dims(t):
    return '%s × %s × %s' % (('%g' % t['L']), ('%g' % t['W']), ('%g' % t['H'])) + (' in' if t['unit'] == 'in' else ' mm')


def tpl_query(t):
    return urllib.parse.urlencode(dict(L=('%g' % t['L']), W=('%g' % t['W']), H=('%g' % t['H']), unit=t['unit'], name=t['name'].replace(' ', '-')))


groups = ''
for k in ORDER:
    ts = [t for t in TEMPLATES if t['style'] == k]
    if not ts:
        continue
    groups += f'<h2>{E(STYLES[k]["name"])} templates</h2><div class="template-grid">' + ''.join(
        f'<a class="template-card" href="{t["slug"]}.html"><span class="dims">{tpl_dims(t)}</span><strong>{E(t["name"])}</strong><span>{E(t["blurb"])}</span></a>' for t in ts) + '</div>'
content_page('templates/index.html', 'Free Box Dieline Templates – Soap, Candle, Perfume, Mailer & More | Foldmock',
             'Browse %d free dieline templates for soap, candle, perfume, serum, mailer, gable and pillow boxes. Each opens pre-loaded in the generator with a 3D preview and SVG, PDF, DXF download.' % len(TEMPLATES),
             'Free box dieline templates', 'Pick a product, open it pre-sized in the generator, tweak the numbers and download the file.',
             groups, [('Home', 'index.html'), ('Templates', None)], 'tpl', 1, priority='0.9', wide=True)

# template pages
for t in TEMPLATES:
    s = STYLES[t['style']]
    svg = SVGS.get(t['slug'], {})
    flat = (svg.get('w'), svg.get('h'))
    gen_href = '../' + s['path'] + '?' + tpl_query(t)
    svg_html = svg.get('svg', '')
    dl = ''
    if svg_html:
        dl = '<a class="btn btn-secondary" download="%s.svg" href="data:image/svg+xml;charset=utf-8,%s">⬇ Download SVG now</a>' % (t['slug'], urllib.parse.quote(svg_html))
    mm_dims = '%g × %g × %g mm' % (mm(t['L'], t['unit']), mm(t['W'], t['unit']), mm(t['H'], t['unit']))
    pin_url = 'https://www.pinterest.com/pin/create/button/?' + urllib.parse.urlencode(dict(url=SITE + '/templates/' + t['slug'] + '.html', media=SITE + '/assets/pins/' + t['slug'] + '.jpg', description=pin_desc(t)))
    cta = f'<div class="cta-row"><a class="btn btn-primary" href="{gen_href}">Open in generator + 3D preview</a>{dl}<a class="btn btn-secondary" href="{E(pin_url)}" target="_blank" rel="noopener">Save to Pinterest</a><a class="btn btn-secondary" href="index.html">All templates</a></div>'
    same = [x for x in TEMPLATES if x['style'] == t['style'] and x['slug'] != t['slug']][:3]
    rel_html = ''.join(f'<a class="template-card" href="{x["slug"]}.html"><span class="dims">{tpl_dims(x)}</span><strong>{E(x["name"])}</strong><span>{E(x["blurb"])}</span></a>' for x in same)
    body = f'''<div class="card" style="margin-bottom:1.5rem"><div class="card-head"><h2>Dieline preview</h2><span class="sub">1:1 vector · red = cut, blue = crease, green = bleed</span></div><div class="svg-wrap">{svg_html}</div></div>
<h2>Size and specification</h2>
<div class="table-scroll"><table class="spec-table"><tbody>
<tr><th>Style</th><td><a href="../{s["path"]}">{E(s["name"])}</a></td></tr>
<tr><th>Finished size</th><td>{tpl_dims(t)}{"" if t["unit"] == "mm" else " (" + mm_dims + ")"}</td></tr>
<tr><th>Flat sheet</th><td>{flat[0]} × {flat[1]} mm (without bleed)</td></tr>
<tr><th>Sized for</th><td>{E(t["fits"])}</td></tr>
<tr><th>Files</th><td>SVG, PDF, DXF and PNG from the generator</td></tr></tbody></table></div>
<h2>How to use this template</h2>
<ol><li>Press <strong>Open in generator</strong>. The size loads automatically and you get the 3D fold.</li><li>Adjust the dimensions to your product. Add 1–2 mm of clearance.</li><li>Download SVG for artwork, PDF to print at 100%, or DXF for a cutter or die-maker.</li><li>Make a paper sample first.</li></ol>
<div class="callout"><p><strong>Tip:</strong> {E(t["tip"])}</p></div>
<h2>More {E(s["short"])} templates</h2><div class="template-grid">{rel_html or "<p>See <a href=index.html>all templates</a>.</p>"}</div>'''
    title = '%s | Foldmock' % (t['h1'] + ' – Free SVG, PDF, DXF')
    desc = '%s Free %s dieline, %s. Open in the generator for a 3D fold preview and SVG, PDF, DXF download.' % (t['blurb'], s['short'], mm_dims)
    content_page('templates/%s.html' % t['slug'], title, desc, t['h1'], t['blurb'], body,
                 [('Home', 'index.html'), ('Templates', 'templates/index.html'), (t['name'], None)], 'tpl', 1, og=t['style'], cta=cta, priority='0.7', wide=True)

# guides
for g in GUIDES:
    body = g['body'] if 'body' in g else read(g['file'])
    content_page('guides/%s.html' % g['slug'], g['title'] + ' | Foldmock', g['desc'], g['title'], g['desc'], body,
                 [('Home', 'index.html'), ('Guides', 'guides/index.html'), (g['title'].split(':')[0], None)], 'guides', 1,
                 ld_extra=[{"@type": "Article", "headline": g['title'], "description": g['desc'], "dateModified": TODAY, "author": {"@type": "Organization", "name": BRAND}, "publisher": {"@type": "Organization", "name": BRAND}}], priority='0.7')
content_page('guides/index.html', 'Packaging Dieline Guides – Sizing, Printing, Board, Files | Foldmock',
             'Practical guides on dieline files, bleed, board weight, sizing and assembly for custom boxes.', 'Packaging guides', 'Short, practical articles for first-time box designers.',
             '<div class="post-grid">' + ''.join(f'<a class="post-card" href="{g["slug"]}.html"><strong>{E(g["title"])}</strong><span>{E(g["desc"])}</span></a>' for g in GUIDES) + '</div>',
             [('Home', 'index.html'), ('Guides', None)], 'guides', 1, priority='0.8', wide=True)

# blog
for b in BLOG:
    content_page('blog/%s.html' % b['slug'], b['title'] + ' | Foldmock Blog', b['desc'], b['title'], b['desc'], b['body'],
                 [('Home', 'index.html'), ('Blog', 'blog/index.html'), (b['title'][:48], None)], 'blog', 1,
                 ld_extra=[{"@type": "BlogPosting", "headline": b['title'], "description": b['desc'], "dateModified": TODAY, "author": {"@type": "Organization", "name": BRAND}}], priority='0.6')
content_page('blog/index.html', 'Packaging Blog – Tips for Small Brands | Foldmock', 'Short articles on prototyping, first production runs and choosing the right box.', 'Blog', 'Notes for small brands and makers.',
             '<div class="post-grid">' + ''.join(f'<a class="post-card" href="{b["slug"]}.html"><strong>{E(b["title"])}</strong><span>{E(b["desc"])}</span></a>' for b in BLOG) + '</div>',
             [('Home', 'index.html'), ('Blog', None)], 'blog', 1, priority='0.6', wide=True)

# static pages
def static_body(name):
    b = read(name + '.body.html').replace('hello@yourdomain.com', 'hello@' + HOST).replace('yourdomain.com', HOST)
    return b


about = static_body('about')
about = about.replace('Reverse Tuck End (RTE)</h3>', 'Eight box styles</h3>') if False else about
about += '<h2>New: real 3D fold preview</h2><p>Every generator folds the dieline you are about to download, using the same panels and creases. Drag the slider to see the order of folding, add colour or artwork, and save an image of the result.</p>'
content_page('about.html', 'About Foldmock – Free Packaging Dieline Generator', 'Foldmock is a free, browser-based dieline generator with a real 3D fold preview for eight box styles.', 'About Foldmock',
             'A free dieline generator that runs entirely in your browser.', about, [('Home', 'index.html'), ('About', None)], 'about', 0, priority='0.5')
contact = static_body('contact').replace('We’re prioritizing additional box styles (STE, mailer, auto-lock bottom, pillow), DXF export, and more product presets.', 'Tell us which box style, product preset or file format would help you most.')
content_page('contact.html', 'Contact Foldmock', 'Contact Foldmock for help, feature requests or partnerships.', 'Contact', 'Questions, feedback or a box style you need.', contact, [('Home', 'index.html'), ('Contact', None)], '', 0, priority='0.3')
privacy = static_body('privacy').replace('December 2025', 'December %d' % YEAR).replace('We do not upload your generated SVG or PDF files to any server.', 'We do not upload your generated files or any artwork you add to the 3D preview. Images are processed in your browser only.')
content_page('privacy.html', 'Privacy Policy | Foldmock', 'How Foldmock handles data: everything is processed in your browser.', 'Privacy Policy', 'Short version: your dimensions and artwork stay on your device.', privacy, [('Home', 'index.html'), ('Privacy', None)], '', 0, priority='0.3')
terms = static_body('terms').replace('December 2025', 'December %d' % YEAR).replace('You can preview results and download SVG and PDF files.', 'You can preview results in 2D and 3D and download SVG, PDF, DXF and PNG files.')
content_page('terms.html', 'Terms of Use | Foldmock', 'Terms of use for the Foldmock dieline generator.', 'Terms of Use', 'Plain-language terms for using the tool.', terms, [('Home', 'index.html'), ('Terms', None)], '', 0, priority='0.3')

# 404
w404 = head('Page not found | Foldmock', 'The page you were looking for does not exist.', '404.html', 0).replace('<meta name="robots" content="index, follow, max-image-preview:large">', '<meta name="robots" content="noindex">')
w404 += nav(0) + '<main id="main"><div class="page-hero"><h1>Page not found</h1><p>That page does not exist or has moved.</p><div class="cta-row"><a class="btn btn-primary" href="index.html">Open the generator</a><a class="btn btn-secondary" href="templates/index.html">Browse templates</a></div></div><div class="content-wrap wide"><h2>Box styles</h2><div class="style-grid">' + style_cards('') + '</div></div></main>' + footer(0)
write('404.html', w404)

# home extras: append a "why" section to index.html content (inserted before the FAQ)
idx_path = os.path.join(ROOT, 'index.html')
txt = open(idx_path, encoding='utf-8').read()
home_extra = '''<h2>Why Foldmock</h2>
<div class="feature-grid">
<div class="feature-card"><h3>Real 3D fold</h3><p>The preview folds the same panels you download, so a clashing flap shows up on screen, not on the factory floor.</p></div>
<div class="feature-card"><h3>1:1 production files</h3><p>SVG, PDF, DXF and PNG with separate cut, crease and bleed layers in millimetres.</p></div>
<div class="feature-card"><h3>Private by design</h3><p>Everything runs in your browser. Dimensions and artwork are never uploaded.</p></div>
</div>
<h2>Eight box styles, one engine</h2><div class="style-grid">''' + style_cards('') + '</div>'
txt = txt.replace('<h2>About the Reverse Tuck End (RTE) dieline</h2>', home_extra + '<h2>About the Reverse Tuck End (RTE) dieline</h2>', 1)
open(idx_path, 'w', encoding='utf-8').write(txt)

# ---------------------------------------------------------------------------
# sitemap / robots / manifest
# ---------------------------------------------------------------------------
urls = []
for path, pr in PAGES:
    loc = SITE + '/' + ('' if path == 'index.html' else path)
    urls.append(f'  <url><loc>{loc}</loc><lastmod>{TODAY}</lastmod><priority>{pr}</priority></url>')
write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + '\n'.join(urls) + '\n</urlset>\n')
write('robots.txt', 'User-agent: *\nAllow: /\n\nSitemap: %s/sitemap.xml\n' % SITE)
write('site.webmanifest', json.dumps({"name": BRAND, "short_name": BRAND, "description": TAGLINE, "start_url": "./index.html", "display": "standalone", "background_color": "#0d0c1d", "theme_color": "#0d0c1d",
                                       "icons": [{"src": "assets/icon-192.png", "sizes": "192x192", "type": "image/png"}, {"src": "assets/icon-512.png", "sizes": "512x512", "type": "image/png"}, {"src": "assets/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}]}, indent=1))

# ---------------------------------------------------------------------------
# Pinterest: pin job list for tools/make_pins.js + bulk-upload CSV
# ---------------------------------------------------------------------------
import csv
BOARDS = dict(rte='Box Templates', ste='Box Templates', alb='Box Templates', mailer='Mailer Box Templates', gable='Gable Box Templates',
              pillow='Pillow Box Templates', hexagon='Hexagon Box Templates', sleeve='Packaging Sleeves and Bands')
jobs = []
rows = []
for t in TEMPLATES:
    st = STYLES[t['style']]
    jobs.append(dict(key=t['slug'], title=t['name'], sub=st['name'] + ' dieline', dims=tpl_dims(t), color=st['color']))
    rows.append([t['h1'][:100], pin_desc(t), SITE + '/assets/pins/' + t['slug'] + '.jpg', SITE + '/templates/' + t['slug'] + '.html', BOARDS[t['style']],
                 'box template, dieline, %s, free printable, diy packaging' % st['name'].split(' (')[0].lower()])
CAT_BOARD = dict(box='Box Templates', mail='Mailer Box Templates', label='Labels and Wraps', cup='Cups and Sleeves', print='Cards and Print Templates')
for k in ORDER_ALL:
    st = STYLES[k]
    d = st['defaults']
    BOARDS.setdefault(k, CAT_BOARD.get(st.get('cat'), 'Box Templates'))
    jobs.append(dict(key='style-' + k, title=st['name'], sub='Free dieline generator + 3D', dims='%g × %g × %g mm' % (d['L'], d['W'], d['H']), color=st['color']))
    rows.append([st['h1'][:100], 'Free %s dieline generator with a 3D fold preview. Enter your size, download SVG, PDF or DXF. #dieline #boxtemplate #diypackaging' % st['short'].lower(),
                 SITE + '/assets/pins/style-' + k + '.jpg', SITE + '/' + ('' if st['path'] == 'index.html' else st['path']), BOARDS[k], 'dieline generator, box template, %s' % st['short'].lower()])
json.dump(jobs, open(os.path.join(HERE, 'content', 'pins.json'), 'w'), ensure_ascii=False)
os.makedirs(os.path.join(ROOT, 'pinterest'), exist_ok=True)
with open(os.path.join(ROOT, 'pinterest', 'pins.csv'), 'w', newline='', encoding='utf-8') as fh:
    w = csv.writer(fh)
    w.writerow(['Title', 'Description', 'Media URL', 'Link', 'Pinterest board', 'Keywords'])
    w.writerows(rows)

print('Built %d pages for %s' % (len(PAGES) + 1, SITE))
