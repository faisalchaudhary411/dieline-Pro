#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
PackDieline static site builder.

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
THEME_INIT = "<script>try{var t=localStorage.getItem('pd-theme');if(t)document.documentElement.setAttribute('data-theme',t)}catch(e){}</script>"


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
<meta name="theme-color" content="#1f4fd8">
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
<div class="nav-dropdown-menu">{items}<a href="{r}boxes/index.html">All styles →</a></div></div>
{a('Templates', 'templates/index.html', 'tpl')}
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
<div class="footer-col"><h4>Box styles</h4>{styles}</div>
<div class="footer-col"><h4>Resources</h4><a href="{r}templates/index.html">Templates</a><a href="{r}guides/index.html">Guides</a><a href="{r}blog/index.html">Blog</a><a href="{r}guides/3d-mockup-from-dieline.html">3D preview guide</a></div>
<div class="footer-col"><h4>Company</h4><a href="{r}about.html">About</a><a href="{r}contact.html">Contact</a><a href="{r}privacy.html">Privacy</a><a href="{r}terms.html">Terms</a></div>
</div><div class="footer-bottom">© {YEAR} {BRAND} · Free client-side packaging tools · Always test a sample before you print a run.</div></footer>
<script>
(function(){{
var d=document;
d.querySelectorAll('[data-nav-drop]').forEach(function(x){{var b=x.querySelector('button');b.addEventListener('click',function(e){{e.stopPropagation();var o=x.classList.toggle('open');b.setAttribute('aria-expanded',o)}})}});
d.addEventListener('click',function(){{d.querySelectorAll('[data-nav-drop]').forEach(function(x){{x.classList.remove('open')}})}});
var m=d.querySelector('[data-menu]');if(m)m.addEventListener('click',function(){{var n=d.querySelector('.nav');var o=n.classList.toggle('open');m.setAttribute('aria-expanded',o)}});
var t=d.querySelector('[data-theme-toggle]');if(t)t.addEventListener('click',function(){{var h=d.documentElement,cur=h.getAttribute('data-theme');if(!cur)cur=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';var nx=cur==='dark'?'light':'dark';h.setAttribute('data-theme',nx);try{{localStorage.setItem('pd-theme',nx)}}catch(e){{}}}});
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


def generator_page(key):
    s = STYLES[key]
    depth = 0 if s['path'] == 'index.html' else 1
    r = rel(depth)
    d = s['defaults']
    lab = s['labels']
    home = key == 'rte'
    title = 'Free Box Dieline Generator – 3D Fold Preview, SVG, PDF & DXF | PackDieline' if home else s['title']
    desc = ('Free dieline generator for 8 box styles. Enter L × W × H, watch the flat dieline fold in 3D, upload artwork and download 1:1 SVG, PDF or DXF. No signup.' if home else s['desc'])
    meta = dict(name=s['name'], slug=s['slug'], h1=s['h1'], title=title, defaults=d, mins=s['mins'])
    chips = ''.join(
        f'<button class="preset-chip" type="button" data-name="{E(p["name"])}" data-unit="{p["unit"]}" data-l="{p["l"]}" data-w="{p["w"]}" data-h="{p["h"]}">{E(p["label"])}</button>' for p in PRESETS[key])
    pills = ''.join(
        f'<a href="{r}{STYLES[k]["path"]}"{" class=on aria-current=page" if k == key else ""}>{E(STYLES[k]["short"])}</a>' for k in ORDER)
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
    crumbs = [('Home', 'index.html')] + ([] if home else [('Box styles', 'boxes/index.html')]) + [(s['name'], None)]
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "WebApplication", "name": s['h1'], "url": SITE + '/' + ('' if home else s['path']), "applicationCategory": "DesignApplication", "operatingSystem": "Any (web browser)",
         "description": desc, "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"}, "featureList": ["3D fold preview", "SVG export", "PDF export", "DXF export", "Unit toggle mm/in"]},
        breadcrumb_ld(crumbs),
        {"@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in faq]},
    ]}
    dxf_opts = ''.join(f'<option value="{k}">{E(v)}</option>' for k, v in
                       [('standard', 'Standard (CUT / CREASE / BLEED)'), ('illustrator', 'Illustrator-style (Thru-cut / Fold)'), ('cricut', 'Cricut / Maker (Cut / Score)')])
    swatches = ''.join(f'<button class="swatch" type="button" data-swatch="{c}" style="background:{c}" aria-label="Box colour {c}"></button>' for c in
                       ['#3b82f6', '#16a34a', '#f59e0b', '#ef4444', '#a855f7', '#111827', '#f8f5ee', '#c9a27a'])

    preset_chips = ''.join(f'<button class="preset-chip" type="button" data-dpreset="{k2}">{n2}</button>' for k2, n2 in [('minimal', 'Minimal'), ('kraft', 'Kraft eco'), ('luxury', 'Luxury gold'), ('playful', 'Playful'), ('spa', 'Spa green'), ('midnight', 'Midnight tech'), ('bold', 'Bold yellow')])
    out = head(title, desc, s['path'], depth, key, ld, extra=f'<link rel="preload" as="script" href="{r}js/vendor/three.min.js">' if False else '')
    out += nav(depth, 'gen' if home else '')
    out += f'''<div class="app" id="main">
<aside class="sidebar" aria-label="Box settings">
<div><span class="badge">Free · no signup</span><h1 id="pageTitle">{E(s["h1"])}</h1><p class="lead">{E(s["blurb"])}</p></div>
<div><div class="presets-label">Quick presets</div><div class="presets" id="presetBar">{chips}</div><div class="presets" id="recentBar" data-style="{key}"></div></div>
<div><div class="group-label" style="margin-bottom:.4rem">Units</div><div class="unit-toggle" role="group" aria-label="Units"><button type="button" id="btnMm" class="active" aria-pressed="true">mm</button><button type="button" id="btnIn" aria-pressed="false">inches</button></div></div>
<div class="fields">
{field('length', lab['L'], d['L'])}{field('width', lab['W'], d['W'])}{field('height', lab['H'], d['H'])}{field('bleed', 'Bleed margin', d['bleed'])}
{field('glueFlap', lab['glue'], d['glue'])}{field('tuckFlap', lab['tuck'] or 'Tuck', d['tuck'], hidden='tuck' in s['hide'])}
</div>
<label class="check"><input type="checkbox" id="showBleed" checked> Show bleed margin</label>
<details class="adv"><summary>Board thickness &amp; DXF layers</summary><div class="fields">
{field('boardThick', 'Board thickness (mm)', 0.4, '0.05')}{field('gsmHint', 'Or approx. GSM', 300, '10')}
<div class="field full"><button class="btn btn-secondary btn-sm" type="button" id="btnApplyThickness">Apply thickness → flaps</button><p class="hint" id="thicknessNote" style="margin-top:.4rem">Sets glue and tuck for your board.</p></div>
<div class="field full"><label for="dxfPreset">DXF layer preset</label><select id="dxfPreset">{dxf_opts}</select></div>
</div></details>
<div class="validation" id="validationMsg" role="status"></div>
<div class="legend"><span><i class="l-cut"></i>Cut</span><span><i class="l-crease"></i>Crease</span><span><i class="l-bleed"></i>Bleed</span></div>
</aside>
<section class="main" aria-label="Dieline and 3D preview">
<nav class="pill-row" aria-label="Box styles">{pills}</nav>
<div class="toolbar">
<button class="btn btn-primary" type="button" id="downloadSvg">⬇ SVG</button>
<button class="btn btn-secondary" type="button" id="downloadPdf">⬇ PDF</button>
<button class="btn btn-secondary" type="button" id="downloadDxf">⬇ DXF</button>
<button class="btn btn-secondary" type="button" id="downloadPng">⬇ PNG</button>
<button class="btn btn-secondary btn-sm" type="button" id="copyLink">Copy link</button>
<span class="spacer"></span><span class="kbd-hint">Press <b>S</b> to save SVG</span>
</div>
<div class="stats"><span class="stat">Flat size <b id="statW">–</b> × <b id="statH">–</b></span><span class="stat" id="sheetFit">–</span></div>
<div class="stage-tabs" role="tablist" aria-label="View"><button type="button" role="tab" class="active" data-tab="2d">Dieline</button><button type="button" role="tab" data-tab="3d">3D fold</button></div>
<div class="stage" id="stage" data-tab="2d">
<div class="card card-2d"><div class="card-head"><h2>Dieline (1:1 vector)</h2><span class="sub">Cut · Crease · Bleed</span></div><div class="svg-wrap"><svg id="previewSvg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet"></svg></div></div>
<div class="card card-3d" id="preview3dWrap"><div class="card-head"><h2>3D fold preview</h2><div class="view-btns"><button class="btn btn-secondary btn-sm" type="button" data-view="iso">3/4</button><button class="btn btn-secondary btn-sm" type="button" data-view="front">Front</button><button class="btn btn-secondary btn-sm" type="button" data-view="back">Back</button><button class="btn btn-secondary btn-sm" type="button" data-view="top">Top</button></div></div>
<div id="preview3d"><p class="no3d">Loading 3D preview…</p></div>
<div class="fold-bar"><button class="btn btn-primary btn-sm" type="button" id="btnPlay">↺ Unfold</button><input type="range" id="foldRange" min="0" max="100" value="100" aria-label="Fold progress"><span class="fold-label" id="foldLabel">Folded box</span></div>
<div class="opts3d">
<div><label class="check"><input type="checkbox" id="toggleLabels"> Panel labels</label></div>
<div><label class="check"><input type="checkbox" id="toggleSpin"> Auto-rotate</label></div>
<div><button class="btn btn-secondary btn-sm" type="button" id="snap3d">📷 Save 3D image</button></div>
</div></div>
</div>
<div class="card studio" id="designStudio"><div class="card-head"><h2>Design studio</h2><span class="sub">Colours, fonts, patterns, logo. Live on the 3D box.</span></div>
<div class="studio-body">
<div class="studio-presets"><span class="group-label">Start from a style</span><div class="preset-row">{preset_chips}</div></div>
<details class="ds" open><summary>Colour</summary><div class="ds-grid">
<div class="ds-full"><span class="group-label">Box colour</span><div class="swatches">{swatches}<input type="color" id="boxColor" value="#3b82f6" aria-label="Custom colour"></div></div>
<div><label class="group-label" for="dColor2">Second colour (gradient)</label><div class="inline"><input type="color" id="dColor2" data-d="color2" value="#1f4fd8"><button class="btn btn-secondary btn-sm" type="button" data-clear="color2">None</button></div></div>
<div><label class="group-label" for="dGrad">Gradient direction</label><select id="dGrad" data-d="gradDir"><option value="v">Top to bottom</option><option value="h">Left to right</option><option value="d">Diagonal</option></select></div>
</div></details>
<details class="ds" open><summary>Text</summary><div class="ds-grid">
<div class="ds-full"><label class="group-label" for="dHead">Headline (Enter = new line)</label><textarea id="dHead" data-d="headline" rows="2" maxlength="60" placeholder="Your brand or product name"></textarea></div>
<div><label class="group-label" for="dTag">Tagline</label><input type="text" id="dTag" data-d="tagline" maxlength="50" placeholder="e.g. Small batch, handmade"></div>
<div><label class="group-label" for="dDet">Detail line (front, bottom)</label><input type="text" id="dDet" data-d="details" maxlength="50" placeholder="e.g. NET WT 100 g"></div>
<div class="ds-full"><label class="group-label" for="dBack">Back panel text</label><textarea id="dBack" data-d="backText" rows="2" maxlength="220" placeholder="Ingredients, directions, story..."></textarea></div>
<div><label class="group-label" for="dFont">Font</label><select id="dFont" data-d="font"><option value="sans">Modern sans</option><option value="serif">Classic serif</option><option value="display">Bold display</option><option value="script">Script</option><option value="mono">Typewriter</option><option value="rounded">Friendly rounded</option></select></div>
<div><label class="group-label" for="dEffect">Text effect</label><select id="dEffect" data-d="effect"><option value="plain">Plain</option><option value="shadow">Shadow</option><option value="outline">Outline</option><option value="emboss">Emboss</option></select></div>
<div><label class="group-label" for="dTextCol">Text colour</label><div class="inline"><input type="color" id="dTextCol" data-d="textColor" value="#ffffff"><button class="btn btn-secondary btn-sm" type="button" data-clear="textColor">Auto</button></div></div>
<div><label class="group-label" for="dSize">Text size <output id="oSize">100%</output></label><input type="range" id="dSize" data-d="size" min="50" max="160" step="5" value="100"></div>
<div><label class="group-label" for="dSpace">Letter spacing</label><input type="range" id="dSpace" data-d="spacing" min="0" max="0.4" step="0.02" value="0"></div>
<div class="ds-checks"><label class="check"><input type="checkbox" data-d="caps"> UPPERCASE</label><label class="check"><input type="checkbox" data-d="rotate"> Vertical text (tall boxes)</label></div>
</div></details>
<details class="ds"><summary>Layout and decoration</summary><div class="ds-grid">
<div><label class="group-label" for="dWhere">Print on</label><select id="dWhere" data-d="where"><option value="front">Front only</option><option value="front-back">Front and back</option><option value="all-sides">Front, back and sides</option><option value="lid">Top lid only</option><option value="all">Everything incl. lid</option></select></div>
<div><label class="group-label" for="dBadge">Badge behind text</label><select id="dBadge" data-d="badge"><option value="none">None</option><option value="circle">Circle seal</option><option value="pill">Pill label</option><option value="ribbon">Ribbon band</option></select></div>
<div><label class="group-label" for="dBadgeCol">Badge colour</label><div class="inline"><input type="color" id="dBadgeCol" data-d="badgeColor" value="#ffffff"><button class="btn btn-secondary btn-sm" type="button" data-clear="badgeColor">Auto</button></div></div>
<div><label class="group-label" for="dFrame">Border</label><select id="dFrame" data-d="frame"><option value="none">None</option><option value="single">Single line</option><option value="double">Double line</option></select></div>
<div class="ds-checks"><label class="check"><input type="checkbox" data-d="barcode"> Sample barcode on back</label></div>
<div><label class="group-label" for="dPat">Pattern</label><select id="dPat" data-d="pattern"><option value="none">None</option><option value="stripes">Stripes</option><option value="diagonal">Diagonal lines</option><option value="dots">Dots</option><option value="grid">Grid</option><option value="chevron">Chevron</option><option value="waves">Waves</option><option value="kraft">Kraft paper speckle</option></select></div>
<div><label class="group-label" for="dPatCol">Pattern colour</label><div class="inline"><input type="color" id="dPatCol" data-d="patColor" value="#ffffff"><button class="btn btn-secondary btn-sm" type="button" data-clear="patColor">Auto</button></div></div>
<div><label class="group-label" for="dPatA">Pattern strength</label><input type="range" id="dPatA" data-d="patAlpha" min="0.04" max="0.5" step="0.02" value="0.14"></div>
<div><label class="group-label" for="dPatS">Pattern scale</label><input type="range" id="dPatS" data-d="patScale" min="0.5" max="3" step="0.1" value="1"></div>
</div></details>
<details class="ds"><summary>Artwork and logo</summary><div class="ds-grid">
<div><span class="group-label">Full artwork (covers the sheet)</span><label class="btn btn-secondary btn-sm" for="artFile" style="cursor:pointer">Upload image</label><input type="file" id="artFile" accept="image/*" hidden> <button class="btn btn-secondary btn-sm" type="button" id="clearArt" style="display:none">Remove</button></div>
<div><span class="group-label">Logo (placed above the headline)</span><label class="btn btn-secondary btn-sm" for="logoFile" style="cursor:pointer">Upload logo</label><input type="file" id="logoFile" accept="image/*" hidden> <button class="btn btn-secondary btn-sm" type="button" id="clearLogo" style="display:none">Remove</button></div>
<p class="hint ds-full">Images stay in your browser. They are never uploaded. Use a PNG with a transparent background for the logo.</p>
</div></details>
<div class="ds-export"><span class="group-label">Export your design (includes bleed)</span><div class="inline-btns"><button class="btn btn-primary btn-sm" type="button" id="dlArtPng">⬇ Artwork PNG (300 dpi)</button><button class="btn btn-primary btn-sm" type="button" id="dlArtPdf">⬇ Print PDF: artwork + dieline</button><button class="btn btn-secondary btn-sm" type="button" id="dlArtSvg">⬇ SVG with artwork</button></div><p class="hint">The PDF has 3 pages: artwork only, proof with cut and crease lines, dieline only. Check colours and fonts with your printer. Screen colours (RGB) can print differently (CMYK).</p></div>
<div class="studio-foot"><button class="btn btn-secondary btn-sm" type="button" id="dReset">Reset design</button><span class="hint">Fonts depend on your device. Always test a sample.</span></div>
</div></div>
<div class="specs" aria-label="Specifications"><div class="spec"><span>Finished size</span><strong id="specLWH">–</strong></div><div class="spec"><span>Flat sheet</span><strong id="specFlat">–</strong></div><div class="spec"><span>Glue / tuck</span><strong id="specFlaps">–</strong></div><div class="spec"><span>Sheet area</span><strong id="specArea">–</strong></div></div>
</section></div>
<main class="content-wrap wide" style="padding-top:0">
<h2>About the {E(s["name"])} dieline</h2>{intro}
<h3>Common uses</h3><ul>{uses}</ul>
<h2>How to use this generator</h2><ol>{steps}</ol>
<div class="callout"><p><strong>Always test a sample.</strong> Print the PDF at 100% on similar board, cut, score and fold before you approve a print run. Board thickness changes fit.</p></div>
{tpl_html}
<h2>Frequently asked questions</h2><div class="faq">{faq_html}</div>
<h2>Other box styles</h2><div class="style-grid">{related}</div>
</main>
'''
    out += footer(depth).replace('</body></html>', '')
    scripts = f'''<script>window.PD_PAGE={json.dumps({"style": key, "meta": meta})};</script>
<script defer src="{r}js/vendor/three.min.js"></script>
<script defer src="{r}js/vendor/jspdf.umd.min.js"></script>
<script defer src="{r}js/dieline-core.js"></script>
<script defer src="{r}js/thickness.js"></script>
<script defer src="{r}js/dxf-export.js"></script>
<script defer src="{r}js/ux-helpers.js"></script>
<script defer src="{r}js/box-design.js"></script>
<script defer src="{r}js/preview-3d.js"></script>
<script defer src="{r}js/app.js"></script>
<script>
(function(){{var st=document.getElementById('stage');document.querySelectorAll('.stage-tabs button').forEach(function(b){{b.addEventListener('click',function(){{document.querySelectorAll('.stage-tabs button').forEach(function(x){{x.classList.toggle('active',x===b)}});st.dataset.tab=b.dataset.tab;window.dispatchEvent(new Event('resize'))}})}})}})();
</script>
</body></html>
'''
    out += scripts
    write(s['path'], out, '1.0' if home else '0.9')


for k in ORDER:
    generator_page(k)

# ---------------------------------------------------------------------------
# Index pages
# ---------------------------------------------------------------------------
def style_cards(r):
    return ''.join(
        f'<a class="style-card" href="{r}{STYLES[k]["path"]}"><img src="{r}assets/{STYLES[k]["icon"]}" alt="" width="46" height="46"><strong>{E(STYLES[k]["name"])}</strong><span>{E(STYLES[k]["blurb"])}</span></a>' for k in ORDER)


content_page('boxes/index.html', 'All Box Styles – Free Dieline Generators | PackDieline',
             'Eight free box dieline generators: reverse and straight tuck end, auto-lock bottom, mailer, gable, pillow, sleeve and hexagon. Each has a 3D fold preview and SVG, PDF, DXF export.',
             'All box styles', 'Eight dieline generators with the same engine: exact geometry, a real 3D fold and 1:1 downloads.',
             '<div class="style-grid">' + style_cards('../') + '</div>'
             '<h2>Which style should I pick?</h2><div class="table-scroll"><table class="spec-table"><thead><tr><th>Need</th><th>Use</th></tr></thead><tbody>'
             '<tr><td>Retail carton for a bottle, tube or soap</td><td><a href="../index.html">Reverse tuck end</a> or <a href="straight-tuck-end.html">straight tuck end</a></td></tr>'
             '<tr><td>Heavy jar or bottle, no tape</td><td><a href="auto-lock-bottom.html">Auto-lock bottom</a></td></tr>'
             '<tr><td>Ship it to the customer</td><td><a href="mailer-box.html">Mailer</a></td></tr>'
             '<tr><td>Bakery or takeout with a handle</td><td><a href="gable-box.html">Gable</a></td></tr>'
             '<tr><td>Favor or small gift</td><td><a href="pillow-box.html">Pillow</a> or <a href="hexagon-box.html">hexagon</a></td></tr>'
             '<tr><td>Add branding to a product</td><td><a href="sleeve-belly-band.html">Sleeve / belly band</a></td></tr></tbody></table></div>',
             [('Home', 'index.html'), ('Box styles', None)], '', 1, priority='0.9', wide=True)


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
content_page('templates/index.html', 'Free Box Dieline Templates – Soap, Candle, Perfume, Mailer & More | PackDieline',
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
    title = '%s | PackDieline' % (t['h1'] + ' – Free SVG, PDF, DXF')
    desc = '%s Free %s dieline, %s. Open in the generator for a 3D fold preview and SVG, PDF, DXF download.' % (t['blurb'], s['short'], mm_dims)
    content_page('templates/%s.html' % t['slug'], title, desc, t['h1'], t['blurb'], body,
                 [('Home', 'index.html'), ('Templates', 'templates/index.html'), (t['name'], None)], 'tpl', 1, og=t['style'], cta=cta, priority='0.7', wide=True)

# guides
for g in GUIDES:
    body = g['body'] if 'body' in g else read(g['file'])
    content_page('guides/%s.html' % g['slug'], g['title'] + ' | PackDieline', g['desc'], g['title'], g['desc'], body,
                 [('Home', 'index.html'), ('Guides', 'guides/index.html'), (g['title'].split(':')[0], None)], 'guides', 1,
                 ld_extra=[{"@type": "Article", "headline": g['title'], "description": g['desc'], "dateModified": TODAY, "author": {"@type": "Organization", "name": BRAND}, "publisher": {"@type": "Organization", "name": BRAND}}], priority='0.7')
content_page('guides/index.html', 'Packaging Dieline Guides – Sizing, Printing, Board, Files | PackDieline',
             'Practical guides on dieline files, bleed, board weight, sizing and assembly for custom boxes.', 'Packaging guides', 'Short, practical articles for first-time box designers.',
             '<div class="post-grid">' + ''.join(f'<a class="post-card" href="{g["slug"]}.html"><strong>{E(g["title"])}</strong><span>{E(g["desc"])}</span></a>' for g in GUIDES) + '</div>',
             [('Home', 'index.html'), ('Guides', None)], 'guides', 1, priority='0.8', wide=True)

# blog
for b in BLOG:
    content_page('blog/%s.html' % b['slug'], b['title'] + ' | PackDieline Blog', b['desc'], b['title'], b['desc'], b['body'],
                 [('Home', 'index.html'), ('Blog', 'blog/index.html'), (b['title'][:48], None)], 'blog', 1,
                 ld_extra=[{"@type": "BlogPosting", "headline": b['title'], "description": b['desc'], "dateModified": TODAY, "author": {"@type": "Organization", "name": BRAND}}], priority='0.6')
content_page('blog/index.html', 'Packaging Blog – Tips for Small Brands | PackDieline', 'Short articles on prototyping, first production runs and choosing the right box.', 'Blog', 'Notes for small brands and makers.',
             '<div class="post-grid">' + ''.join(f'<a class="post-card" href="{b["slug"]}.html"><strong>{E(b["title"])}</strong><span>{E(b["desc"])}</span></a>' for b in BLOG) + '</div>',
             [('Home', 'index.html'), ('Blog', None)], 'blog', 1, priority='0.6', wide=True)

# static pages
def static_body(name):
    b = read(name + '.body.html').replace('hello@yourdomain.com', 'hello@' + HOST).replace('yourdomain.com', HOST)
    return b


about = static_body('about')
about = about.replace('Reverse Tuck End (RTE)</h3>', 'Eight box styles</h3>') if False else about
about += '<h2>New: real 3D fold preview</h2><p>Every generator folds the dieline you are about to download, using the same panels and creases. Drag the slider to see the order of folding, add colour or artwork, and save an image of the result.</p>'
content_page('about.html', 'About PackDieline – Free Packaging Dieline Generator', 'PackDieline is a free, browser-based dieline generator with a real 3D fold preview for eight box styles.', 'About PackDieline',
             'A free dieline generator that runs entirely in your browser.', about, [('Home', 'index.html'), ('About', None)], 'about', 0, priority='0.5')
contact = static_body('contact').replace('We’re prioritizing additional box styles (STE, mailer, auto-lock bottom, pillow), DXF export, and more product presets.', 'Tell us which box style, product preset or file format would help you most.')
content_page('contact.html', 'Contact PackDieline', 'Contact PackDieline for help, feature requests or partnerships.', 'Contact', 'Questions, feedback or a box style you need.', contact, [('Home', 'index.html'), ('Contact', None)], '', 0, priority='0.3')
privacy = static_body('privacy').replace('December 2025', 'December %d' % YEAR).replace('We do not upload your generated SVG or PDF files to any server.', 'We do not upload your generated files or any artwork you add to the 3D preview. Images are processed in your browser only.')
content_page('privacy.html', 'Privacy Policy | PackDieline', 'How PackDieline handles data: everything is processed in your browser.', 'Privacy Policy', 'Short version: your dimensions and artwork stay on your device.', privacy, [('Home', 'index.html'), ('Privacy', None)], '', 0, priority='0.3')
terms = static_body('terms').replace('December 2025', 'December %d' % YEAR).replace('You can preview results and download SVG and PDF files.', 'You can preview results in 2D and 3D and download SVG, PDF, DXF and PNG files.')
content_page('terms.html', 'Terms of Use | PackDieline', 'Terms of use for the PackDieline dieline generator.', 'Terms of Use', 'Plain-language terms for using the tool.', terms, [('Home', 'index.html'), ('Terms', None)], '', 0, priority='0.3')

# 404
w404 = head('Page not found | PackDieline', 'The page you were looking for does not exist.', '404.html', 0).replace('<meta name="robots" content="index, follow, max-image-preview:large">', '<meta name="robots" content="noindex">')
w404 += nav(0) + '<main id="main"><div class="page-hero"><h1>Page not found</h1><p>That page does not exist or has moved.</p><div class="cta-row"><a class="btn btn-primary" href="index.html">Open the generator</a><a class="btn btn-secondary" href="templates/index.html">Browse templates</a></div></div><div class="content-wrap wide"><h2>Box styles</h2><div class="style-grid">' + style_cards('') + '</div></div></main>' + footer(0)
write('404.html', w404)

# home extras: append a "why" section to index.html content (inserted before the FAQ)
idx_path = os.path.join(ROOT, 'index.html')
txt = open(idx_path, encoding='utf-8').read()
home_extra = '''<h2>Why PackDieline</h2>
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
write('site.webmanifest', json.dumps({"name": BRAND, "short_name": BRAND, "description": TAGLINE, "start_url": "./index.html", "display": "standalone", "background_color": "#f6f5f1", "theme_color": "#1f4fd8",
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
for k in ORDER:
    st = STYLES[k]
    d = st['defaults']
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
