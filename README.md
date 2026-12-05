# CHI 2027 Digital Experience — Prototype

Responsive web prototype for CHI 2027 (Pittsburgh, May 10–14, 2027). Phone first, with tablet (≥760px) and desktop (≥1100px) layouts.

## Run it

No build step. Either open `index.html` in a browser, or serve the folder:

```bash
node serve.js
```

then visit http://localhost:4127.

## What's in it

- **Start page** — animated pixel mosaic of the domain icons, dates and venue, Join / Log in. Where the pointer meets the icon, its pixels break into the three brand colors; the empty space around it does not react.
- **Join** — Attendee, Visitor or Guest mode. Each card's line fits on two lines; on phones under 360px wide the arrow moves up beside the label, so it never covers the text.
- **Interest questions** — badge (name, email), role, a three-way interest mix, topic picks.
- **Icon reveal** — primary and secondary interest icons. The reveal animation plays straight after the questions (first time or a retake); opened from the dashboard's "Show my icon", the page shows the result directly. Straight after the questions it ends the onboarding: Retake is a link at the top right and **Go to my dashboard** the white button at the bottom. Opened from "Show my icon", a × at the top right closes it onto the dashboard, and **Retake**, a white outline on black, is the button at the bottom.
- **Account dashboard** — a simple badge (interest icons and name) under the Profile heading, with **Preview profile** (your own page in the Community Gallery), **Show my ticket** and Show my icon under it, then My Presentations, My Schedule, suggested events. Edit Profile opens from the round pencil button beside the Profile heading, and the round share button next to it opens Ready to Share straight away, with the side the badge is showing chosen. Everyone starts with their two closest interests. A presenter's first icon is the domain they present in, the second is the closest domain from their answers, and a second domain they present in becomes the third icon. A further domain joins the badge once two events from it are saved (six icons at most, three to a row). The badge twists a little every few seconds to show it turns over. The mix bar under it shows each share in a small box on hover, hold or focus. A short tour runs the first time the dashboard opens: each part is framed on its own first, then a small panel explains it (on phones the panel sits along the bottom and the page moves if it would cover what it is describing). The tour holds the page until it is finished or skipped. The badge turns back to its front whenever you leave the dashboard.
- **Creative badge** — the back of the badge (click to flip): the person's bio sentence (editable, 20 words) set as a tight collage with their interest icons, uploaded images and random graphics, name largest, centered on the card. No graphic lies on top of another, each interest's icon appears once, and there are no outline-only icons. It is changed in Edit Profile.
- **Edit Profile** — one sheet, in this order: profile (name, university or organization, role), bio, links, the creative badge with Shuffle under it, work samples (3 at most), interest images (2 at most), the **Show Your Work to the Public** switch and, once a work sample is uploaded and while the switch is on, **Your main work**: the cover the person has in the Community Gallery. The first work sample is the main work; picking another one makes that the main work. Both rows of images also go into the creative badge. The switch starts on. Turned off, none of the person's work shows in the Community Gallery (no square among the works, a narrow strip, no work on their page). Done stays in reach at the bottom of the sheet.
- **Ready to Share** — where Done leads, and where the share button beside Profile on the dashboard leads directly. Both badges side by side, the simple badge and the creative badge, each alone with nothing around it: the chosen one in the middle and the other dimmed beside it, chosen with a click on it or a swipe. Under them, **Download** saves the chosen badge as a PNG of the badge and nothing else, 1200 × 1644 pixels (4 inches wide at 300 dpi), to print and wear, and **Copy link** copies the address of the profile in the Community Gallery. On a phone the drawer settles to the height of this screen. The pictures are made on the device; nothing is uploaded. The profile link opens the profile on the same device only, since the prototype keeps profiles in the browser, not on a server.
- **Home** — the first screen is made for the screen it is on. Phone, with a badge: the icon wall, the title, then when and where along the bottom edge (the countdown comes after). Phone, guest: the wall, the title and the Join button at the very bottom. Tablet and desktop: the wall, the title (and Join), then when, where and the countdown in one row. The wall is a picture, not a menu: its tiles are not links. When a tile changes color its icon turns a quarter, but only the five icons that look the same mirrored both ways (`sym` in `js/data.js`).
- **Events, About** and a **Map** with a 2D crowd view and a 3D floor breakout. The 3D-to-2D arrival animation plays on the first visit only; after that the map opens straight on the 2D plan. A room's crowd is counted against its capacity (`cap` on each room in `FLOORS`, `js/data.js`); the three exhibit halls are each set at 700 people.
- **An event** opens in a sheet. **Presenters info** always opens a second screen in the same sheet that lists everyone presenting, chairing or hosting, even when there is only one; each opens their Community Gallery page.
- **The menu** lists the pages by name only, with no numbers.
- **Community Gallery** — a tab with two views: People and Groups.
  - **People**: one view on a slider, with − and + at its two ends. With the slider at its smallest, everyone at the conference shows at once: one strip each, A to Z, in the color of their first interest, and a wider strip for someone showing work. Dragging the slider up turns those strips into the works, one movement at a time: the strips of people showing work slide along their rows until they stand over the columns of a grid, while everyone else draws up and goes; the rows close up into the rows of the grid; and each strip opens onto its maker's main work (their first work sample). With the slider at its largest there is nothing but work, at its own proportions, in a grid of equal cells. This is where the view starts, and where it starts again after a visit to any page outside the gallery; going between People and Groups, or to a person's or a group's page and back, keeps the slider, the chosen domain and the place on the page as they were. − and + move from one of those stops to the next.
    - Over the strips, pointing at one, or touching it, shows the person's name above it; on a phone the first tap shows the name and the name (or a second tap) opens the profile. The domain chips are the key to the colors and also pick out one domain. The key and the names fold away as the strips open.
    - Over the works, pointing at a picture shows the person's name in its place, and a click, or a tap on a phone, opens their profile directly, with no animation between the two pages.
    - Each work takes the square nearest to where its strip stood, so that nothing passes over anything else on the way (`seat` in `js/gallery.js`); the works are therefore not in A to Z order.
  - **Groups**: one large group for all of CHI and one for each of the twelve domains, each with its own creative badge. A group's page has the badge, name, short bio and the link to its Slack or Discord.
  - A person's page has their creative badge, name, short bio, interests, their work (with no title: Edit Profile has nowhere to give one), what they present, and links to LinkedIn (and Instagram, if they have one). On a wide screen the badge stays in view while the rest scrolls, and stops before the footer. Everyone with a badge, attendee or visitor, is among the people as "You": a strip of their own and, unless they have turned Show Your Work to the Public off, a square among the works (an empty one that opens Edit Profile, until they add a work sample).
  - The people, their works (drawn by `js/works.js`) and the groups are sample content. Their profile links say what they would open, and a group's link opens once its real invitation link is filled in (`url` in `GALLERY.groups`, `js/data.js`).
