# -*- coding: utf-8 -*-
"""Content + configuration for the Foldmock static site builder."""
import json, os

HERE = os.path.dirname(os.path.abspath(__file__))
PRESETS = json.load(open(os.path.join(HERE, 'content', 'presets.json'), encoding='utf-8'))

BRAND = 'Foldmock'
TAGLINE = 'Free box dieline generator with a real 3D fold preview'

# ---------------------------------------------------------------------------
# Box styles (one generator page each)
# ---------------------------------------------------------------------------
STYLES = {
 'rte': dict(
    path='index.html', slug='rte-box', name='Reverse Tuck End (RTE)', short='RTE', icon='icon-rte.svg', color='#2f6bff',
    h1='Reverse Tuck End Box Dieline Generator',
    title='Reverse Tuck End (RTE) Box Dieline Generator – Free SVG, PDF, DXF | Foldmock',
    desc='Free reverse tuck end box template generator. Enter L × W × H, watch it fold in 3D, then download a 1:1 SVG, PDF or DXF dieline. No signup, runs in your browser.',
    blurb='The classic retail carton: tuck flaps on opposite sides. Cosmetics, pharma, supplements.',
    labels=dict(L='Length (L)', W='Width / depth (W)', H='Height (H)', glue='Glue flap', tuck='Tuck flap'),
    defaults=dict(L=60, W=35, H=120, glue=15, tuck=15, bleed=3), mins=dict(L=10, W=10, H=10), hide=[],
    intro=[
      'A reverse tuck end (RTE) carton closes at the top and bottom with a lid and a tuck flap. The two tuck flaps hinge from <strong>opposite</strong> panels, so one end opens toward the front and the other toward the back. Dust flaps on the side panels fold in first and keep product from falling out when the box is opened.',
      'It is the default structure for lipsticks, serums, supplements, tea sachets and anything else sold on a shelf. It ships flat, glues on a single side seam and needs no tape. This generator draws the exact net for your size, so the same geometry you preview in 3D is what you download.'],
    uses=['Cosmetics and skincare bottles', 'Pharmacy and supplement cartons', 'Candles, soaps and small gifts', 'Retail sleeves for tubes and jars'],
    steps=['Measure the product at its widest point in all three directions and add 1–2 mm ease per side.', 'Enter L (front width), W (depth) and H (height). Check the 3D fold to confirm the tuck lands where you expect.', 'Pick a unit, set 3 mm (0.125 in) bleed, then download SVG for artwork, PDF for proofing or DXF for a die-maker.', 'Print or cut a sample on the real board before approving a run.'],
    faq=[('What does reverse tuck mean?', 'The top tuck opens toward the front and the bottom tuck toward the back (they hang from different panels). In a straight tuck end both open on the same side.'),
         ('How long should the tuck flap be?', 'Usually 12–20 mm for small cartons, and no deeper than the box depth W. Heavier board needs a slightly longer tuck so it grips.'),
         ('Why are the dust flaps shorter than half the width?', 'Opposing dust flaps must not collide when folded in, so each is limited to just under half of L. The generator enforces that automatically.')],
    related=['ste', 'alb', 'sleeve']),

 'ste': dict(
    path='boxes/straight-tuck-end.html', slug='straight-tuck-end', name='Straight Tuck End (STE)', short='STE', icon='icon-ste.svg', color='#0e9f6e',
    h1='Straight Tuck End Box Dieline Generator',
    title='Straight Tuck End (STE) Box Dieline Generator – Free SVG, PDF, DXF | Foldmock',
    desc='Free straight tuck end (STE) box template. Both tuck flaps open on the same side, so the carton opens like a book. 3D fold preview and SVG, PDF, DXF downloads.',
    blurb='Both tucks open on the same side. Quick to fill, popular for food and tea.',
    labels=dict(L='Length (L)', W='Width / depth (W)', H='Height (H)', glue='Glue flap', tuck='Tuck flap'),
    defaults=dict(L=60, W=35, H=120, glue=15, tuck=15, bleed=3), mins=dict(L=10, W=10, H=10), hide=[],
    intro=[
      'A straight tuck end (STE) carton has both closure flaps on the same panel, so the top and bottom open on the same side. Because the lids line up, the box fills quickly from the front and the printed face stays uninterrupted on the opposite side.',
      'Choose STE when the pack is filled by hand or from one direction and the front panel carries the artwork. Choose RTE when you want the opening hidden on a different side at each end.'],
    uses=['Loose-leaf tea and food packs', 'Cartons filled from one side', 'Retail boxes with a clean back panel', 'Hang-tab and display cartons'],
    steps=['Decide which panel is the back (it carries both lids).', 'Enter L, W and H for the inside size of the product pocket.', 'Scrub the 3D fold slider to see the dust flaps close before the lid.', 'Export SVG or DXF and test with a hand-cut sample.'],
    faq=[('STE or RTE: which is cheaper?', 'Board use is nearly identical. STE is slightly easier to run on automatic filling lines because both openings face the same direction.'),
         ('Do I need dust flaps?', 'They stop powders and small items from escaping and stiffen the box. They are included in this net by default.')],
    related=['rte', 'alb', 'mailer']),

 'mailer': dict(
    path='boxes/mailer-box.html', slug='mailer-box', name='Mailer Box', short='Mailer', icon='icon-mailer.svg', color='#d9822b',
    h1='Mailer Box Dieline Generator',
    title='Mailer Box Template Generator – Free Dieline SVG, PDF, DXF | Foldmock',
    desc='Free mailer box dieline generator with a tuck-front lid, double-walled front and corner tabs. See it fold in 3D and download SVG, PDF or DXF in any size.',
    blurb='One-piece tuck-top mailer with a front lip. For e-commerce and subscription boxes.',
    labels=dict(L='Length (L)', W='Width (W)', H='Height (H)', glue='Corner tab', tuck='Lid tuck'),
    defaults=dict(L=150, W=100, H=50, glue=20, tuck=20, bleed=3), mins=dict(L=40, W=40, H=15), hide=[],
    intro=[
      'This is a one-piece tuck-top mailer. The bottom panel sits in the middle, the four walls fold up from it, and the lid swings over from the back wall. The lid tuck slides into a pocket formed by the front wall and a folded-back front lip, and small lid flaps drop inside the side walls.',
      'Corner tabs on the front and back walls fold against the side walls so the box holds its square shape. Use it for e-commerce, subscription kits and anything that needs a stronger shell than a retail carton. It works best in E-flute or 350 g+ solid board.'],
    uses=['E-commerce and DTC shipping', 'Subscription and gift boxes', 'Book, apparel and accessory mailers', 'Sample and PR kits'],
    steps=['Enter the inside size of what you are shipping (L × W) and the wall height H.', 'Set corner tab and lid tuck. Tuck depth should not exceed the front lip pocket.', 'Fold in 3D: the box rises from the bottom panel, then the lid closes and the tuck goes into the front.', 'Export a DXF and ask your converter for a corrugated or kraft sample.'],
    faq=[('Is this the same as FEFCO 0427?', 'It follows the same one-piece fold-up idea, but corrugated converters add their own glue flaps and locks. Treat this as a design starting point and confirm structure with your converter.'),
         ('What board should I use?', 'Flat prototypes cut well from 300–350 g cardstock. For production, E-flute corrugated or heavy kraft is typical.')],
    related=['ste', 'rte', 'sleeve']),

 'pillow': dict(
    path='boxes/pillow-box.html', slug='pillow-box', name='Pillow Box', short='Pillow', icon='icon-pillow.svg', color='#d6457f',
    h1='Pillow Box Template Generator',
    title='Pillow Box Template Generator – Free SVG, PDF, DXF | Foldmock',
    desc='Free pillow box template maker for favors and small gifts. Set length, width and bulge, preview the curved fold in 3D, and download cut-ready SVG, PDF, DXF files.',
    blurb='Curved favor box rolled from a single sheet. Weddings, jewelry, small gifts.',
    labels=dict(L='Length (L)', W='Flat width (W)', H='Bulge / thickness (H)', glue='Glue flap', tuck='End curve depth'),
    defaults=dict(L=80, W=50, H=20, glue=10, tuck=8, bleed=3), mins=dict(L=30, W=20, H=4), hide=[],
    intro=[
      'A pillow box is a single sheet with curved top and bottom edges, rolled into a flattened tube. The curved edges meet in a lens-shaped seam, so the ends close without tape. The result is the soft, rounded look used for wedding favors and small gifts.',
      'Length is the long axis, flat width is how wide the pillow lies, and bulge sets how full it looks. The sheet width is calculated from the ellipse perimeter of that cross-section, so you get the circumference right without guessing.'],
    uses=['Wedding and party favors', 'Jewelry, soap and candy gifts', 'Gift card and voucher presentation', 'Cricut and Silhouette craft projects'],
    steps=['Measure the filling and add a little ease for width and bulge.', 'Increase end curve depth for a deeper, rounder seam; reduce it for a flatter end.', 'The 3D preview is an approximation, because paper bends rather than folds along straight lines. It is meant to show proportion.', 'Score the dashed lines lightly and curve the sheet before gluing.'],
    faq=[('Why is the 3D preview a bit different from the real box?', 'Pillow boxes are curved surfaces, not rigid folded panels. The preview bends the sheet smoothly to show proportions. Always test a paper sample.'),
         ('What paper works best?', '200–300 gsm cardstock curves cleanly. Heavier board cracks on the curve unless you score it lightly.')],
    related=['sleeve', 'rte', 'hexagon']),

 'alb': dict(
    path='boxes/auto-lock-bottom.html', slug='auto-lock-bottom', name='Auto-Lock Bottom (Snap-Lock)', short='Auto-Lock', icon='icon-alb.svg', color='#7c4dff',
    h1='Auto-Lock Bottom Box Dieline Generator',
    title='Auto-Lock Bottom Box Dieline Generator – Free SVG, PDF, DXF | Foldmock',
    desc='Free auto-lock (snap-lock) bottom box template with a tuck top. Tape-free locking bottom for bottles, jars and heavier products. 3D fold preview, SVG, PDF, DXF.',
    blurb='Tape-free locking bottom with a tuck top, for jars and heavier products.',
    labels=dict(L='Length (L)', W='Width / depth (W)', H='Height (H)', glue='Glue flap', tuck='Tuck flap'),
    defaults=dict(L=55, W=55, H=70, glue=15, tuck=15, bleed=3), mins=dict(L=25, W=25, H=20), hide=[],
    intro=[
      'This carton has a tuck-in top and a self-locking bottom. Two inner flaps fold first, then a short flap, then a long flap whose tongue passes up through a slit in the other. Nothing needs tape, and the finished bottom is flat and strong enough for jars and bottles.',
      'It is a snap-lock design: you close the bottom by hand. It is not the pre-glued crash-lock used on high-speed packing lines, which pops open from a flat-glued tube. If you need crash-lock for automated filling, ask your converter for their proven dieline and use this tool for the artwork layout.'],
    uses=['Candle and jar cartons', 'Bottles (serum, sauce, spirits samples)', 'Heavier retail products', 'Boxes that must stand without tape'],
    steps=['Enter the product size. Keep depth W at least 25 mm so the locking slit has room.', 'Watch the 3D fold: inner flaps close first, the long flap goes on top and its tongue locks.', 'Export the dieline and cut a sample on the board you plan to use.', 'If the tongue is loose, trim the slit a little shorter.'],
    faq=[('Is this crash-lock?', 'No. Crash-lock bottoms are glued flat at the factory and pop open. This is a hand-locked snap-lock bottom that uses the same footprint but a simpler fold.'),
         ('Can it hold heavy products?', 'The flaps lock but the board still carries the load. Use 350 gsm or heavier, and add an insert for glass.')],
    related=['rte', 'ste', 'gable']),

 'gable': dict(
    path='boxes/gable-box.html', slug='gable-box', name='Gable Box', short='Gable', icon='icon-gable.svg', color='#e0533d',
    h1='Gable Box Dieline Generator',
    title='Gable Box Template Generator – Free Dieline SVG, PDF, DXF | Foldmock',
    desc='Free gable box template with a carry handle and tape-free locking bottom. Set size and gable height, preview the roof folding in 3D, download SVG, PDF or DXF.',
    blurb='Carry-handle gable box for bakery, takeout and party favors.',
    labels=dict(L='Length (L)', W='Width / depth (W)', H='Height (H)', glue='Glue flap', tuck='Gable height'),
    defaults=dict(L=100, W=60, H=100, glue=15, tuck=30, bleed=3), mins=dict(L=40, W=30, H=30), hide=[],
    intro=[
      'A gable box has a pitched roof with a carry handle. The two wide walls extend into sloping roof panels that meet at the ridge, and the narrow walls end in triangular gables. The handle tabs fold up and are glued or pinned together. The bottom uses the same snap-lock as the auto-lock carton.',
      'Gable height sets how steep the roof is. The generator calculates the slope length and the exact tilt angle, so the roof edges meet the gable triangles without gaps.'],
    uses=['Bakery, cupcake and cookie boxes', 'Takeout and lunch boxes', 'Party and wedding favors', 'Gift bags with a handle'],
    steps=['Enter the box body size and a gable height. 25–40 mm is typical for small boxes.', 'In 3D, check that both roof panels meet and the handle tabs stand upright.', 'Glue the two handle tabs back to back (or use a brad) and punch the handle slot.', 'Food use: choose food-safe board or a liner.'],
    faq=[('How tall should the gable be?', 'Roughly one third to one half of the box depth W looks balanced. Taller gables are better for carrying, shorter ones stack better.'),
         ('Is the handle slot included?', 'Yes. Each handle tab has a cut slot, and the two slots line up when the tabs are joined.')],
    related=['alb', 'mailer', 'rte']),

 'sleeve': dict(
    path='boxes/sleeve-belly-band.html', slug='sleeve-belly-band', name='Sleeve / Belly Band', short='Sleeve', icon='icon-sleeve.svg', color='#0891b2',
    h1='Sleeve and Belly Band Dieline Generator',
    title='Sleeve & Belly Band Template Generator – Free SVG, PDF, DXF | Foldmock',
    desc='Free belly band and sleeve template generator. Wraps around soap, books, tea tins or cartons. Enter front width, band height and depth, then download SVG, PDF, DXF.',
    blurb='Open-ended wrap-around band. Soap, books, boxes and bundles.',
    labels=dict(L='Front width', W='Band height', H='Product depth', glue='Glue flap', tuck=''),
    defaults=dict(L=80, W=40, H=40, glue=12, tuck=15, bleed=3), mins=dict(L=20, W=10, H=10), hide=['tuck'],
    intro=[
      'A sleeve (or belly band) is a four-sided loop with a glued seam and open ends. It slides over a product to add branding, ingredients or a barcode without a full carton. Front width and product depth set the loop, and band height is how much of the product it covers.',
      'Sleeves are the cheapest packaging upgrade: one sheet, one glue line, no tuck flaps. Cut a few from 250–300 gsm paper and test the slide before you order.'],
    uses=['Handmade soap and bath bombs', 'Books, notebooks and bundles', 'Tea tins and candle jars', 'Sleeves over plain mailers or trays'],
    steps=['Measure the product front width and depth, then add about 1 mm ease per side so the sleeve slides.', 'Set the band height. A third of the product height is a common starting point.', 'The grey ghost box in 3D shows the product the band wraps.', 'Glue the flap to the inside of the last panel.'],
    faq=[('How much ease should I add?', '0.5–1 mm per side for paper, slightly more for thick board. A sleeve that is too tight tears when pushed on.')],
    related=['pillow', 'rte', 'mailer']),

 'hexagon': dict(
    path='boxes/hexagon-box.html', slug='hexagon-box', name='Hexagon Box', short='Hexagon', icon='icon-hexagon.svg', color='#9333ea',
    h1='Hexagon Box Dieline Generator',
    title='Hexagon Box Template Generator – Free Dieline SVG, PDF, DXF | Foldmock',
    desc='Free hexagonal box template with a hinged lid and glued base. Set side length and height, watch the six-sided fold in 3D, and download SVG, PDF or DXF.',
    blurb='Six-sided gift box with a hinged lid and tuck. Candles, truffles, gifts.',
    labels=dict(L='Side length', W='Base tab depth', H='Body height', glue='Glue flap', tuck='Lid tuck'),
    defaults=dict(L=40, W=20, H=90, glue=12, tuck=15, bleed=3), mins=dict(L=15, W=6, H=20), hide=[],
    intro=[
      'A hexagonal box has six equal side panels and two regular hexagon faces. This net hinges a hexagon base to the first panel and a hexagon lid to the opposite panel. Small tabs on the base fold up against the walls and are glued in place, and the lid closes with a tuck.',
      'Each wall turns 60 degrees from the next, and the glue flap closes the seventh seam. Side length is the length of one hexagon edge, so the box is roughly 1.73 times that wide across the flats.'],
    uses=['Candles and wax melts', 'Chocolates and truffles', 'Jewelry and keepsakes', 'Wedding and holiday gifts'],
    steps=['Enter the side length of the hexagon and the body height.', 'Fold the six walls, then the base and its tabs, then close the lid with the tuck.', 'Use a bone folder for the 60-degree creases; they crack easily on heavy board.', 'Glue the base tabs inside with a strong adhesive.'],
    faq=[('How wide is the box?', 'Across flats it is about 1.73 × side length, and across corners 2 × side length. A 40 mm side gives roughly 69 mm across flats.')],
    related=['gable', 'pillow', 'rte']),
}
ORDER = ['rte', 'ste', 'alb', 'mailer', 'gable', 'pillow', 'sleeve', 'hexagon']

