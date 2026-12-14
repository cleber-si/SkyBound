<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/skybound-lockup-dark.svg">
    <img src="assets/skybound-lockup.svg" alt="SkyBound — General Telescope Visibility Calculator" width="340">
  </picture>
</p>

# SkyBound

A telescope visibility and pointing calculator, made for SPARC4 on the OPD 1.6 m but usable at any site. It shows where the mount can point, when the sky is dark enough, and the night's airmass curve. It also finds the best comparison-star field for SPARC4, does the same for any other instrument (from its Aladin FoV file or its detector's numbers), and plans mosaics.

By Cleber Silva · UFC/MALTED

## Scope

SkyBound plans observations for one site and one night at a time. It answers four questions: when a target is up and the sky dark enough, whether the mount can point there, where to put the field so that it holds good comparison stars, and how to tile a mosaic.

- **Any site, any telescope, through its own files.** The pointing limits come only from the table you load for your telescope, and other instruments from their FoV files. The answers are only as good as those files.
- **SPARC4 on the OPD 1.6 m is built in.** Its field geometry, guider and noise model were measured on SPARC4 data, and the comparison-field scoring assumes its g, r, i and z bands.
- **A planning aid, not a control system.** It never commands a telescope. The telescope's own control system and its operators have the final word on limits and safety.
- **Not modelled yet:** mount-specific behaviour such as meridian flips, moving targets (Solar System objects), night scheduling across several targets, and noise models for instruments other than SPARC4.

## Use

Open `index.html` in a browser, either from disk or from the GitHub Pages site. Its sky calculations run in the page, so it needs no installation and no network.

The page opens without a target: the plot shows the night and the Moon until you give one.

**Layout.** On a wide screen, a sidebar on the left holds what you use all night: the date and time (with the night-vision button), the *Targets* list with its *New target* form, *Status now* and a one-line reminder of the observatory and its limits (*change* goes to the Observatory card). It stays in place while the rest scrolls; on a short screen the sidebar scrolls on its own, and the date and time stay at its top. « folds it to a thin strip with the selected target and the night-vision button; clicking the strip opens it again (the choice is kept). The main column has *Observatory & night* at the top, then *Visibility*, the comparison field and the assumptions. On narrower screens and phones the sidebar's boxes come after the Observatory card, and a slim bar stays at the top of the screen with the selected target, its pointing status, the time to the limit and the night-vision button.

**Night vision** (in the sidebar, the folded strip and the phone bar) turns the whole page dim red on black, to keep your eyes adapted to the dark at the telescope. The sky view and the night in the airmass plot stay dark. It works best in full screen (F11 on most computers), so the browser bars and other windows add no light. The choice is kept in this browser; *Day view* turns it off.

**Folding.** Every card in the main column folds to its title with *Hide* (*Show* opens it again); the choice is kept in this browser. *Kept in this browser* and *Assumptions* start folded.

**A first visit** opens with no observatory and no target: the telescope box and the world map wait for an observatory, and **+** beside *Targets* glows until the first target is added. The observatory chosen (a listed one, or a custom site with its coordinates, height and time zone) is kept in this browser, so the page opens on it next time.