- **Body text** — main body paragraphs (the Home and About text, the Community Gallery and Ready to Share intros, the intros to the setup questions, an event's description) share the lede's style: 18px on a phone, 22px from 760px, white and never toned to gray; bold words stay bold. On a wide screen the Home intro stays larger, in its own column. Cards, lists, notes and hints keep their smaller type.
- **Copy** — American English throughout. Buttons and capsules are in sentence case ("Preview profile", "Copy link", "Join conference"). Bold subtitles (section headings, card, list and tour titles, event and session titles) are in title case, with the small linking words in lowercase: a, an, the, and, but, or, nor, for, as, at, by, in, of, on, to, via, with, from. Category names keep their capitals wherever they appear, in buttons and chips too: the three threads (Communities, New Methods, Human Behaviors), the twelve domains and the activity types. Headlines written as sentences, with their own period or question mark ("Welcome back.", "What brings you to CHI?"), stay sentences. Labels set in small capitals (`.lbl`) show no case at all.
- **Last lines** — wherever text has to break, its last line keeps at least two words, and an initial stays with its surname ("K. Osei"). `js/tidy.js` does this for every screen as it is drawn. A single word is left on a last line only where two cannot fit side by side (a very narrow card), and in the About headline, which is broken by hand. Add `data-loose` to an element to leave its text alone.

Sample presenter emails (fill My Presentations automatically): `alex.rivera@example.org`, `sam.okonkwo@example.org`. Any password works.

## Files

| Path | Contents |
|---|---|
| `index.html` | Page shell |
| `css/styles.css` | All styles; responsive rules at the end |
| `js/data.js` | Conference facts and sample sessions, rooms, people |
| `js/icons.js` | Domain icons, generated from `icon-assets/` |
| `js/fx.js` | Pixel animations |
| `js/creative.js` | Creative badge layout, on the page and as a picture |
| `js/works.js` | Sample works for the sample people |
| `js/app.js` | Screens and routing, Edit Profile |
| `js/share.js` | Ready to Share: badge pictures, download, profile link |
| `js/map.js` | 2D and 3D map |
| `js/gallery.js` | Community Gallery: People (from strips to works, on a slider), Groups, and their pages |
| `js/tidy.js` | Keeps two words on a last line |
| `icon-assets/` | Source SVGs (`Asset 27` = Education, `Asset 28` = Social Computing) |

Conference facts come from chi2027.acm.org; sessions, rooms and people are placeholder content.