# ---------------------------------------------------------------------------
# v3 structures (trays, cards, folds, labels, cylinders, cones)
# ---------------------------------------------------------------------------
NEW_ORDER = ['tray', 'label', 'wrap', 'can', 'cup', 'cupsleeve', 'foldcard', 'tent', 'trifold', 'zfold', 'gatefold', 'card', 'hangtag', 'doorhanger', 'coaster']
CATS = [('box', 'Boxes'), ('mail', 'Mailers'), ('label', 'Labels & wraps'), ('cup', 'Cups & sleeves'), ('print', 'Cards & print')]


def _ns(key, name, short, color, cat, kw, blurb, labels, defaults, mins, hide, intro, uses, steps, faq, related, h1=None, free='dieline'):
    lab = dict(L='Length (L)', W='Width (W)', H='Height (H)', glue='Glue flap', tuck='Tuck flap')
    lab.update(labels)
    d = dict(bleed=3, glue=8, tuck=15)
    d.update(defaults)
    h1 = h1 or (name + ' Template Generator')
    return dict(path='structures/%s.html' % key, slug=key, name=name, short=short, icon='icon-%s.svg' % key, color=color, cat=cat, kw=kw,
                h1=h1, title='%s – Free %s, 3D Preview, SVG, PDF, DXF | Foldmock' % (h1, free.capitalize()),
                desc='Free %s %s. Enter your size, preview it in 3D, add your own text and images, and download a 1:1 SVG, PDF or DXF. No signup.' % (name.lower(), free),
                blurb=blurb, labels=lab, defaults=d, mins=mins, hide=hide, intro=intro, uses=uses, steps=steps, faq=faq, related=related)