1. **Target.** Open *New target* with **+** beside *Targets*, type a name (a star, exoplanet host, TOI or Gaia DR3 ID) and press *Find*, or type RA and Dec (J2000) and press *Add*; the button changes with what you type, and the line under it says what will happen. With RA and Dec, a name typed too becomes the target's name, with no lookup; without one it becomes *Target 1*, *Target 2*, … RA is in hours (`18 11 58.1`, `18:11:58`, `18.199`) or degrees (a plain number over 24). You can also paste both coordinates into the name box. A name already in the target list, or looked up before in this browser, needs no lookup (the message then offers *look it up anew*). Otherwise the reference tables come first, then the skybound.py helper when it is in use, or else the online services (Sesame) from the browser: the same order in every mode (see below). The form empties and closes once the target is in the list; Esc closes it too. The pin keeps it open between targets (kept in this browser).
   - **The target list** is the one place to choose a target: click a name to select it. The status, timers, pointing bar and comparison field follow the selected target; the airmass plot shows every target in its own colour (the dot beside each name), the selected one thicker, and clicking a name in the plot's legend selects it too.
     - × removes a target. ✎ renames one given by its coordinates (typed, or from a file); a looked-up name is the object's own and has no ✎. Two targets can't share a name, and a name you give is never sent to a lookup service.
     - ▾ beside the × opens the target's menu:
       - *Remove from the list* does what × does.
       - *Remove and forget* also deletes what is kept for the target (a second click confirms): its looked-up name, its mosaics, and its star lists. That means those kept by skybound.py on this computer (in `cones/`, from skybound.py 0.19.0) and those kept by the in-browser skybound.py.
       - *Download its star list again* fetches a fresh copy from Gaia and shows it in the comparison field: after a new Gaia release, or when a list looks wrong. The comparison field's catalogue line points to it after a cached list. If the download fails, the list you had is still used.
     - Drag a target by ⋮⋮ to change the order (mouse or finger), or use the ↑ ↓ keys on ⋮⋮. *A–Z* sorts by name, with numbers in order (TOI-2440 before TOI-10001); you can rearrange by hand afterwards.
     - The list shows 3 targets and scrolls for more; while you drag a target, holding it at the list's top or bottom edge scrolls the list. A filter box appears above the list once it has more than 8 targets.
     - The list, its order and the selected target are kept in this browser; *clear all* empties it.
   - **Target lists in files.** *save list* downloads the list, in its order, as `skybound_targets.csv` (`name,ra,dec`, J2000, RA in hours). *Load a target list…* adds the targets of such a file: comma, tab or semicolon separated, with or without a header (`name`/`target`/`object`, `ra`/`ra_deg`, `dec`/`dec_deg`). RA is read in hours, or in degrees when the header says so or the value is over 24. A row with only a name is looked up like the name box; targets already in the list are not repeated. A file's own coordinates are used for the comparison field, not a lookup of its names.
