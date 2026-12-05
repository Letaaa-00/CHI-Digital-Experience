/* CHI 2027 prototype — sample content.
   Conference facts (dates, city, venue, theme, programs) follow chi2027.acm.org / chi2026.acm.org.
   Sessions, people and rooms are illustrative placeholders. */
(function () {
  const BRAND = { g: '#00FF00', r: '#FF0000', b: '#0000FF' };

  // mix = [communities, new methods, human behaviors] — from the brand colour study.
  // sym marks the icons that look the same mirrored left-to-right and top-to-bottom. Only those turn when an
  // icon animates; the rest stay upright, because a quarter turn would make them read as a different mark.
  // (Measured from the artwork: these five differ from their mirror images by under 3% of their area;
  // the next closest, Design, by 7%.)
  // short is how the domain is said inside a creative badge's sentence ("… for AI + HCI + Design").
  const CATS = [
    { id: 'ai',       name: 'AI + Human Interaction',            short: 'AI + HCI',            mix: [5, 65, 30] },
    { id: 'access',   name: 'Accessibility',                     short: 'Accessibility',       mix: [30, 15, 55] },
    { id: 'health',   name: 'Health + Well-Being',               short: 'Health',              mix: [20, 5, 75],  sym: true },
    { id: 'edu',      name: 'Education',                         short: 'Education',           mix: [55, 20, 25], sym: true },
    { id: 'social',   name: 'Social Computing',                  short: 'Social Computing',    mix: [75, 5, 20],  sym: true },
    { id: 'design',   name: 'Design + Experience',               short: 'Design',              mix: [20, 45, 35] },
    { id: 'physical', name: 'Physical Interaction',              short: 'Physical Interaction', mix: [15, 75, 10] },
    { id: 'spatial',  name: 'Spatial Interaction',               short: 'Spatial Interaction', mix: [40, 50, 10] },
    { id: 'dataviz',  name: 'Data Visualization',                short: 'Data Viz',            mix: [5, 40, 55] },
    { id: 'playful',  name: 'Playful Interaction',               short: 'Play',                mix: [40, 20, 40], sym: true },
    { id: 'privacy',  name: 'Privacy + Security',                short: 'Privacy',             mix: [5, 25, 70],  sym: true },
    { id: 'society',  name: 'Society, Ethics & Sustainability',  short: 'Society + Ethics',    mix: [50, 0, 50] },
  ];
  CATS.forEach(c => { c.color = window.CHI_ICONS[c.id].fill; });
  const CAT = Object.fromEntries(CATS.map(c => [c.id, c]));

  const PILLARS = [
    { id: 'g', name: 'Communities',     color: BRAND.g, line: 'How people gather, organize and belong.' },
    { id: 'r', name: 'New Methods',     color: BRAND.r, line: 'New tools, techniques and ways of making.' },
    { id: 'b', name: 'Human Behaviors', color: BRAND.b, line: 'Why people do what they do with technology.' },
  ];

  const DAYS = [
    { dow: 'Mon', d: 10 }, { dow: 'Tue', d: 11 }, { dow: 'Wed', d: 12 }, { dow: 'Thu', d: 13 }, { dow: 'Fri', d: 14 },
  ];

  const TYPES = {
    papers: 'Paper Talk', keynote: 'Keynote', panel: 'Panel', workshop: 'Workshop', posters: 'Posters',
    demos: 'Interactive Demos', meetup: 'Meet-Up', social: 'Reception / Networking', mentoring: 'Student Mentoring',
  };

  // Verified activity types. All are open to attendees and visitors; Student Mentoring needs a separate application.
  // `short` is the one-line version used on the About page.
  const PROGRAMS = [
    { type: 'papers',    name: 'Paper Talks',              short: 'Authors present peer-reviewed research, then take questions.', line: 'Authors present peer-reviewed papers in themed sessions, with time for questions.' },
    { type: 'keynote',   name: 'Keynotes',                 short: 'Plenary talks that open and close the week.', line: 'Opening and closing plenaries that frame the week.' },
    { type: 'panel',     name: 'Panels',                   short: 'Experts debate a question, and the audience joins in.', line: 'Expert-led debate with audience questions, endorsements and rebuttals.' },
    { type: 'workshop',  name: 'Workshops',                short: 'Small, hands-on sessions on a focused theme.', line: 'Focused, hands-on sessions on an established or emerging research theme.' },
    { type: 'posters',   name: 'Posters',                  short: 'New work on boards, with the authors beside them.', line: 'Late-breaking work and shorter presentations of new ideas and findings.' },
    { type: 'demos',     name: 'Interactive Demos',        short: 'Research you can try with your own hands.', line: 'Research and technology in action — hands-on, creative and fun.' },
    { type: 'meetup',    name: 'Meet-Ups',                 short: 'Informal gatherings around a shared interest.', line: 'Birds-of-a-feather and meet-and-greets that grow community.' },
    { type: 'social',    name: 'Receptions / Networking',  short: 'Receptions, the job fair and evening socials.', line: 'Receptions, the job fair and evening socials for meeting people across HCI.' },
    { type: 'mentoring', name: 'Student Mentoring',        short: 'Small-group mentoring for students. Apply separately.', line: 'Small-group mentoring for students with experienced researchers. Separate application required.', apply: true },
  ];

  // Venue — floors and rooms are a simplified, illustrative model of the convention center.
  // The David L. Lawrence Convention Center, drawn approximately from its published level guide:
  // L1 lobbies and Halls D–E, L2 the river-side concourse and Halls A–C, L3 the ballroom and meeting rooms 301–338,
  // L4 meeting rooms 401–415 and the north terrace. Plans are in floor units on a 120 × 50 plate,
  // with the Allegheny River along the top (north), Penn Ave along the bottom and 10th St on the left (west).
  // `plate` is each level's outline; `spaces` are areas drawn on the map but never booked for events
  // (kind: concourse by default, 'core' stairs and escalators, 'room' other meeting rooms, 'outdoor', 'hall').
  // `access` marks the accessible route on each level: the end of its corridor or concourse, by the lifts.
  // `cap` is an approximate capacity (theatre-style seats, or people standing where capKind says so),
  // estimated from the venue's published figures (about 3,800 in the full ballroom). The exhibit halls are the
  // exception: each is set at 700 people (a design decision), far under the venue's 20,574 seated across Halls A–C.
  // How full a room is comes from its share of `cap` (map.js), so a hall that was full is still full.
  // Any room or space may give `pts` (its outline, when it isn't a rectangle; x,y,w,h then just bound it)
  // and `tall` (wall height relative to a meeting room: the exhibit halls rise far above everything else).
  const arc = (cx, cy, rx, ry, a0, a1, n = 10) => Array.from({ length: n + 1 }, (_, i) => {
    const a = (a0 + (a1 - a0) * (i / n)) * Math.PI / 180;
    return [+(cx + Math.cos(a) * rx).toFixed(2), +(cy + Math.sin(a) * ry).toFixed(2)];
  });
  const FLOORS = [
    { id: 'L1', name: 'Level 1', label: 'Street level', plate: { x: 0, y: 0, w: 120, h: 50 },
      rooms: [
        // the lobbies are double-height, with the street corners cut at an angle
        { id: 'lobby', code: 'WEST LOBBY', name: 'West Lobby & Registration', x: 2, y: 16, w: 22, h: 32, tall: 1.7,
          pts: [[2, 16], [24, 16], [24, 48], [10, 48], [2, 40]] },
        { id: 'info',  code: 'EAST LOBBY', name: 'East Lobby & Info Desk', x: 96, y: 16, w: 22, h: 32, tall: 1.7,
          pts: [[96, 16], [110, 16], [118, 24], [118, 48], [96, 48]] },
        // the café bows out towards the river
        { id: 'cafe',  cap: 120, code: 'CAFÉ', name: 'Tasteburgh Café', x: 2, y: 2, w: 22, h: 12, tall: 0.9,
          pts: [[2, 14], [2, 8], ...arc(13, 8, 11, 6, 180, 360), [24, 14]] },
      ],
      spaces: [
        { code: 'HALLS D–E', x: 26, y: 16, w: 68, h: 32, kind: 'hall', tall: 1.8 },
        { code: 'RIVERFRONT PLAZA', x: 26, y: 2, w: 92, h: 12, kind: 'outdoor' },
      ],
      access: { x: 92.5, y: 15, where: 'East end of the passage by Halls D–E', note: 'Step-free entrance from the plaza and elevators to every level' } },
    { id: 'L2', name: 'Level 2', label: 'Exhibit level', plate: { x: 0, y: 0, w: 120, h: 50 },
      rooms: [
        { id: 'hallA', cap: 700, code: 'HALL A', name: 'Hall A · Posters', x: 2, y: 15, w: 37, h: 33, tall: 2.6 },
        { id: 'hallB', cap: 700, code: 'HALL B', name: 'Hall B · Interactive Demos', x: 41, y: 15, w: 38, h: 33, tall: 2.6 },
        { id: 'hallC', cap: 700, code: 'HALL C', name: 'Hall C · Exhibits & Job Fair', x: 81, y: 15, w: 37, h: 33, tall: 2.6 },
      ],
      spaces: [
        { code: 'CONCOURSE', x: 2, y: 2, w: 116, h: 11, pts: [[2, 13], [2, 5], [20, 2], [100, 2], [118, 5], [118, 13]] },
        { code: 'ESC', x: 26, y: 3.5, w: 5, h: 5, kind: 'core' },
        { code: 'ESC', x: 89, y: 3.5, w: 5, h: 5, kind: 'core' },
      ],
      access: { x: 113.5, y: 9.5, where: 'East end of the concourse', note: 'Elevators to every level, and step-free routes into Halls A–C' } },
    { id: 'L3', name: 'Level 3', label: 'Ballroom level', plate: { x: 0, y: 0, w: 120, h: 50 },
      rooms: [
        { id: 'ballroom', cap: 3800, code: 'BALLROOM', name: 'Spirit of Pittsburgh Ballroom', x: 2, y: 11, w: 38, h: 23, tall: 1.9,
          pts: [[8, 11], [40, 11], [40, 34], [2, 34], [2, 17]] },
        { id: 'r301', cap: 240, code: '301', name: 'Room 301', x: 42, y: 11, w: 12, h: 11 },
        { id: 'r302', cap: 180, code: '302', name: 'Room 302', x: 55, y: 11, w: 12, h: 11 },
        { id: 'r303', cap: 180, code: '303', name: 'Room 303', x: 68, y: 11, w: 12, h: 11 },
        { id: 'r304', cap: 240, code: '304', name: 'Room 304', x: 81, y: 11, w: 12, h: 11 },
        { id: 'r305', cap: 150, code: '305', name: 'Room 305', x: 94, y: 11, w: 12, h: 11 },
        { id: 'r306', cap: 120, code: '306', name: 'Room 306', x: 107, y: 11, w: 11, h: 11 },
      ],
      spaces: [
        { code: 'ALLEGHENY OVERLOOK', x: 2, y: 2, w: 116, h: 7, pts: [[2, 9], [2, 5], [24, 2], [96, 2], [118, 5], [118, 9]] },
        { code: 'CORRIDOR', x: 42, y: 23, w: 76, h: 3 },
        { code: '307–318', x: 42, y: 27, w: 24, h: 7, kind: 'room' },
        { code: '319–330', x: 67, y: 27, w: 25, h: 7, kind: 'room' },
        { code: '331–338', x: 93, y: 27, w: 25, h: 7, kind: 'room' },
        { code: 'SOUTH TERRACE · GREEN ROOF', x: 2, y: 37, w: 116, h: 11, kind: 'outdoor' },
      ],
      access: { x: 116, y: 24.5, where: 'East end of the corridor', note: 'Elevators to every level, and a step-free route along the corridor to rooms 301–338' } },
    { id: 'L4', name: 'Level 4', label: 'Upper meeting level', plate: { x: 28, y: 0, w: 92, h: 40 },
      rooms: [
        // open to the sky: only a low parapet
        { id: 'terrace', cap: 1200, capKind: 'standing', code: 'NORTH TERRACE', name: 'North Rooftop Terrace', x: 30, y: 2, w: 88, h: 11, tall: 0.25,
          pts: [[30, 13], [36, 2], [112, 2], [118, 8], [118, 13]] },
        { id: 'r401', cap: 100, code: '401', name: 'Room 401', x: 30, y: 19, w: 14, h: 19 },
        { id: 'r402', cap: 80, code: '402', name: 'Room 402', x: 45, y: 19, w: 14, h: 19 },
        { id: 'r403', cap: 80, code: '403', name: 'Room 403', x: 60, y: 19, w: 14, h: 19 },
        { id: 'r404', cap: 100, code: '404', name: 'Room 404', x: 75, y: 19, w: 14, h: 19 },
      ],
      spaces: [
        { code: 'CORRIDOR', x: 30, y: 14.5, w: 88, h: 3 },
        { code: '406', x: 90, y: 19, w: 13.5, h: 19, kind: 'room', tall: 1.4 },  // 250-seat lecture halls
        { code: '407', x: 104.5, y: 19, w: 13.5, h: 19, kind: 'room', tall: 1.4 },
      ],
      access: { x: 116, y: 16, where: 'East end of the corridor', note: 'Elevators to every level, and a step-free route along the corridor to rooms 401–407' } },
  ];
  const ROOM = {};
  FLOORS.forEach((f, i) => f.rooms.forEach(r => { r.floor = f.id; r.floorIndex = i; ROOM[r.id] = r; }));

  // [id, day, start, end, type, cat, room, title, blurb, people]
  // Every event is open to attendees and visitors; types marked apply: true in PROGRAMS need a separate application.
  const E = [
    ['e01', 0, '08:30', '10:00', 'keynote', 'design', 'ballroom', 'Opening Plenary & Keynote: Bridges We Haven’t Built Yet', 'The chairs open CHI 2027, followed by a keynote on what it takes to connect research, practice and the public.', 'General Chairs: A. Moreau, K. Osei · Keynote speaker TBA'],
    ['e02', 0, '11:15', '12:45', 'papers', 'ai', 'r301', 'Conversational Agents & Trust', 'Six papers on how people calibrate trust in assistants that talk back.', 'Chair: N. Okafor'],
    ['e03', 0, '11:15', '12:45', 'papers', 'access', 'r302', 'Accessible Navigation', 'Wayfinding, transit and maps designed with blind and low-vision travelers.', 'Chair: L. Haddad'],
    ['e04', 0, '11:15', '12:45', 'papers', 'health', 'r303', 'Well-Being at Work', 'Breaks, boundaries and burnout: technology in the workday.', 'Chair: S. Lindqvist'],
    ['e05', 0, '14:15', '15:45', 'workshop', 'social', 'r401', 'Designing with Communities, Not for Them', 'A hands-on session on participatory methods that share power as well as sticky notes.', 'Organizers: M. Tavares, J. Oyelaran'],
    ['e06', 0, '14:15', '15:45', 'papers', 'dataviz', 'r304', 'Visualization for the Public', 'Charts in newsrooms, museums and city halls — and how people really read them.', 'Chair: H. Brandt'],
    ['e07', 0, '16:30', '18:00', 'panel', 'privacy', 'ballroom', 'Who Owns the Interaction? AI, Agency & Consent', 'Researchers, designers and policy folks argue it out. Bring questions and rebuttals.', 'Moderator: R. Castellanos'],
    ['e08', 0, '18:00', '20:00', 'demos', 'playful', 'hallB', 'Reception: Demos, Exhibits, Food & Drinks', 'Try this year’s interactive demos with a drink in hand. Everything is meant to be touched.', '60+ demo teams'],

    ['e09', 1, '09:00', '10:30', 'papers', 'edu', 'r301', 'Learning with AI Tutors', 'What helps, what hinders and what students do when nobody is looking.', 'Chair: P. Ramanathan'],
    ['e10', 1, '09:00', '10:30', 'papers', 'physical', 'r304', 'Hands, Skin & Haptics', 'New actuators and the sensations they make possible.', 'Chair: K. Ishida'],
    ['e11', 1, '11:15', '12:45', 'papers', 'physical', 'r304', 'Wearables & E-Textiles', 'Knitted, woven and stitched interfaces that live on the body.', 'Chair: D. Achterberg'],
    ['e12', 1, '11:15', '12:45', 'papers', 'social', 'r302', 'Moderation & Online Communities', 'Volunteer moderators, community norms and the tools between them.', 'Chair: A. Mbeki'],
    ['e13', 1, '11:15', '12:45', 'papers', 'privacy', 'r303', 'Usable Privacy', 'Consent flows, permission prompts and the gap between policy and practice.', 'Chair: E. Novak'],
    ['e41', 1, '10:30', '13:00', 'demos', 'ai', 'hallB', 'Interactive Demos: AI in the Loop', 'Hands-on demos of AI systems built to work with people, not instead of them. Try them, break them, talk to the teams.', '35 demo teams'],
    ['e14', 1, '14:15', '15:45', 'posters', 'design', 'hallA', 'Posters: Session A', 'Late-breaking work across design, health and accessibility. Authors at their boards.', '120 posters'],
    ['e15', 1, '14:15', '15:45', 'workshop', 'spatial', 'r402', 'Prototyping Mixed Reality on a Budget', 'Cardboard, phones and open tools: get a spatial idea standing in ninety minutes.', 'Organizers: T. Nakamura, B. Ferreira'],
    ['e16', 1, '16:30', '18:00', 'papers', 'playful', 'r305', 'Games for Change', 'Play as a method for civic, health and climate questions.', 'Chair: I. Sørensen'],
    ['e17', 1, '18:30', '20:00', 'meetup', 'social', 'terrace', 'First-Timers at CHI', 'New here? Meet other first-timers and a few veterans who remember how it felt.', 'Hosted by the Student Mentoring Program'],

    ['e18', 2, '09:00', '10:30', 'papers', 'ai', 'r301', 'Human–AI Co-Creation', 'Writing, drawing and composing with generative systems.', 'Chair: C. Dlamini'],
    ['e19', 2, '09:00', '10:30', 'papers', 'access', 'r302', 'Aging & Assistive Technology', 'Designing with older adults for independence, not surveillance.', 'Chair: F. Morales'],
    ['e20', 2, '11:15', '12:45', 'papers', 'spatial', 'r305', 'Spatial Interfaces & XR', 'Input, locomotion and comfort in headsets and rooms.', 'Chair: V. Petrov'],
    ['e21', 2, '11:15', '12:45', 'papers', 'health', 'r303', 'Digital Mental Health', 'Peer support, self-tracking and the limits of an app.', 'Chair: G. Adeyemi'],
    ['e22', 2, '12:45', '14:15', 'social', 'design', 'hallC', 'Job Fair', 'Labs, studios and companies hiring across HCI. Bring a portfolio link.', '40+ organizations · Hosts: L. Ferraro, T. Nakashima'],
    ['e23', 2, '14:15', '15:45', 'mentoring', 'edu', 'r306', 'Student Mentoring: Small-Group Sessions', 'Students meet experienced researchers in small groups to talk research, careers and making the most of CHI.', 'Student Mentoring Program'],
    ['e24', 2, '14:15', '15:45', 'panel', 'society', 'ballroom', 'Sustainable HCI: Beyond the Carbon Footprint', 'What responsible computing asks of researchers, conferences and products.', 'Moderator: O. Lindgren'],
    ['e25', 2, '16:30', '18:00', 'posters', 'ai', 'hallA', 'Posters: Session B', 'Late-breaking work across AI, visualization and social computing.', '120 posters'],
    ['e26', 2, '18:30', '20:00', 'meetup', 'physical', 'r403', 'Craft, Textiles & Making', 'Bring something you made. Swap techniques, materials and failures.', 'Community-run · Hosts: R. Abara, I. Lund'],

    ['e27', 3, '09:00', '10:30', 'papers', 'design', 'r301', 'Design Methods & Speculation', 'Futures, fictions and the methods that make them useful.', 'Chair: W. Achebe'],
    ['e28', 3, '09:00', '10:30', 'papers', 'dataviz', 'r304', 'Data Physicalization', 'Data you can hold, wear and walk through.', 'Chair: Y. Tanaka'],
    ['e29', 3, '11:15', '12:45', 'papers', 'society', 'r302', 'Civic Tech & Policy', 'Public services, participation and the politics of interfaces.', 'Chair: Z. Rahman'],
    ['e30', 3, '11:15', '12:45', 'papers', 'design', 'r306', 'Design Research in Practice', 'How design research travels from the studio to the people it is for.', 'Chair: T. Okonjo'],
    ['e31', 3, '14:15', '15:45', 'workshop', 'playful', 'r401', 'Playful Research Methods', 'Card decks, improv and toys as serious instruments.', 'Organizers: Q. Lemaire, U. Baptiste'],
    ['e32', 3, '14:15', '15:45', 'papers', 'privacy', 'r303', 'Security Behaviors in the Wild', 'Passwords, scams and the workarounds people actually use.', 'Chair: X. Volkov'],
    ['e40', 3, '14:15', '15:45', 'papers', 'dataviz', 'r304', 'Visualization Literacy', 'How people learn to read, question and make charts.', 'Chair: A. Lindholm'],
    ['e33', 3, '16:30', '18:00', 'meetup', 'access', 'r404', 'Accessibility Community Mixer', 'Open to everyone working on or curious about access. Quiet room next door.', 'Community-run · Host: L. Haddad'],
    ['e34', 3, '19:00', '22:00', 'social', 'playful', 'terrace', 'Conference Night on the Riverfront', 'Music, food and a view of the bridges at dusk.', 'All badges welcome · Hosts: G. Ruiz, E. Kaya'],

    ['e35', 4, '09:00', '10:30', 'papers', 'edu', 'r301', 'Classrooms of the Future', 'Teachers, tablets and the things that survive a real school day.', 'Chair: J. Mwangi'],
    ['e36', 4, '09:00', '10:30', 'papers', 'playful', 'r305', 'Embodied Play', 'Moving bodies, shared spaces and games without screens.', 'Chair: R. Halloran'],
    ['e37', 4, '11:15', '12:45', 'papers', 'health', 'r303', 'Health Tracking & Self-Care', 'Living with data about your own body.', 'Chair: M. Eze'],
    ['e38', 4, '11:15', '12:45', 'papers', 'spatial', 'r302', 'AR for Collaboration', 'Shared views, remote hands and co-located teams.', 'Chair: S. Kowalczyk'],
    ['e39', 4, '13:15', '15:00', 'keynote', 'society', 'ballroom', 'Keynote & Closing Plenary', 'A closing keynote, awards and the handoff to CHI 2028.', 'General Chairs: A. Moreau, K. Osei · Keynote speaker TBA'],
  ];
  const APPLY = new Set(PROGRAMS.filter(p => p.apply).map(p => p.type));
  // Access support at each session (sample, set by kind of session and room; A11Y_EVENT puts one event's own first).
  // Talks are captioned live with a transcript after; the large halls have hearing loops and reserved seats;
  // plenaries add sign-language interpretation; hands-on sessions share materials ahead.
  const A11Y = {
    captions: 'Live captions', transcript: 'Transcript afterward', asl: 'ASL interpretation', loop: 'Hearing loop',
    seats: 'Reserved accessible seating', materials: 'Materials shared in advance', audio: 'Audio description of slides',
    quiet: 'Quiet room nearby', tactile: 'Tactile & audio versions',
  };
  const A11Y_TYPE = {
    keynote: ['captions', 'asl'], papers: ['captions', 'transcript'], panel: ['captions', 'asl'],
    workshop: ['materials', 'captions'], mentoring: ['materials'], posters: ['tactile'], demos: ['tactile'],
  };
  const A11Y_BIG = new Set(['ballroom', 'hallA', 'hallB', 'hallC']); // rooms with a hearing loop and reserved seats
  const A11Y_EVENT = { e03: ['audio'], e33: ['quiet', 'captions'], e16: ['audio'], e24: ['audio'] };
  // at most two per event, the most telling first: what is special to this event, then its kind, then its room
  const a11yOf = (id, type, room) => {
    const k = [...(A11Y_EVENT[id] || []), ...(A11Y_TYPE[type] || []), ...(A11Y_BIG.has(room) ? ['loop', 'seats'] : [])];
    return [...new Set(k)].slice(0, 2).map(x => A11Y[x]);
  };
  const EVENTS = E.map(([id, day, start, end, type, cat, room, title, blurb, people]) =>
    ({ id, day, start, end, type, cat, room, title, blurb, people, apply: APPLY.has(type), a11y: a11yOf(id, type, room) }));
  const EVENT = Object.fromEntries(EVENTS.map(e => [e.id, e]));

  // Invited presenters — an email match fills "My Presentations" and the schedule.
  const PRESENTERS = {
    'alex.rivera@example.org': {
      name: 'Alex Rivera',
      presentations: [
        { id: 'p1', kind: 'Paper', event: 'e11', slot: '11:39 – 11:52',
          title: 'Soft Signals: Knitted Haptic Sleeves for Remote Co-Presence',
          needs: ['10-minute talk + 3 minutes of Q&A', 'Upload slides (16:9, PDF or PPTX) by May 3', 'Meet your session chair in the room 15 minutes early', 'Caption any video and describe key figures aloud'] },
        { id: 'p2', kind: 'Demo', event: 'e08', slot: '18:00 – 20:00 · Booth D-14',
          title: 'Soft Signals — Try the Sleeve',
          needs: ['Setup window: Monday 14:00 – 17:00, Hall B', 'One table (180 × 75 cm) and two power outlets provided', 'Keep the booth staffed for the whole reception', 'Teardown by Tuesday 10:00'] },
      ],
    },
    'sam.okonkwo@example.org': {
      name: 'Sam Okonkwo',
      presentations: [
        { id: 'p3', kind: 'Poster', event: 'e25', slot: '16:30 – 18:00 · Board B-072',
          title: 'Reading the Room: How Students Describe AI Feedback to Each Other',
          needs: ['A0 portrait, printed — pins are provided', 'Mount between 08:00 and 10:00 on Wednesday', 'Stand at your board for the full session', 'Remove your poster by 19:00'] },
      ],
    },
  };

  const ROLES = [
    { id: 'researcher',   name: 'I do research',            tag: 'Researcher' },
    { id: 'student',      name: 'I’m a student',            tag: 'Student' },
    { id: 'practitioner', name: 'I design or build products', tag: 'Practitioner' },
    { id: 'educator',     name: 'I teach',                  tag: 'Educator' },
    { id: 'curious',      name: 'I’m here out of curiosity', tag: 'Explorer' },
  ];

  // Topic chips → [primary domain, secondary domain]
  const TOPICS = [
    ['Generative AI', 'ai', 'design'], ['Chatbots & agents', 'ai', 'social'], ['Wearables', 'physical', 'health'],
    ['Haptics', 'physical', 'spatial'], ['Textiles & craft', 'physical', 'design'], ['AR / VR', 'spatial', 'playful'],
    ['3D printing', 'spatial', 'physical'], ['Maps & graphs', 'dataviz', 'spatial'], ['Dashboards', 'dataviz', 'design'],
    ['Games & play', 'playful', 'edu'], ['Mental health', 'health', 'society'], ['Assistive tech', 'access', 'health'],
    ['Classrooms', 'edu', 'social'], ['Online communities', 'social', 'society'], ['Collaboration', 'social', 'design'],
    ['Data privacy', 'privacy', 'society'], ['Scams & security', 'privacy', 'ai'], ['Ethics & policy', 'society', 'privacy'],
    ['Climate', 'society', 'dataviz'], ['Speculative design', 'design', 'society'], ['Everyday experience', 'design', 'health'],
    ['Aging', 'access', 'health'],
  ].map(([name, a, b]) => ({ name, a, b }));

  // Crowd map — clusters in map units (see map.js), people are generated around them.
  const CLUSTERS = [
    { cat: 'access',   n: 8,  x: 285, y: 500 },
    { cat: 'edu',      n: 6,  x: 650, y: 400 },
    { cat: 'ai',       n: 13, x: 560, y: 640 },
    { cat: 'privacy',  n: 6,  x: 740, y: 860 },
    { cat: 'health',   n: 11, x: 290, y: 870 },
    { cat: 'design',   n: 9,  x: 700, y: 1110 },
    { cat: 'physical', n: 5,  x: 270, y: 1160 },
    { cat: 'social',   n: 7,  x: 500, y: 1270 },
  ];
  const FIRST = ['Ines', 'Tomás', 'Aiko', 'Farah', 'Jonas', 'Priya', 'Kwame', 'Lena', 'Mateo', 'Noor', 'Oskar', 'Wei', 'Zara', 'Emeka', 'Hana', 'Rafael', 'Sofia', 'Yusuf', 'Mira', 'Dao'];
  const LAST = ['A.', 'B.', 'C.', 'D.', 'F.', 'G.', 'H.', 'K.', 'L.', 'M.', 'N.', 'O.', 'P.', 'R.', 'S.', 'T.', 'V.', 'W.'];
  // Universities and organizations: suggestions in the onboarding step, and where the sample people are from
  const ORGS = ['Carnegie Mellon University', 'University of Pittsburgh', 'UC Berkeley', 'MIT', 'Stanford University', 'University of Washington',
    'Georgia Tech', 'University of Toronto', 'University College London', 'TU Delft', 'KAIST', 'Tsinghua University', 'The University of Tokyo',
    'ETH Zürich', 'Aalto University', 'University of Cape Town', 'Microsoft Research', 'Google', 'Adobe Research', 'Independent'];
  const LOOKING = ['Looking for collaborators', 'Happy to chat over coffee', 'First CHI — say hi', 'Hiring this year', 'Presenting on Wednesday', 'Here for the demos'];

  /* Community Gallery — sample content, like the sessions above.

     People: who is at CHI, and what for. Each has two interests (as a badge does) and a short bio: the one
     sentence their creative badge is set from, twenty words at most ('' = the suggested sentence).
     `at` lists what they are here for as [event, part, title of their own piece]; `links` the profiles they
     share. No real profiles stand behind these people, so the app says so instead of opening anything.

     Groups: one for everyone at CHI and one per domain, thirteen in all. `title` is the name set large on the
     group's badge. `url` is the invitation link to its Slack or Discord: put the real link here once the
     group exists. While it is empty the app says the link is not set up yet. */
  const slug = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/ø/g, 'o').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  // the institution is picked from ORGS by name, so it stays the same on every visit
  const orgOf = name => ORGS[[...name].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7) % (ORGS.length - 1)];
  // `work` is the title of the piece a person shows in the gallery's Works view. Left out, it is the title of
  // the first thing they present; someone who presents nothing of their own (a chair, a host) has no work
  // unless one is named. The picture itself is generated (works.js): the sample people have uploaded nothing.
  const person = (name, role, a, b, bio, at, links, work) => {
    const list = at.map(([event, part, title]) => ({ event, part, title: title || '' }));
    return { id: slug(name), name, role, org: orgOf(name), ints: [a, b], bio, at: list, links: links.split(' '), work: work || (list.find(x => x.title) || {}).title || '' };
  };
  const GALLERY = {
    people: [
      person('Alex Rivera', 'researcher', 'physical', 'playful', 'Hi! I am Alex Rivera knitting sleeves that carry a squeeze across an ocean. Try one at CHI 27',
        [['e11', 'Paper', 'Soft Signals: Knitted Haptic Sleeves for Remote Co-Presence'], ['e08', 'Demo', 'Soft Signals — try the sleeve']], 'linkedin instagram'),
      person('Ngozi Okafor', 'researcher', 'ai', 'social', 'Hello, I am Ngozi Okafor asking when people should trust a machine that talks back',
        [['e02', 'Session chair']], 'linkedin', 'Trust, Week by Week: A Diary Study of Talking Assistants'),
      person('Leila Haddad', 'researcher', 'access', 'spatial', 'I am Leila Haddad building transit maps you can hear, with blind travelers, for CHI 27',
        [['e03', 'Paper', 'Maps You Can Hear: Co-Designing Transit Wayfinding with Blind Travelers']], 'linkedin'),
      person('Kenji Ishida', 'researcher', 'physical', 'spatial', 'Hi! Kenji Ishida here making skin feel things that are not there at CHI 27',
        [['e10', 'Paper', 'Phantom Textures: Rendering Roughness with Mid-Air Ultrasound']], 'linkedin instagram'),
      person('Chipo Dlamini', 'practitioner', 'ai', 'design', 'I am Chipo Dlamini drawing with machines and arguing about who holds the pen',
        [['e18', 'Paper', 'Whose Line Is It? Authorship in Human–AI Drawing']], 'linkedin instagram'),
      person('Grace Adeyemi', 'researcher', 'health', 'social', 'Hi! I am Grace Adeyemi studying peer support, self-tracking and the limits of an app',
        [['e21', 'Paper', 'After the App: Peer Support Beyond the Download']], 'linkedin'),
      person('Yuki Tanaka', 'researcher', 'dataviz', 'physical', 'Yuki Tanaka here at CHI 27 turning data into things you can hold + wear',
        [['e28', 'Paper', 'Wearing the Numbers: Data Jewelry for Personal Air Quality']], 'linkedin instagram'),
      person('Zara Rahman', 'researcher', 'society', 'privacy', 'I am Zara Rahman reading the politics hidden in public service forms. Ask me at CHI 27',
        [['e29', 'Paper', 'The Politics of the Form: Benefit Applications as Interfaces']], 'linkedin'),
      person('Eva Novak', 'practitioner', 'privacy', 'ai', 'Hi! I am Eva Novak fixing consent pop-ups so that yes means yes',
        [['e13', 'Paper', 'Yes Means Yes: Consent Prompts People Actually Read']], 'linkedin'),
      person('Priya Ramanathan', 'educator', 'edu', 'ai', 'I am Priya Ramanathan watching what students do with AI tutors when nobody is looking',
        [['e09', 'Session chair']], 'linkedin', 'Margin Notes: What Students Ask an AI Tutor'),
      person('Ida Sørensen', 'researcher', 'playful', 'society', 'Hey! Ida Sørensen here playing games about climate, seriously, at CHI 27',
        [['e16', 'Paper', 'Seriously Playing: A Climate Game for City Councils']], 'linkedin instagram'),
      person('Viktor Petrov', 'researcher', 'spatial', 'playful', 'I am Viktor Petrov walking through rooms that do not exist yet. XR at CHI 27',
        [['e20', 'Paper', 'Ten Steps in a Small Room: Redirected Walking at Home']], 'linkedin'),
      person('Sam Okonkwo', 'student', 'ai', 'edu', '',
        [['e25', 'Poster', 'Reading the Room: How Students Describe AI Feedback to Each Other']], 'linkedin'),
      person('Mei-Lin Zhou', 'student', 'design', 'health', 'Hi! I am Mei-Lin Zhou designing calmer waiting rooms. Poster A-031, come say hi',
        [['e14', 'Poster', 'Calmer Waiting: Ambient Displays for Clinic Waiting Rooms']], 'linkedin instagram'),
      person('Tomás Vega', 'student', 'dataviz', 'ai', 'I am Tomás Vega charting how newsrooms draw uncertainty at CHI 27',
        [['e25', 'Poster', 'Maybe, Probably, Likely: How Newsrooms Draw Uncertainty']], 'linkedin'),
      person('Aroha Ngata', 'practitioner', 'access', 'design', 'Hi! I am Aroha Ngata designing with elders, not for them',
        [['e14', 'Poster', 'With, Not For: Co-Design Evenings with Elders']], 'linkedin'),
      person('Bruna Ferreira', 'practitioner', 'spatial', 'ai', 'Hi! I am Bruna Ferreira prototyping mixed reality with cardboard and phones at CHI 27',
        [['e15', 'Workshop organizer'], ['e41', 'Demo', 'Cardboard XR: A Mixed-Reality Kit for the Price of Lunch']], 'linkedin instagram'),
      person('Jonas Weber', 'practitioner', 'playful', 'physical', 'Jonas Weber here building toys that argue back. Find me by the demos',
        [['e08', 'Demo', 'Backchat: Toys That Argue Back']], 'linkedin instagram'),
      person('Farah Siddiqui', 'researcher', 'ai', 'access', 'I am Farah Siddiqui making voice assistants that understand stammered speech',
        [['e41', 'Demo', 'Take Your Time: A Voice Assistant for Stammered Speech']], 'linkedin'),
      person('Rosa Castellanos', 'researcher', 'privacy', 'society', 'Hello! I am Rosa Castellanos moderating the consent panel. Bring questions and rebuttals',
        [['e07', 'Panel moderator']], 'linkedin'),
      person('Marta Tavares', 'practitioner', 'social', 'design', 'I am Marta Tavares sharing power, not just sticky notes, with communities at CHI 27',
        [['e05', 'Workshop organizer']], 'linkedin', 'The Neighborhood Mapping Kit'),
      person('Olle Lindgren', 'researcher', 'society', 'dataviz', '',
        [['e24', 'Panel moderator']], 'linkedin'),
      person('Quentin Lemaire', 'educator', 'playful', 'design', 'Hi! Quentin Lemaire here teaching research with card decks, improv and toys',
        [['e31', 'Workshop organizer']], 'linkedin instagram', 'A Card Deck for Awkward Questions'),
      person('Hana Kimura', 'educator', 'edu', 'social', 'Hi! I am Hana Kimura hosting first-timers at CHI 27. Nobody knows anybody yet',
        [['e17', 'Meet-up host'], ['e23', 'Mentor']], 'linkedin'),
    ],
    groups: [
      { id: 'everyone', name: 'Everyone at CHI', title: 'Everyone', cats: CATS.map(c => c.id), platform: 'Discord', url: '',
        bio: 'Hi! We are Everyone at CHI 27. Twelve domains, one big room, all week' },
    ].concat([
      ['ai',       'Discord', 'We are AI + HCI at CHI 27, talking agents, models and who to trust'],
      ['access',   'Slack',   'We are Accessibility at CHI 27. Access is the starting point, never the patch'],
      ['health',   'Slack',   'We are Health at CHI 27, caring about bodies, minds and the data between'],
      ['edu',      'Slack',   'We are Education at CHI 27, learning out loud with teachers, tutors and students'],
      ['social',   'Slack',   'We are Social Computing at CHI 27, studying how people gather, argue and belong online'],
      ['design',   'Discord', 'We are Design at CHI 27, sketching futures and testing them on real people'],
      ['physical', 'Discord', 'We are Physical Interaction at CHI 27, making things you can touch, wear and knit'],
      ['spatial',  'Discord', 'We are Spatial Interaction at CHI 27, building rooms, headsets and maps that fit bodies'],
      ['dataviz',  'Slack',   'We are Data Viz at CHI 27, drawing numbers so people can question them'],
      ['playful',  'Discord', 'We are Play at CHI 27, taking games, toys and fun very seriously'],
      ['privacy',  'Slack',   'We are Privacy at CHI 27, asking who is watching and who said yes'],
      ['society',  'Slack',   'We are Society + Ethics at CHI 27, asking what technology owes the planet'],
    ].map(([id, platform, bio]) => ({ id, name: CAT[id].name, title: CAT[id].short, cats: [id], platform, url: '', bio }))),
  };

  /* Everyone else at CHI — the rest of the attendees, for the gallery's Spectrum view, where each person is one
     strip in the colour of their first interest. They are generated: a first name and an initial, a role, where
     they are from and two interests, the same on every visit. Some domains draw more people than others (SHARE).
     A few of them show a piece in the Works view (titles from CROWD_WORKS, by their first interest). */
  const NAMES = ('Aiko Amara Anders Aditi Alejandro Asha Bao Beatriz Bilal Bianca Bongani Camila Chen Cyrus Chiara Callum Dao Daniela Dmitri Deepa Darius ' +
    'Emeka Elif Esther Enzo Eun-ji Farah Felipe Fatima Finn Folake Gabriel Greta Goran Gita Giulia Hana Hugo Hassan Helga Hye-jin Ines Ibrahim Ivana Isamu Imani ' +
    'Jonas Jamila Jin Julia Javier Kwame Kaori Karim Katya Keanu Lena Luis Ling Leila Lars Mateo Mira Mohammed Mei Marek Noor Nikolai Nia Naoki Nadia ' +
    'Oskar Olga Omar Oluwaseun Odette Priya Pablo Petra Phuong Pita Quinn Qiang Rafael Rania Ravi Rosa Ryo Sofia Sanjay Selin Sipho Saoirse ' +
    'Tomás Tariq Thandi Takumi Tessa Uma Ugo Valentina Vikram Vera Viktor Wei Wanjiru Wilhelm Wren Xin Xavier Yusuf Yara Yuki Yaw Zara Zoltan Zainab Zhen').split(' ');
  const SHARE = { ai: 16, design: 12, health: 10, social: 9, access: 8, society: 8, edu: 7, dataviz: 7, physical: 6, spatial: 6, privacy: 6, playful: 5 };
  const CROWD_WORKS = {
    ai: ['Prompt Diaries', 'A Chatbot That Says No'], access: ['A Tactile Transit Map', 'Captions You Can Feel'],
    health: ['Sleep, Drawn by Hand', 'The Waiting Room Radio'], edu: ['Homework with a Robot', 'A Classroom Without Screens'],
    social: ['A Forum’s First Year', 'Group Chat Etiquette, Illustrated'], design: ['Forty Chairs for Waiting', 'Interfaces for Slow Days'],
    physical: ['Woven Switches', 'A Glove That Remembers'], spatial: ['A Room Inside a Phone', 'Signs That Follow You'],
    dataviz: ['One Year of Buses', 'Rain, Counted'], playful: ['Tag, with Drones', 'Board Games for Meetings'],
    privacy: ['Cookie Banner Bingo', 'Who Reads the Terms?'], society: ['The Repair Café Ledger', 'Low-Power Websites'],
  };
  GALLERY.crowd = (function (n) {
    let a = 2027;
    const r = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const ids = CATS.map(c => c.id), total = ids.reduce((s, id) => s + SHARE[id], 0);
    const cat = not => { for (;;) { let t = r() * total; const id = ids.find(k => (t -= SHARE[k]) < 0) || ids[0]; if (id !== not) return id; } };
    const used = new Set(GALLERY.people.map(p => p.name)), list = [];
    while (list.length < n) {
      const name = NAMES[Math.floor(r() * NAMES.length)] + ' ' + 'ABCDEFGHIJKLMNOPRSTUVWYZ'[Math.floor(r() * 24)] + '.';
      const one = cat(), two = cat(one), role = ROLES[Math.floor(r() * ROLES.length)].id, org = ORGS[Math.floor(r() * ORGS.length)];
      if (used.has(name)) continue;
      used.add(name);
      list.push({ id: 'c' + list.length, name, role, org, ints: [one, two], bio: '', at: [], links: ['linkedin'], work: '' });
    }
    // fifteen of them show a piece, no title twice
    const taken = new Set();
    for (let i = 7, given = 0; i < list.length && given < 15; i += 23) {
      const title = CROWD_WORKS[list[i].ints[0]].find(t => !taken.has(t));
      if (title) { list[i].work = title; taken.add(title); given++; }
    }
    return list;
  })(620);

  window.CHI = {
    BRAND, CATS, CAT, PILLARS, DAYS, TYPES, PROGRAMS, FLOORS, ROOM, EVENTS, EVENT, PRESENTERS, ROLES, TOPICS,
    CLUSTERS, FIRST, LAST, LOOKING, ORGS, GALLERY,
    INFO: {
      dates: 'May 10–14, 2027', city: 'Pittsburgh, PA', venue: 'David L. Lawrence Convention Center',
      address: '1000 Fort Duquesne Blvd, Pittsburgh, PA 15222', start: '2027-05-10T08:30:00-04:00',
    },
  };
})();