STYLES.update({
 'tray': _ns('tray', 'Open Tray', 'Tray', '#0ea5a4', 'box', 'tray food bakery cookie sushi gift open lid base',
   'Floor, four walls and corner tabs. Bakery, food and gift trays.',
   dict(L='Length (L)', W='Width (W)', H='Wall height (H)', glue='Corner tab'), dict(L=150, W=100, H=40, glue=25), dict(L=30, W=30, H=8), ['tuck'],
   ['An open tray is a flat floor with four walls that fold up. Corner tabs on the long walls fold against the short walls and lock the shape. It is the base of every two-piece box and a classic for baked goods, sushi and gift hampers.',
    'Make a lid by generating a second tray 2 to 3 mm bigger in length and width. Use food-safe board with a grease-proof lining for anything edible.'],
   ['Cookies, brownies and pastries', 'Sushi, deli and takeaway food', 'Gift hampers and kits', 'Base for a lid-and-tray box'],
   ['Measure the contents and add 3 mm of ease per side.', 'Set the wall height. Higher than 60 mm needs stiffer board.', 'Watch the walls rise in the 3D fold, then print the PDF on 300 gsm board.', 'Glue or tape the corner tabs to the inside of the short walls.'],
   [('How do I make a lid for this tray?', 'Generate a second tray 2 to 3 mm longer and wider, and a lower wall height (15 to 25 mm). It drops over the base like a shoe box lid.'), ('Are the corner tabs needed?', 'Yes. They hold the walls square and carry the glue. Make them about the wall height wide for a firm fold.')],
   ['mailer', 'ste', 'sleeve']),
 'label': _ns('label', 'Label & Sticker', 'Label', '#e11d48', 'label', 'label sticker bottle jar tag rectangle rounded stationery',
   'Flat rectangular label with rounded corners and bleed.',
   dict(L='Width (L)', W='Corner radius', H='Height (H)'), dict(L=100, W=4, H=60), dict(L=10, W=0, H=10), ['glue', 'tuck'],
   ['A flat label template sized to your product. Set width, height and corner radius, add your text and logo in the design studio and export a print-ready PDF with bleed and a cut line.',
    'Rounded corners (3 to 5 mm) peel better and look cleaner than sharp ones. Keep text 3 mm inside the cut line.'],
   ['Product stickers and shipping labels', 'Candle, soap and cosmetic labels', 'Bottle and jar front labels', 'Gift tags and seals'],
   ['Measure the flat area of the product where the label will sit.', 'Enter the width and height, then the corner radius.', 'Add your text and logo in the Design tab.', 'Download the print PDF and send the SVG to a cutter.'],
   [('How much bleed should a label have?', '2 to 3 mm on every side. The generator adds it for you and keeps it outside the cut line.'), ('Can I use this for wrap-around labels?', 'For a label that goes right around a jar or bottle use the Jar and Bottle Label Wrap generator, which shows the overlap and the cylinder in 3D.')],
   ['wrap', 'card', 'hangtag']),
 'wrap': _ns('wrap', 'Jar & Bottle Label Wrap', 'Wrap', '#7c3aed', 'label', 'jar bottle label wrap candle mason tin cylinder around circumference',
   'Wrap-around label that shows on a 3D cylinder. Enter the diameter.',
   dict(L='Diameter (L)', W='Product height (W)', H='Label height (H)', glue='Overlap'), dict(L=75, W=90, H=60, glue=8), dict(L=15, W=20, H=10), ['tuck'],
   ['A wrap-around label is a rectangle as wide as the circumference of the product (pi × diameter) plus a small overlap. Enter the diameter and the label height and the generator calculates the width for you, then wraps the artwork around a 3D jar.',
    'Keep the overlap between 3 and 10 mm and keep text away from the seam. Make the label 3 to 5 mm lower than the shoulder of the jar so it stays flat.'],
   ['Candle and mason jars', 'Bottles and tins', 'Spice and cosmetic jars', 'Supplement tubs'],
   ['Measure the outside diameter of the container where the label will sit.', 'Enter the diameter, product height and label height.', 'Place logos and text on the front third of the sheet. That is the part that faces the shopper.', 'Download the print PDF and cut along the red line.'],
   [('How wide is the label?', 'Pi × diameter + overlap. For a 75 mm jar with an 8 mm overlap the label is 243.6 mm wide. The generator shows the exact width.'), ('Where do I put text?', 'Keep your main design in the middle third of the sheet, which faces forward. Put barcodes or legal text on the back third.')],
   ['label', 'can', 'cup'], h1='Jar and Bottle Label Wrap Template Generator'),
 'can': _ns('can', 'Beverage Can Wrap', 'Can', '#0284c7', 'label', 'can beverage soda beer energy drink aluminium 330ml 500ml wrap shrink sleeve',
   'Full-body can wrap with 3D can ends. 330 ml, 500 ml and slim sizes.',
   dict(L='Can diameter (L)', H='Can height (H)', glue='Overlap'), dict(L=66, W=0, H=122, glue=8), dict(L=20, W=0, H=30), ['W', 'tuck'],
   ['A beverage can wrap is a flat rectangle printed edge to edge. Enter the can diameter and height and the generator calculates the exact sheet width and shows the finished wrap on a 3D can with metal ends.',
    'Standard 330 ml cans are 66 mm across and 115 mm tall. Slim 250 ml cans are about 58 mm across.'],
   ['Energy drink and soda concept art', 'Craft beer label mock-ups', 'Shrink sleeve and wrap print files', 'Packaging pitches and presentations'],
   ['Pick a can size preset or enter the diameter and height.', 'Design the artwork on the sheet. The middle third faces forward.', 'Rotate the 3D can to check the seam and the back.', 'Export the print PDF with bleed or a transparent PNG for pitches.'],
   [('What size is a standard can?', 'A 330 ml can is about 66 mm in diameter and 115 mm tall; a 500 ml can is 66 mm by 168 mm. Always check against your supplier spec sheet.'), ('Can I show it on a transparent background?', 'Yes. Open the Scene tab, choose Transparent and download a PNG.')],
   ['wrap', 'label', 'cup']),
 'cup': _ns('cup', 'Paper Cup Wrap', 'Cup', '#ea580c', 'cup', 'paper cup coffee tea cone fan sleeve wrap 8oz 12oz 16oz',
   'Cone-shaped paper cup blank. Enter top and bottom diameters.',
   dict(L='Top diameter (L)', W='Bottom diameter (W)', H='Height (H)', glue='Seam overlap'), dict(L=90, W=60, H=110, glue=8), dict(L=30, W=20, H=30), ['tuck'],
   ['A paper cup is cut from a fan-shaped blank. The arc length at the top equals the top circumference and the arc at the bottom equals the base circumference, so the shape depends on all three sizes: top diameter, bottom diameter and height.',
    'Enter the numbers and the generator calculates the fan angle and radii, bends the blank into a 3D cone and adds the bottom disc.'],
   ['Coffee and tea cup artwork', 'Ice cream and snack cups', 'Party and event cups', 'Cup branding mock-ups'],
   ['Enter the top diameter, bottom diameter and height of your cup.', 'Check the fan shape in the dieline view.', 'Add your artwork and watch it wrap in 3D.', 'Download the print PDF. Cups are usually printed and die-cut by a manufacturer.'],
   [('Why is the blank curved?', 'Wrapping a cone from a flat sheet needs a fan shape. The wider the cup is at the top compared with the bottom, the larger the fan angle.'), ('Can I use it for a cup holder sleeve?', 'Yes, use the Coffee Cup Sleeve generator for an open ring without a bottom.')],
   ['cupsleeve', 'wrap', 'can']),
 'cupsleeve': _ns('cupsleeve', 'Coffee Cup Sleeve', 'Cup sleeve', '#b45309', 'cup', 'coffee cup sleeve jacket holder cafe cone',
   'Curved sleeve that slides over a hot cup. Enter cup size.',
   dict(L='Top diameter (L)', W='Bottom diameter (W)', H='Sleeve height (H)', glue='Seam overlap'), dict(L=90, W=65, H=80, glue=8), dict(L=30, W=20, H=20), ['tuck'],
   ['A coffee cup sleeve is a ring cut from a cone. Measure the cup at the top and at the bottom of where the sleeve will sit and enter the sleeve height. The generator draws the arc-shaped blank and a 3D cone preview.',
    'Use 250 to 300 gsm board with a corrugated or kraft finish for insulation. Allow 3 mm of play so the sleeve slides over the cup.'],
   ['Coffee shop branding', 'Event and festival cups', 'Take-away tea and chocolate', 'Cafe launch artwork'],
   ['Measure the cup diameter at the top and bottom edge of the sleeve.', 'Enter the sleeve height. 80 mm is a common value.', 'Add your logo and text in the design studio.', 'Print, cut along the red line and glue the overlap.'],
   [('What size is a standard coffee sleeve?', 'For an 8 to 12 oz cup, about 90 mm at the top, 65 mm at the bottom and 80 mm high. Measure your own cup first.'), ('Do I need an overlap?', 'Yes. The overlap is the glued seam, 6 to 10 mm.')],
   ['cup', 'wrap', 'label']),
 'foldcard': _ns('foldcard', 'Folded Card & Invitation', 'Folded card', '#db2777', 'print', 'greeting card invitation folded a6 a5 wedding thank you book fold',
   'Greeting card that folds in half. Front cover and back with a spine.',
   dict(L='Width of one side (L)', H='Height (H)'), dict(L=105, W=0, H=148), dict(L=30, W=0, H=30), ['W', 'glue', 'tuck'],
   ['A folded card is one sheet with a crease down the middle. Enter the finished width of one side and the height; the dieline is twice that width. The 3D view shows the card closing along the spine.',
    'Common sizes are A6 (105 × 148 mm), A5 (148 × 210 mm) and 5 × 7 inches. Score before you fold, especially on heavy stock.'],
   ['Wedding and party invitations', 'Greeting and thank-you cards', 'Gift enclosure cards', 'Menus and programs'],
   ['Choose a card size or enter the width of one side and the height.', 'Add text and images on the front cover. Use the Inside tab for the inside spread.', 'Download the print PDF.', 'Score along the dashed line and fold.'],
   [('How wide is the sheet?', 'Twice the finished width. An A6 card (105 × 148 mm) is cut from a 210 × 148 mm sheet.'), ('Which side is the front?', 'The right panel of the flat sheet is the front cover, the left is the back cover.')],
   ['tent', 'card', 'trifold']),
 'tent': _ns('tent', 'Table Tent Card', 'Table tent', '#9333ea', 'print', 'table tent card menu place name number event restaurant a-frame',
   'A-frame table card. Choose the opening angle.',
   dict(L='Width (L)', W='Opening angle in degrees', H='Face height (H)'), dict(L=100, W=60, H=70), dict(L=30, W=20, H=20), ['glue', 'tuck'],
   ['A table tent is one panel folded in half to stand up. Enter the width, the height of each face and the opening angle between them. 50 to 70 degrees is stable on a flat table.',
    'The two faces have the same size so one side can be the menu and the other the promotion or table number.'],
   ['Restaurant menus and specials', 'Table numbers at events', 'Reserved signs', 'Hotel and cafe promos'],
   ['Enter the width and the face height.', 'Pick an opening angle that is stable. Wider means steadier.', 'Add text and images to the front.', 'Score the centre line and fold.'],
   [('What opening angle should I use?', '60 degrees is a good default. Below 40 degrees it tips over easily.'), ('Can I print both sides?', 'Yes. The back face is the upper half of the flat sheet; print it upside down so it reads correctly.')],
   ['foldcard', 'card', 'hangtag']),
 'trifold': _ns('trifold', 'Tri-fold Brochure', 'Tri-fold', '#16a34a', 'print', 'tri fold trifold brochure leaflet flyer letter fold a4',
   'Three-panel letter fold leaflet with a shorter tuck-in flap.',
   dict(L='Panel width (L)', W='Flap inset', H='Height (H)'), dict(L=99, W=4, H=210), dict(L=40, W=0, H=60), ['glue', 'tuck'],
   ['A tri-fold has three panels: cover, back and an inside flap that is a few millimetres shorter so the fold closes cleanly. Enter the panel width and the height; the sheet is about three panel widths wide.',
    'The standard A4 tri-fold has three panels of 99 mm, and a US letter tri-fold has panels of 3.67 inches.'],
   ['Menus and price lists', 'Service brochures', 'Event programs', 'Real estate leaflets'],
   ['Enter the panel width and the height.', 'Set the flap inset (2 to 5 mm).', 'Add text and images in the design studio.', 'Score both creases before folding.'],
   [('Why is one panel shorter?', 'The inside flap is 2 to 4 mm narrower so it tucks in without bunching against the fold.'), ('What is a letter fold?', 'Another name for the tri-fold: the sheet folds in thirds like a letter.')],
   ['zfold', 'gatefold', 'foldcard']),
 'zfold': _ns('zfold', 'Z-fold Brochure', 'Z-fold', '#0d9488', 'print', 'z fold zfold accordion brochure leaflet map menu',
   'Three equal panels folding in a zigzag.',
   dict(L='Panel width (L)', H='Height (H)'), dict(L=99, W=0, H=210), dict(L=40, W=0, H=60), ['W', 'glue', 'tuck'],
   ['A Z-fold has three equal panels folded in opposite directions so the sheet opens like an accordion. It works well for maps, menus and step-by-step guides because every panel is visible when it is opened.',
    'Score each fold before folding to avoid cracking on heavy stock.'],
   ['Maps and city guides', 'Menus and itineraries', 'Instruction leaflets', 'Event timelines'],
   ['Enter the panel width and the height.', 'Add content to each panel on the flat sheet.', 'Fold the left panel forward and the right panel back.', 'Print on 130 to 170 gsm paper for the best result.'],
   [('How is it different from a tri-fold?', 'A tri-fold wraps panels inward. A Z-fold alternates so the sheet opens flat like an accordion.'), ('How wide is the sheet?', 'Three panel widths exactly.')],
   ['trifold', 'gatefold', 'foldcard']),
 'gatefold': _ns('gatefold', 'Gate-fold Brochure', 'Gate-fold', '#4f46e5', 'print', 'gate fold gatefold brochure wedding invitation doors open',
   'Two doors that open outward from a centre panel.',
   dict(L='Centre panel width (L)', W='Gap between doors', H='Height (H)'), dict(L=100, W=4, H=150), dict(L=40, W=0, H=60), ['glue', 'tuck'],
   ['A gate fold has a wide centre panel and two narrow doors that meet in the middle when closed. It looks premium for invitations, jewellery inserts and annual reports.',
    'The two doors are slightly narrower than half the centre so they do not overlap. Leave a 2 to 4 mm gap.'],
   ['Wedding invitations', 'Luxury brochures and menus', 'Product inserts', 'Annual report covers'],
   ['Enter the centre width and the height.', 'Set the gap between the closed doors.', 'Design the outside on the doors and the inside on the centre.', 'Score both folds and fold the doors inward.'],
   [('How wide is each door?', 'Half of the centre width minus half of the gap.'), ('Why does the 3D view show the back of the doors?', 'When closed, the outside of the doors faces you. Use the Inside design to print on the reverse.')],
   ['trifold', 'zfold', 'foldcard']),
 'card': _ns('card', 'Business Card & Gift Card', 'Card', '#f59e0b', 'print', 'business card gift card postcard loyalty id name card flat',
   'Flat card with rounded corners. Standard business and gift card sizes.',
   dict(L='Width (L)', W='Corner radius', H='Height (H)'), dict(L=89, W=3, H=51), dict(L=20, W=0, H=20), ['glue', 'tuck'],
   ['A flat card template with bleed and a cut line. The standard business card is 89 × 51 mm (3.5 × 2 inches) in the US and 85 × 55 mm in much of Europe. A credit-card size gift card is 85.6 × 54 mm.',
    'Keep text and logos 3 mm inside the cut line and extend backgrounds into the bleed.'],
   ['Business cards', 'Gift and loyalty cards', 'Postcards and thank-you cards', 'Name and ID cards'],
   ['Choose a size or enter your own.', 'Set the corner radius (0 for square).', 'Add your logo and text in the design studio.', 'Download the print PDF with bleed.'],
   [('What bleed do I need?', '3 mm on each side is the standard. The generator adds it automatically.'), ('How do I design the back?', 'Open the Design tab, choose Inside and add layers. It exports as a mirrored back page.')],
   ['label', 'hangtag', 'foldcard']),
 'hangtag': _ns('hangtag', 'Hang Tag', 'Hang tag', '#ca8a04', 'print', 'hang tag price tag gift tag clothing swing label hole string',
   'Tag with a hole for string and chamfered top corners.',
   dict(L='Width (L)', W='Hole diameter', H='Height (H)', glue='Corner chamfer'), dict(L=50, W=6, H=90, glue=8), dict(L=20, W=2, H=30), ['tuck'],
   ['A hang tag is a small flat card with a punched hole for string. Enter the width and height, the hole diameter and how much the top corners are chamfered.',
    'A 4 to 6 mm hole is typical. Keep 5 mm of board between the hole and the edge so the tag does not tear.'],
   ['Clothing and candle tags', 'Gift tags', 'Price and product info tags', 'Wedding favour tags'],
   ['Enter the size, hole diameter and chamfer.', 'Add your text and logo.', 'Cut the hole as part of the cut line.', 'Thread with cord or ribbon.'],
   [('What size is a typical hang tag?', '50 × 90 mm for clothing and 30 × 60 mm for price tags.'), ('How big should the hole be?', '4 to 6 mm for string, 8 mm for ribbon.')],
   ['card', 'label', 'doorhanger']),
 'doorhanger': _ns('doorhanger', 'Door Hanger', 'Door hanger', '#dc2626', 'print', 'door hanger knob hotel do not disturb marketing flyer',
   'Door knob hanger with a round hole and a slit.',
   dict(L='Width (L)', W='Hole diameter', H='Height (H)'), dict(L=90, W=35, H=230), dict(L=40, W=20, H=100), ['glue', 'tuck'],
   ['A door hanger is a tall rectangle with a large round hole that fits over a door knob and a slit that lets it slip on. The default 90 × 230 mm with a 35 mm hole fits most knobs.',
    'Use 300 to 350 gsm board so it holds its shape and does not tear at the slit.'],
   ['Hotel do-not-disturb signs', 'Local marketing and menus', 'Real estate flyers', 'Airbnb guest notices'],
   ['Enter the width, height and hole diameter.', 'Add artwork to both sides if you need.', 'Cut the round hole and the slit as one path.', 'Check that the slit is wider than the door knob neck.'],
   [('How big is the hole?', '32 to 38 mm fits most door knobs.'), ('Does it need a slit?', 'Yes, otherwise it cannot be slipped over the knob.')],
   ['hangtag', 'card', 'tent']),
 'coaster': _ns('coaster', 'Round Coaster', 'Coaster', '#475569', 'print', 'coaster round circle drink beer mat cup',
   'Round coaster with bleed and a cut circle.',
   dict(L='Diameter (L)'), dict(L=95, W=0, H=95), dict(L=30, W=0, H=30), ['W', 'H', 'glue', 'tuck'],
   ['A round coaster is a circle of thick board. The usual size is 90 to 100 mm across. Add 3 mm of bleed so the print runs to the edge after die cutting.',
    'Use 1.5 to 2 mm coaster board for absorbency.'],
   ['Bar and cafe coasters', 'Wedding and event favours', 'Brand giveaways', 'Beer mats'],
   ['Enter the diameter.', 'Add your design.', 'Print and die cut with the circle.', 'Round the edges with a light sanding for a neat finish.'],
   [('What size is a coaster?', '90 to 100 mm is standard.'), ('What board should I use?', 'Absorbent coaster board of 1.5 to 2 mm.')],
   ['card', 'label', 'hangtag']),
})
ORDER_ALL = ORDER + NEW_ORDER
for _k in ORDER:
    STYLES[_k].setdefault('cat', 'mail' if _k == 'mailer' else 'box')
    STYLES[_k].setdefault('kw', '')