2. **Observatory & night.** Pick the telescope and the darkness limit.
   - **Finding the observatory.** The list has SkyBound's telescopes and astropy's observatory registry (about a hundred, grouped by country). *find an observatory* searches names, places, countries and other names (↑ ↓ and Enter to choose). *Map* shows them all on a world map drawn by SkyBound (no map service), with country borders, and state and province borders once you zoom in (Natural Earth, loaded the first time the map opens): drag to move, scroll or + − to zoom, click a dot to choose it, or anywhere else to make that place a custom site. The map is open while no observatory is chosen and folds away once one is; *Map* opens it again. *My location* asks the browser for this device's place (it asks your permission first), makes it a custom site with this device's time zone, and names the nearest observatory, with *use it*. A custom site from the map takes the nearest observatory's time zone (to check when that observatory is more than 300 km away). **Height of a custom site:** the device's when it gives one (most don't); otherwise the terrain's, from [Open-Meteo's elevation API](https://open-meteo.com/en/docs/elevation-api) (Copernicus DEM GLO-90, 90 m grid; © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018, provided under COPERNICUS by the European Union and ESA; all rights reserved). Only the coordinates are sent. That model includes buildings and trees, so check the height under *Site coordinates* if it matters to you (a few tens of metres change nothing in the altitudes). An observatory missing? The link opens a GitHub issue to ask for it, with its coordinates, height, time zone and source.
   - **Weather, noon to noon** (from Open-Meteo, a free service with no key; asked once per site and night, kept 30 minutes): coloured strips for each hour of the plot's span, as in a Clear Sky Chart: the sky (day, twilights, night), cloud cover (total; the low, mid and high clouds under the ▸ beside *clouds*, folded at first), rain chance, humidity, wind and temperature. Dark blue is good for observing; white, amber and red are not. Hover an hour for its numbers; a gold line marks the page's time. The sidebar's *Status now* has the forecast for the hour of the page's date and time in one line. It is a model's forecast for the nearest grid point, and a mountain site can be above the low clouds it predicts. Forecasts reach 16 days ahead. Folding the box is kept in this browser. Weather data by [Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0). The date and time are at the top of the sidebar: the arrows step through nights (‹ ›) and months (« »), and *Now* goes back to the present, kept up to date. The site coordinates, pointing-limit CSV and coordinate reduction are under *Site coordinates, pointing limits & coordinate reduction*. SkyBound has **no built-in pointing limits**: until you load your telescope's CSV or set the altitude limits, the pointing bar stays grey (*no limit data*) and nothing is called pointable.
   - **Two table formats**, read by the same *Load limits CSV…* and told apart by their number of columns:
     - *sectors* (5 columns, the LNA format): `azimute_from, azimute_to, zenit_angle_max, zenit_angle_security, zenit_angle_free`, one row per azimuth sector, pointable up to `zenit_angle_free`, security zone up to `zenit_angle_max`. A sector with `zenit_angle_max` ≥ 85° counts as unmeasured (*no limit data*).
     - *simple* (2 columns): `azimute, zenit_angle_max`, the extreme limit at each measured azimuth, with no security zone. Between the listed azimuths the limit is **interpolated** linearly, and the page says so whenever such a table is in use.
   - *Download templates* gives a ZIP with an example of each format (not a real telescope) and a README that explains both. In both, a dot is the decimal separator (commas separate the columns), `#` starts a comment, and a header line is optional. Lines that cannot be read are skipped, and the page says how many. A decimal comma typed into any number field of the page becomes a dot.
   - The table you load is kept in this browser; *Remove* forgets it.
   - **Altitude limits.** The slider under *pointing limits* sets the lowest and highest altitude allowed, the same at every azimuth (0° to 90° = off). It applies only when no table is loaded: while a table is loaded the slider is hidden and the table alone decides, and *Remove* brings the slider back with its last setting. The airmass plot hatches the altitudes it excludes. It is kept in this browser.
3. **Status** is in the sidebar; **Visibility** and the airmass plot are in the main column. The list of pointing windows is folded away: *Show list* opens it. The plot marks sunset and sunrise (solid) and dusk and dawn at the chosen darkness limit (dashed), with their times.
   - **The pointing bar** above the plot is coloured by pointing level. A grey layer covers the hours when the Sun is above your darkness limit, so the sky isn't dark enough; *Darkness shading: on/off* shows or hides it (kept in this browser).
   - **In night vision** colours can't be told apart, so the bar uses brightness and texture: brightest where pointable, striped in the security zone, dark where not visible, dotted where there is no limit data. The darkness shading becomes a stripe under the bar, lit where the sky is dark. The legend follows.
   - **Sky view.** *Plot | Sky* swaps the airmass plot for the whole sky over the site, as seen looking up: zenith in the centre, horizon at the edge, North up, East left, circles at 30° and 60°. It shows every target as a dot in its colour (the selected one larger) with a faint track through the night, the Moon with its lit part turned toward the Sun (drawn larger than life, with its illuminated fraction), and the pointing limits: the security zone in amber and beyond the limit in red, from the limits table (grey where it has no measured limit) or the altitude slider. Hover for altitude, azimuth and airmass (or, on empty sky, the pointing status there); click a dot to select the target.
     - **Its time bar** runs from noon to noon; ▶ plays the night and *page time* goes back to the page's date and time. With *move the page's date & time* unticked, the bar moves this view only, and its time is marked ▼ on the pointing bar. Ticked, it moves the page's date and time too, so the status, timers and comparison field follow. The choice of view and of this box are kept in this browser.
     - **Zoom.** + and − beside the view zoom in up to 8×; drag to move the zoomed view, *1×* shows the whole sky again.
     - **All-sky camera image.** Give the address of an all-sky camera's image (a picture, not a web page; https) and *Show* puts it under the sky view, reloaded every 2 minutes. **Known cameras here** lists the cameras whose alignment is measured, at their own site only (within 10 km): at Pico dos Dias, LNA's *picole* and *340c* (lined up from the stars on clear frames of 11 December 2026: 16 to 20 stars on each, within 1 px; equidistant lenses; an alignment kept from their earlier values is updated on its own); at Cerro Pachón, Gemini South (from the horizon circle drawn on its image). Each telescope keeps its own camera and alignment in this browser. The image is always the latest one, so the page says when the view shows another time.
       - **Line it up from a frame:** choose (or drop) a clear-night frame of the camera, whole (downloaded, or a screenshot of just the image, at any size), and give the time it was taken, in the site's local time: SkyBound reads it from the file name when it holds one (check it against the time printed on the frame; a screenshot's name is a little later than the exposure). It finds the stars on the frame and the camera's geometry that puts the bright stars there: the zenith's place, the horizon's radius, the turn, a mirror and the lens. The view then shows your frame at its time with the bright stars on it; *Use it* keeps the alignment. A fit on 8 stars or more within 0.15% of the image's width (or 10 within 0.18%) counts as sure; up to 0.4%, or on 6 or 7 stars, it is shown as weak, to check by eye; otherwise no fit (clouds, haze, a wrong time). Frames taken with the Sun above −6° are refused. On the test frames the fits agreed with independent ones to 0.0007 of the image and 0.15°; with the time off by an hour or more, no fit counted as sure. The frame never leaves your browser.
       - **By hand:** the zenith's place and the horizon's radius in the image's own pixels, the rotation for North, and *mirror* if East and West are swapped; with *align with the mouse*, drag the image on the view, scroll to change its size and Shift + scroll to turn it. **The horizon radius comes from the stars, not from the edge of the image's circle**: a lens can see a little below the horizon (LNA's 340c: its circle is 3% wider than the horizon) or the image can stop well above it (one camera tested ends 31° above the horizon).
       - **Lens:** an all-sky camera's fisheye spaces the altitudes its own way, so the view can be drawn equidistant (the default; LNA's and the tested cameras fit it best), equal-area (equisolid) or stereographic while the image is under it.
4. **Field.** Choose the instrument first (*Instrument*, at the top of the comparison-field card): SPARC4 is built in; any other comes from a file or the New FoV form (see [Instruments](#instruments-sparc4-and-any-other) below). For SPARC4, the comparison field:
   - **Target:** the target selected in the list. Choosing another computes its field; fields already computed come back without asking the helper again.
   - **Mode:** photometric or polarimetric; the *?* beside it explains the difference.
   - **Comparison stars: at most** 6 by default (any whole number; 0 = every star that qualifies). The field is chosen for that many: the stars that add most weight. The summary shows e.g. "best 6 of 149".
   - **Basic:** the pointing whose comparison stars are closest in brightness to the target. Nothing else to set.
   - **Advanced:** exposure times (estimated if empty), read-out area, acquisition mode, seeing, sky, Moon, and the airmass at a planned time (a dashed **field** line on the airmass plot) or at the date and time above.
   - The summary bar gives the TCSPD offset, the field centre, the comparisons, η and the **Guider Setup angle** (it follows the guider box when you drag it). Coordinates are written as SIMBAD does: `20 45 09.874 -31 20 32.82`.
   - The field is computed by itself as soon as there is a target (and again when the target, instrument or settings change); *Find field* asks again.
   - **Sky image.** The list above the map picks the survey behind the field (DSS2 colour by default). *No image · Gaia stars only* skips the sky images altogether and draws the Gaia stars alone: nothing to download, which helps in crowded fields or on a slow connection. The choice is kept in this browser.
   - **An empty position** (no Gaia star there, such as a pointing test) still gets its field, centred on the position, with a warning: guider and star list, but no comparison stars or η.
   - **The sky view is interactive:** drag to pan, scroll or +/− to zoom, double-click to recentre. Drag the gold field to try another pointing; it is scored when you let go, and turns red if the target falls off it. Drag the blue guider box around its circle to pick the guide star; the Guider Setup angle and the star in the box update as you go. *Recommended* puts both back. *Centre* puts the field centre on the target (offset 0, 0) and scores that pointing. *Best guide star* (shown once the guider has been moved by hand) puts the guider back on the best guide star for the pointing on screen, without moving the field.
   - **Readable on any image.** When the image under the view is bright, as in crowded fields such as the LMC, SkyBound measures its brightness from the pixels and dims it by that much (*Dimmed (auto)*), so the overlay keeps its colours and the legend stays true. Click the button to turn the dimming off or on.

**Local time.** Every telescope in the list has its time zone (for example `America/Santiago`), so local times follow summer time where the site has it, with the rules kept by your browser. A custom site keeps the time zone of the last telescope chosen.

The page remembers the telescope, the instrument, the loaded FoV files, the comparison-field settings, the target list (with its order), the pointing limits, night vision, the darkness shading and a folded sidebar in this browser.

### Instruments: SPARC4 and any other

The field card works for any instrument. Choose it under *Instrument*. The choice is independent of the telescope, so you can try a visiting instrument, or another telescope's camera, on your targets.

- **SPARC4 (built in).** It uses the measured footprint of the four channels, the polarimetric second image and the guider. skybound.py ranks the comparison stars in g, r, i and z, in Basic or Advanced mode. Without the helper, SkyBound still draws its footprint and guider on the sky image.
- **Any other instrument**, in either of two ways:
  - ***Load FoV…*** takes the file that Aladin's *File → Load instrument FoV* uses: an XML/VOTable in either of its dialects. The newer one has a `Shape` of `Polygon` (`xPtPosition`, `yPtPosition`) or `Circle` per table; the older ESO/CDS one has `Region = Polygon` tables with `VertexRAOffset`, `VertexDecOffset`. Units of arcsec, arcmin, deg or mas are read.
  - ***New FoV…*** makes a rectangular detector from its numbers: pixels across, pixel size and the telescope's focal length (or the plate scale directly), its centre's offset from the pointing, and optionally a fixed guider box or a guide probe in a patrol annulus. There are presets for the OPD telescopes (1.6 m Perkin-Elmer f/10, 0.6 m Boller & Chivens f/13.5, 0.6 m Zeiss f/12.5) and common Andor and Apogee detectors. An Andor iKon-L 936 gives 0.344″/px and 11.7′ on the B&C, and 0.371″/px and 12.7′ on the Zeiss. These are nominal values: check them against a solved image, since a focal reducer changes them.

  Loaded and new FoVs stay in this browser until you remove them.

  - **Comparison stars** (helper 0.13): skybound.py ranks them by brightness in the **Band** you choose beside *Field PA*. The bands are V (default), Gaia G, or Gaia's synthetic g, r, i, z. It uses the basic-mode rules: the ΔV window, *at most* N stars, Gaia quality, isolation, and the edge margin on the instrument's own detector(s), so chip gaps are avoided too. There is no exposure model. The summary gives the offset from the target, the comparisons and η in that band.
    - Drag the field to score another pointing; *Recommended* goes back, *Centre* puts the target in the middle. After the guide probe is turned by hand, *Best guide star* turns it back to the best star.
    - *Field PA* turns the FoV east of north, 0° by default (its y axis to the north), and the field is scored again.
  - ***Regions…*** lists the regions with the role SkyBound gave each:
    - **science**: the detector(s), where a star is "in the field";
    - **guider**: a guide camera; a guider inside two circles centred on the field is a probe that you turn around its patrol annulus, as SPARC4's;
    - **patrol**: those circles;
    - **other**: drawn only.

    The roles are guessed from the shapes first, then the names. For example, `sparc4_fov.xml` calls the science square "Guider" and the guider box "Scientific Detector", and SkyBound still gets them right. Change any role that is wrong. Many alike regions (HSC's 104 CCDs, an IFU's fibres) share one line.

    The same panel holds the instrument's comparison settings:
    - the **edge margin** (12″) and the **isolation radius** (7.5″);
    - a polarimeter's **second image**, its separation and PA at field PA 0 (IAGPol on the B&C, for example);
    - the **guide-star** G range, used by the guider readout.
  - **Download as SkyBound JSON** saves the FoV with its roles and settings. *Load FoV…* reads that file back, here or in another browser.
  - **Large fields.** The helper downloads a Gaia cone large enough for the FoV, up to 1° in radius. SPARC4's cached 0.27° cones serve fields up to about 12′. While a larger one downloads in the background, the field is scored on the cached one, with a warning. HSC-sized fields are only partly covered (a dashed circle shows where the stars end).
  - **Without the helper**, the FoV is drawn on the sky image (DSS2 colour by default; pick another survey above the map).
- **Orientation.** SkyBound reads the file's x as East and y as North at position angle 0, the standard tangent-plane convention. This was checked in Aladin with `tools/fov_samples/skybound_orientation_check.xml`: at roll 0 on a north-up image, its square sits to the East and its circle to the North.

### Mosaics

*Mosaic* (beside *Field*, above the instrument) covers an area around the target with tiles of the chosen instrument's science area. SPARC4's is the 5.79′ area its four channels share. The whole mosaic turns with *Field PA*: a loaded or new FoV shares it with its field; SPARC4's mosaic keeps its own (its comparison field stays at PA 0, skybound.py's geometry).

- **Size:** *Tiles* columns × rows, or an area in arcmin, which gives the number of tiles; and the **overlap**, 15% by default. The summary shows the area covered, the step between tiles and the progress.
- **Labels:** columns A, B, … run from East to West and rows 1, 2, … from North to South, as in AstroMosaic. Tiles are laid out on the tangent plane around the target, so a turned grid stays exact. AstroMosaic's M42 table (8 × 8 tiles of 5.6′ at 10%) is reproduced to 0.3″ (`tools/fov_test.html`).
- **Move it:** drag any tile to move the whole mosaic; the mosaic's centre and its offset from the target follow. **Center** (or the button above the sky view) puts it back on the target.
- **Selecting tiles:** click a cell of the table, drag across cells for a rectangle (A1 to B2, say), Ctrl+click (⌘ on a Mac) to add or take off a cell, Shift+click for the rectangle from the last cell clicked; on the sky, click a tile (Ctrl+click adds). *all* and *none* (or Esc) above the table. The selection is not kept.
- **Statuses:** the buttons above the table set the selected tiles to *to do*, *priority* (yellow), *observed, not reduced* (blue), *observed and reduced* (green) or *to redo* (red).
- **Copy selection:** the selected tiles as rows (tile, RA, Dec, status, and your labels when they have any), tab-separated for a spreadsheet and as a table for a document.
- **Labels of your own:** type a label, pick its colour and *Add*; clicking a label puts it on the selected tiles, or takes it off when they all have it. A tile can carry any number, beside its status: the table shows them under the coordinates, the sky outlines the tile in its first label's colour and writes them under its name. × deletes a label (a second click when tiles carry it). They go into the CSV, the DS9 regions and the JSON.
- **Manual placement:** with it on, drag a tile on the sky to move the selected tiles (pressing an unselected tile selects it), and turn them with *Turn selected* (degrees on top of the mosaic's PA, ±1° buttons) or Shift + scroll over the sky. A tile placed by hand keeps its grid label and stays where you put it when you change the columns, rows, overlap or size; turning the whole mosaic (*Field PA*) carries it along. Placed tiles are in italics in the table. **Reorder tiles** relabels every tile from where it is now: each goes to the nearest column and row of the grid's step (two tiles on one place: the second is *·2*, and the table becomes a list), and the observing order snakes along the new rows. Changing the columns or rows brings the grid's labels back. **Reset placement** puts every tile back on the grid, unturned, with its grid label. The exports use each tile's own position and PA.
- The mosaic, its statuses, labels and placement are kept in this browser per target and instrument.
- **Output:**
  - **Copy table** pastes the table, with its colours and a legend, into Google Docs (or as tab-separated text into a spreadsheet).
  - **CSV**: the tiles in observing order, with RA/Dec, offsets from the mosaic centre and from the target, status, PA and labels.
  - **Aladin FoV**: the whole mosaic as one instrument FoV; load it and put it at the mosaic centre.
  - **DS9 regions**: fk5 polygons coloured by status, which Aladin also reads.
  - **JSON**: the whole mosaic in one file (instrument, centre, PA, grid, every tile with its status, own PA and labels), as SkyBound reads it back: for the same instrument, exactly as it was saved (placement and labels included), around the selected target.
- **Loading a mosaic:** *Load mosaic…* reads a file, *Paste…* a table pasted into the page. A mosaic far (over 1°) from the selected target brings its centre into the target list, as a target of its own.
  - **SkyBound's own** JSON, CSV, DS9 regions or Aladin FoV, made for the same instrument at the same PA, comes back as an ordinary mosaic, exactly (columns, rows, overlap, centre, and the statuses the file keeps: all but the Aladin FoV), to change as usual.
  - **Anything else** (the table from *Copy table*, a list of tile centres with or without names, RA in hours or degrees, DS9 regions or an Aladin FoV from another tool): the tiles stay where the file puts them. Each is drawn as a rectangle whose size (the file's shapes, else this instrument's science area) and PA you can set; the **overlap follows** from the positions and that size, East–West and North–South. If the centres form a regular grid, SkyBound finds its columns, rows, PA and step; if not, the mosaic is still accepted, with a warning, and each tile stays where it is (the table becomes a list). DS9 regions and Aladin FoVs from other tools give their shapes' centres, which are the tile centres used.
  - *regular grid* forgets the imported positions and goes back to this instrument's own tiling.

### Kept in this browser

Everything SkyBound remembers stays in this browser: nothing is sent anywhere. The section *Kept in this browser* (before *Assumptions*) lists it in groups, with what each holds and its size: the observatory and pointing limits, the target list, names already looked up, the in-browser skybound.py's star lists, the comparison-field settings, the instruments you added, mosaics, all-sky cameras, and display choices. Any SkyBound data no group names is listed as *Other*.

- **Erase the selected** (a second click confirms) removes those groups and reloads the page; what was erased starts as on a first visit (with no observatory, the map waits for one). Handy after a long observing run.
- **Save to a file** writes the selected groups to one JSON file (`skybound_settings_<date>.json`); the star lists are left out, since they are downloaded again when needed. **Import…** reads such a file, says what it holds, and on *Import and reload* replaces those groups in this browser, leaving the others as they are. Use it to move your setup to another computer or browser, or to keep a copy before erasing.
- The local skybound.py helper's star lists live in its `cones` folder on your computer, which the page can't reach.

### The skybound.py helper

The comparison field needs *skybound.py*, a Python script in this repository, running on your computer: web pages are not allowed to query the Exoplanet Archive or the Gaia archive themselves. Name lookup uses it too when it runs, but has fallbacks.

```bash
python3 python/skybound.py --serve        # from this folder; Ctrl-C to stop
```

The helper needs Python 3.9 or newer with numpy (matplotlib only for its command-line charts). It listens only on `127.0.0.1:8417`, and also serves SkyBound itself there: open http://127.0.0.1:8417/ and the page is already connected, in any browser. That is the way on Safari, which never lets an https:// website reach a program on the computer. The first time a target is used, it downloads that target's Gaia DR3 cone: from the ESA Gaia Archive, or from GAVO's reduced copy when ESA is down. After ESA fails to answer, the helper goes straight to GAVO for 30 minutes, so new targets don't each wait for it. It keeps the cone in `cones/`, so the same target later works offline, for example at the telescope.

skybound.py also works on its own from the command line. Its rules, validation and options are documented in [`python/README.md`](python/README.md).

Before SkyBound 2.0.0 it was `s4field/s4field.py`. If you still start `s4field.py --serve`, SkyBound says it is the old helper: stop it and start `python3 python/skybound.py --serve` instead. Your `cones/` folder is used as it is.

### skybound.py in the browser (no install)

The comparison-field panel can also run skybound.py inside the browser: click **Compute here, in this browser**. The page downloads Python and numpy once (Pyodide 0.29.5, about 11 MB, kept by the browser) and runs the same `python/skybound.py` in a Web Worker ([`js/engine-worker.js`](js/engine-worker.js), started by [`js/engine.js`](js/engine.js)). It answers exactly what the helper answers, but more slowly. Timed on the same five fields (SPARC4 basic, advanced and polarimetric, a chosen pointing, ROBO43), a field took 2 to 4 times as long in the browser: 0.3–0.5 s instead of 0.13–0.19 s for SPARC4, 1.2 s instead of 0.6 s for ROBO43. Starting it takes a few more seconds on each visit. The field card says which is faster (the helper) and which is slower (in the browser). The Gaia star lists it downloads are kept in the browser, so a target used once works offline later. The choice is remembered; **Switch off** goes back to the helper.

It needs the archives to let web pages read them (CORS). [`tools/archive_check.html`](tools/archive_check.html) asks each one (ESA, GAVO, Sesame, NASA Exoplanet Archive) and reports which do. In the November 2026 checks, GAVO answered web pages and the ESA archive did not; the engine then uses GAVO's reduced Gaia DR3 list (no variability or non-single-star flags, g/r/i/z from colour relations) and says so on the field card. After ESA refuses once, the engine goes straight to GAVO for 12 hours, across visits, then asks ESA again in case it has started to allow web pages. In the browser the field is requested by coordinates, since the NASA Exoplanet Archive doesn't answer web pages either. The page asks for its own scripts as `js/….js?v=<version>`, so after an update the browser cannot mix the new page with scripts kept from an older one. For testing, `?pyodide=URL` loads Pyodide from somewhere other than its CDN.

### On GitHub Pages

SkyBound is a static page, so GitHub Pages can serve it as it is: `index.html` at the repository root, with `.nojekyll` so every file is served unchanged. Before publishing:

- **Commit `js/targets.js`.** It is the offline name index, built from your `reference_tables/` by `tools/build_targets.py`; without it, names that the online resolvers don't know can't be found.
- **The helper is opt-in there.** A public site reaching a program on the visitor's computer makes the browser ask first (Chrome's "local network access" prompt; a refusal sticks for that site). So on a hosted page SkyBound doesn't look for skybound.py until you click *Use my local helper* in the field card; the choice is remembered. Opened from disk or from `localhost`, it looks for the helper as before.
- **Without the helper**, everything but the comparison stars works: visibility, targets and name lookup, FoVs and their sky drawing, mosaics and their exports. Comparison stars computed in the browser itself (no install, after a download the user agrees to) are the next step.

### Name lookup

The target list comes first: a name already in it is used as it is, with no lookup. Then `js/lookup.js` tries, fastest first:

1. **Names looked up online before**, kept in this browser (up to 500): no network at all. The message says "remembered from <date>"; pressing *Find* again looks the name up anew. The helper's answers are kept too.
2. **The reference tables**, offline: `js/targets.js`, an index of the catalogue CSVs that `toi_transits.py` keeps in its `reference_tables/` folder. It is about 0.4 MB, fetched once when the name box is first used, and answers in a fraction of a second. Its positions are the catalogues' own (Gaia's epoch for the NASA tables): a few arcseconds from SIMBAD's epoch-2000 position for fast-moving stars such as AU Mic, which changes nothing SkyBound computes, since skybound.py matches the Gaia star itself. Build or refresh it with

   ```bash
   python3 tools/build_targets.py /path/to/reference_tables
   ```

   It reads the ExoFOP and NASA TOI lists, the NASA Exoplanet Archive (PS or PSCompPars) and exoplanet.eu; when a name is in several, the first of those wins. Planets fold into their host star (`AU Mic b`, `TOI-2631.01` find the star). Commit `js/targets.js` so that the GitHub Pages copy has it too.
3. **Online, from the browser**, for names the tables don't have. A `Gaia DR3 …` ID goes to GAVO's `gaia.dr3lite` (the one Gaia service a page may read; the position is moved to epoch 2000 with its proper motion). Any other name goes to CDS Sesame (SIMBAD, then VizieR), in Strasbourg, then at the CfA mirror. This comes last because a Sesame that doesn't answer costs up to 8 s per mirror.

With the local helper in use, it takes step 3's place: a name the tables don't have goes to the helper, which asks Sesame (CfA mirror, then Strasbourg) and then the NASA Exoplanet Archive from your computer. After Sesame times out, the helper skips it for 30 minutes. The in-browser engine changes nothing here: names are looked up by the page.

The comparison field is then asked for by name with the position already found (`pos=ra,dec`), so the helper never looks the same name up twice; a star list it has cached for that name keeps its own position.

The message under the name box says which source answered. `tools/lookup_test.html` tries every layer separately in your browser.

## Repository layout

| Path | What it is |
|---|---|
| `index.html` | SkyBound: page, styles and sky calculations |
| `js/field.js` | Field card (comparison field and mosaics) and name lookup (talks to skybound.py: the helper or the in-browser engine) |
| `js/engine.js` | Starts skybound.py inside the browser (Pyodide in a Web Worker) and passes the field card's requests to it |
| `js/engine-worker.js` | The Web Worker: loads Pyodide, numpy and `python/skybound.py`, keeps the Gaia star lists in the browser |
| `js/sites.js` | The observatories (SkyBound's telescopes, then astropy's registry), built by `tools/build_sites.py` |
| `js/site.js` | Finding the observatory: search, the world map, your location and its height (Open-Meteo elevation), the request link, and the weather (Open-Meteo) |
| `js/worldmap.js` | Land outlines for the map (Natural Earth 1:110m, public domain) |
| `js/borders.js` | Country and state borders for the map (Natural Earth, public domain; built by `tools/build_borders.py`), loaded when the map opens |
| `js/sky.js` | The sky view: the whole sky at one time (targets, tracks, Moon phase, pointing limits), its time bar, and an all-sky camera's image lined up under it |
| `js/kept.js` | *Kept in this browser*: what the browser keeps, erasing it, saving it to a file and importing it back |
| `js/camfit.js` | Lines an all-sky camera's image up from one of its frames: finds the stars and fits the zenith, horizon radius, turn, mirror and lens |
| `js/hips.js` | Sky images behind the field (DSS2, 2MASS, AllWISE, …) drawn from HiPS tiles |
| `js/fov.js` | Instrument fields of view: built-in SPARC4, the Aladin FoV parser, roles, per-instrument settings, the New FoV builder, mosaic tiling, the browser's FoV library |
| `js/lookup.js` | Name lookup in the page: remembered names, the reference tables, then Sesame or GAVO from the browser |
| `js/targets.js` | Offline name index, built by `tools/build_targets.py` (not in the repository until you build it) |
| `python/` | skybound.py: field finder, its documentation and tests |
| `assets/` | Logo files: mark, lockups (light and dark), app icon, favicon source, apple-touch-icon |
| `tools/` | `build_targets.py` (the offline name index), `build_sites.py` (the observatories), `build_borders.py` (the map's borders) and browser checks: `archive_check.html` (which archives the in-browser engine can reach), `cors_test.html`, `cors_test2.html` (which services a web page can reach), `helper_test.html` (is the helper reachable), `lookup_test.html` (which lookup layers work), `fov_test.html` (the FoV parser on `fov_samples/`: Aladin files of SPARC4, Subaru HSC and FOCAS IFU, WEAVE LIFU, Seimei TriCCS and KOOLS-IFU, an approximate GMOS-N box, and the orientation check) |
| `cones/` | Downloaded Gaia cones (created by skybound.py; not in git) |

## Tests

```bash
python3 -m unittest discover -s python -p "test_*.py"
python3 -m unittest discover -s tools -p "test_*.py"     # the name-index builder
```

See `python/README.md`, section 13, for the end-to-end tests that need saved Gaia cones.

The FoV parser is checked in a browser: from this folder run `python3 -m http.server`, then open `http://localhost:8000/tools/fov_test.html`. All checks should pass.