PRESETS.update({
 'tray': [dict(name='Cookie Tray', unit='mm', l='150', w='100', h='35', label='Cookie tray'), dict(name='Gift Tray', unit='mm', l='220', w='160', h='45', label='Gift tray'), dict(name='Sushi Tray', unit='mm', l='200', w='120', h='30', label='Sushi tray')],
 'label': [dict(name='Soap Label', unit='mm', l='80', w='3', h='40', label='Soap 80×40'), dict(name='Bottle Label', unit='mm', l='100', w='4', h='60', label='Bottle'), dict(name='Shipping Label', unit='mm', l='150', w='0', h='100', label='Shipping 4×6')],
 'wrap': [dict(name='Candle Jar 8oz', unit='mm', l='75', w='90', h='60', label='Candle 8 oz'), dict(name='Mason Jar', unit='mm', l='70', w='95', h='55', label='Mason jar'), dict(name='Bottle 500ml', unit='mm', l='65', w='200', h='100', label='Bottle 500 ml')],
 'can': [dict(name='330ml Can', unit='mm', l='66', w='0', h='122', label='330 ml'), dict(name='Slim Can 250ml', unit='mm', l='58', w='0', h='135', label='Slim 250 ml'), dict(name='500ml Can', unit='mm', l='66', w='0', h='168', label='500 ml')],
 'cup': [dict(name='8oz Cup', unit='mm', l='80', w='56', h='92', label='8 oz'), dict(name='12oz Cup', unit='mm', l='90', w='60', h='110', label='12 oz'), dict(name='16oz Cup', unit='mm', l='90', w='60', h='136', label='16 oz')],
 'cupsleeve': [dict(name='Standard Sleeve', unit='mm', l='90', w='65', h='80', label='Standard'), dict(name='Tall Sleeve', unit='mm', l='92', w='66', h='95', label='Tall')],
 'foldcard': [dict(name='A6 Card', unit='mm', l='105', w='0', h='148', label='A6'), dict(name='A5 Card', unit='mm', l='148', w='0', h='210', label='A5'), dict(name='5x7 Card', unit='in', l='5', w='0', h='7', label='5×7 in')],
 'tent': [dict(name='Table Number', unit='mm', l='100', w='60', h='70', label='Table number'), dict(name='Menu Tent', unit='mm', l='100', w='60', h='150', label='Menu tent')],
 'trifold': [dict(name='A4 Tri-fold', unit='mm', l='99', w='4', h='210', label='A4'), dict(name='Letter Tri-fold', unit='in', l='3.67', w='0.15', h='8.5', label='US letter')],
 'zfold': [dict(name='A4 Z-fold', unit='mm', l='99', w='0', h='210', label='A4'), dict(name='Letter Z-fold', unit='in', l='3.67', w='0', h='8.5', label='US letter')],
 'gatefold': [dict(name='Invitation Gatefold', unit='mm', l='100', w='4', h='150', label='Invitation'), dict(name='Brochure Gatefold', unit='mm', l='148', w='4', h='210', label='Brochure')],
 'card': [dict(name='Business Card', unit='mm', l='89', w='3', h='51', label='Business 3.5×2 in'), dict(name='Gift Card', unit='mm', l='85.6', w='3.5', h='54', label='Gift card'), dict(name='A6 Postcard', unit='mm', l='148', w='3', h='105', label='A6 postcard')],
 'hangtag': [dict(name='Gift Tag', unit='mm', l='50', w='6', h='90', label='Gift tag'), dict(name='Price Tag', unit='mm', l='30', w='4', h='60', label='Price tag'), dict(name='Large Tag', unit='mm', l='60', w='6', h='110', label='Large')],
 'doorhanger': [dict(name='Standard Door Hanger', unit='mm', l='90', w='35', h='230', label='3.5×9 in'), dict(name='Large Door Hanger', unit='mm', l='105', w='38', h='260', label='Large')],
 'coaster': [dict(name='Round Coaster', unit='mm', l='95', w='0', h='95', label='95 mm'), dict(name='Large Coaster', unit='mm', l='105', w='0', h='105', label='105 mm')],
})

# ---------------------------------------------------------------------------
# Ready-made templates (one page each, slug kept from the original site)
# ---------------------------------------------------------------------------
def T(slug, style, name, L, W, H, unit, h1, blurb, fits, tip):
    return dict(slug=slug, style=style, name=name, L=L, W=W, H=H, unit=unit, h1=h1, blurb=blurb, fits=fits, tip=tip)

TEMPLATES = [
 T('soap-bar-box-dieline', 'rte', 'Soap Bar Box', 3.5, 1, 2.5, 'in', 'Soap Bar Box Dieline (3.5 × 1 × 2.5 in)', 'Reverse tuck end carton sized for a standard handmade soap bar.', 'a typical 4 oz artisan soap bar', 'Wrap a belly band over the box for ingredients and a barcode.'),
 T('30ml-serum-bottle-box-dieline', 'rte', '30ml Serum Box', 36, 36, 105, 'mm', '30ml Serum Bottle Box Dieline (36 × 36 × 105 mm)', 'Square RTE carton for 30 ml dropper bottles.', 'a standard 30 ml (1 oz) dropper bottle with cap', 'Measure the cap height, not the glass height. Droppers are taller than they look.'),
 T('perfume-50ml-box-dieline', 'rte', '50ml Perfume Box', 55, 35, 115, 'mm', '50ml Perfume Bottle Box Dieline (55 × 35 × 115 mm)', 'Tall RTE carton for 50 ml perfume bottles.', 'most 50 ml rectangular perfume bottles', 'Add a die-cut insert if the bottle is glass and heavy.'),
 T('candle-jar-box-dieline', 'rte', 'Candle Jar Box', 80, 80, 100, 'mm', '8oz Candle Jar Box Dieline (80 × 80 × 100 mm)', 'Square RTE carton for an 8 oz candle jar.', 'an 8 oz straight-sided candle jar with lid', 'Heavy jars want a locking bottom; try the auto-lock template.'),
 T('lip-gloss-box-dieline', 'rte', 'Lip Gloss Box', 22, 22, 115, 'mm', 'Lip Gloss Box Dieline (22 × 22 × 115 mm)', 'Slim RTE carton for lip gloss tubes.', 'standard lip gloss and mascara tubes', 'Narrow boxes need a shorter tuck, 10–12 mm is enough.'),
 T('mascara-box-dieline', 'rte', 'Mascara Box', 20, 20, 120, 'mm', 'Mascara Box Dieline (20 × 20 × 120 mm)', 'Narrow RTE carton for mascara tubes.', 'most mascara tubes up to 18 mm diameter', 'Keep L and W at least 2 mm larger than the tube diameter.'),
 T('nail-polish-box-dieline', 'rte', 'Nail Polish Box', 35, 35, 80, 'mm', 'Nail Polish Bottle Box Dieline (35 × 35 × 80 mm)', 'Compact RTE carton for 15 ml nail polish bottles.', 'a 15 ml nail polish bottle', 'Print the shade name on the front panel and the barcode on the bottom.'),
 T('rte-50x50x120mm-box-dieline', 'rte', 'RTE 50×50×120', 50, 50, 120, 'mm', '50 × 50 × 120 mm Reverse Tuck End Box Dieline', 'Square RTE carton, a good starting size for bottles.', 'bottles and tubes up to about 46 mm wide', 'Tweak the tuck flap if your board is heavier than 350 gsm.'),
 T('rte-60x40x150mm-box-dieline', 'rte', 'RTE 60×40×150', 60, 40, 150, 'mm', '60 × 40 × 150 mm Reverse Tuck End Box Dieline', 'Tall slim RTE carton.', 'tall slim products such as sprays and wine miniatures', 'Tall boxes benefit from a stiffer board to avoid bowing.'),
 T('rte-100x50x30mm-box-dieline', 'rte', 'RTE 100×50×30', 100, 50, 30, 'mm', '100 × 50 × 30 mm Flat RTE Box Dieline', 'Flat RTE carton for cards, accessories and sachets.', 'flat items such as business cards and cables', 'With a short H the dust flaps get small, which is normal.'),
 T('rte-4x4x6in-box-dieline', 'rte', 'RTE 4×4×6 in', 4, 4, 6, 'in', '4 × 4 × 6 Inch Reverse Tuck End Box Dieline', 'Square RTE carton in inches for the US market.', 'a 4 in square product up to 6 in tall', 'US printers usually quote Letter or Tabloid sheets; check the sheet-fit line in the generator.'),
 T('macaron-box-dieline', 'rte', 'Macaron Box', 120, 40, 40, 'mm', 'Macaron Box Dieline (120 × 40 × 40 mm)', 'Long, low RTE carton sized for a row of macarons.', 'a row of six 35 mm macarons', 'Food contact needs food-safe board or an inner tray.'),
 T('tea-box-70x70x90mm-dieline', 'ste', 'Tea Box', 70, 70, 90, 'mm', '70 × 70 × 90 mm Tea Box Dieline (Straight Tuck End)', 'Straight tuck end carton for loose-leaf tea.', 'about 50–75 g of loose-leaf tea in a pouch', 'STE opens from one side, which suits hand-filled tea packs.'),
 T('alb-55x55x70mm-jar-box-dieline', 'alb', 'Jar Box', 55, 55, 70, 'mm', '55 × 55 × 70 mm Auto-Lock Bottom Jar Box Dieline', 'Snap-lock bottom carton for 50 ml jars.', 'a 50 ml cosmetic jar', 'The snap-lock bottom stays shut without tape. Test the tongue on your board.'),
 T('mailer-200x150x80mm-dieline', 'mailer', 'Medium Mailer', 200, 150, 80, 'mm', '200 × 150 × 80 mm Mailer Box Dieline', 'Tuck-top mailer for apparel, kits and gifts.', 'folded apparel, a small kit or several products', 'Test with E-flute or 350 gsm kraft before ordering.'),
 T('mailer-250x180x40mm-dieline', 'mailer', 'Book Mailer', 250, 180, 40, 'mm', '250 × 180 × 40 mm Book / Flat Mailer Dieline', 'Low-profile mailer for books, prints and flat goods.', 'A5 books, art prints and flat shipments', 'Keep H low and add stiffening board so flat goods do not bend.'),
 T('gable-150x100x80mm-bakery-dieline', 'gable', 'Bakery Gable', 150, 100, 80, 'mm', '150 × 100 × 80 mm Gable Box Dieline', 'Gable box with a carry handle for bakery goods.', 'a small cake slice, half a dozen cookies or pastries', 'Use grease-resistant or food-safe board for baked goods.'),
 T('cupcake-gable-dieline', 'gable', 'Cupcake Gable', 90, 90, 90, 'mm', 'Single Cupcake Gable Box Dieline (90 × 90 × 90 mm)', 'Square gable box for one cupcake.', 'a standard cupcake in a liner', 'Add an insert or a liner so the cupcake does not slide.'),
 T('hexagon-40mm-side-candle-dieline', 'hexagon', 'Hexagon Candle Box', 40, 25, 90, 'mm', 'Hexagon Box Dieline (40 mm side × 90 mm tall)', 'Hexagonal gift box with a hinged lid.', 'a small candle, truffle collection or gift', 'Score the 60-degree creases lightly and use a bone folder.'),
 T('pillow-wedding-favor-dieline', 'pillow', 'Wedding Favor', 80, 50, 20, 'mm', 'Wedding Favor Pillow Box Dieline (80 × 50 × 20 mm)', 'Classic pillow favor box for sweets or a small gift.', 'sugared almonds, a small soap or jewelry', 'Use 250 gsm paper; it curves cleanly without cracking.'),
 T('sleeve-90x35x50mm-soap-dieline', 'sleeve', 'Soap Sleeve', 90, 35, 50, 'mm', 'Soap Sleeve Dieline (90 mm wide × 35 mm band × 50 mm deep)', 'Belly band sleeve for a bar of soap.', 'a 90 × 50 mm soap bar', 'Wrap the band around the soap and glue only at the seam.'),
]

# ---------------------------------------------------------------------------
# Guides
# ---------------------------------------------------------------------------
GUIDES = [
 dict(slug='dieline-line-types', title='Dieline Line Types: Cut, Crease and Bleed Explained', desc='What the red, blue and green lines in a packaging dieline mean, how printers use them, and how to keep your layers clean.', file='dieline-line-types.body.html'),
 dict(slug='choosing-cardstock-gsm', title='Choosing Cardstock and Board Weight (GSM) for Boxes', desc='How to pick the right GSM and caliper for folding cartons, from lightweight favors to heavy retail packs.', file='choosing-cardstock-gsm.body.html'),
 dict(slug='bleed-safety-trap-packaging', title='Bleed, Safety Margin and Trap on Packaging Artwork', desc='How much bleed to add, where to keep text, and what trapping means. A plain-English guide for first-time box designers.', body="""
<p>Three margins decide whether printed packaging looks sharp or sloppy: bleed, safety and trap. They solve one problem: cutting and folding are never perfect.</p>
<h2>Bleed: extend past the cut</h2>
<p>Bleed is artwork that runs beyond the cut line. A die can shift by a millimetre or two, so without bleed a hairline of unprinted white can show on the edge. Use <strong>3 mm (0.125 in)</strong> unless your printer asks for something else. Foldmock draws it as the green rectangle and you can switch it on or off.</p>
<h2>Safety margin: keep text inside</h2>
<p>Keep logos, barcodes and text at least <strong>3–5 mm inside</strong> every cut and crease line. Folds are the biggest risk. Board moves when it is scored and folded, so type that touches a crease looks crooked even when everything is cut correctly.</p>
<div class="callout"><p><strong>Rule of thumb:</strong> background to the bleed line, important content 3–5 mm inside the cut, nothing important across a fold.</p></div>
<h2>Trap: overlap where colours meet</h2>
<p>Trapping is a very small overlap between two adjacent ink colours so a slight misregistration does not leave a gap. Digital printers usually handle it automatically. For offset or flexo, ask your printer whether they trap for you or want trapped artwork.</p>
<h2>Where the dieline itself goes</h2>
<ul><li>Keep the dieline on its own layer, as a spot colour or named layer such as <code>CUT</code> and <code>CREASE</code>.</li><li>Set it to overprint or hide it before exporting final artwork so it does not print.</li><li>Do not scale the dieline. Resize artwork to fit it.</li></ul>
<h2>Check before sending</h2>
<ol><li>Is the artwork at least 300 ppi at final size?</li><li>Do colours reach the bleed line on every edge, including flaps?</li><li>Is text clear of folds and the glue area?</li><li>Is the glue flap free of varnish and ink where adhesive goes?</li></ol>
<p>Next: <a href="how-to-send-dieline-to-printer.html">how to send a dieline to a printer</a>.</p>"""),
 dict(slug='board-thickness-and-tuck-fit', title='Board Thickness and Tuck Fit: Why Boxes Bind or Pop Open', desc='How paper thickness changes flap lengths and tuck clearance, with practical numbers and how to use the thickness helper.', body="""
<p>A carton that works in 250 gsm paper can jam in 400 gsm board. Thickness takes space at every fold, and it adds up where flaps stack.</p>
<h2>Where thickness bites</h2>
<ul><li><strong>Tuck flap:</strong> it must slide into a gap the thickness of the board. Too tight and it buckles; too loose and the lid pops open.</li><li><strong>Dust flaps:</strong> they stack under the lid, so the closed lid sits higher by 2–3 board thicknesses.</li><li><strong>Glue flap:</strong> it adds a layer on one wall. Heavy board needs a wider flap for enough bond area.</li><li><strong>Locks and slits:</strong> slits should be a little shorter than the tongue so the lock grips.</li></ul>
<h2>Typical caliper by weight</h2>
<div class="table-scroll"><table class="spec-table"><thead><tr><th>Board</th><th>Approx. caliper</th><th>Good for</th></tr></thead><tbody>
<tr><td>250 gsm paper / card</td><td>0.30 mm</td><td>Favors, sleeves, prototypes</td></tr>
<tr><td>300–350 gsm SBS</td><td>0.40–0.50 mm</td><td>Retail cartons</td></tr>
<tr><td>400+ gsm / thin kraft</td><td>0.55–0.70 mm</td><td>Heavier products, mailers</td></tr>
<tr><td>E-flute corrugated</td><td>1.2–1.8 mm</td><td>Shipping mailers</td></tr></tbody></table></div>
<p>These are rough values. Caliper varies by mill and coating, so always measure your actual sheet with a micrometer or ask the supplier.</p>
<h2>Using the thickness helper</h2>
<p>Open <em>Board &amp; flaps</em> in any generator, enter the thickness (or approximate gsm), and press <strong>Apply thickness → flaps</strong>. It sets the glue and tuck lengths for that board. The same thickness is used in the 3D preview to keep stacked flaps from overlapping.</p>
<div class="callout"><p><strong>Always prototype.</strong> Cut one sample on the real board. Adjust the tuck by 1–2 mm if it binds or slips, then lock the numbers.</p></div>
<p>See also: <a href="choosing-cardstock-gsm.html">choosing cardstock weight</a>.</p>"""),
 dict(slug='dxf-for-cricut-vs-commercial-die', title='DXF for Cricut vs Commercial Dies: Which Export to Use', desc='Which file to send a Cricut or Silhouette, which to send a die-maker, and how to map cut and score layers correctly.', body="""
<p>A dieline is the same geometry whether you cut one at home or ten thousand on a press, but the files and the expectations differ.</p>
<h2>Hobby cutters (Cricut, Silhouette)</h2>
<ul><li>Cricut Design Space accepts <strong>SVG</strong> and also imports basic DXF. SVG keeps the cut and crease layers apart, which is what you want.</li><li>Silhouette Studio imports DXF in its free edition; SVG import usually needs a paid upgrade.</li><li>Pick the <em>Cricut / Maker (Cut / Score)</em> DXF layer preset. After import, set the crease layer to the <strong>Score</strong> operation and the red outline to <strong>Cut</strong>.</li><li>Test on the same thickness cardstock you plan to use. A scoring wheel needs light, thin paper; thick board may need a hand scoring tool.</li></ul>
<h2>Commercial die-makers</h2>
<ul><li>Send <strong>DXF</strong> or a vector <strong>PDF at 1:1</strong>. Use the <em>Standard</em> or <em>Illustrator-style</em> layer preset.</li><li>Confirm units (millimetres), whether creases are score or perforation, and whether they want the dieline in specific spot colours.</li><li>They will remap layers to their own naming. Do not worry if they ask for different colours.</li></ul>
<h2>Quick decision</h2>
<div class="table-scroll"><table class="spec-table"><thead><tr><th>You are…</th><th>Send</th></tr></thead><tbody>
<tr><td>Cutting at home on a Cricut</td><td>SVG (or DXF with Cricut preset)</td></tr>
<tr><td>Silhouette free edition</td><td>DXF</td></tr>
<tr><td>Ordering a steel-rule die</td><td>DXF + 1:1 PDF</td></tr>
<tr><td>Designing artwork</td><td>SVG or PDF into Illustrator</td></tr></tbody></table></div>
<p>Hobby cutters are great for samples. For volume, a steel-rule die is cheaper per unit and gives cleaner creases. See <a href="how-to-send-dieline-to-printer.html">how to brief a printer</a> and <a href="../blog/cricut-packaging-prototypes.html">prototyping on a Cricut</a>.</p>"""),
 dict(slug='fefco-codes-cheat-sheet', title='FEFCO and ECMA Box Codes: What They Mean', desc='What FEFCO and ECMA codes are, when each applies, and why you still need a dieline file.', body="""
<p>Box codes are shorthand that let you and a converter talk about the same structure without a drawing. Two systems cover most requests.</p>
<h2>FEFCO: corrugated boxes</h2>
<p>FEFCO (the European federation of corrugated board manufacturers) numbers corrugated styles. Two you will meet most often:</p>
<ul><li><strong>0201</strong>: regular slotted container (RSC), the standard shipping carton.</li><li><strong>0427</strong>: one-piece folder, the classic die-cut mailer with a lid and tuck.</li></ul>
<p>The code only names a family. Dimensions, flute, glue flap position and locks still come from the converter.</p>
<h2>ECMA: folding cartons</h2>
<p>Lighter paperboard cartons such as tuck-end boxes follow ECMA codes, which are a separate catalogue maintained by the European Carton Makers Association. Tuck-end, lock-bottom and sleeve styles each have a code. Because not every printer uses the same catalogue, ask which numbering they work to.</p>
<h2>How Foldmock maps</h2>
<div class="table-scroll"><table class="spec-table"><thead><tr><th>Generator</th><th>Family</th></tr></thead><tbody>
<tr><td>RTE / STE</td><td>Tuck-end folding cartons</td></tr>
<tr><td>Auto-lock bottom</td><td>Lock-bottom folding cartons (snap-lock variant)</td></tr>
<tr><td>Mailer</td><td>One-piece folder mailer (0427 family)</td></tr>
<tr><td>Gable</td><td>Gable-top carton</td></tr>
<tr><td>Sleeve</td><td>Wrap or sleeve</td></tr></tbody></table></div>
<div class="callout"><p>For retail cartons, send a 1:1 dieline, not just a code. For corrugated shippers, send the code and your inside dimensions.</p></div>"""),
 dict(slug='how-to-send-dieline-to-printer', title='How to Send a Dieline to a Printer (Checklist and Email)', desc='The files, details and email wording a printer or die-maker needs from you, so your first quote is accurate.', body="""
<p>A clear brief saves a week of back and forth. Send these four things together.</p>
<h2>1. The files</h2>
<ul><li><strong>DXF</strong> for the die-maker, with cut and crease on separate layers.</li><li><strong>PDF at 100%</strong> so they can check scale. Include the legend.</li><li><strong>SVG or PDF</strong> for your artwork designer.</li></ul>
<h2>2. The specification</h2>
<ul><li>Finished size L × W × H, in millimetres, and what goes inside.</li><li>Board: type and weight (for example 350 gsm SBS) and caliper if you know it.</li><li>Bleed (usually 3 mm) and which layer is cut versus crease.</li><li>Print: colours, coating, any foil or emboss.</li><li>Quantity and delivery country.</li></ul>
<h2>3. A sample request</h2>
<p>Ask for a <strong>white blank die-cut sample</strong> or a digital proof before a full run. It costs little and catches 90% of fit problems.</p>
<h2>Email template</h2>
<div class="callout"><p>Hi, I would like a quote for 2,000 folding cartons. Finished size 60 × 35 × 120 mm, 350 gsm SBS, 4/0 print with gloss varnish. I attach a DXF dieline (CUT and CREASE layers) and a 1:1 PDF. Artwork will follow with 3 mm bleed. Could you quote with a white sample first? Delivery to Karachi, Pakistan.</p></div>
<h2>Common reasons for delay</h2>
<ul><li>Screenshots instead of vector files.</li><li>Missing units or scale.</li><li>Artwork without bleed.</li><li>Glue area not marked.</li></ul>
<p>Read <a href="bleed-safety-trap-packaging.html">bleed and safety margins</a> before finalising artwork.</p>"""),
 dict(slug='mailer-box-vs-tuck-end', title='Mailer Box vs Tuck End Carton: Which Do You Need?', desc='A practical comparison of mailer boxes and tuck-end cartons for retail and e-commerce: strength, cost, assembly and branding.', body="""
<p>They look similar on a screen but behave very differently in a parcel.</p>
<div class="table-scroll"><table class="spec-table"><thead><tr><th></th><th>Tuck-end carton</th><th>Mailer box</th></tr></thead><tbody>
<tr><td>Made from</td><td>Paperboard (250–400 gsm)</td><td>Corrugated or heavy kraft</td></tr>
<tr><td>Best for</td><td>Shelf display, light products</td><td>Shipping, subscription, gifts</td></tr>
<tr><td>Strength</td><td>Low: needs an outer carton</td><td>Medium: survives parcels</td></tr>
<tr><td>Ships</td><td>Flat, glued seam</td><td>Flat, assembled by hand</td></tr>
<tr><td>Print</td><td>Offset or digital, fine detail</td><td>Digital, flexo or litho-laminated</td></tr>
<tr><td>Typical use</td><td>Cosmetics, pharma, tea</td><td>Apparel, kits, books</td></tr></tbody></table></div>
<h2>Choosing</h2>
<ul><li>If the product sits on a shelf and ships inside another carton, use a tuck-end box.</li><li>If it goes straight to the customer, use a mailer, or a tuck-end box inside a plain shipper.</li><li>Glass, liquids and heavy items belong in corrugated or need inserts either way.</li></ul>
<h2>Cost thinking</h2>
<p>Tuck-end cartons are cheaper at volume but need a second pack for shipping. A mailer can be the shipping and the brand experience in one, which often wins for direct-to-consumer.</p>
<p>Try both: <a href="../index.html">tuck-end generator</a> and <a href="../boxes/mailer-box.html">mailer generator</a>.</p>"""),
 dict(slug='pillow-box-wedding-favors', title='Pillow Boxes for Wedding Favors: Sizing, Paper and Assembly', desc='How to size, cut and assemble pillow boxes for favors, with paper weights and common mistakes.', body="""
<p>Pillow boxes are a favorite for weddings because they are cheap, light and look soft. The curve is the only tricky part.</p>
<h2>Sizing</h2>
<ul><li>Length: the longest side of the filling plus 5–10 mm.</li><li>Flat width: the widest side plus a little ease. This sets how wide the pillow lies.</li><li>Bulge: how thick the filling is. Bigger bulge means rounder, but needs more paper.</li></ul>
<p>A 80 × 50 × 20 mm pillow holds a small soap or four sugared almonds comfortably.</p>
<h2>Paper</h2>
<p>200–300 gsm cardstock bends cleanly. Heavier board will crack along the curve. Score lightly and curve gradually.</p>
<h2>Assembly</h2>
<ol><li>Cut along the red lines and score the dashed lines lightly.</li><li>Curve the sheet around a cylinder or marker to relax the paper.</li><li>Glue the tab to the inside of the opposite edge.</li><li>Fill, then press the two curved ends together.</li></ol>
<h2>Mistakes to avoid</h2>
<ul><li>Making the bulge too large for the paper weight.</li><li>Gluing before curving, which leaves flat spots.</li><li>Using glossy stock without scoring; it cracks.</li></ul>
<p>Open the <a href="../boxes/pillow-box.html">pillow box generator</a> or start from the <a href="../templates/pillow-wedding-favor-dieline.html">wedding favor template</a>. The 3D view shows the proportion; always test one paper sample.</p>"""),
 dict(slug='ste-vs-rte-vs-alb', title='STE vs RTE vs Auto-Lock Bottom: Which Carton Structure?', desc='Compare straight tuck end, reverse tuck end and auto-lock bottom cartons for cosmetics, retail and heavier products.', body="""
<p>Three structures cover most small retail cartons. They differ in how the ends close.</p>
<div class="table-scroll"><table class="spec-table"><thead><tr><th>Style</th><th>Top</th><th>Bottom</th><th>Best for</th></tr></thead><tbody>
<tr><td><strong>RTE</strong> reverse tuck</td><td>Lid + tuck</td><td>Lid + tuck, opposite side</td><td>Cosmetics, pharma, supplements</td></tr>
<tr><td><strong>STE</strong> straight tuck</td><td>Lid + tuck</td><td>Lid + tuck, same side</td><td>Tea, food, general retail</td></tr>
<tr><td><strong>Auto-lock</strong></td><td>Usually tuck</td><td>Locking flaps, no tape</td><td>Jars, bottles, heavier fills</td></tr></tbody></table></div>
<h2>When to choose each</h2>
<ul><li><strong>RTE</strong> when you want the opening hidden and a tidy front and back.</li><li><strong>STE</strong> when the box is filled from one side and the back is a single clean panel.</li><li><strong>Auto-lock</strong> when the product is heavy or the box must stand without taping the bottom.</li></ul>
<div class="callout"><p><strong>Snap-lock vs crash-lock.</strong> The auto-lock generator on Foldmock builds a hand-closed snap-lock bottom. The pre-glued, pop-open crash-lock used on automatic lines is a separate structure, so if you run an automated line, ask your converter for their own dieline.</p></div>
<p>Open the generators: <a href="../index.html">RTE</a>, <a href="../boxes/straight-tuck-end.html">STE</a>, <a href="../boxes/auto-lock-bottom.html">Auto-lock</a>. The 3D fold shows how each closes.</p>"""),
 dict(slug='measure-your-product-for-a-box', title='How to Measure Your Product for a Custom Box', desc='A step-by-step method for taking product dimensions, adding clearance and choosing L × W × H for a folding carton.', body="""
<p>Wrong sizes cause most failed prototypes. Measure like this and you will rarely have to redo a sample.</p>
<h2>1. Measure the widest point in three directions</h2>
<p>Use calipers or a ruler. For bottles, include the cap and any pump. For jars, include the lid. For soft goods, measure them as packed, not loose.</p>
<h2>2. Decide which way it goes in</h2>
<p>The opening faces the tuck, so the height H is the direction the product slides in. Length L is the front width and W is the depth.</p>
<h2>3. Add clearance</h2>
<table class="spec-table"><thead><tr><th>Product</th><th>Add per dimension</th></tr></thead><tbody><tr><td>Rigid (glass, tins)</td><td>1.5–2 mm</td></tr><tr><td>Soft or bagged</td><td>3–5 mm</td></tr><tr><td>Tight retail fit</td><td>1 mm and a sample</td></tr></tbody></table>
<h2>4. Allow for the board</h2>
<p>Thicker board takes more room. Add about one board thickness per side for retail cartons and test.</p>
<h2>5. Prototype</h2>
<p>Print the PDF at 100% on cardstock, cut, score and fold. Put the real product inside and adjust by 1 mm at a time.</p>
<p>Ready? Start with the <a href="../index.html">RTE generator</a> and compare with the <a href="../templates/index.html">ready-made templates</a>.</p>"""),
 dict(slug='how-to-assemble-a-folding-carton', title='How to Cut, Score and Assemble a Folding Carton', desc='Step-by-step instructions for turning a printed dieline into a finished box, with tools and common problems.', body="""
<p>You can make a good prototype with a printer, a craft knife and a ruler. The steps below work for any style on the site.</p>
<h2>Tools</h2>
<ul><li>Printer (or a Cricut/Silhouette)</li><li>Craft knife or scissors, metal ruler, cutting mat</li><li>Bone folder or the back of a butter knife</li><li>PVA or double-sided tape</li></ul>
<h2>Steps</h2>
<ol><li>Print the PDF at <strong>100% scale</strong> (no “fit to page”) on cardstock. Check one dimension with a ruler.</li><li>Cut the <span style="color:#dc2626">red</span> lines. Cut inside corners first.</li><li>Score the <span style="color:#2563eb">blue dashed</span> lines with a bone folder against a ruler.</li><li>Fold all creases away from you first, then fold the flaps.</li><li>Glue the glue flap to the inside of the last panel. Hold for 30 seconds.</li><li>Fold the dust flaps, then the lid, then slide the tuck in.</li></ol>
<p>Use the 3D fold slider on the generator page. It shows the real order of folding for that style.</p>
<h2>Fixing common problems</h2>
<ul><li><strong>Cracked folds:</strong> score deeper, or switch to lighter board.</li><li><strong>Tuck pops open:</strong> lengthen it by 2 mm or reduce board thickness.</li><li><strong>Box twisted:</strong> check that the glue flap is straight and clamped flat while drying.</li></ul>"""),
 dict(slug='3d-mockup-from-dieline', title='3D Mockup From a Dieline: How the Fold Preview Works', desc='How the Foldmock 3D preview folds the dieline, how to put artwork on it, and what the preview can and cannot show.', body="""
<p>Most dieline generators show a flat drawing or a pre-made box picture. Foldmock folds the actual dieline you are about to download.</p>
<h2>How it works</h2>
<p>Every style is described as flat panels joined by creases. The 2D drawing is the outline of those panels; the 3D view rotates each panel around its crease by 90° (60° on a hexagon). Because both views come from one model, a flap that clashes in 3D is a flap that will clash on paper.</p>
<h2>Using it</h2>
<ul><li>Drag the <strong>Fold</strong> slider, or press Play, to see the order of folding.</li><li>Drag to rotate and scroll or pinch to zoom. The preset views jump to front, back, top and side.</li><li>Pick a colour, type a brand name, or <strong>upload artwork</strong>. The image is mapped onto the flat dieline, so it wraps onto the box like real print.</li><li>Download a PNG of the preview for client approval or social posts.</li></ul>
<h2>What it cannot show</h2>
<ul><li>Paper stiffness, springback and glue.</li><li>Curved surfaces (the pillow box is an approximation).</li><li>Exact tuck friction. Always test a sample on the real board.</li></ul>
<div class="callout"><p>Tip: upload a design sized to the full flat sheet. Panels outside the artwork show the colour you pick.</p></div>"""),
]

BLOG = [
 dict(slug='cricut-packaging-prototypes', title='Prototyping Packaging on a Cricut Before You Pay for a Steel Die', desc='Use SVG or DXF exports to cut cardstock samples at home, then lock dimensions before ordering a commercial die.', body="""
<p>A steel-rule die and a first print run cost real money. A Cricut or Silhouette costs less than one failed run, and it lets you test fit in an afternoon.</p>
<h2>The workflow</h2>
<ol><li>Generate the dieline in <a href="../index.html">Foldmock</a>.</li><li>Download SVG for Cricut, or DXF with the <em>Cricut / Maker</em> preset.</li><li>Import it, assign the red outline to Cut and the blue dashed lines to Score.</li><li>Cut 250–300 gsm cardstock, fold and glue.</li><li>Put the real product in. Adjust by 1 mm and cut again.</li></ol>
<h2>What to check on a sample</h2>
<ul><li>Does the product slide in without force?</li><li>Does the tuck stay shut?</li><li>Do the dust flaps clear each other?</li><li>Is the glue flap large enough to hold?</li></ul>
<p>When it fits, send the same geometry to the die-maker. Do not redraw from memory. Read <a href="../guides/dxf-for-cricut-vs-commercial-die.html">DXF for Cricut vs commercial dies</a> next.</p>"""),
 dict(slug='packaging-mistakes-first-production-run', title='7 Packaging Mistakes to Avoid on Your First Production Run', desc='The most common and costly errors small brands make when ordering their first custom boxes, and how to avoid them.', body="""
<p>First orders go wrong in predictable ways. Here are the seven that cost the most.</p>
<ol><li><strong>Skipping a physical sample.</strong> A screen proof cannot tell you if the tuck binds. Cut one on the real board.</li><li><strong>No bleed.</strong> White slivers appear on edges. Use 3 mm.</li><li><strong>Measuring the product without the cap.</strong> Pumps and lids add height.</li><li><strong>Using a light carton as the only shipper.</strong> Retail boxes are not parcel packaging for glass.</li><li><strong>Sending a screenshot.</strong> Printers need a vector file at 1:1.</li><li><strong>Text across a fold.</strong> Keep type 3–5 mm clear of creases.</li><li><strong>Ordering without checking board weight.</strong> Thinner board bows; thicker board cracks. See the <a href="../guides/choosing-cardstock-gsm.html">cardstock guide</a>.</li></ol>
<p>Fix these and your first run is much more likely to be your last prototype. See <a href="../guides/how-to-send-dieline-to-printer.html">how to send a dieline to your printer</a>.</p>"""),
 dict(slug='why-free-dieline-generators-matter', title='Why a Free, Browser-Based Dieline Generator Matters', desc='Small brands need real cut and crease files without a subscription. Here is why client-side generators help.', body="""
<p>Small cosmetics, food and craft brands often hit a wall: they need a real cut-and-crease file, but many tools want an account or subscription before they let you download. General chatbots cannot output reliable 1:1 vectors either.</p>
<h2>What a good generator gives you</h2>
<ul><li>Exact geometry for your size, not a nearby template.</li><li>Vector files you can open in Illustrator, Cricut or a die-maker's CAD.</li><li>A way to check the fold before paying for a sample.</li></ul>
<h2>Why it runs in your browser</h2>
<p>Foldmock computes everything on your device. Your dimensions and artwork never leave the page, there is no signup and the files are yours. You still need a good printer and a sample, but you own the starting geometry.</p>
<p>Try the <a href="../index.html">RTE generator</a> or browse the <a href="../templates/index.html">product templates</a>.</p>"""),
 dict(slug='dielines-for-etsy-sellers', title='Dielines for Etsy and Handmade Sellers: A Starter Guide', desc='Which box styles suit handmade products, how to size them, and how to get from a free dieline to a branded box.', body="""
<p>Handmade sellers usually sell soaps, candles, jewelry, tea or baked goods. Each has a box style that fits well.</p>
<div class="table-scroll"><table class="spec-table"><thead><tr><th>Product</th><th>Style</th><th>Starting template</th></tr></thead><tbody>
<tr><td>Soap bars</td><td>RTE or sleeve</td><td><a href="../templates/soap-bar-box-dieline.html">Soap bar box</a></td></tr>
<tr><td>Candles</td><td>RTE or hexagon</td><td><a href="../templates/candle-jar-box-dieline.html">Candle jar box</a></td></tr>
<tr><td>Jewelry</td><td>Pillow or small RTE</td><td><a href="../templates/pillow-wedding-favor-dieline.html">Pillow box</a></td></tr>
<tr><td>Tea</td><td>STE</td><td><a href="../templates/tea-box-70x70x90mm-dieline.html">Tea box</a></td></tr>
<tr><td>Cookies and cupcakes</td><td>Gable</td><td><a href="../templates/cupcake-gable-dieline.html">Cupcake gable</a></td></tr></tbody></table></div>
<h2>Path from idea to boxes</h2>
<ol><li>Pick a style and size from a template.</li><li>Print and fold a paper sample.</li><li>Design artwork on the SVG, with 3 mm bleed.</li><li>Check it in the <a href="../guides/3d-mockup-from-dieline.html">3D preview</a>.</li><li>Cut small batches on a cutter or send the DXF to a printer.</li></ol>
<p>Start small: 20 handcut boxes tell you more than 2,000 printed ones.</p>"""),
]


# ---------------------------------------------------------------------------
# Extra templates (compact form). (slug, style, name, L, W, H, unit, fits, tip)
# ---------------------------------------------------------------------------
_KIND = dict(rte='Reverse Tuck End Box', ste='Straight Tuck Box', alb='Auto-Lock Bottom Box', mailer='Mailer Box',
             gable='Gable Box', pillow='Pillow Box', hexagon='Hexagon Box', sleeve='Sleeve')
_EXTRA = [
 # --- reverse tuck end
 ('cbd-tincture-30ml-box-dieline', 'rte', 'CBD Tincture Box', 35, 35, 110, 'mm', 'a 30 ml tincture dropper bottle', 'Leave room for the dropper cap and add a compliance panel on the back.'),
 ('lotion-60ml-box-dieline', 'rte', 'Lotion 60ml Box', 40, 40, 120, 'mm', 'a 60 ml lotion or cream bottle', 'Squeezable bottles shift while shipping. A small paper insert keeps them upright.'),
 ('hand-cream-tube-box-dieline', 'rte', 'Hand Cream Tube Box', 45, 30, 140, 'mm', 'a 50 ml hand cream tube', 'Measure the tube with its crimp, not just the body.'),
 ('essential-oil-10ml-box-dieline', 'rte', 'Essential Oil Box', 25, 25, 75, 'mm', 'a 10 ml essential oil roller or dropper', 'Small boxes need a thin board, 250–300 gsm folds cleanly.'),
 ('lip-balm-box-dieline', 'rte', 'Lip Balm Box', 20, 20, 70, 'mm', 'a standard lip balm tube', 'Use a 10 mm tuck. Longer tucks fight a tiny box.'),
 ('beard-oil-box-dieline', 'rte', 'Beard Oil Box', 35, 35, 115, 'mm', 'a 30 ml beard oil bottle', 'Dark board with a single foil logo looks premium at low cost.'),
 ('deodorant-stick-box-dieline', 'rte', 'Deodorant Stick Box', 40, 30, 110, 'mm', 'an oval 50 g deodorant stick', 'Measure the widest point of the oval, then add 1.5 mm clearance.'),
 ('hair-oil-100ml-box-dieline', 'rte', 'Hair Oil 100ml Box', 40, 40, 130, 'mm', 'a 100 ml hair oil bottle', 'Put usage directions on the back panel so the front stays clean.'),
 ('shampoo-bar-box-dieline', 'rte', 'Shampoo Bar Box', 90, 60, 30, 'mm', 'a round or rectangular shampoo bar', 'Soap-type products sweat. Choose uncoated or aqueous-coated board.'),
 ('bath-bomb-box-dieline', 'rte', 'Bath Bomb Box', 70, 70, 70, 'mm', 'a 60–70 mm round bath bomb', 'Add a window die-cut only if the bomb is individually wrapped.'),
 ('eyeshadow-palette-box-dieline', 'rte', 'Eyeshadow Palette Box', 90, 70, 20, 'mm', 'a small eyeshadow palette', 'A flat box is easy to ship in a poly mailer.'),
 ('rte-3x3x5in-box-dieline', 'rte', 'RTE 3×3×5 in', 3, 3, 5, 'in', 'bottles and jars in a 3 in square footprint', 'Check the inch values on the toggle; the files export in mm.'),
 ('rte-2x2x4in-box-dieline', 'rte', 'RTE 2×2×4 in', 2, 2, 4, 'in', 'small bottles, tubes and rolls', 'Print a paper sample before you order a full run.'),
 ('rte-80x30x30mm-box-dieline', 'rte', 'RTE 80×30×30', 80, 30, 30, 'mm', 'pens, brushes and slim accessories', 'Long thin boxes need a deeper score on thick board.'),
 # --- straight tuck end
 ('business-card-box-dieline', 'ste', 'Business Card Box', 95, 55, 25, 'mm', 'about 50 standard business cards', 'Leave 2 mm clearance so cards slide out without catching.'),
 ('supplement-bottle-box-dieline', 'ste', 'Supplement Bottle Box', 55, 55, 105, 'mm', 'a 60-count supplement bottle', 'Reserve a panel for supplement facts and a barcode.'),
 ('chocolate-bar-box-dieline', 'ste', 'Chocolate Bar Box', 170, 85, 15, 'mm', 'a 100 g chocolate bar', 'Food-contact board and inks should be food-safe. Ask your printer.'),
 ('tea-bag-box-dieline', 'ste', 'Tea Bag Box', 80, 60, 100, 'mm', 'about 20 pyramid tea bags', 'A straight tuck opens from the top, ideal for pulling bags out.'),
 ('playing-card-box-dieline', 'ste', 'Playing Card Box', 65, 25, 90, 'mm', 'a standard poker-size deck', 'Use 300–350 gsm so the box keeps its shape under daily use.'),
 ('spice-jar-box-dieline', 'ste', 'Spice Jar Box', 50, 50, 100, 'mm', 'a 100 ml spice jar', 'Make a 3-jar sleeve for a gift set using the sleeve generator.'),
 # --- auto lock bottom
 ('honey-jar-box-dieline', 'alb', 'Honey Jar Box', 60, 60, 90, 'mm', 'a 250 g honey jar', 'The locking bottom holds glass weight better than a tuck.'),
 ('candle-3oz-box-dieline', 'alb', 'Candle 3oz Box', 65, 65, 65, 'mm', 'a 3 oz travel candle tin or jar', 'Glass jars need clearance of 1.5–2 mm per side.'),
 ('face-cream-jar-box-dieline', 'alb', 'Face Cream Jar Box', 60, 60, 60, 'mm', 'a 50 g cosmetic cream jar', 'Add a soft-touch laminate for a luxury feel.'),
 ('hot-sauce-bottle-box-dieline', 'alb', 'Hot Sauce Box', 55, 55, 190, 'mm', 'a 5 oz woozy bottle', 'Tall boxes need 350 gsm or more for stiffness.'),
 ('wine-bottle-box-dieline', 'alb', 'Wine Bottle Box', 85, 85, 330, 'mm', 'a 750 ml wine bottle', 'Use E-flute corrugated rather than cardstock for this weight.'),
 # --- mailer
 ('subscription-box-dieline', 'mailer', 'Subscription Box', 260, 200, 90, 'mm', 'a monthly product bundle', 'Print the inside lid. It is the unboxing photo your customers share.'),
 ('tshirt-mailer-dieline', 'mailer', 'T-Shirt Mailer', 300, 230, 50, 'mm', 'a folded T-shirt or hoodie panel', 'Fold the shirt first, measure the stack, then add 5 mm.'),
 ('jewelry-mailer-dieline', 'mailer', 'Jewelry Mailer', 100, 100, 30, 'mm', 'a ring, necklace or earring box', 'A small mailer ships as a large letter in many countries.'),
 ('phone-case-mailer-dieline', 'mailer', 'Phone Case Mailer', 180, 100, 25, 'mm', 'a phone case with retail packaging', 'Check the carrier rules for flat-rate envelope sizes.'),
 ('candle-mailer-dieline', 'mailer', 'Candle Mailer', 120, 120, 120, 'mm', 'one 8 oz candle with padding', 'Add paper shred or a die-cut insert to stop the jar moving.'),
 ('sticker-mailer-dieline', 'mailer', 'Sticker Mailer', 230, 160, 20, 'mm', 'flat sticker sheets and cards', 'A flat mailer saves postage. Keep the height under 20 mm.'),
 ('pr-box-dieline', 'mailer', 'PR Box', 200, 200, 80, 'mm', 'a PR or influencer gift set', 'Make it look special. Fill the inside with a printed pattern.'),
 ('a5-notebook-mailer-dieline', 'mailer', 'A5 Notebook Mailer', 220, 160, 30, 'mm', 'an A5 notebook or planner', 'A5 is 210 × 148 mm; the extra gives you clearance.'),
 # --- gable
 ('party-favor-gable-dieline', 'gable', 'Party Favor Gable', 70, 70, 70, 'mm', 'candies and small party favors', 'Punch a hole in the handle tabs and tie a ribbon.'),
 ('takeaway-lunch-gable-dieline', 'gable', 'Takeaway Lunch Gable', 160, 90, 100, 'mm', 'a sandwich or small lunch set', 'Use food-safe board and a grease-resistant liner.'),
 ('cookie-gable-dieline', 'gable', 'Cookie Gable', 120, 80, 60, 'mm', 'four to six cookies', 'Wrap cookies in parchment before they go in.'),
 ('kids-party-gable-dieline', 'gable', 'Kids Party Gable', 100, 100, 120, 'mm', 'goodies for a kids party', 'Print a name tag area on the roof so it works as a place card.'),
 ('easter-treat-gable-dieline', 'gable', 'Easter Treat Gable', 85, 60, 70, 'mm', 'a few eggs and treats', 'Print pastel artwork and send the SVG to a cutting machine.'),
 # --- pillow
 ('pillow-jewelry-dieline', 'pillow', 'Jewelry Pillow', 70, 45, 20, 'mm', 'a pair of earrings or a pendant', 'Pillow boxes bend with the paper grain. Fold along the grain.'),
 ('pillow-candy-dieline', 'pillow', 'Candy Pillow', 100, 60, 25, 'mm', 'wrapped candy or chocolates', 'Use food-safe board and a window for a retail look.'),
 ('pillow-gift-card-dieline', 'pillow', 'Gift Card Pillow', 100, 60, 15, 'mm', 'a gift card or voucher', 'A slim pillow is quick to assemble in bulk.'),
 ('pillow-soap-dieline', 'pillow', 'Soap Pillow', 90, 55, 28, 'mm', 'a small guest soap', 'Keep the soap wrapped; oils will stain uncoated board.'),
 ('pillow-tea-dieline', 'pillow', 'Tea Pillow', 80, 50, 18, 'mm', 'two or three tea bags', 'Add a string and tag for a wedding favour.'),
 # --- hexagon
 ('hexagon-truffle-dieline', 'hexagon', 'Truffle Hexagon', 30, 12, 45, 'mm', 'one or two chocolate truffles', 'Hexagons look best in thin board with a metallic finish.'),
 ('hexagon-ornament-dieline', 'hexagon', 'Ornament Hexagon', 40, 20, 70, 'mm', 'a small tree ornament', 'Add a hanging loop through the lid.'),
 ('hexagon-perfume-sample-dieline', 'hexagon', 'Perfume Sample Hexagon', 25, 10, 70, 'mm', 'a perfume sample vial', 'Make a set of six in six colours for a gift pack.'),
 ('hexagon-cookie-dieline', 'hexagon', 'Cookie Hexagon', 55, 25, 40, 'mm', 'one large cookie', 'Line with parchment; cookies leave oil on board.'),
 # --- sleeve
 ('gift-set-band-dieline', 'sleeve', 'Gift Set Band', 220, 40, 60, 'mm', 'a gift set tray or box', 'A band is cheaper than a full box and still looks branded.'),
 ('soap-duo-sleeve-dieline', 'sleeve', 'Soap Duo Sleeve', 150, 40, 50, 'mm', 'two bars of soap side by side', 'Wrap the soaps first so oils do not reach the sleeve.'),
 ('chocolate-bar-sleeve-dieline', 'sleeve', 'Chocolate Bar Sleeve', 160, 85, 15, 'mm', 'a chocolate bar in a foil wrapper', 'Use a gloss coating to match the foil wrapper.'),
 ('cosmetic-tube-sleeve-dieline', 'sleeve', 'Cosmetic Tube Sleeve', 150, 45, 45, 'mm', 'a cosmetic tube or small bottle', 'Add a perforated tear line if it is a tamper-evident band.'),
 ('candle-sleeve-dieline', 'sleeve', 'Candle Sleeve', 250, 100, 100, 'mm', 'a straight-sided candle jar', 'Use matte stock and a single colour for a minimal look.'),
]


def _fmt(v):
    return ('%g' % v)


for _slug, _st, _name, _L, _W, _H, _u, _fits, _tip in _EXTRA:
    _kind = _KIND[_st]
    _dim = '%s × %s × %s %s' % (_fmt(_L), _fmt(_W), _fmt(_H), 'in' if _u == 'in' else 'mm')
    if _st == 'sleeve':
        _dim = '%s mm wide × %s mm band × %s mm deep' % (_fmt(_L), _fmt(_W), _fmt(_H)) if _u == 'mm' else _dim
    TEMPLATES.append(T(_slug, _st, _name, _L, _W, _H, _u,
                       '%s Dieline (%s)' % (_name if _name.lower().endswith(('box', 'mailer', 'sleeve', 'band')) else _name + ' Box', _dim),
                       'Free %s template for %s.' % (_kind.lower(), _fits), _fits, _tip))
