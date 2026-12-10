/**
 * Biology Labs — one spreadsheet for every lab
 * ============================================
 * Copyright (c) 2025-2026 Dr Daniel Mompel Riera
 * Licensed under the GNU Affero General Public License v3.0 (see LICENSE).
 * The teaching material it carries is CC BY-NC-SA 4.0 (see LICENSE-CONTENT).
 * Commercial use needs my permission: dmompelriera@nlcsjeju.kr
 *
 * What this does
 *   • Collects every student's work from every Biology Lab into one Sheet, a tab per lab.
 *     Each lab sends it on its own while they work — there is nothing to hand in.
 *   • Imports your Google Classroom rosters, so the marks sit next to real names
 *     and classes. Re-run it whenever someone joins: it adds, never duplicates.
 *   • Keeps only your own students: work is recorded when the Google account that
 *     signed in is on your roster, and ignored when it is not. The labs are public, so
 *     anyone may use them — their work simply does not land here.
 *   • Formats every tab so it is readable: nothing truncated, nothing too narrow,
 *     frozen headers, filters, banding. Re-apply it any time from the menu.
 *   • Records Bio English Lab too (nlcsbiology.com/bio-english-lab — keywords and answer
 *     writing) in its own tab, "✍️ Bio English", so one teacher page, one roster and one
 *     homework list serve both. See "BIO ENGLISH LAB" at the end of this file.
 *
 * SET UP  (five minutes, once, for every lab)
 *   1. Make one new Google Sheet. The name does not matter.
 *   2. From that Sheet: Extensions ▸ Apps Script. Delete what is there, paste this file in.
 *      You do NOT need to paste any id: the script is inside the Sheet, so it works out
 *      which one it is the first time you run it, and remembers.
 *   3. Three HTML files: + (next to Files) ▸ HTML, three times, each named exactly as below,
 *      and paste in the file of the same name from apps-script/. Save.
 *        ClassroomImport   the window that imports your classes (🎓 in the menu)
 *        Teacher           the teacher page: Spreadsheets, Lab progress, Bio English, Write-Up,
 *                          Students, Set homework, ⏱️ Homework habits
 *        TeacherPage       the window behind 🔗 Add or remove links on the teacher page
 *                          and 👥 Teacher page: teachers and addresses
 *   4. Services (+) ▸ Classroom ▸ Add.        (needed for the roster import)
 *   5. Run ▸ setup. Authorise when asked. It builds and styles every tab.
 *   6. Deploy ▸ New deployment ▸ Web app
 *        Execute as:      Me
 *        Who has access:  Anyone
 *      Deploy, copy the /exec URL, and paste it into each lab's js/config.js
 *      as submitUrl. One URL, all labs.
 *      The teacher page is a SECOND deployment of the same code, with
 *        Who has access:  Anyone within your school
 *      — give its /exec address to 👥 Teacher page: teachers and addresses.
 *
 * AFTER ANY EDIT to this file: Deploy ▸ Manage deployments ▸ pencil ▸
 * Version: New version ▸ Deploy, on each of the two deployments. Editing alone changes nothing.
 */

/* ═══════════════════════════════════════════════════════════════════════════
   SETTINGS — the only lines you ever fill in. They are all here, so you never have to
   look for them; the fuller explanation of each is further down, beside the code that uses it.

   A value typed here is copied into Project Settings ▸ Script Properties the first time it is
   read, so pasting a fresh copy of this file over the top later never wipes what you set.
   NEVER type any of these into the copy in the public GitHub repository.
   ═══════════════════════════════════════════════════════════════════════════ */

/* The labs Sheet ("Student data"). You do NOT normally fill this in — the script lives inside the
   Sheet and works out its own id the first time you run it. Paste an id here only to point it at a
   different Sheet. */
var SHEET_ID = 'PASTE_YOUR_SHEET_ID_HERE';

/* What edition of this script is deployed: shown by the health check (open the /exec address in
   a browser). Change the date when the script changes in a way a teacher should be able to
   confirm has reached the deployment. */
var SCRIPT_EDITION = '10 Dec 2026 — ✓ ~ ✗ key; Open tracker: newest copy';

/* Sign-in — needed for ANY work to be recorded. The OAuth Client ID from Google Cloud: the SAME
   string as `googleClientId` in every lab's js/config.js. It ends .apps.googleusercontent.com. To
   create one, see "Signing in" further down, or the README. Empty = nothing is recorded (the labs
   still work; a student's work simply stays in their own browser). */
var CLIENT_ID = '';

/* The record card on the hub — optional. TRACKER_ID is the id of the "Student Progress Tracker"
   workbook: the long string in its address between /d/ and /edit (NOT an assessment's own
   spreadsheet). SCHOOL_DOMAIN is your school's email domain. Leave both empty and the hub never
   offers the card. See "The reflection record" below. */
var TRACKER_ID     = '';
var SCHOOL_DOMAIN  = '';

/* The teacher page — optional. TEACHERS is other teachers' school addresses, comma-separated (you
   are always in; type "none" to clear the rest). TEACHER_PAGE_URL is the /exec address of the
   teacher-page deployment. You do not have to edit these by hand: 🧪 Biology Labs ▸ 👥 Teacher page: teachers and addresses
   manages both from a window. See "The teacher page" below. */
var TEACHERS          = '';
var TEACHER_PAGE_URL  = '';

/* Open-a-student's-tracker — optional. TRACKER_APP_URL is the /exec address of ANY one of the
   reflection deployments (they all show the same collated tracker). The teacher page's "Students"
   tab opens each pupil's own reflection tracker — the same page they see, which only their teachers
   may open for them — on the NEWEST copy, the one the tracker's 🚪 tab names (the hub's door: since
   10 Dec 2026, _studentsTrackerBase_); this address is used only when the tracker names none. You do not have to edit this by hand:
   🧪 Biology Labs ▸ 👥 Teacher page: teachers and addresses manages it too. Empty = the Students tab
   still lists every pupil, but says the address is missing and has no Copy or Open tracker buttons. */
var TRACKER_APP_URL   = '';

/* Set homework — optional. HUB_URL is the address of your hub site — the address that serves its
   index.html. Mind the path: a GitHub Pages project site usually sits in a SUB-FOLDER, so it is
   https://nlcsbiology.com/biology-hub (not https://nlcsbiology.com). If in doubt, open
   <that address>/js/data/labs.json in a browser: if it does not load, the address is wrong.
   It is read ONLY to fetch the public station list
   (js/data/stations.json: station names and question counts, nothing personal), which is what lets
   a teacher pick parts of a lab to set. Empty = the Set homework tab says it needs this (Bio English sets can
   still be set). */
var HUB_URL           = '';

/* ---- The reflection record (optional) -------------------------------------
   Separate from the labs, and separate from this Sheet: the Assessment Reflection System
   builds every student a page of their own after each test — scores, weak topics, what to
   revise next.

   Two things about it decide the shape of everything below, and both are easy to get wrong.

   ONE. There is no per-student link. The page is at one address per deployment, and which
   student it shows is decided by the Google account that opens it, checked at the far end.

   TWO. There is no single assessment spreadsheet either. Each assessment gets its OWN
   spreadsheet — its own tabs, its own copy of the reflection script, its own deployment,
   its own address — and a new one is made for the next test. But every one of them writes
   into the SAME workbook: "Student Progress Tracker", in the "Master Tracker" folder. That
   workbook has a tab per cohort and ONE ROW PER STUDENT PER ASSESSMENT, and it is what the
   student's page actually renders from. Which is why every deployment's address shows the
   same page: they are all windows onto that one workbook.

   So this asks the TRACKER, never an individual assessment's spreadsheet. Point it at one
   assessment and the card would know about that test and no other, and would go stale the
   day the next spreadsheet is made. Pointed at the tracker there is nothing to re-point,
   ever.

     TRACKER_ID      the id of the "Student Progress Tracker" workbook — the long string in
                     its address between /d/ and /edit. NOT an assessment's spreadsheet.
     SCHOOL_DOMAIN   your school's email domain, so somebody signing in with a personal
                     account is told that plainly rather than being shown an empty record.

   Type them into SETTINGS at the top of this file, in YOUR Apps Script — that copy is private to your
   Google account. (Or add them in Project Settings ▸ Script Properties; either works.) A value
   typed below is copied into Script Properties the first time it is read — 🩺 Check the
   set-up reads both — so pasting a fresh copy of this file over the top later, with these
   lines blank again, never wipes them. The one place never to type them is the copy in the
   public GitHub repository. Leave both unset and the hub never offers the card; every lab
   goes on working exactly as before.
   -------------------------------------------------------------------------- */

/* ---- The teacher page (optional) ------------------------------------------
   A page for teachers only (Teacher.html), with six tabs:
     Spreadsheets   the address of every assessment spreadsheet — reflections, tests, surveys, the
                    tracker — from the "🔗 Teacher links" tab of this spreadsheet
     Lab progress   every pupil's marks in every built lab
     Bio English    every pupil's progress through the Bio English Lab sets
     Students       the roster (names, classes, school addresses), with a way into each pupil's
                    own reflection tracker
     Set homework   the homework set, and how far each pupil has got with it
     ⏱️ Homework habits  when each pupil finished each homework (against the time it was set and its due time), a
                    habit line for each, and neutral "worth a look" flags; read only (end of this file)
   So it shows the roster and the marks, not only links. On the Biology Hub a teacher in teacher
   mode reaches it through the door where a student finds "My assessments".

   It is guarded twice, and neither guard is anything in the public website:
     1. Google. The page is meant to be opened through a SECOND deployment of this script, whose
        access is "Anyone within" your school, so Google signs the visitor in with their school
        account before a line of this script runs. A sign-in copied out of a web page is no use
        there: what opens it is Google's own sign-in, which no page can read. (doGet serves the page
        on the public labs deployment too, and there this first guard does not apply.)
     2. This script, on either deployment. It asks Google who is visiting and shows the page only to
        a teacher on the list (👩‍🏫 Teachers, or TEACHERS below) — and to you, the owner, always.
        Everybody else, pupils and other staff alike, is told who the page is for and sees nothing
        more, and every read and write the page makes checks again (_hwCaller_).
   The links live in a tab of THIS spreadsheet, "🔗 Teacher links", so only the people you have
   shared this spreadsheet with can see or change them.

     TEACHERS          other teachers' school addresses, separated by commas. Type  none  to take
                       everybody but you off (an empty line keeps the list you saved before).
     TEACHER_PAGE_URL  the /exec address of that second deployment. The hub is handed it only when
                       a signed-in teacher on the list asks; it is never written into the website.

   🧪 Biology Labs ▸ 🔗 Add or remove links on the teacher page makes the tabs, and 👥 Teacher page: teachers and
   addresses sets the rest. Like TRACKER_ID, a value typed in SETTINGS at the top is kept in Script Properties,
   and neither belongs in the public GitHub copy.
   -------------------------------------------------------------------------- */

/* Every lab that saves here, one per topic. `id` is what the site sends as `app`; `name` is the
   tab it is written to. The Labs tab shows exactly these rows: every Tidy up writes it afresh from this list.
   `questions` MUST match what the lab actually asks — it flags a save as NOT ALL
   QUESTIONS, so a number that is too low flags every save. 0 means the lab is not built yet: its
   Students column is styled "not built yet", and 🩺 Check the set-up does not count it as built.
   The counts are kept in labs-shared/labs.json, written by each lab's own build. */
var LABS = [
  { id:'classification-lab',  name:'Classification',   topic:'1 · Characteristics and classification', questions:64 },
  { id:'cells-lab',           name:'Cells',            topic:'2 · Organisation of the organism',   questions:131 },
  { id:'membrane-lab',        name:'In and out of cells', topic:'3 · Movement into and out of cells', questions:99 },
  { id:'molecules-lab',       name:'Molecules',        topic:'4 · Biological molecules',           questions:65 },
  { id:'enzymes-lab',         name:'Enzymes',          topic:'5 · Enzymes',                        questions:52 },
  { id:'digestion-lab',       name:'Digestion',        topic:'7 · Human nutrition',                questions:123 },
  { id:'circulation-lab',     name:'Circulation',      topic:'9 · Transport in animals',           questions:122 },
  { id:'immunity-lab',        name:'Immunity',         topic:'10 · Diseases and immunity',         questions:59 },
  { id:'gas-exchange-lab',    name:'Gas exchange',     topic:'11 · Gas exchange in humans',        questions:68 },
  { id:'respiration-lab',     name:'Respiration',      topic:'12 · Respiration',                   questions:85 },
  { id:'excretion-lab',       name:'Excretion',        topic:'13 · Excretion in humans',           questions:45 },
  { id:'coordination-lab',    name:'Coordination',     topic:'14 · Coordination and response',     questions:0 },
  { id:'drugs-lab',           name:'Drugs & AMR',      topic:'15 · Drugs',                         questions:0 },
  { id:'reproduction-lab',    name:'Reproduction',     topic:'16 · Reproduction',                  questions:0 },
  { id:'plants-lab',          name:'Plants',           topic:'6 · Plants: 6, 8, 14.5, 16.3, 18.2', questions:116 },
  { id:'inheritance-lab',     name:'Inheritance',      topic:'17 · Inheritance',                   questions:100 },
  { id:'variation-lab',       name:'Variation',        topic:'18 · Variation and selection',       questions:104 },
  { id:'ecology-lab',         name:'Ecology',          topic:'19 · Organisms and their environment', questions:0 },
  { id:'human-influences-lab', name:'Human influences', topic:'20 · Human influences on ecosystems', questions:0 },
  { id:'biotechnology-lab',   name:'Biotechnology',    topic:'21 · Biotechnology and genetic modification', questions:0 }
];

var T_SETUP = 'Setup', T_LABS = 'Labs', T_STUDENTS = 'Students', T_REJECTED = 'Rejected';

/* A lab's tab, described once. Every student gets a row when they are imported; the
   columns after Class stay empty until their first save arrives. */
var LAB_COLS = [
  { h:'Name', w:200, note:'From the Students tab. Everyone gets a row here when they are imported, whether anything has been saved or not. To correct a name, correct it there.' },
  { h:'Class', w:80, align:'center', note:'From the Students tab. Move somebody between classes there and it follows them into every lab. "LEFT 2027": in none of your classes (marked in the import window, or with Move on the teacher page); their work stays here.' },
  { h:'Score', w:76, align:'center', fmt:'0', group:true, note:'Their best score in this lab. Blank means nothing has been saved yet.' },
  { h:'Out of', w:76, align:'center', fmt:'0', note:'How many questions the lab asked.' },
  { h:'%', w:78, align:'center', fmt:'0.0%', note:'Their best score as a percentage.' },
  { h:'Finished?', w:104, align:'center', list:['complete', 'progress'],
    note:'complete — every question right.\nprogress — saved part way through; the work so far.' },
  { h:'Checks', w:86, align:'center', fmt:'0', group:true, note:'How many times they pressed Check answer, in all. This is the evidence of the work.' },
  { h:'Right first time', w:124, align:'center', fmt:'0', note:'How many questions they got right at the first attempt. Separates knowing it from working it out.' },
  { h:'Working since', w:116, align:'center', note:'How long before their best save they first checked anything.' },
  { h:'Saves', w:90, align:'center', fmt:'0', group:true, note:'How many saves have landed here. The lab sends one on its own every couple of minutes while they work, and when they finish or leave — nothing is handed in. Every save updates this row rather than adding one.' },
  { h:'Last saved', w:132, fmt:'dd MMM, HH:mm', note:'When their work last arrived — even if an earlier save scored higher.' },
  { h:'Code', w:126, align:'center', group:true, hide:true, note:'No longer used. Completion codes were retired in September 2026: the lab saves on its own, so there is nothing to hand in and nothing to check. Old codes stay here for the record.' },
  { h:'Flags', w:230, note:'Anything worth a second look.' },
  { h:'Per station', w:460, note:'Their score at each station, and how many checks it took there.' },
  { h:'School email', w:230, hide:true, note:'What ties this row to the student. Do not edit.' },
  { h:'Signed in as', w:200, hide:true, note:'The name on the Google account they signed in with. Kept so a row can be told apart from a namesake on the Students tab.' },
  { h:'Carried between devices', w:200, hide:true,
    note:'The questions on the page now (this round), so signing in on another computer brings their work back. About 370 characters, written by the lab. Not marks — the marks are in the columns you can see. Do not edit.' },
  /* Goes (September 2026; "rounds" to the people who read them): a student can start a station again
     (Start this station again, or Reset). The page empties; the record does not. Appended, so every column
     above keeps its position. */
  { h:'Practised again', w:300,
    note:'Stations they started again (Start this station again, or Reset), so they could try the questions again. Nothing is lost: Score, %, Per station and homework keep their best, and Right first time stays from their FIRST round.\n\n"Round 2 in 3 stations: 15 tried, 13 right, 30 checks · reset the whole lab 2× · failed again: The mouth Q3" — three stations reached a 2nd round; in it they answered 15 questions, 13 of them right, with 30 presses of Check; they pressed Reset twice; question 3 of the mouth was not right at the first check in round 1, nor in a later round. (A row whose last save came before 7 Oct 2026 still reads the old way: "mouth: round 2, 5/8".)' },
  { h:'First round', w:200, hide:true,
    note:'Every question as they answered it in their FIRST round: 0 not touched, t tried, 1 right after more tries, f right first time. Right first time and My assessments read this. Written by the lab. Do not edit.' },
  { h:'Best ever', w:200, hide:true,
    note:'The best each question has ever been, in any round, in the same letters. Written by the lab. Do not edit.' },
  /* ⏱️ Homework habits (1 Oct 2026): written by each save, inside the same write. Appended, so every column above keeps
     its position (the reflection's My assessments reads columns 15, 17, 19 and 20 by position). */
  { h:'Station times', w:200, hide:true,
    note:'When each station was first tried, and when it was first finished, as their saves arrived. Kept from the first save after this column appeared; a first time is never changed. The teacher page’s ⏱️ Homework habits reads it. Not marks. Do not edit.' },
  /* Rounds and checks (7 Oct 2026): every round of every station, small, with the checks at each question in each round,
     and how often the whole lab was reset. Appended, so every column above keeps its position. */
  { h:'Rounds', w:200, hide:true,
    note:'Every round of every station they practised, kept small. Each round: each question as 0 not touched, t tried, 1 right after more tries, f right first time; then, after the dot, how many times they pressed Check at each question in that round (0–9, then a = 10, b = 11 … z = 35 or more). "#2" at the start: they reset the whole lab twice. The teacher page’s Lab progress reads it. Written by the lab. Not marks. Do not edit.' }
];
var LAB_EMAIL = 15;
var LAB_GNAME = 16;        /* the column that ties a row to a person */
var LAB_SNAP  = 17;        /* appended, so the two above keep their positions */
var LAB_AGAIN = 18;        /* goes, Sept 2026 — appended again, for the same reason */
var LAB_FIRST = 19;
var LAB_BEST  = 20;
var LAB_TIMES = 21;        /* ⏱️ Homework habits (1 Oct 2026): appended again, for the same reason */
var LAB_ROUNDS = 22;       /* rounds and checks (7 Oct 2026): appended again, for the same reason */

/* ---- Signing in ----------------------------------------------------------
   The labs are public web pages: anyone in the world can open one and work through it.
   That is the point — but their work must not land in your spreadsheet.
   So work is kept only when the Google account that signed in is on your Students tab.
   Everyone else's stays in their own browser and nothing is written down.

   A Client ID is a name-tag for your app, issued by Google. It is not a secret — it sits
   in plain sight in the page source. The lab page uses it to ask Google for a sign-in; this
   script uses it to check the token it gets back was made for YOUR app and not somebody
   else's. Same string in both places, or nothing is recorded.

   To get one (about five minutes, free):
     console.cloud.google.com ▸ pick or make a project
     ▸ Google Auth Platform ▸ Branding — fill this in FIRST, Google will not issue an id
       without it. User type External, then Audience ▸ Publish app. Left on "Testing",
       your students are told the app is blocked.
     ▸ Credentials ▸ Create credentials ▸ OAuth client ID ▸ Web application
       Authorised JavaScript origins:  https://nlcsbiology.com
       (no path, no trailing slash. Leave redirect URIs empty.)
     Create, then copy the Client ID (it ends .apps.googleusercontent.com) into BOTH
     places: SETTINGS at the top, and googleClientId in every lab's js/config.js.
     The full version of this is in the hub's README, under "Step 3 · Switch on sign-in".

   Leave it empty and nothing is recorded at all — the labs still work, and every
   student's work stays in their own browser.
   -------------------------------------------------------------------------- */

/* Pasting a fresh copy of this file used to wipe the Client ID you had typed, and every
   save then came back "not recorded: sign-in is not set up" — silently, until a mark went
   missing. So it is remembered the same way SHEET_ID is: fill it in SETTINGS at the top once, and from
   then on an empty line means "use the one you remembered", not "forget it". */
function _clientId_() {
  var props;
  try { props = PropertiesService.getScriptProperties(); } catch (e) { return CLIENT_ID; }
  if (CLIENT_ID) {
    try { if (props.getProperty('CLIENT_ID') !== CLIENT_ID) props.setProperty('CLIENT_ID', CLIENT_ID); }
    catch (e) {}
    return CLIENT_ID;
  }
  return props.getProperty('CLIENT_ID') || '';
}

/* House colours, so the Sheet looks like the labs it collects. */
var INK = '#14572B', INK_SOFT = '#E4EFE7', LINE = '#C9D8CD', WARN = '#B8860B', BAD = '#B03A2E';

/* ============================================================
   The menu
   ============================================================ */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('🧪 Biology Labs')
    .addItem('🎓  Import students from Classroom…', 'showClassroomImport')
    .addItem('🩺  Check the set-up', 'checkSetup')
    .addSeparator()
    .addItem('📊  Refresh everyone\'s progress', 'refreshDashboardMENU_')
    .addItem('🎨  Tidy up  (rebuild anything missing, re-apply the formatting)', 'tidyUpMENU_')
    .addItem('🗄️  Archive a finished year group…', 'archiveCohortMENU_')
    .addSeparator()
    .addItem('🔗  Add or remove links on the teacher page (tests, reflections, surveys)…', 'showTeacherPanel')
    .addItem('🔎  Find new reflection and test spreadsheets', 'findSpreadsheetsMENU_')
    .addItem('👥  Teacher page: teachers and addresses…', 'showTeacherSetup_')
    .addItem('🤝  Let the teachers on the list edit this spreadsheet…', 'shareWithTeachersMENU_')
    .addItem('📬  Email me when homework falls due (every morning)', 'installDailySummary')
    .addToUi();
}

/* ============================================================
   1. Receiving a student's work — the lab sends it on its own
   ============================================================ */
function doPost(e) {
  try {
    var d = JSON.parse(e.postData.contents);

    /* The hubs ask for a student's own scores back, so a cleared browser or a new device does
       not start from nothing. Handled before anything else, and it only ever reads. */
    if (String(d.action || '') === 'progress') return _ownProgress_(d);

    /* A page with a fresh Google sign-in asks for this script's own pass, so its saves still go after Google's hour
       (6 Oct 2026; _ownPass_). It only ever gives the caller their own. */
    if (String(d.action || '') === 'pass') return _ownPass_(d);

    /* And whether they have a reflection record waiting for them. Also read-only, also
       only ever their own. */
    if (String(d.action || '') === 'record') return _ownRecord_(d);

    /* And when their own test opens, and the way in. Read-only, their own only. */
    if (String(d.action || '') === 'test') return _ownTest_(d);

    /* Bio English Lab saves a pupil's work as they go, and asks for it back on another computer.
       Neither is lab work, so both are answered here, before anything treats this as a lab. */
    if (String(d.action || '') === 'english.save') return _englishSave_(d);
    if (String(d.action || '') === 'english.mine') return _englishMine_(d);
    /* 🆎 My words (9 Nov 2026): the pupil's own keyword list, saved as they move a word, and asked for back with the words
       their reflections rated. Their own only. */
    /* My words always answers in JSON, a failure too, so the page can read why and try again (the audit of 9 Nov 2026) */
    if (String(d.action || '') === 'words.save' || String(d.action || '') === 'words.mine') {
      try { return d.action === 'words.save' ? _wordsSave_(d) : _wordsMine_(d); }
      catch (eW) { return _json_({ ok:false, why:'error: ' + String(eW).replace(/[A-Za-z0-9_-]{25,}/g, '…').slice(0, 160) }); }
    }

    /* The Write-Up Lab the same way (3 Oct 2026): its parts saved as a pupil works, and asked for back. */
    if (String(d.action || '') === 'writeup.save') return _writeupSave_(d);
    if (String(d.action || '') === 'writeup.mine') return _writeupMine_(d);

    /* An IB practical (11 Oct 2026, §practicals): every check and choice per question, saved as a pupil works, and asked for back. */
    if (String(d.action || '') === 'lesson.save') return _lessonSave_(d);
    if (String(d.action || '') === 'lesson.mine') return _lessonMine_(d);

    /* 🔐 A model page (14 Nov 2026): sent only to a pupil on its list, within their hours from their first visit; and the
       keys the page blocked, added to their row. Always JSON. */
    if (String(d.action || '') === 'model.open' || String(d.action || '') === 'model.flag') {
      try { return d.action === 'model.open' ? _modelOpen_(d) : _modelFlag_(d); }
      catch (eM) { return _json_({ ok:false, why:'error: ' + String(eM).replace(/[A-Za-z0-9_-]{25,}/g, '…').slice(0, 160) }); }
    }

    /* 📚 A pupil's own homework for My assessments (19 Nov 2026, §hw-mine): asked only by a script running as this script's
       owner (its own Google access token, checked with Google), never by a page. Read only. Always JSON. */
    if (String(d.action || '') === 'homework.pupil') {
      try { return _hwForMyAssessments_(d); }
      catch (eH) { return _json_({ ok:false, why:'error: ' + String(eH).replace(/[A-Za-z0-9_-]{25,}/g, '…').slice(0, 160) }); }
    }

    var lab = _labById_(String(d.app || ''));
    if (!lab) return _text_('unknown lab');

    /* Only this teacher's students are recorded. Anyone else in the world who works through
       a lab leaves no trace here at all — no row, no name, no email, nowhere. */
    if (!_clientId_()) return _text_('not recorded: sign-in is not set up');
    var who = _whoSaving_(d);                     /* Google's sign-in, or this script's pass once Google's hour is up */
    if (!who) return _text_('not recorded: not signed in');
    var student = _studentOf_(who.email), readAt = Date.now();
    /* The list is matched on the EMAIL column, never on the name. Adding a name and no
       address looks like being on the list and is not, so the address is named back. */
    if (!student) {
      var onList = Math.max(0, _sheet_(T_STUDENTS).getLastRow() - 1);
      return _text_('not recorded: not on this class list (' + who.email +
                   '; ' + onList + ' on the list)');
    }

    var score = Number(d.score) || 0, total = Number(d.total) || 0;

    /* Completion codes were retired in September 2026 (a keyless checksum the page itself
       computed proved nothing). What is checked is that the numbers add up. */
    var wrong = [];
    if (score > total) wrong.push('score above the total');
    if (total < 0 || total > 1000) wrong.push('impossible total');
    if (wrong.length) {
      _reject_(lab, [new Date(), lab.id, student.name, student.cls, score, total, _plain_(String(d.code || '').slice(0, 60)),
                    wrong.join('; '), _plain_(JSON.stringify(d, _noCredentials_).slice(0, 2000))]);
      return _text_('rejected: ' + wrong.join('; '));
    }

    /* Their row is already waiting, put there when the class was imported. The first save
       fills it in; every later one updates it rather than adding another. The count and the
       date always move. Nothing a teacher reads ever goes DOWN:
         · the three records — this go, first go, best ever — are MERGED, never replaced
           (_snapMerge_), so a save from a device that knows less cannot take a right answer
           away, and a student who practises a station again (a new go) loses nothing;
         · Per station keeps each station at its best, and Score is their sum — replaced only
           when it goes up, so a worse run can never wipe out a better score;
         · Checks keeps the most any save has counted; Right first time comes from the FIRST
           go, so practising again can never make it look better.
       Forty students save within the same minute, so the read-then-write takes turns — and it
       is one read and one write of the row, so a turn is short. */
    /* ⏱️ Homework habits: the station list the homework scorer reads, fetched BEFORE the queue (cached; no sheet is
       read), so a save's turn is no longer than it was. Never a reason for a save to fail. */
    var stMan = null;
    try { var stM0 = _manifest_(); stMan = { labs: (stM0 && stM0.labs) || {} }; } catch (eM) { stMan = null; }
    var lock = LockService.getScriptLock();
    try { lock.waitLock(8000); } catch (e) { return _text_('busy — it will try again'); }
    try {
      var sh = _labSheet_(lab);                              /* adds any column a newer script needs */
      var lastBefore = sh.getLastRow();
      var r = _rowFor_(sh, who.email, student);
      var row = sh.getRange(r, 1, 1, LAB_COLS.length).getValues()[0];
      var was = Number(row[2]);
      var seen = Number(row[9]) || 0;
      var perBefore = row[13];                              /* Per station before this save (⏱️ Homework habits) */

      student = _freshStudent_(who.email, student, readAt);   /* a Move or Left done while this save waited for the lock */
      row[0] = student.name; row[1] = student.cls;
      row[LAB_GNAME - 1] = _plain_(who.name);
      row[9] = seen + 1; row[10] = new Date();

      /* a page from before goes: it sends no `first` or `best`, and never a later go ("@2") */
      var oldPage = !('first' in d) && !('best' in d) && !/@\d/.test(String(d.snap || ''));
      var hereBefore = String(row[LAB_SNAP - 1] || '');
      /* §hw80: the row's rounds as they stood before this save, so a round that was already there is never dated now */
      var h80Before = null;
      try { h80Before = _hw80Rounds_(_rParse_(row[LAB_ROUNDS - 1]), String(row[LAB_FIRST - 1] || ''), hereBefore, _hw80Gates_(stMan, lab.id)); } catch (eB) { h80Before = null; }
      var got = _snapMerge_(hereBefore, String(row[LAB_FIRST - 1] || ''), String(row[LAB_BEST - 1] || ''),
                            String(d.snap || '').slice(0, 45000), String(d.first || '').slice(0, 45000), String(d.best || '').slice(0, 45000), oldPage);
      row[LAB_SNAP - 1] = _plain_(got.here);
      row[LAB_FIRST - 1] = _plain_(got.first);
      row[LAB_BEST - 1] = _plain_(got.best);
      /* every round and the checks in it (7 Oct 2026): merged like the letters, never replaced. A page from before sends
         no rounds: its Per station counts are then kept as each station's least; and until some station's rounds are here,
         Practised again is said from the letters, as before. */
      var rounds = _roundsMerge_(row[LAB_ROUNDS - 1], d.rounds, d.resets, d.stations, String(d.snap || ''));
      row[LAB_ROUNDS - 1] = _plain_(rounds.cell);
      row[LAB_AGAIN - 1] = _plain_(rounds.kept ? _roundsSay_(rounds.P, _stationNamesOf_(stMan, lab.id), got.here, rounds.current) : _practisedAgain_(got.here));

      var per = _stationsBest_(row[13], d.stations, got.best, rounds.by);
      var now = per.named ? Math.max(score, per.done) : score;
      if (total) now = Math.min(now, total);
      var beaten = !(was > 0) || now > was;
      if (per.named) row[13] = _plain_(per.text);
      if (beaten) {
        var flags = [];
        if (lab.questions && total !== lab.questions) flags.push('NOT ALL QUESTIONS');
        if (!(total && now >= total)) flags.push('PROGRESS — not finished');
        row[2] = now; row[3] = total; row[4] = total ? now / total : 0;
        row[5] = total && now >= total ? 'complete' : 'progress';
        row[8] = _since_(d.from);
        row[12] = flags.join('; ');
        if (!per.named) row[13] = _plain_(_stations_(d.stations));
      }
      row[6] = Math.max(Number(row[6]) || 0, Number(d.checks) || 0, rounds.total) || '';   /* every round's checks */
      /* an old page's own count is its first go only while no station here has gone past go 1 */
      var sentFirst = oldPage && /@\d/.test(hereBefore) ? 0 : Number(d.firstTime) || 0;
      row[7] = Math.max(Number(row[7]) || 0, _snapCount_(got.first, 'f'), sentFirst) || '';
      /* ⏱️ Homework habits: when each station was first tried and first finished, by the homework scorer's own rule,
         written in this same write. Never a reason for a save to fail: if anything goes wrong the cell stays as it was. */
      try {
        var h80 = null;
        try { h80 = h80Before ? _hw80More_(h80Before, _hw80Rounds_(rounds.P, got.first, got.here, _hw80Gates_(stMan, lab.id)), rounds.current) : null; } catch (eH) { h80 = null; }
        row[LAB_TIMES - 1] = _stNext_(row[LAB_TIMES - 1], _stLabState_(lab.id, who.email, perBefore, stMan),
                                      _stLabState_(lab.id, who.email, row[13], stMan), +row[10], h80);
      } catch (eT) {}
      sh.getRange(r, 1, 1, LAB_COLS.length).setValues([row]);
      if (r > lastBefore) _dressRows_(sh, LAB_COLS, r, 1);   /* a row made just now is dressed once, as Tidy up would */
      SpreadsheetApp.flush();                                 /* committed before the next save reads this row */
      return _text_(beaten ? 'recorded' : 'recorded (an earlier save still scores higher)');
    } finally { lock.releaseLock(); }
  } catch (err) {
    /* The message is kept, because it is what a student can show their teacher — but not any
       file id inside it ("…while accessing document with id 1AbC…"): those stay private. */
    return _text_('error: ' + String(err).replace(/[A-Za-z0-9_-]{25,}/g, '…'));
  }
}

/* ── Goes (September 2026) ────────────────────────────────────────────────────────────────────────
   Daniel: "they have to be able to reset … but the teacher needs to be able to see the students have done
   the work", and "progress … adds; that should never happen" (a save erasing what was recorded).
   A station's record, as the labs write it (labs-shared/engine/sync.js):
       station~<count>:<hash>:<letters>[@<go>]      one letter per question: 0 untouched, t tried,
                                                     1 right after more tries, f right first time
   The fingerprint ("<count>:<hash>") holds a colon of its own, so a part is split on its LAST colon.
   Until 27 Sep 2026 this script split on the first, matched nothing, and every save REPLACED the stored
   answers — the tests missed it because their fingerprints had no colon.
   Each lab row keeps three records, merged by the same rules as the lab itself:
       this go   (LAB_SNAP)   the higher go wins; within a go, each question keeps its better state
       first go  (LAB_FIRST)  every go-1 record ever seen, each question its better state
       best ever (LAB_BEST)   everything, each question its better state
   A station whose fingerprint changed takes the newer record (the one the live lab made). An old page
   (no goes) sends go 1 only: it adds to the best, and never undoes a newer go. It adds to the first go only
   while that station is still on go 1: past it, its letters may be a later go's, pulled and sent back. */
var SNAP_RANK = { '0': 0, 't': 1, '1': 2, 'f': 3 };
function _snapParse_(snap) {
  var out = { order: [], by: {} };
  String(snap || '').split('|').forEach(function (part) {
    var colon = part.lastIndexOf(':'), tilde = part.indexOf('~');
    if (colon < 0 || tilde < 1 || tilde > colon) return;
    var id = part.slice(0, tilde), m = part.slice(colon + 1).match(/^([01tf]{0,500})(?:@(\d{1,4}))?$/);
    if (!m || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,39}$/.test(id) || out.by[id]) return;
    out.by[id] = { sig: part.slice(tilde + 1, colon).slice(0, 60), q: m[1], go: m[2] ? Math.max(1, parseInt(m[2], 10)) : 1 };
    out.order.push(id);
  });
  return out;
}
function _snapMax_(a, b) {
  var out = '', len = Math.max(a.length, b.length);
  for (var i = 0; i < len; i++) {
    var x = a.charAt(i) || '0', y = b.charAt(i) || '0';
    out += (SNAP_RANK[y] || 0) > (SNAP_RANK[x] || 0) ? y : x;
  }
  return out;
}
/* Fold parsed records into `into`. mode 'this': go-aware; 'max': each question its better state;
   'go1': like 'max', for go-1 records only. `fresh`: on a changed fingerprint, these replace. */
function _snapFold_(into, from, mode, fresh, skip) {
  from.order.forEach(function (id) {
    var x = from.by[id];
    if (mode === 'go1' && x.go !== 1) return;
    if (skip && skip[id]) return;
    var go = mode === 'this' ? x.go : 1, have = into.by[id];
    if (!have) { into.by[id] = { sig: x.sig, q: x.q, go: go }; into.order.push(id); return; }
    if (have.sig !== x.sig) { if (fresh) into.by[id] = { sig: x.sig, q: x.q, go: go }; return; }
    if (mode === 'this' && go !== have.go) { if (go > have.go) { have.go = go; have.q = x.q; } return; }
    have.q = _snapMax_(have.q, x.q);
  });
  return into;
}
function _snapJoin_(p) {
  return p.order.map(function (id) { var x = p.by[id]; return id + '~' + x.sig + ':' + x.q + (x.go > 1 ? '@' + x.go : ''); }).join('|');
}
/* The three stored records and the three a save sends, folded: { here, first, best }. `oldPage`: the save came
   from a page from before goes (it sends no `first` or `best`). Its letters are all go 1 to it, but they may be
   another computer's later go, pulled and sent back; so for a station already past go 1 they count for the
   best only, never for the first go. */
function _snapMerge_(hereOld, firstOld, bestOld, hereNew, firstNew, bestNew, oldPage) {
  var H0 = _snapParse_(hereOld), F0 = _snapParse_(firstOld), B0 = _snapParse_(bestOld);
  var H1 = _snapParse_(hereNew), F1 = _snapParse_(firstNew), B1 = _snapParse_(bestNew);
  var E = function () { return { order: [], by: {} }; };
  var past = {};
  if (oldPage) H0.order.forEach(function (id) { if (H0.by[id].go > 1) past[id] = true; });
  var here = _snapFold_(_snapFold_(E(), H0, 'this', false), H1, 'this', true);
  var first = E();
  [[F0, 'max', false], [H0, 'go1', true], [F1, 'max', true]].forEach(function (f) { _snapFold_(first, f[0], f[1], f[2]); });
  _snapFold_(first, H1, 'go1', true, past);
  var best = E();
  [[B0, false], [F0, true], [H0, true], [F1, true], [H1, true], [B1, true]].forEach(function (f) { _snapFold_(best, f[0], 'max', f[1]); });
  return { here: _snapJoin_(here), first: _snapJoin_(first), best: _snapJoin_(best) };
}
/* What a page from before goes is given as its record: each station's go-1 letters, and for a station on go 2
   or later its FIRST go (left out when there is none to give). Never a later go's letters: such a page cannot
   read "@2", takes them for its own go 1 and sends them back. */
function _snapForOldPages_(here, first) {
  var H = _snapParse_(here), F = _snapParse_(first), out = [];
  H.order.forEach(function (id) {
    var x = H.by[id];
    if (x.go === 1) { out.push(id + '~' + x.sig + ':' + x.q); return; }
    var f = F.by[id];
    if (f && f.sig === x.sig) out.push(id + '~' + f.sig + ':' + f.q);
  });
  return out.join('|');
}
/* How many questions, over every station, carry this letter (or, for 'right', 1 or f). */
function _snapCount_(snap, what) {
  var p = _snapParse_(snap), n = 0;
  p.order.forEach(function (id) {
    var q = p.by[id].q;
    for (var i = 0; i < q.length; i++) if (what === 'right' ? (q.charAt(i) === '1' || q.charAt(i) === 'f') : q.charAt(i) === what) n++;
  });
  return n;
}
/* "mouth: round 2, 5/8 · stomach: round 3, 9/9" — each station on a second round or later, and how it stands. */
function _practisedAgain_(here) {
  var p = _snapParse_(here), out = [];
  p.order.forEach(function (id) {
    var x = p.by[id]; if (x.go < 2) return;
    var n = 0; for (var i = 0; i < x.q.length; i++) if (x.q.charAt(i) === '1' || x.q.charAt(i) === 'f') n++;
    out.push(id + ': round ' + x.go + ', ' + n + '/' + x.q.length);
  });
  return out.join(' · ').slice(0, 900);
}
/* Each station at its best: the higher of what the row's Per station said, what this save says and what
   the best-ever record holds, so a station practised again never shows less than was done before. The
   stations this save names come first, in the lab's own order (every lab sends its whole list), and Score is
   THEIR sum; a station only the row still names is kept after them, never dropped. `named` is false for a
   save that names no station, and then nothing here is used. Returns { text (Per station), done, named }. */
function _stationsBest_(stored, sent, bestSnap, roundsBy) {
  var by = {}, named = [], rest = [];
  var okId = function (id) { return /^[A-Za-z0-9][A-Za-z0-9_-]{0,39}$/.test(id); };
  if (sent && typeof sent === 'object' && !Array.isArray(sent)) Object.keys(sent).forEach(function (id) {
    var m = String(sent[id]).match(/^\s*(\d+)\/(\d+)(?:\s+in\s+(\d+))?\s*$/);
    if (!m || !okId(id) || by[id] || named.length >= 40) return;
    by[id] = { done: +m[1], total: +m[2], checks: m[3] ? +m[3] : 0 };
    named.push(id);
  });
  if (!named.length) return { text: '', done: 0, named: false };
  _parseStations_(stored).forEach(function (s) {
    var x = by[s.name];
    if (!x) { if (!okId(s.name)) return; by[s.name] = { done: s.done, total: s.total, checks: s.checks }; rest.push(s.name); return; }
    x.done = Math.max(x.done, s.done); x.checks = Math.max(x.checks, s.checks);
  });
  var b = _snapParse_(bestSnap);
  b.order.forEach(function (id) {
    var x = by[id]; if (!x) return;
    var q = b.by[id].q, n = 0;
    for (var i = 0; i < q.length; i++) if (q.charAt(i) === '1' || q.charAt(i) === 'f') n++;
    x.done = Math.max(x.done, n);
  });
  var o = {}, done = 0;
  named.concat(rest).forEach(function (id, k) {
    var x = by[id];
    if (roundsBy && roundsBy[id] > x.checks) x.checks = roundsBy[id];   /* every round's checks (7 Oct 2026) */
    if (x.total) x.done = Math.min(x.done, x.total);
    if (k < named.length) done += x.done;
    o[id] = x.done + '/' + x.total + (x.checks ? ' in ' + x.checks : '');
  });
  return { text: _stations_(o), done: done, named: true };
}

/* ── Rounds and checks (7 Oct 2026) ────────────────────────────────────────────────────────────────
   Daniel: "round one should show how they did in round one, how they did in round two, in a summarised way"; "a total
   checks per question, no matter the number of rounds, and per round"; how often they reset the whole lab; and keep it
   small ("over time we're going to be storing a lot of information"). One hidden cell per lab row (LAB_ROUNDS), sent by
   the labs (labs-shared/engine/sync.js, roundsSnapshot) and merged here by the same rules:
       #<resets>|<station>~<count>:<hash>:[^F;][+U;]<round 1>;<round 2>;…;<the round on the page>|…
   A round is <letters>.<checks>[*k]: the letters of the other records, one per question; then the Checks pressed at each
   question in it, one character each, base 36 (0–9, a = 10 … z = 35 or more); "*k" when k rounds are folded into one.
   Round 1 and the newest seven rounds are kept one by one and the ones between folded together (RND_KEPT), so a row never
   grows without end. A round may be '' (it happened; its answers were never sent: a page from before 7 Oct 2026), its
   letters '' (".*6": six such rounds, folded) or its checks '' (not counted by question). A round is found by counting k
   from round 1, never by its place in the list, which folding changes.
       +U   checks no question can be given: made before rounds were kept, or past the 35 one character holds
       ^F   at least this many: the station's checks in Per station when this cell began (the one-off port of 7 Oct 2026,
            or a page from before rounds), so a total here is never lower than the sheet said before
   A station's checks: the larger of F and U + every round's checks. Merged question by question — each round its further
   letter and its larger count — never added, so a save that arrives twice counts once; resets by the larger count. A
   station rewritten since keeps its old part under its old fingerprint, whole (it was shrunk to its total until the
   second audit, 7 Oct 2026: a stale page and the live one then undid each other's rounds); its checks count beside the
   new part's. */
var RND_KEPT = 10, RND_B36 = '0123456789abcdefghijklmnopqrstuvwxyz';
function _rTok_(t) {
  var m = String(t == null ? '' : t).match(/^([01tf]{0,500})\.([0-9a-z]{0,500})(?:\*(\d{1,4}))?$/);
  return m ? { l: m[1], c: m[2], k: m[3] ? Math.max(1, +m[3]) : 1, known: true } : { l: '', c: '', k: 1, known: false };
}
function _rStr_(x) { return x.known ? x.l + '.' + x.c + (x.k > 1 ? '*' + x.k : '') : ''; }
function _rN_(ch) { var i = RND_B36.indexOf(String(ch || '')); return i < 0 ? 0 : i; }
function _rC_(v) { v = Math.floor(Number(v) || 0); return RND_B36.charAt(v < 0 ? 0 : v > 35 ? 35 : v); }
function _rSum_(c) { var t = 0; c = String(c || ''); for (var i = 0; i < c.length; i++) t += _rN_(c.charAt(i)); return t; }
function _rMaxC_(a, b) { var o = '', n = Math.max(a.length, b.length); for (var i = 0; i < n; i++) o += _rC_(Math.max(_rN_(a.charAt(i)), _rN_(b.charAt(i)))); return o; }
/* two copies of the same round(s): the further letter, the larger count, question by question */
function _rMergeTok_(a, b) {
  var A = _rTok_(a), B = _rTok_(b);
  if (!A.known) return _rStr_(B);
  if (!B.known) return _rStr_(A);
  return _rStr_({ known: true, l: (A.l || B.l) ? _snapMax_(A.l, B.l) : '', c: (A.c || B.c) ? _rMaxC_(A.c, B.c) : '', k: Math.max(A.k, B.k) });
}
/* several rounds as one: letters at their best, checks added (past 35 → `over`, so the total loses nothing) */
function _rFold_(list, over) {
  var f = null;
  list.forEach(function (t) {
    var x = _rTok_(t);
    if (!f) { f = { known: true, l: x.l, c: x.c, k: x.k }; return; }
    var c = '', n = Math.max(f.c.length, x.c.length);
    for (var i = 0; i < n; i++) { var s = _rN_(f.c.charAt(i)) + _rN_(x.c.charAt(i)); if (s > 35 && over) over.n += s - 35; c += _rC_(s); }
    f.l = (f.l || x.l) ? _snapMax_(f.l, x.l) : ''; f.c = (f.c || x.c) ? c : ''; f.k += x.k;
  });
  return f ? _rStr_(f) : '';
}
function _rSpan_(list) { var t = 0; list.forEach(function (x) { t += _rTok_(x).k; }); return t; }
function _rTotal_(v) { var t = v.U; v.list.forEach(function (x) { t += _rSum_(_rTok_(x).c); }); return Math.max(v.F, t); }
function _rParse_(cell) {
  var P = { resets: 0, order: [], by: {} };
  String(cell == null ? '' : cell).split('|').forEach(function (part) {
    var h = part.match(/^#(\d+)$/);
    if (h) { P.resets = Math.max(P.resets, Math.min(+h[1], 999)); return; }
    var colon = part.lastIndexOf(':'), tilde = part.indexOf('~');
    if (colon < 0 || tilde < 1 || tilde > colon) return;
    var id = part.slice(0, tilde), sig = part.slice(tilde + 1, colon).slice(0, 60), tail = part.slice(colon + 1);
    if (!/^[A-Za-z0-9][A-Za-z0-9_-]{0,39}$/.test(id)) return;
    var v = { id: id, sig: sig, F: 0, U: 0, list: [] };
    if (tail) tail.split(';').slice(0, 60).forEach(function (t) {
      if (/^\^\d+$/.test(t)) { v.F = Math.max(v.F, Math.min(+t.slice(1), 9999999)); return; }   /* a number, never a round */
      if (/^\+\d+$/.test(t)) { v.U = Math.max(v.U, Math.min(+t.slice(1), 9999999)); return; }
      v.list.push(_rTok_(t).known ? t : '');
    });
    var key = id + '~' + sig;
    if (P.by[key]) { _rMergeV_(P.by[key], v); return; }
    if (P.order.length >= 120) return;
    P.by[key] = v; P.order.push(key);
  });
  return P;
}
/* A cell holds 50,000 characters, and a write past that fails the whole save. A lab writes about 3,000 at most (every
   station, ten rounds each); should a row ever pass 40,000, the stations with the most rounds keep only their totals (^F),
   one at a time, so nothing is ever counted less. */
function _rJoin_(P) {
  var one = function (v) {
    var t = [], u = v.U;
    v.list.forEach(function (x) { u += _rSum_(_rTok_(x).c); });
    if (v.F > u) t.push('^' + v.F);                      /* a floor the rounds have reached says nothing more */
    if (v.U > 0) t.push('+' + v.U);
    return t.length || v.list.length ? v.id + '~' + v.sig + ':' + t.concat(v.list).join(';') : '';
  };
  for (var guard = 0; guard < 200; guard++) {
    var parts = P.resets > 0 ? ['#' + P.resets] : [], longest = null;
    P.order.forEach(function (key) {
      var v = P.by[key], p = one(v);
      if (p) parts.push(p);
      if (v.list.length && (!longest || v.list.length > longest.list.length)) longest = v;
    });
    var out = parts.join('|');
    if (out.length <= 40000 || !longest) return out;
    longest.F = _rTotal_(longest); longest.U = 0; longest.list = [];
  }
  return out;
}
/* Keep round 1 and the newest seven finished rounds one by one; the ones between become one. The round on the page (the
   last) is never folded. */
function _rCap_(v) {
  var fin = v.list.length - 1;
  if (fin <= RND_KEPT - 1) return v;
  var keepNew = RND_KEPT - 3, over = { n: 0 };
  var mid = v.list.slice(1, fin - keepNew);
  v.list = [v.list[0], _rFold_(mid, over)].concat(v.list.slice(fin - keepNew));
  v.U += over.n;
  return v;
}
/* The same station, two copies (same fingerprint): `I` folded into `S`. The copy that has reached the later round gives
   the shape; the other's rounds are found in it by round number (inside a fold they are folded first), and each round
   takes the further letter and the larger count. */
function _rMergeV_(S, I) {
  /* folded as S is first (a page may send its rounds unfolded): every round of the shorter copy then lies inside one of the
     longer's (an unfolded one could straddle a fold, and was dropped; the second audit, 7 Oct 2026) */
  if (I.list.length) _rCap_(I);
  S.F = Math.max(S.F, I.F); S.U = Math.max(S.U, I.U);
  if (!I.list.length) return S;
  if (!S.list.length) { S.list = I.list.slice(); return _rCap_(S); }
  var a = _rSpan_(S.list) >= _rSpan_(I.list) ? S.list : I.list, b = a === S.list ? I.list : S.list;
  var out = a.slice(), at = [], k = 1;
  a.forEach(function (t) { var n = _rTok_(t).k; at.push([k, k + n - 1]); k += n; });
  var into = {}, p = 1;
  b.forEach(function (t) {
    var n = _rTok_(t).k, lo = p, hi = p + n - 1; p += n;
    for (var j = 0; j < at.length; j++) if (at[j][0] <= lo && hi <= at[j][1]) { (into[j] = into[j] || []).push(t); return; }
  });
  Object.keys(into).forEach(function (j) {
    var g = into[j], one = g.length === 1 && _rTok_(g[0]).k === _rTok_(out[j]).k ? g[0] : _rFold_(g, null);
    out[j] = _rMergeTok_(out[j], one);
  });
  S.list = out;
  return _rCap_(S);
}
/* A save's rounds folded into the stored cell. `sent` is what a page sends (no "#", no "^"); `resets` its count of whole-lab
   resets; `stations` its Per station ({ id: "done/total in checks" }), the least each station's checks can be; `snap` its
   letters, for the fingerprint of a station a page from before rounds names. Returns { cell, P, total, by } — by: each
   station's checks, every fingerprint it has had. */
function _roundsMerge_(cell, sent, resets, stations, snap) {
  var P = _rParse_(cell), I = _rParse_(String(sent == null ? '' : sent).slice(0, 45000)), named = Object.create(null);
  P.resets = Math.max(P.resets, Math.min(999, Math.floor(Number(resets) || 0)));
  I.order.forEach(function (key) {
    var v = I.by[key]; v.F = 0;                            /* a floor is this sheet's own, never a page's */
    named[v.id] = v.sig;
    if (P.by[key]) _rMergeV_(P.by[key], v);
    else if (P.order.length < 120) { P.by[key] = _rCap_(v); P.order.push(key); }
  });
  /* the least each station can have: what the page counted there (its Per station), under the fingerprint it used */
  var sigOf = Object.create(null), H = _snapParse_(snap);
  H.order.forEach(function (id) { sigOf[id] = H.by[id].sig; });
  Object.keys(named).forEach(function (id) { sigOf[id] = named[id]; });
  if (stations && typeof stations === 'object' && !Array.isArray(stations)) Object.keys(stations).slice(0, 40).forEach(function (id) {
    var m = String(stations[id]).match(/^\s*\d+\/\d+\s+in\s+(\d+)\s*$/), sig = sigOf[id];
    if (!m || sig == null || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,39}$/.test(id)) return;
    var key = id + '~' + sig, v = P.by[key];
    if (!v) { if (P.order.length >= 120) return; v = P.by[key] = { id: id, sig: sig, F: 0, U: 0, list: [] }; P.order.push(key); }
    v.F = Math.max(v.F, Math.min(+m[1], 9999999));
  });
  /* a station this save names under a new fingerprint keeps its old part whole: see the note above */
  var out = _roundsSums_(P);
  out.current = named;                                   /* the fingerprint of each station this save named */
  return out;
}
/* `kept`: some station here has its rounds (a page from 7 Oct 2026 has saved), so Practised again can be said from them */
function _roundsSums_(P) {
  var by = Object.create(null), total = 0, kept = false;   /* no prototype: a station named "constructor" is a station */
  P.order.forEach(function (key) { var v = P.by[key], t = _rTotal_(v); by[v.id] = (by[v.id] || 0) + t; total += t; if (v.list.length) kept = true; });
  return { cell: _rJoin_(P), P: P, total: total, by: by, kept: kept };
}
/* the Rounds column is ours on this tab: until a save (or Tidy up) adds it, column 22 may be a teacher's own column, and
   none of that may reach a pupil (the second audit, 7 Oct 2026) */
function _roundsColOk_(sh) {
  try { return sh.getMaxColumns() >= LAB_ROUNDS && String(sh.getRange(1, LAB_ROUNDS).getValue()).replace(/[^a-z]/gi, '').toLowerCase() === 'rounds'; }
  catch (e) { return false; }
}
function _stationNamesOf_(man, labId) {
  var out = {};
  try { ((man && man.labs && man.labs[labId] && man.labs[labId].stations) || []).forEach(function (x) { out[x.id] = String(x.name || x.id); }); } catch (e) {}
  return out;
}
/* "Practised again", for the sheet: each round after the first, over the stations that reached it; whole-lab resets; and
   the questions not right at the first check in round 1 that were again not right at the first check in a later round.
   "Round 2 in 3 stations: 15 tried, 13 right, 30 checks · reset the whole lab 2× · failed again: Mouth Q3, Stomach Q2" */
function _roundsSay_(P, names, here, current) {
  var rows = {}, keys = [], again = [], pick = Object.create(null);
  current = current || {};
  /* one part per station: the one this save named, else the one furthest on (a station rewritten since has two) */
  P.order.forEach(function (key) {
    var v = P.by[key], p = pick[v.id];
    if (!v.list.length) return;
    if (!p) { pick[v.id] = v; return; }
    if (current[p.id] === p.sig) return;
    if (current[v.id] === v.sig || _rSpan_(v.list) > _rSpan_(p.list)) pick[v.id] = v;
  });
  Object.keys(pick).forEach(function (id) {
    var v = pick[id]; if (v.list.length < 2) return;
    var r1 = _rTok_(v.list[0]).l, nm = names[v.id] || v.id, k = 1, bad = {};
    v.list.forEach(function (t, j) {
      var x = _rTok_(t), a = k; k += x.k;
      if (!j) return;
      var label = x.k > 1 ? 'Rounds ' + a + '–' + (a + x.k - 1) : 'Round ' + a;
      var R = rows[label]; if (!R) { R = rows[label] = { a: a, st: 0, tried: 0, right: 0, checks: 0, seen: 0 }; keys.push(label); }
      R.st++;
      if (!x.l) return;
      R.seen++;
      for (var i = 0; i < x.l.length; i++) {
        var c = x.l.charAt(i);
        if (c !== '0') R.tried++;
        if (c === '1' || c === 'f') R.right++;
        if ((c === 't' || c === '1') && (r1.charAt(i) === 't' || r1.charAt(i) === '1')) bad[i] = 1;
      }
      R.checks += _rSum_(x.c);
    });
    Object.keys(bad).sort(function (p, q) { return p - q; }).forEach(function (i) { again.push(nm + ' Q' + (+i + 1)); });
  });
  /* a station a page from before moved on to round 2 or later, whose rounds are not here: said from its letters (it went
     blank once any other station had rounds; the second audit, 7 Oct 2026) */
  var H = _snapParse_(here || '');
  H.order.forEach(function (id) {
    var x = H.by[id], v = pick[id];
    if (x.go < 2 || (v && v.sig === x.sig && _rSpan_(v.list) >= x.go)) return;
    var label = 'Round ' + x.go, R = rows[label];
    if (!R) { R = rows[label] = { a: x.go, st: 0, tried: 0, right: 0, checks: 0, seen: 0, blind: 0 }; keys.push(label); }
    R.st++; R.seen++; R.blind = (R.blind || 0) + 1;
    for (var i = 0; i < x.q.length; i++) { var c = x.q.charAt(i); if (c !== '0') R.tried++; if (c === '1' || c === 'f') R.right++; }
  });
  keys.sort(function (p, q) { return rows[p].a - rows[q].a; });
  var out = keys.map(function (label) {
    var R = rows[label], all = R.blind && R.blind === R.st;
    return label + ' in ' + R.st + ' station' + (R.st === 1 ? '' : 's') + ': ' +
      (R.seen ? R.tried + ' tried, ' + R.right + ' right' + (all ? '' : ', ' + R.checks + ' check' + (R.checks === 1 ? '' : 's')) : 'answers not kept');
  });
  if (P.resets > 0) out.push('reset the whole lab ' + P.resets + '\u00d7');
  if (again.length) out.push('failed again: ' + again.slice(0, 12).join(', ') + (again.length > 12 ? ' and ' + (again.length - 12) + ' more' : ''));
  return out.join(' · ').slice(0, 900);
}

/* A cell given text that starts with = + - or @ reads it as a formula, and a formula can reach
   out of the sheet — IMAGE, IMPORTXML — the moment the teacher opens it. Everything a page sends
   is written through this, so it always lands as the text it is. */
function _plain_(v) {
  var s = String(v == null ? '' : v);
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
}

/* Who is this? Google signed the token; we ask Google to check its own signature. The
   answer is cached briefly so two saves in a row do not ask twice. Anything we cannot
   stand behind comes back null. */
function _whoIs_(idToken) {
  if (!_clientId_() || !idToken) return null;
  var cache = CacheService.getScriptCache();
  var key = 'ID_' + Utilities.base64EncodeWebSafe(
              Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, idToken)).slice(0, 40);
  var hit = cache.get(key);
  if (hit) { try { return JSON.parse(hit); } catch (e) {} }

  /* Junk never costs a call to Google, whose daily allowance every save shares: something not
     even shaped like a sign-in for THIS app, still in date, is turned away here, and a token Google
     has already refused is remembered as refused for five minutes. */
  var claims = null;
  try {
    var mid = String(idToken).split('.')[1] || '';
    while (mid.length % 4) mid += '=';
    claims = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(mid)).getDataAsString());
  } catch (e) { return null; }
  if (!claims || String(claims.aud) !== _clientId_() || !(Number(claims.exp) * 1000 > Date.now())) return null;
  if (cache.get('NO' + key)) return null;
  function refused() { try { cache.put('NO' + key, '1', 300); } catch (e) {} return null; }

  var res;
  try {
    res = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' +
                            encodeURIComponent(idToken), { muteHttpExceptions: true });
  } catch (e) { return null; }
  /* 400 is Google saying the token is not good; anything else is Google having a bad moment, which
     must not lock a real student out for five minutes */
  if (res.getResponseCode() !== 200) return res.getResponseCode() === 400 ? refused() : null;

  var t;
  try { t = JSON.parse(res.getContentText()); } catch (e) { return null; }
  if (String(t.aud) !== _clientId_()) return refused();        /* a token for somebody else's app */
  if (!/^(https:\/\/)?accounts\.google\.com$/.test(String(t.iss))) return refused();   /* not Google's */
  if (Number(t.exp) * 1000 < Date.now()) return null;         /* expired */
  if (String(t.email_verified) !== 'true') return refused();

  var who = { email: _cleanEmail_(t.email), name: String(t.name || '') };
  cache.put(key, JSON.stringify(who), 240);
  return who;
}

/* ── This script's own pass (6 Oct 2026, Daniel: a pupil shown as signed in must be synced "no matter what") ──────────────
   Google's sign-in lasts an hour, and Google renews it without a click only sometimes. So a page whose Google sign-in is
   fresh asks for a pass of this script's own (action `pass`, _ownPass_): the pupil's email and name and a time 30 days ahead,
   stamped with HMAC-SHA256 under a secret kept ONLY in Script Properties (PASS_SECRET, made on first use; never in this file,
   never in any reply). A page sends it beside Google's sign-in, and _whoSaving_ takes Google's while it is good and the pass
   when it is not. A pass opens ONLY a pupil's own saving and own practice: lab saves, `progress`, `english.save`/`english.mine`
   and `writeup.save`/`writeup.mine` (with no way to the teacher page). Never `record`, `test`, the teacher page, or a new pass:
   a pass cannot make a pass, so a stolen one dies within 30 days. Every use still checks the class list, so a pupil taken off
   it is refused. There is no menu item to cancel every pass (removed 14 Oct 2026, Daniel: practice work needs no such
   lock): a pass ends after 30 days (signing out removes it from that browser only). Deleting PASS_SECRET in Script
   Properties by hand would still stop every pass at once.
   The pages keep it in labs-shared/signin.js (`biology.pass`); signing out removes it. Proof: gastest "— this script's own
   pass —" and tools/signin-runs-out.mjs. */
var PASS_DAYS = 30;
var PASS_SECRET_KEY = 'PASS_SECRET';
function _passSecret_() {
  var props = PropertiesService.getScriptProperties(), s = props.getProperty(PASS_SECRET_KEY);
  if (s) return s;
  /* made once, under the lock, so two first passes at the same moment cannot each make a secret of their own */
  var lock = LockService.getScriptLock();
  try { lock.waitLock(8000); } catch (e) { return ''; }
  try {
    s = props.getProperty(PASS_SECRET_KEY);
    if (!s) {
      s = [Utilities.getUuid(), Utilities.getUuid(), Utilities.getUuid(), Utilities.getUuid()].join('').replace(/-/g, '');
      props.setProperty(PASS_SECRET_KEY, s);
    }
    return s;
  } finally { lock.releaseLock(); }
}
/* the stamp on a pass: '' when there is no secret, and then no pass is made and none is taken */
function _passSig_(body) {
  var key = _passSecret_();
  if (!key || key.length < 64) return '';
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(String(body), key)).replace(/=+$/, '');
}
/* a request body as the Rejected tab keeps it: never a Google sign-in or a pass in a cell (audit, 6 Oct 2026) */
function _noCredentials_(k, v) { return k === 'token' || k === 'pass' || k === 'key' ? undefined : v; }   /* key: §hw-mine's access token */
/* the same text, compared in the same time whatever it holds */
function _sameText_(a, b) {
  a = String(a); b = String(b);
  if (!a || a.length !== b.length) return false;
  var d = 0;
  for (var i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
/* p1.<the claims, base64url>.<the stamp>; the name travels %-encoded, so the claims are plain ASCII on any charset */
function _issuePass_(who) {
  var exp = Date.now() + PASS_DAYS * 864e5, n = '';
  /* at most 60 letters, cut between letters (never inside an emoji); a name that will not encode travels as none */
  try { n = encodeURIComponent(Array.from(String(who.name || '')).slice(0, 60).join('')); } catch (e) { n = ''; }
  if (n.length > 600) n = '';
  var body = 'p1.' + Utilities.base64EncodeWebSafe(JSON.stringify({ e: String(who.email || ''), n: n, x: exp })).replace(/=+$/, '');
  var sig = _passSig_(body);
  return sig ? { pass: body + '.' + sig, exp: exp } : null;
}
/* who a pass belongs to, or null: a stamp that is not this script's, a pass out of date (or dated further ahead than one is
   ever made), an unreadable one */
function _whoByPass_(pass) {
  if (!_clientId_()) return null;
  var m = /^p1\.([A-Za-z0-9_-]{8,1600})\.([A-Za-z0-9_-]{40,60})$/.exec(String(pass || ''));
  if (!m) return null;
  var want = _passSig_('p1.' + m[1]);
  if (!want || !_sameText_(m[2], want)) return null;
  var j = null, mid = m[1];
  while (mid.length % 4) mid += '=';
  try { j = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(mid)).getDataAsString()); } catch (e) { return null; }
  var x = Number(j && j.x), now = Date.now();
  if (!j || typeof j.e !== 'string' || !j.e || !(x > now) || x > now + (PASS_DAYS + 1) * 864e5) return null;
  var name = '';
  try { name = decodeURIComponent(String(j.n || '')); } catch (e) { name = ''; }
  return { email: _cleanEmail_(j.e), name: name, viaPass: true };
}
/* Who is saving, or asking for their own practice: Google's sign-in while it is good, else this script's pass. */
function _whoSaving_(d) {
  return _whoIs_(d && d.token) || _whoByPass_(d && d.pass);
}
/* action `pass`: the caller's own pass, for Google's own sign-in only (a pass never makes a pass), and only for somebody
   on the class list or a teacher on the list. The answer holds the pass and its date, nothing else. */
function _ownPass_(d) {
  if (!_clientId_()) return _json_({ ok: false, why: 'sign-in is not set up' });
  var who = _whoIs_(d.token);
  if (!who) return _json_({ ok: false, why: 'not signed in' });
  if (!_studentOf_(who.email) && !_isTeacher_(who.email)) return _json_({ ok: false, why: 'not on this class list' });
  var p = _issuePass_(who);
  if (!p) return _json_({ ok: false, why: 'busy — it will try again' });
  return _json_({ ok: true, pass: p.pass, exp: p.exp });
}
/* An address typed or pasted into the Sheet carries what came with it: a trailing space from
   a copy, a non-breaking space from a web page, a zero-width character from a document, or a
   "mailto:" from a pasted link. Every comparison below lowercased but did not trim, so an
   address that LOOKS right sat on the roster and matched nothing, and the save was refused
   as "not on this class list". Both sides go through here now. */
function _cleanEmail_(v) {
  return String(v == null ? '' : v)
    .replace(/^\s*mailto:/i, '')
    .replace(/[\u00A0\u1680\u2000-\u200D\u202F\u205F\u3000\uFEFF]/g, '')
    .trim().toLowerCase();
}

/* What the roster knows about them — and whether they are on it at all. */
/* A pupil's class can change while one of their saves waits for the lock (Students ▸ Move, Left, an import moving them),
   and the save then wrote the class it had read before back onto their lab, Bio English or Write-Up row (the audit, 7 Oct
   2026). Whoever changes a class says when (CLASS_CHANGED, in the script cache); a save that read the pupil before that
   reads them again, under the lock. Most saves cost nothing more: one cache read. */
var CLASS_CHANGED_KEY = 'CLASS_CHANGED';
function _classesChanged_() { try { CacheService.getScriptCache().put(CLASS_CHANGED_KEY, String(Date.now()), 21600); } catch (e) {} }
function _freshStudent_(email, was, readAt) {
  var at = 0;
  try { at = Number(CacheService.getScriptCache().get(CLASS_CHANGED_KEY) || 0); } catch (e) { at = 0; }
  if (!(at >= readAt - 2000)) return was;
  return _studentOf_(email) || was;
}
function _studentOf_(email) {
  if (!email) return null;
  var sh = _sheet_(T_STUDENTS), last = sh.getLastRow();
  if (last < 2) return null;
  var C = _studentCols_(sh), EMAIL_COL = C.email, width = Math.max(EMAIL_COL, C.acc || 0);
  var vals = sh.getRange(2, 1, last - 1, width).getValues();
  for (var i = 0; i < vals.length; i++) {
    if (_cleanEmail_(vals[i][EMAIL_COL - 1]) === email) {
      var who = { name: String(vals[i][0] || ''), cls: String(vals[i][1] || '').toUpperCase() };
      if (C.acc && _accOn_(vals[i][C.acc - 1])) who.acc = true;
      return who;
    }
  }
  return null;
}
/* The Students tab's email, Accommodation, Cohort and Boarder columns, from ONE read of the heading row (as _emailCol_ alone
   did, so a save costs no more calls). acc (and cohort, board) is 0 on a tab Tidy up has not given the column yet. */
function _studentCols_(sh) {
  var n = sh.getLastColumn(), out = { email: 3 + LABS.length + 2, acc: 0, cohort: 0, board: 0 }, seenEmail = false;
  if (n > 0) {
    var head = sh.getRange(1, 1, 1, n).getValues()[0];
    for (var i = 0; i < head.length; i++) {
      var h = String(head[i] || '').replace(/^✎\s*/, '').trim();
      if (h === 'School email' && !seenEmail) { out.email = i + 1; seenEmail = true; }
      else if (h === 'Accommodation' && !out.acc) out.acc = i + 1;
      else if (h === 'Cohort' && !out.cohort) out.cohort = i + 1;   /* 20 Nov 2026, §cohort-archive */
      else if (h === 'Boarder' && !out.board) out.board = i + 1;    /* 25 Nov 2026, §boarders */
    }
  }
  return out;
}
/* A pupil has the accommodation when the teacher put Yes (or ticked a box, or typed y / true / ✓) in their row. Never "x":
   in Korea X means no (the audit, 8 Oct 2026), and O is not read as yes either. */
function _accOn_(v) { return v === true || /^\s*(yes|y|true|[✓✔✅☑]\uFE0F?)\s*$/i.test(String(v == null ? '' : v)); }

/* A save from a pupil on the roster whose numbers do not add up (a score above the total, an impossible
   total) lands here, with the reason, instead of in a lab's tab. A save that is not signed in, or from
   somebody not on the roster, is not written anywhere. */
function _reject_(lab, row) {
  var ss = _ss_(), sh = ss.getSheetByName(T_REJECTED);
  if (!sh) {
    sh = ss.insertSheet(T_REJECTED);
    sh.getRange(1, 1, 1, 9).setValues([['When', 'Lab', 'Name', 'Class', 'Score',
                                        'Out of', 'Code', 'Why it was refused', 'What was sent']]);
    _dress2_(sh, [
      { h:'When', w:150, fmt:'dd MMM, HH:mm', note:'When it arrived.' },
      { h:'Lab', w:140, note:'Which lab it claimed to come from.' },
      { h:'Name', w:190, note:'The name it carried.' },
      { h:'Class', w:80, align:'center' },
      { h:'Score', w:76, align:'center', fmt:'0' },
      { h:'Out of', w:76, align:'center', fmt:'0' },
      { h:'Code', w:120, align:'center' },
      { h:'Why it was refused', w:240, wrap:true, note:'What did not add up. These never reach a lab\'s tab.' },
      { h:'What was sent', w:460, wrap:true, note:'The whole message, in case you want to look.' }
    ], { tab:'#A3342A' });
  }
  sh.appendRow(row);
}

/* ============================================================
   2. The endpoint — a lab checks it is alive; a student's work arrives by POST
   ============================================================ */
function doGet(e) {
  /* the teachers' page — see "The teacher page" at the top. Anything else is the health check. */
  var page = e && e.parameter ? String(e.parameter.page || '') : '';
  /* All the teacher views (nine since 📈 Homework analysis, 18 Nov 2026; seven since Write-Up, 8 Oct 2026) are ONE page now: the tabs swap in the browser instead of loading a
     new document, so nothing flickers, the header never moves, and no link ever tries to open
     script.google.com inside the sandbox frame. The old ?page= values still work — each simply
     decides which tab opens first, so every bookmark and the hub's own door keep working. */
  if (page === 'teachers' || page === 'progress' || page === 'students' || page === 'homework' ||
      page === 'english' || page === 'writeup' || page === 'habits' || page === 'practicals' || page === 'hwanalysis') {
    return _teacherAppPage_(page);
  }
  /* The health check names the script's edition, so a paste can be confirmed from outside
     without signing in: open the /exec address and read the line. It also names the reflection code students'
     My assessments runs (§front-door), for the same reason. Opening it also tells the hub's job which edition is deployed
     (_hubReadyMarkDeployed_), so a paste checked here at night is known before any pupil signs in. */
  _hubReadyMarkDeployed_();
  return _text_('Biology Labs endpoint is running · ' + SCRIPT_EDITION + _frontDoorHealth_());
}



/* "Classroom is not defined" is the advanced service not being switched on. Say so in
   words a teacher can act on, rather than letting a ReferenceError reach the dialog. */
function _needClassroom_() {
  if (typeof Classroom !== 'undefined' && Classroom && Classroom.Courses) return;
  throw new Error(
    'Google Classroom is not switched on in this script yet. In the Apps Script editor, ' +
    'in the left sidebar: Services  ▸  + (Add a service)  ▸  Google Classroom API  ▸  Add. ' +
    'Leave the identifier as "Classroom". Then Run ▸ setup once to authorise the new ' +
    'permission, and open this window again.');
}

/* Opens the import window. The menu names this function as a string, so if it is ever
   renamed the menu says "Script function not found" and nothing explains why — which is
   what tools/gastest.js now checks for. */
function showClassroomImport() {
  _needClassroom_();
  var html = HtmlService.createHtmlOutputFromFile('ClassroomImport')
    .setWidth(880).setHeight(620);
  SpreadsheetApp.getUi().showModalDialog(html, 'Import students from Google Classroom');
}

function getBatchImportData() {
  if (!_isAdminCaller_()) return { courses: [], have: {}, refused: true };   /* google.script.run reaches ANY function without a trailing underscore; the window says who may import */
  _needClassroom_();
  var courses = [], page = null;
  do {
    var r = Classroom.Courses.list({ courseStates: ['ACTIVE'], pageSize: 100, pageToken: page });
    (r.courses || []).forEach(function (c) {
      courses.push({
        id: c.id,
        name: c.name || '',
        section: c.section || '',
        display: (c.name || '') + (c.section ? ' · ' + c.section : ''),
        autoClassCode: _guessClass_(c.name + ' ' + (c.section || ''))
      });
    });
    page = r.nextPageToken;
  } while (page);

  courses.sort(function (a, b) { return a.display.localeCompare(b.display); });

  /* how many students each class already has here, so the dialog can say so; and, once a course has been imported this
     school year, the pupils in none of this year's courses (a new school year, 7 Oct 2026) */
  var left = null;
  /* the courses active in Classroom now: the first year's record counts only these as imported (an archived course, last
     year's, cannot be imported again, so its pupils would never have been found: the audit, 7 Oct 2026) */
  try { left = _notThisYearView_(null, courses.map(function (c) { return String(c.id); })); } catch (e) { left = null; }
  return { courses: courses, have: _classCounts_(), left: left };
}

/* How many pupils each class has on the Students tab: the rows with a class AND a school address (a row with no address
   matches nobody, and the next import adds that pupil again). The import window shows it before ("already") and after. */
function _classCounts_() {
  var sh = _sheet_(T_STUDENTS), n = sh.getLastRow() - 1, have = {};
  if (n < 1) return have;
  var EMAIL_COL = _emailCol_(sh), rows = sh.getRange(2, 1, n, EMAIL_COL).getValues();
  rows.forEach(function (r) {
    var cls = String(r[1] || '').toUpperCase().trim();
    if (cls && _cleanEmail_(r[EMAIL_COL - 1])) have[cls] = (have[cls] || 0) + 1;
  });
  return have;
}

/* ── The Classroom import: ONE call from the window, run as a job that Google's six-minute limit cannot stop part way
   (7 Oct 2026) ──
   Daniel, 6 Oct 2026: an import of several classes "got stuck" and his 11C came in as 8 of 16; "can you make sure that
   those spreadsheets can handle the six minutes limit well?". And the window may be closed while the import goes on (the
   reflection's import has promised that since September, at his wish). Google stops any call after six minutes, and the
   import used to do every class and then all of Tidy up's formatting in one. Now the window still makes ONE call, but the
   work is a JOB (Script Property IMPORT_JOB), saved after each class: a piece of work starts a class only in its first
   three minutes and the formatting only in its first two, and otherwise hands the rest to a one-off trigger a minute
   later (continueBatchImport_), as often as it needs. A safety trigger, set as each piece starts (8 minutes out), picks
   the job up if a piece is stopped all the same; the class it was on is done again, and nobody is added twice. The window
   reads each class's result as it is done from the cache key BATCH_IMPORT_<job> (6 h): `continuing` while it waits a
   minute, `done` with each class's count at the end. Closed, the job finishes anyway. */
var IMPORT_JOB_KEY = 'IMPORT_JOB', IMPORT_TRIGGER_FN = 'continueBatchImport_';
var IMPORT_CLASS_BY_MS = 3 * 60 * 1000;     /* a piece starts another class only in its first 3 minutes */
var IMPORT_FINISH_BY_MS = 2 * 60 * 1000;    /* (until 9 Oct 2026: the formatting only in a piece's first 2; now Tidy up's steps, TIDY_STEP_BY_MS) */
var IMPORT_NEXT_MS = 60 * 1000;             /* a handed-over job carries on a minute later */
var IMPORT_SAFETY_MS = 8 * 60 * 1000;       /* the safety trigger: after any piece's six minutes */
var IMPORT_STALE_MS = 10 * 60 * 1000;       /* a job not heard from for 10 minutes is dead: a new import may start */
var IMPORT_BUILD_KEY = 'IMPORT_NEEDS_BUILD'; /* an import stopped before building the tabs: the next import, or Tidy up, builds them */

function executeBatchImportAll(sels, jobId) {
  if (!_isAdminCaller_()) return [{ status: 'refused' }];   /* google.script.run reaches ANY function without a trailing underscore */
  _needClassroom_();
  var id = String(jobId || '').replace(/[^\w-]/g, '').slice(0, 80) || ('batch_' + Date.now());
  var list = (Array.isArray(sels) ? sels : []).slice(0, 40).map(function (s) {
    s = s || {};
    /* a code is checked whole, never cut (two codes that shared their first 16 characters merged in silence) */
    return { courseId: String(s.courseId || '').slice(0, 40), classCode: String(s.classCode || '').trim().toUpperCase().slice(0, 40),
             courseName: String(s.courseName || '').slice(0, 60) };
  });
  if (!list.length) return [];
  /* 10 Oct 2026, the job engine: Tidy up running (it built and sorted the same tabs), a full storage or the day's brake
     refuses it too, in words; decided and saved under the script lock (two presses at once both started one) */
  var owed = false;
  try { owed = !!PropertiesService.getScriptProperties().getProperty(IMPORT_BUILD_KEY); } catch (e) { owed = false; }
  /* the full check first, outside the lock (it may send the owner an email); inside it, a quick look again */
  var can = _jeCanStart_('imp'), why = can.refuse || '', saved = false, lkI = LockService.getScriptLock(), gotI = false;
  if (!why) { try { lkI.waitLock(20000); gotI = true; } catch (eLk) { gotI = false; } if (!gotI) why = 'The spreadsheet is busy (pupils saving). Nothing was imported; try again in a minute.'; }
  if (gotI) {
    try {
      var cur = _importJob_(), curS = cur ? _jeStatus_('imp').state : 'none';
      why = (cur && cur.id !== id && (curS === 'running' || curS === 'waiting'))
        ? 'Another import is still running (it carries on by itself). Try again once it says Finished.' : _jeBusyWith_('imp');
      if (!why) saved = _saveImportJob_(_jeStamp_({ id: id, sels: list, i: 0, phase: 'classes', tickAt: Date.now(), finishTries: 0, tries: {}, needBuild: owed }));
    } finally { try { lkI.releaseLock(); } catch (eRl) {} }
  }
  if (why) {
    var busy = list.map(function () { return { status: 'busy', error: why }; });
    /* the refusal is the end of THIS job: the window says so at once (it said "Importing…" for twelve minutes) */
    _publish_(id, busy, true, why, { stopped: true });
    return busy;
  }
  /* an import that stopped before its tabs were built leaves word for the next one to build them (IMPORT_BUILD_KEY: read
     above, before the lock) */
  if (!saved) {
    /* a job Google will not keep (Script Properties full, or more than 9 KB) never starts in silence */
    var none = list.map(function () {
      return { status: 'error', error: 'The import could not start: Google would not keep where it is (Script Properties). Tick fewer classes, or try again in a minute.' };
    });
    _publish_(id, none, true, 'Stopped.', { stopped: true, counts: _classCounts_() });
    return none;
  }
  _publish_(id, list.map(function () { return { status: 'pending' }; }), false, can.warn || '');
  return _importPiece_(Date.now());
}

/* The trigger that carries an import on: after a piece handed over, or the safety one after a piece was stopped. Private
   (a trigger runs it; google.script.run cannot), and as the teacher who pressed Import. */
function continueBatchImport_() {
  if (!_importJob_()) { _jeTriggersClear_('imp'); return; }
  _LABS_JOB_TRUSTED_ = true;   /* 10 Oct 2026: as continueTidyUp_ */
  try { _importPiece_(Date.now()); } finally { _LABS_JOB_TRUSTED_ = false; }
}

/* One piece of the job, started at t0: classes while there is time, then the formatting, then done.
   10 Oct 2026, the job engine: one piece at a time by its lease (_jePieceBegin_: it also sets the safety run, and ends the
   job for ⏹ Stop, the day's brake, or runs that finish nothing); an error outside a class is counted (_jeError_). */
function _importPiece_(t0) {
  var job = _importJob_();
  if (!job) { _jeTriggersClear_('imp'); return []; }
  var env = _importEnv_(job.id), n = job.sels.length;
  var results = env && Array.isArray(env.results) && env.results.length === n ? env.results
              : job.sels.map(function () { return { status: 'pending' }; });
  var b = _jePieceBegin_('imp', job);
  if (b.gone) return results;
  if (b.busy || b.wait) {
    var tooLong = _jeBusyCount_('imp', b.wait || '');
    if (tooLong) { _importEnd_(job, tooLong, results); return results; }
    return _importLater_(job, results, b.wait ? 'Waiting for ' + b.wait + ' to finish.' : 'Waiting for pupils’ saves to finish.');
  }
  if (b.stop) { _importEnd_(job, b.stop, results); return results; }
  /* the window hears from each piece as it starts (a long first part after a stopped piece could pass its 12 minutes
     without a word, and it said "Stopped." while the import was going) */
  _publish_(job.id, results, false, job.phase === 'finish' ? 'Building and formatting every tab…' : 'Importing…');
  try { return _importPieceRun_(t0, job, results); }
  catch (e) {
    var w = _jeError_('imp', e), now = _importJob_() || job;
    if (w) { _importEnd_(now, w, results); return results; }
    return _importLater_(now, results, 'Something went wrong (' + String((e && e.message) || e).slice(0, 160) + ').');
  }
  finally { _jePieceEnd_('imp'); }
}
function _importPieceRun_(t0, job, results) {
  var n = job.sels.length;
  while (job.phase === 'classes') {
    if (job.i >= n) { job.phase = 'finish'; break; }
    var stopW = _jeStopWords_('imp', job);   /* ⏹ Stop, seen between classes */
    if (stopW) { _importEnd_(job, stopW, results); return results; }
    if (Date.now() - t0 > IMPORT_CLASS_BY_MS) return _importLater_(job, results);
    /* a class Google has stopped before it was done is begun again (nobody is added twice); only after BUILD_MAX_TRIES
       stops is it said and passed over (it was tried again every 8 minutes for ever, and the job never went stale, so
       every later import was refused: the audit, 7 Oct 2026; 10 Oct 2026, Daniel: "they must finish" — four tries) */
    var tk = String(job.i); job.tries = job.tries || {};
    if ((job.tries[tk] || 0) >= BUILD_MAX_TRIES) {
      results[job.i] = { status: 'error', error: 'Google stopped this class ' + BUILD_MAX_TRIES + ' times before it was done. Import it again on its own: nobody is added twice.' };
      job.needBuild = true; job.i++; job.tickAt = Date.now(); _saveImportJob_(job);
      _publish_(job.id, results, false, '');
      _jeProgress_('imp');
      continue;
    }
    if (job.tries[tk]) job.needBuild = true;                    /* done again after a stop: what it wrote before must be built */
    job.tries[tk] = (job.tries[tk] || 0) + 1;
    job.tickAt = Date.now(); _saveImportJob_(job);              /* alive (and its try counted), before a class that may take a while */
    var r;
    try { r = _importOneClass_(job.sels[job.i], job.id); }
    catch (err) { r = { status: 'error', error: String((err && err.message) || err).slice(0, 160) }; }
    if (r && r.status === 'success' && (r.added || r.moved)) job.needBuild = true;
    results[job.i] = r; job.i++; job.tickAt = Date.now(); _saveImportJob_(job);
    _publish_(job.id, results, false, '');
    _jeProgress_('imp');
  }
  var extra = {};
  /* An import leaves the spreadsheet finished: every lab tab gets its rows and every tab is built and dressed (Tidy up's
     work), unless no class added or moved anybody. It is the long part, so it starts only early in a piece. */
  if (job.phase === 'finish' && (job.needBuild || results.some(function (r) { return r && r.status === 'success' && (r.added || r.moved); }))) {
    /* 9 Oct 2026: Tidy up's steps (_buildRun_), a step at a time, carried on by the next piece when time runs out — it
       used to be one go, started only in a piece's first two minutes, and given up after two stops */
    job.build = job.build || { i: 0, notes: [], tries: {} };
    _publish_(job.id, results, false, 'Names imported. Building and formatting every tab…');
    _PROGRESS_JOB = { id: job.id, results: results };
    var built = false;
    try { built = _buildRun_(job.build, t0, TIDY_STEP_BY_MS, function () { job.tickAt = Date.now(); _saveImportJob_(job); }, { kind: 'imp', job: job }); }
    finally { _PROGRESS_JOB = null; }
    if (!built) {
      var stopB = _jeStopWords_('imp', job);   /* ⏹ Stop pressed while the tabs were being built */
      if (stopB) { _importEnd_(job, stopB, results); return results; }
      if (job.build.busyStop) {   /* pupils' saves held the lock: a wait, counted apart (as Tidy up's) */
        var tooLongI = _jeBusyWait_('imp', 'pupils’ saves');
        if (tooLongI) { _importEnd_(job, tooLongI, results); return results; }
        return _importLater_(job, results, 'Waiting for pupils’ saves to finish.');
      }
      return _importLater_(job, results);
    }
    extra.built = true;
    if (job.build.studentsNote) extra.studentsNote = job.build.studentsNote;   /* the import window prints it (ClassroomImport.html summary) */
    if (_tidyPartly_(job.build.notes, job.build)) {
      extra.formatStopped = true;      /* a part stopped by Google twice, or one that failed: every name is in; Tidy up finishes it */
      try { PropertiesService.getScriptProperties().setProperty(IMPORT_BUILD_KEY, '1'); } catch (e) {}
    } else {
      try { PropertiesService.getScriptProperties().deleteProperty(IMPORT_BUILD_KEY); } catch (e) {}
    }
  }
  extra.counts = _classCounts_();
  _publish_(job.id, results, true, 'Finished.', extra);   /* 10 Oct 2026: the words first, then the job goes */
  _clearImportJob_(); _jeEnd_('imp');
  return results;
}
/* out of time: save where the job is, and carry on a minute later */
/* lead: what it waits for (the default: Google's time limit); the restart time and that it is an estimate follow it */
function _importLater_(job, results, lead) {
  if (!_jeStillThere_('imp', job)) return results;   // ended (⏹ Stop) meanwhile: never saved back (the reflection's engine check, 10 Oct)
  job.tickAt = Date.now();
  if (!_saveImportJob_(job) || !_jeHandOn_('imp')) {
    /* names written and tabs not yet built: the next import (or Tidy up) builds them */
    if (job.needBuild) { try { PropertiesService.getScriptProperties().setProperty(IMPORT_BUILD_KEY, '1'); } catch (e) {} }
    /* Google would not set the trigger that carries it on (7 Oct 2026): stop now and say so, rather than leave the window
       waiting twelve minutes for a job nothing will pick up. Every class done is in; Try again imports the rest, or Tidy up
       does the formatting when only that was left. */
    _publish_(job.id, results, true, 'Stopped.', { noTrigger: true, namesIn: job.phase === 'finish', counts: _classCounts_() });
    _clearImportJob_(); _jeEnd_('imp');
    return results;
  }
  _publish_(job.id, results, false, (lead || 'Paused, to stay inside Google’s time limit.') + ' It restarts by itself at about ' + _jeDueAt_('imp') + '. ' + JOB_WAIT_WORDS,
            { continuing: true });
  return results;
}
/* 10 Oct 2026, the job engine: the import ends in words before it is done (⏹ Stop, the day's brake, too many errors): the
   window says them; names already in are kept, and what is still to build is owed to the next import or Tidy up. */
function _importEnd_(job, words, results) {
  if (!results) {
    var env = _importEnv_(job.id);
    results = env && Array.isArray(env.results) && env.results.length === job.sels.length ? env.results
            : job.sels.map(function () { return { status: 'pending' }; });
  }
  if (job.needBuild || job.phase === 'finish') { try { PropertiesService.getScriptProperties().setProperty(IMPORT_BUILD_KEY, '1'); } catch (e) {} }
  _publish_(job.id, results, true, words, { stopped: true, namesIn: job.phase === 'finish', counts: _classCounts_() });
  _clearImportJob_(); _jeEnd_('imp');
  return { words: words, ended: true };
}

/* One class from Classroom into the Students tab. Every lab tab gets its rows at the end of the job, once. Who the course
   listed is kept for the school year (_noteImported_): it is how the window finds the pupils in none of this year's
   courses. */
function _importOneClass_(s, jobId) {
  /* a class needs a code of its own; LEFT is kept for pupils in none of the classes (7 Oct 2026) */
  if (!s.classCode) return { status: 'error', error: 'No class code. Type one, such as 9A, and try again.' };
  if (s.classCode.length > 16) return { status: 'error', error: 'A class code has at most 16 characters. Type a shorter one, such as 10C.' };
  if (_isLeftClass_(s.classCode)) return { status: 'error', error: 'LEFT is kept for pupils who are in none of your classes. Give this class a code of its own.' };
  var students = [], noEmail = [], kept = [], page = null;
  do {
    var r = Classroom.Courses.Students.list(s.courseId, { pageSize: 100, pageToken: page });
    (r.students || []).forEach(function (st) {
      var pr = st.profile || {}, name = String((pr.name && pr.name.fullName) || '').trim();
      var email = _cleanEmail_(pr.emailAddress);
      /* No address from Classroom: a row for them could never be matched to a sign-in, and the next import added them
         again. They are named in the window instead (6 Oct 2026). */
      if (email.indexOf('@') < 1) { noEmail.push(name || ('Classroom user ' + st.userId)); if (st.userId) kept.push('uid:' + st.userId); return; }
      students.push({ name: name, email: email, userId: st.userId }); kept.push(email);
    });
    page = r.nextPageToken;
  } while (page);
  if (!students.length) { _noteImported_(s.courseId, kept); return { status: 'empty', added: 0, skipped: 0, listed: 0, noEmail: noEmail }; }
  var out = _upsertStudents_(students, s.classCode, s.courseName, s.courseId, { noSeed: true, jobId: jobId });
  if (out.status === 'success') _noteImported_(s.courseId, kept);
  out.listed = students.length;
  out.noEmail = noEmail;
  return out;
}

function _importJob_() {
  try { var raw = PropertiesService.getScriptProperties().getProperty(IMPORT_JOB_KEY); return raw ? JSON.parse(raw) : null; }
  catch (e) { return null; }
}
/* says whether Google kept it (the audit, 7 Oct 2026: a refusal used to be silent) */
function _saveImportJob_(job) { try { PropertiesService.getScriptProperties().setProperty(IMPORT_JOB_KEY, JSON.stringify(job)); return true; } catch (e) { return false; } }
function _clearImportJob_() { try { PropertiesService.getScriptProperties().deleteProperty(IMPORT_JOB_KEY); } catch (e) {} }
function _importEnv_(id) {
  try { var raw = CacheService.getScriptCache().get('BATCH_IMPORT_' + id); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
}

function getBatchImportProgress(jobId) {
  if (!_isAdminCaller_()) return null;   /* google.script.run reaches ANY function without a trailing underscore */
  var raw = CacheService.getScriptCache().get('BATCH_IMPORT_' + jobId), p = raw ? JSON.parse(raw) : null;
  /* 10 Oct 2026, the job engine: this import left with no run due (Google did not start one) is said */
  var job = _importJob_();
  if (p && !p.done && job && job.id === jobId && _jeStatus_('imp').state === 'stopped') {
    p.done = true; p.stopped = true; p.continuing = false;
    p.phase = 'It stopped part way: the next run never came (Google did not start it). Every class marked ✓ is in; Try again imports the others.';
  }
  /* 10 Oct 2026, late evening: once the estimate has passed, the window says Google is starting the next part (it said the
     old time for ever) */
  if (p && !p.done && job && job.id === jobId) {
    var stI = _jeStatus_('imp');
    if (stI.state === 'waiting' && Date.now() >= (stI.at || 0)) p.phase = 'Google is starting the next part. It is a little later than the estimate (' + _jeHHMM_(stI.at) + '). This is normal: please wait.';
  }
  return p;
}
/* the window's view of a job: each class's result, `done`, what it is on (`phase`), and when it last moved (`ts`) */
function _publish_(jobId, results, done, phase, extra) {
  try {
    var o = { results: results, done: done, phase: phase || '', ts: Date.now() };
    if (extra) for (var k in extra) o[k] = extra[k];
    CacheService.getScriptCache().put('BATCH_IMPORT_' + jobId, JSON.stringify(o), 21600);
  } catch (e) {}
}

/* ── A new school year: the pupils in none of this year's classes (7 Oct 2026) ──
   Daniel asked for it on 7 Oct 2026. A pupil who leaves, or whose class is not imported again, keeps last year's class
   code ("10C"); next year another group is 10C, and the new 10C's first whole-class homework would take those pupils in.
   So each import keeps, for the school year (from 1 August), which pupils each course listed: Script Properties
   IMPORTED_COURSES_<year> ({ at: { courseId: when }, seeded }) and IMPORTED_LIST_<year>_<courseId> (the addresses, and
   'uid:<id>' for a pupil Classroom gives no address for), the course's latest import. A pupil is in none of this year's
   classes when no list of this year names them and their course was not imported this year, or was and no longer lists
   them. A pupil with no course id (added by hand, the TEST row) never is. The import window lists them, by class, once
   any course has been imported this year; one press (markPupilsLeft) puts the ticked ones in the class "LEFT <year>".
   Every record stays theirs; they drop out of every class list, every class's new homework and the teacher page's
   views but Students, where Move brings one back. Importing their class again puts them back too. The imports before
   this code kept no lists, so in the school year it is first used every course on the Students tab counts as imported
   (nobody is listed until a course is imported again). */
var IMPORTED_INDEX_KEY = 'IMPORTED_COURSES_', IMPORTED_LIST_KEY = 'IMPORTED_LIST_', IMPORTED_FROM_KEY = 'IMPORTED_COURSES_FROM';

function _isLeftClass_(cls) { return /^LEFT(\s|$)/.test(String(cls == null ? '' : cls).trim().toUpperCase()); }
/* 2026 for the school year that starts on 1 August 2026, as _classCohort_ counts it */
function _schoolStartYear_(now) { var d = now || new Date(); return d.getMonth() >= 7 ? d.getFullYear() : d.getFullYear() - 1; }
/* the class of a pupil who is in none of the classes: LEFT and the year they were marked */
function _leftLabel_(now) { return 'LEFT ' + (now || new Date()).getFullYear(); }
function _importRunning_() { var s = _jeStatus_('imp').state; return s === 'running' || s === 'waiting'; }   /* 10 Oct 2026: the engine's view */

/* This school year's record of the courses imported, made the first time it is asked for. In the first school year it is
   used, the courses on the Students tab count as imported, so nobody is listed before their course is imported again; but
   only those still ACTIVE in Classroom (`active`, when the window gives them): an archived course is last year's, cannot be
   imported again, and its pupils are the ones this is for (the audit, 7 Oct 2026). */
function _importedIndex_(sy, active) {
  var p = PropertiesService.getScriptProperties(), o = null;
  try { o = JSON.parse(p.getProperty(IMPORTED_INDEX_KEY + sy) || 'null'); } catch (e) { o = null; }
  if (o && o.at) return o;
  o = { at: {}, seeded: false };
  var first = !p.getProperty(IMPORTED_FROM_KEY), live = null;
  if (Array.isArray(active)) { live = {}; active.forEach(function (c) { live[String(c)] = 1; }); }
  if (first) { _studentCourseIds_().forEach(function (c) { if (!live || live[c]) o.at[c] = 0; }); o.seeded = true; }
  try {
    p.setProperty(IMPORTED_INDEX_KEY + sy, JSON.stringify(o));
    if (first) p.setProperty(IMPORTED_FROM_KEY, String(sy));      /* only once the year's record is kept */
  } catch (e) {}
  /* a new year's record: earlier years' are never read, and hold pupils' addresses, so they go (the audit, 7 Oct 2026) */
  try {
    p.getKeys().forEach(function (k) {
      var m = k.match(/^IMPORTED_(?:COURSES|LIST)_(\d{4})(?:_|$)/);
      if (m && +m[1] < sy) p.deleteProperty(k);
    });
  } catch (e) {}
  return o;
}
/* every course id on the Students tab, for the first year's record */
function _studentCourseIds_() {
  var sh = _ss_().getSheetByName(T_STUDENTS), out = {};
  if (!sh || sh.getLastRow() < 2) return [];
  var cc = _headerCol_(sh, 'Course id', _emailCol_(sh) + 4);
  if (sh.getLastColumn() < cc) return [];
  sh.getRange(2, cc, sh.getLastRow() - 1, 1).getDisplayValues().forEach(function (r) { var c = String(r[0] || '').trim(); if (c) out[c] = 1; });
  return Object.keys(out);
}
/* A course has just been imported: it was imported this year, and `keys` are the pupils it listed. */
function _noteImported_(courseId, keys) {
  var cid = String(courseId == null ? '' : courseId).trim();
  if (!cid) return;
  var sy = _schoolStartYear_(), p = PropertiesService.getScriptProperties(), idx = _importedIndex_(sy);
  idx.at[cid] = Date.now();
  try { p.setProperty(IMPORTED_INDEX_KEY + sy, JSON.stringify(idx)); } catch (e) {}
  try { p.setProperty(IMPORTED_LIST_KEY + sy + '_' + cid, JSON.stringify(keys || [])); }
  catch (e) { try { p.deleteProperty(IMPORTED_LIST_KEY + sy + '_' + cid); } catch (e2) {} }   /* too long to keep: then nobody of that course is listed */
}
/* A pupil Move put in a class: the course of that class, if imported this year, counts them in until it is imported again. */
function _noteListed_(courseId, email) {
  var sy = _schoolStartYear_(), p = PropertiesService.getScriptProperties(), k = IMPORTED_LIST_KEY + sy + '_' + courseId, L = null;
  try { L = JSON.parse(p.getProperty(k) || 'null'); } catch (e) { L = null; }
  if (!Array.isArray(L) || L.indexOf(email) >= 0) return;
  L.push(email);
  try { p.setProperty(k, JSON.stringify(L)); } catch (e) {}
}
/* The pupils in none of this year's classes: { sy, imported (courses imported this year), rows [{ i (their Students row
   less 2), name, email, cls, why }], totals { class: pupils } }. why: 'course' (their course was not imported this year)
   or 'gone' (it was, and no longer lists them). */
function _notThisYear_(active) {
  var sy = _schoolStartYear_(), idx = _importedIndex_(sy, active);
  var out = { sy: sy, imported: Object.keys(idx.at).length, rows: [], totals: {} };
  var sh = _ss_().getSheetByName(T_STUDENTS);
  if (!sh || sh.getLastRow() < 2) return out;
  var all = {}, inList = {}, hasList = {}, pre = IMPORTED_LIST_KEY + sy + '_';
  try { all = PropertiesService.getScriptProperties().getProperties() || {}; } catch (e) { all = {}; }
  Object.keys(all).forEach(function (k) {
    if (k.indexOf(pre) !== 0) return;
    var L = null;
    try { L = JSON.parse(all[k]); } catch (e) { L = null; }
    if (!Array.isArray(L)) return;
    hasList[k.slice(pre.length)] = 1;
    L.forEach(function (x) { inList[String(x)] = 1; });
  });
  var n = sh.getLastRow() - 1, ec = _emailCol_(sh), last = sh.getLastColumn();
  var uc = _headerCol_(sh, 'Classroom user id', ec + 3), cc = _headerCol_(sh, 'Course id', ec + 4);
  var v = sh.getRange(2, 1, n, ec).getValues();
  var cids = cc <= last ? sh.getRange(2, cc, n, 1).getDisplayValues() : null;
  var uids = uc <= last ? sh.getRange(2, uc, n, 1).getDisplayValues() : null;
  var seen = {};
  for (var i = 0; i < n; i++) {
    var em = _cleanEmail_(v[i][ec - 1]);
    if (!em || seen[em]) continue;                               /* the first row wins, as for a save */
    seen[em] = 1;
    var cls = String(v[i][1] || '').trim().toUpperCase();
    if (!cls || cls === 'TEST' || _isLeftClass_(cls)) continue;
    out.totals[cls] = (out.totals[cls] || 0) + 1;
    var cid = cids ? String(cids[i][0] || '').trim() : '';
    if (!cid) continue;                                          /* added by hand: never listed */
    var uid = uids ? String(uids[i][0] || '').trim() : '';
    if (inList[em] || (uid && inList['uid:' + uid])) continue;   /* a course imported this year lists them */
    var known = Object.prototype.hasOwnProperty.call(idx.at, cid);
    if (known && !hasList[cid]) continue;                        /* imported before lists were kept: counted in */
    out.rows.push({ i: i, name: String(v[i][0] || '').trim(), email: em, cls: cls, why: known ? 'gone' : 'course' });
  }
  return out;
}
/* …as the import window shows them: by class, in year order, each class with its size */
function _notThisYearView_(L, active) {
  L = L || _notThisYear_(active);
  var by = {}, order = [];
  L.rows.forEach(function (r) {
    if (!by[r.cls]) { by[r.cls] = { cls: r.cls, total: L.totals[r.cls] || 0, pupils: [] }; order.push(r.cls); }
    by[r.cls].pupils.push({ name: r.name, email: r.email, why: r.why });
  });
  order.sort(_byClass_);
  return {
    n: L.rows.length, imported: L.imported, since: '1 August ' + L.sy, label: _leftLabel_(), busy: _importRunning_(),
    groups: order.map(function (k) { by[k].pupils.sort(function (a, b) { return a.name.localeCompare(b.name); }); return by[k]; })
  };
}
/* The window asks again: after an import, or after marking. */
function getNotThisYear() {
  if (!_isAdminCaller_()) return null;   /* google.script.run reaches ANY function without a trailing underscore */
  return _notThisYearView_();
}
/* One press: the ticked pupils go to the class "LEFT <year>", on the Students tab and on their row of every lab, Bio
   English and Write-Up tab. Only pupils who are STILL in none of this year's classes (worked out again, under the lock),
   and never while an import runs. Their records stay; importing their class again, or Move on the teacher page, puts
   one back. { ok, note, left (the list now) } or { ok:false, why }. */
function markPupilsLeft(emails) {
  if (!_isAdminCaller_()) return { ok: false, why: 'Only the owner of this spreadsheet, or a teacher on its 👩‍🏫 Teachers list, can do this.' };
  var want = {};
  (Array.isArray(emails) ? emails : []).slice(0, 3000).forEach(function (e) { e = _cleanEmail_(e); if (e) want[e] = 1; });
  if (!Object.keys(want).length) return { ok: false, why: 'Tick the pupils first.' };
  if (_importRunning_()) return { ok: false, why: 'An import is still running. Wait until it says Finished, then try again.' };
  var busyL = _jeBusyWith_('');   /* 10 Oct 2026: nor while 🎨 Tidy up (which writes the Students tab) or a refresh runs */
  if (busyL) return { ok: false, why: busyL };
  var lock = LockService.getScriptLock();
  try { lock.waitLock(20000); }
  catch (e) { return { ok: false, why: 'The spreadsheet is busy just now (pupils saving). Try again in a moment.' }; }
  var label = _leftLabel_(), n = 0;
  try {
    var L = _notThisYear_(), w = [], to = {};
    /* as the window: only once a course has been imported this school year (a window opened on 31 July and pressed after
       midnight would have marked everybody it ticked: the audit, 7 Oct 2026) */
    if (!L.imported) return { ok: false, why: 'Nothing has been imported since 1 August ' + L.sy + ' yet. Import this year’s classes first.', left: _notThisYearView_(L) };
    L.rows.forEach(function (r) { if (want[r.email]) to[r.email] = label; });
    if (!Object.keys(to).length) return { ok: false, why: 'Nobody to mark: each ticked pupil is in a class imported this year now, or is marked already.', left: _notThisYearView_(L) };
    /* every row of that address (one address on two rows kept its class on the second) */
    var stu = _sheet_(T_STUDENTS), ec = _emailCol_(stu);
    stu.getRange(2, ec, stu.getLastRow() - 1, 1).getValues().forEach(function (x, k) { if (to[_cleanEmail_(x[0])]) w.push([k, label]); });
    _writeRuns_(stu, 2, w, false);
    _classEverywhere_(to);
    _classesChanged_();
    n = Object.keys(to).length;
  } catch (e) {
    return { ok: false, why: 'Could not mark them: ' + String((e && e.message) || e).slice(0, 120) };
  } finally { try { lock.releaseLock(); } catch (e) {} }
  return { ok: true, left: _notThisYearView_(),
           note: n + ' pupil' + (n === 1 ? ' is' : 's are') + ' in ' + label + ' now. Their records stay. Importing their class again, or Move on the teacher page, puts one back.' };
}
/* A pupil's class, written on their row of every tab that copies it (every lab, Bio English, Write-Up and 🔬 Practicals): one read of the
   address column per tab, one write per run of rows. `to`: { email: class }. The first row of an address wins, as for a
   save. Tidy up would put the lab rows right later; this does it at once. */
function _classEverywhere_(to) {
  var tabs = [];
  LABS.forEach(function (l) { tabs.push([l.name, LAB_EMAIL]); });
  tabs.push([T_ENGLISH, EN_EMAIL], [T_WRITEUP, WU_EMAIL], [T_PRACT, PR_EMAIL]);
  tabs.forEach(function (t) {
    var sh = _ss_().getSheetByName(t[0]);
    if (!sh || sh.getLastRow() < 2 || sh.getMaxColumns() < t[1]) return;
    var col = sh.getRange(2, t[1], sh.getLastRow() - 1, 1).getValues(), w = [], seen = {};
    for (var k = 0; k < col.length; k++) {
      var e = _cleanEmail_(col[k][0]);
      if (!e || seen[e]) continue;
      seen[e] = 1;
      if (Object.prototype.hasOwnProperty.call(to, e)) w.push([k, to[e]]);
    }
    _writeRuns_(sh, 2, w, false);
  });
}

/* Add the ones we do not have; move the ones we do into this class, and keep their Classroom ids true. Never
   duplicates: the key is the school email.
   Under the script lock, every read comes before every write, and each write covers a run of rows (6 Oct 2026). It
   used to read and write one pupil at a time, four to eight calls each, every read waiting for the write before it,
   so with several classes in one go Google's six minutes ran out part way through a class. New pupils go in with ONE
   write, name and address together: two writes could leave a name with no address, which matches nobody.
   opt.noSeed: the lab tabs are left to the end of the import. opt.jobId: a pupil an earlier class of the same import
   put in another class is named in `clashes` (each ends in the class imported last, as before). */
function _upsertStudents_(students, classCode, courseName, courseId, opt) {
  opt = opt || {};
  var lock = LockService.getScriptLock();
  try { lock.waitLock(20000); }
  catch (e) { return { status: 'busy', error: 'The spreadsheet was busy (pupils saving, or another import), so nothing was changed. Try this class again.' }; }
  var out;
  try { out = _upsertLocked_(students, classCode, courseName, courseId, opt); }
  finally { try { lock.releaseLock(); } catch (e) {} }
  /* Their names go into every lab straight away, so each tab reads as a class list with the
     marks still to come, rather than filling up only as work arrives. */
  if (!opt.noSeed && (out.added || out.moved)) LABS.forEach(function (l) { _seedLab_(l); });
  return out;
}
function _upsertLocked_(students, classCode, courseName, courseId, opt) {
  var sh = _sheet_(T_STUDENTS);
  var head = sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getValues()[0]
               .map(function (h) { return String(h || '').replace(/^\s*✎\s*/, '').trim().toLowerCase(); });
  function col(name, dflt) { var i = head.indexOf(name.toLowerCase()); return i >= 0 ? i + 1 : dflt; }
  var EMAIL_COL = col('School email', 3 + LABS.length + 2);
  var COURSE_COL = col('Classroom course', EMAIL_COL + 1), IMP_COL = col('Imported', EMAIL_COL + 2);
  /* the Classroom user id and course id are TEXT (5 Oct 2026): a user id has about 21 digits, and as a number Sheets
     keeps only 15 of them. A pupil already listed gets them rewritten too, so importing again repairs a rounded id. */
  var UID_COL = col('Classroom user id', EMAIL_COL + 3), CID_COL = col('Course id', EMAIL_COL + 4);
  /* the year group (20 Nov 2026, §cohort-archive): only once the tab has its Cohort column (Tidy up adds it) */
  var COH_COL = col('Cohort', 0), GRAD = COH_COL ? ((_classCohort_(classCode) || {}).grad || '') : '';
  var W = Math.max(EMAIL_COL, COURSE_COL, IMP_COL, UID_COL, CID_COL, COH_COL);
  if (W > sh.getMaxColumns()) sh.insertColumnsAfter(sh.getMaxColumns(), W - sh.getMaxColumns());

  var n = Math.max(0, sh.getLastRow() - 1);
  var vals = n ? sh.getRange(2, 1, n, W).getValues() : [];
  var uidShown = n ? sh.getRange(2, UID_COL, n, 1).getDisplayValues() : [];
  var cidShown = n ? sh.getRange(2, CID_COL, n, 1).getDisplayValues() : [];
  var rowOf = {};
  vals.forEach(function (v, i) {
    var em = _cleanEmail_(v[EMAIL_COL - 1]);
    if (em && rowOf[em] === undefined) rowOf[em] = i;      /* the first row wins, as for a save */
  });

  var cache = null, key = '', placed = {};
  if (opt.jobId) {
    try { cache = CacheService.getScriptCache(); key = 'BATCH_PLACED_' + opt.jobId; placed = JSON.parse(cache.get(key) || '{}') || {}; }
    catch (e) { cache = null; placed = {}; }
  }
  var add = [], skipped = 0, moved = 0, clashes = [], once = {}, now = new Date();
  var clsW = [], uidW = [], cidW = [], cohW = [];
  students.forEach(function (st) {
    var em = st.email;
    if (!em || once[em]) return;                       /* listed twice by Classroom: added once */
    once[em] = true;
    if (placed[em] && placed[em] !== classCode) clashes.push({ name: st.name, was: placed[em] });
    placed[em] = classCode;
    var i = rowOf[em];
    if (i === undefined) { add.push(st); return; }
    if (String(vals[i][1]).toUpperCase() !== classCode) { clsW.push([i, classCode]); moved++; }
    if (GRAD && Number(vals[i][COH_COL - 1]) !== GRAD) cohW.push([i, GRAD]);   /* put in this class now: this class's year group */
    if (st.userId && String(uidShown[i][0]) !== String(st.userId)) uidW.push([i, String(st.userId)]);
    if (courseId && String(cidShown[i][0]) !== String(courseId)) cidW.push([i, String(courseId)]);
    skipped++;
  });

  _writeRuns_(sh, 2, clsW, false);
  _writeRuns_(sh, UID_COL, uidW, true);
  _writeRuns_(sh, CID_COL, cidW, true);
  if (COH_COL) _writeRuns_(sh, COH_COL, cohW, false);
  if (add.length) {
    var at = sh.getLastRow() + 1;
    _room_(sh, at + add.length - 1);
    sh.getRange(at, UID_COL, add.length, 1).setNumberFormat('@');
    sh.getRange(at, CID_COL, add.length, 1).setNumberFormat('@');
    sh.getRange(at, 1, add.length, W).setValues(add.map(function (st) {
      var r = new Array(W).fill('');
      r[0] = st.name; r[1] = classCode; r[EMAIL_COL - 1] = st.email; r[COURSE_COL - 1] = courseName;
      r[IMP_COL - 1] = now; r[UID_COL - 1] = String(st.userId || ''); r[CID_COL - 1] = String(courseId || '');
      if (COH_COL) r[COH_COL - 1] = GRAD;
      return r;
    }));
  }
  if (cache) { try { cache.put(key, JSON.stringify(placed), 21600); } catch (e) {} }
  if (moved) _classesChanged_();
  return { status: 'success', added: add.length, skipped: skipped, moved: moved, clashes: clashes };
}
/* Writes [index, value] pairs into one column, one call per run of rows next to each other (row = index + 2). text:
   the cells are plain text first, so a long id is never turned into a rounded number. */
function _writeRuns_(sh, col, list, text) {
  list.sort(function (a, b) { return a[0] - b[0]; });
  for (var k = 0; k < list.length; ) {
    var j = k;
    while (j + 1 < list.length && list[j + 1][0] === list[j][0] + 1) j++;
    var rg = sh.getRange(list[k][0] + 2, col, j - k + 1, 1);
    if (text) rg.setNumberFormat('@');
    rg.setValues(list.slice(k, j + 1).map(function (p) { return [p[1]]; }));
    k = j + 1;
  }
}

/* "Y9 Biology · 9A" → "9A";  "10 Set 2" → "10"; falls back to '' so the dialog asks. */
function _guessClass_(s) {
  var t = String(s || '').toUpperCase();
  var m = t.match(/\b(1[0-3]|[7-9])\s*([A-Z])\b/);        /* 9A, 10 B */
  if (m) return m[1] + m[2];
  m = t.match(/\bY(?:EAR)?\s*(1[0-3]|[7-9])\b/);          /* Y9, Year 10 */
  if (m) return m[1];
  return '';
}

/* Tells you, in one box, which parts of the set-up are done, and what each optional part still needs. */
function checkSetup() {
  if (!_isAdminCaller_()) return;   /* reachable by anyone via google.script.run: these are expensive owner-privileged writes */
  var bucket = {}, sec = 'sheet', id = '', src = '';   /* each sentence goes into its part (SETUP_PARTS) */
  var put = function (t, part) { var k = part || sec; (bucket[k] = bucket[k] || []).push(t); };
  try {
    id = _sheetId_();
    src = (SHEET_ID && SHEET_ID !== 'PASTE_YOUR_SHEET_ID_HERE') ? 'from SHEET_ID at the top of Code.gs'
        : 'worked out from this Sheet and remembered — you do not need to paste it';
    put('✅  spreadsheet: ' + src);
  } catch (e) {
    put('❌  ' + e.message);
  }

  var openOk = false, name = '';
  if (id) {
    try { name = SpreadsheetApp.openById(id).getName(); openOk = true; } catch (e) {}
    put((openOk ? '✅' : '❌') + '  ' + (openOk ? 'it opens: “' + name + '”' : 'that id will not open'));
  }

  sec = 'classroom';
  var clsOk = (typeof Classroom !== 'undefined' && Classroom && Classroom.Courses);
  put((clsOk ? '✅' : '❌') + '  Google Classroom ' + (clsOk ? 'is switched on' :
    'is NOT switched on — left sidebar: Services ▸ + ▸ Google Classroom API ▸ Add (identifier "Classroom")'));
  if (clsOk) {
    try { var n = (Classroom.Courses.list({ courseStates: ['ACTIVE'], pageSize: 5 }).courses || []).length;
          put('✅  it can see your courses (' + n + '+ active)'); }
    catch (e) { put('❌  Classroom is on but not authorised — Run ▸ setup once and accept. (' + e + ')'); }
  }

  /* The one that decides whether anything is recorded at all, so it says so plainly. */
  sec = 'signin';
  var cid = _clientId_();
  if (!cid) {
    put('❌  sign-in is NOT set up — CLIENT_ID at the top of this script is empty and ' +
               'none has been remembered, so NOTHING is being recorded, however green ' +
               'everything above is. Every save comes back “not recorded: sign-in is not ' +
               'set up”. Type it into the CLIENT_ID line once and run this again; from then ' +
               'on pasting a fresh copy of the script cannot lose it. See “Step 3 · Switch on ' +
               'sign-in” in the hub’s README.');
  } else if (!/\.apps\.googleusercontent\.com$/.test(cid)) {
    put('❌  CLIENT_ID does not look like a Client ID — it should end ' +
               '.apps.googleusercontent.com. This looks like something else was pasted in.');
  } else {
    put('✅  sign-in is set up (…' + cid.slice(-32) + ')' +
               (CLIENT_ID ? '' : ' — remembered from an earlier paste, the line above is empty'));
    put('•  the SAME id must also be googleClientId in every lab\'s js/config.js (Bio English Lab\'s too) ' +
               'and in the hub\'s js/local.js, or that page can never record or read anything.');
  }

  if (openOk) {
    put('•  students imported: ' + Math.max(0, _sheet_(T_STUDENTS).getLastRow() - 1), 'sheet');
    /* built = live: its questions are counted in LABS. Every lab has a tab from the first Tidy up, so counting tabs
       always said 20 of 20 (labs-script-025, 1 Oct 2026). */
    var built = LABS.filter(function (l) { return (l.questions || 0) > 0; }).length;
    put('•  labs built so far: ' + built + ' of ' + LABS.length +
               (built < LABS.length ? ' (the others already have a tab and a Students column, empty until the lab is built)' : ''), 'sheet');
  }

  /* The two newer addresses. Both are typed by hand, both are easy to confuse with a spreadsheet
     link, and both fail quietly when wrong — the tab that needs one only says it is missing — so say so here. */
  sec = 'tracker';
  var rawTracker = String(_keptSetting_(TRACKER_APP_URL, 'TRACKER_APP_URL') || '').trim();
  if (!rawTracker) {
    put('•  the Students tab cannot open trackers yet: TRACKER_APP_URL is empty. It wants the /exec address of ' +
               'one of your REFLECTION deployments — not a spreadsheet link.');
  } else if (!_trackerAppUrl_()) {
    put('❌  TRACKER_APP_URL is not a web-app address, so the Students tab cannot open trackers. ' +
               'It must be the reflection system\u2019s /exec address (https://script.google.com/…/exec). ' +
               'What is there now starts "' + rawTracker.slice(0, 44) + '…" — that looks like a ' +
               'spreadsheet, which is TRACKER_ID\u2019s job, not this one.');
  } else {
    put('✅  the Students tab can open each pupil’s tracker.');
  }
  sec = 'homework';
  var rawHub = String(_keptSetting_(HUB_URL, 'HUB_URL') || '').trim();
  if (!rawHub) {
    put('•  Set homework cannot list the labs’ stations yet (Bio English sets still work): HUB_URL is empty; it wants your hub\u2019s address, usually a ' +
               'sub-folder such as https://…/biology-hub');
  } else {
    var manOk = false;
    try { manOk = !!_manifest_(); } catch (e) {}
    put(manOk
      ? '✅  Set homework can read the station list from ' + rawHub
      : '❌  the station list could not be read from ' + rawHub + '/js/data/stations.json — open ' +
        'that address in a browser. If it does not load, HUB_URL is wrong (a GitHub Pages project ' +
        'site usually sits in a sub-folder), or the site has not been published since the list was built.');
  }

  /* The record card on the hub. Optional, so silence here is not a fault — but if it IS
     filled in, it is worth proving the workbook opens and the cohort tabs are there,
     because the card's own way of failing is a quiet "could not check just now" that says
     nothing about which of the two is wrong. */
  sec = 'tracker';
  var tid = _trackerId_();
  if (!tid) {
    put('•  the record card on the hub is off. To switch it on, type TRACKER_ID and ' +
               'SCHOOL_DOMAIN into the two lines near the top of this script (or add them in ' +
               'Project Settings ▸ Script Properties), then run this check again.');
  } else {
    var tOk = false, tName = '', cohorts = [], tRows = 0, unfRows = -1;
    try {
      var twb = SpreadsheetApp.openById(tid);
      tName = twb.getName(); tOk = true;
      twb.getSheets().forEach(function (sh) {
        if (sh.getName() === 'Unfinished reflections') { unfRows = Math.max(0, sh.getLastRow() - 1); return; }
        if (!/^Class of \d{4}$/.test(sh.getName())) return;
        cohorts.push(sh.getName());
        tRows += Math.max(0, sh.getLastRow() - 1);
      });
    } catch (e) {}
    if (!tOk) {
      put('❌  the record card is on, but TRACKER_ID will not open. It should be the ' +
                 'long string from the "Student Progress Tracker" address, between /d/ and ' +
                 '/edit, and this account must be able to open it.');
    } else if (!cohorts.length) {
      put('❌  “' + tName + '” opens, but it has no "Class of ____" tabs. That is the ' +
                 'shape of the Student Progress Tracker — so this is almost certainly an ' +
                 'assessment\'s own spreadsheet pasted in by mistake. The card must point at ' +
                 'the tracker: one assessment\'s spreadsheet knows about that test and no ' +
                 'other, and goes stale the day you make the next one.');
    } else {
      put('✅  the record card can read “' + tName + '” — ' + cohorts.join(', ') +
                 ' (' + tRows + ' finished student-assessment row' + (tRows === 1 ? '' : 's') + ')');
      put(unfRows < 0
        ? '•  no "Unfinished reflections" tab yet — it appears the first time a student submits a ' +
          'reflection incomplete in a spreadsheet running the updated reflection code.'
        : '•  "Unfinished reflections": ' + unfRows + ' row' + (unfRows === 1 ? '' : 's') +
          ' — counted on the card as unfinished, never as assessments done.');
      var dom = _schoolDomain_();
      put(dom ? '•  school accounts: any address at ' + dom + ' or under it — staff at …@' + dom +
                       ', pupils at …@<something>.' + dom
                     : '•  SCHOOL_DOMAIN is empty, so somebody signing in with a personal ' +
                       'account is told "nothing recorded yet" rather than which account to use.', 'signin');
    }
  }

  /* The teacher page. Off until it is set up, and then its three parts are checked apart. */
  sec = 'teachers';
  var tpUrl = _teacherPageUrl_(), tpTab = openOk ? _ss_().getSheetByName(T_LINKS) : null;
  if (!tpUrl && !tpTab && !String(_keptSetting_(TEACHER_PAGE_URL, 'TEACHER_PAGE_URL') || '')) {
    put('•  the teacher page is off. 🧪 Biology Labs ▸ 👥 Teacher page: teachers and addresses sets it up.');
  } else {
    put(tpUrl ? '✅  teacher page address is set'
                     : '❌  TEACHER_PAGE_URL is empty or is not a web-app /exec address — see 👥 Teacher page: teachers and addresses');
    put('•  teachers who can open it: you (' + (_owner_() || 'the owner') + ')' +
               (_teacherEmails_().length ? ' and ' + _teacherEmails_().length + ' more' : ' only'));
    /* which of them can also open THIS spreadsheet to edit it (2 Oct 2026): the page needs no such access, the menu does */
    if (openOk && _teacherEmails_().length) {
      try {
        var ta = _teacherAccess_(), tn = ta.can.length + ta.cannot.length;
        if (ta.known && tn) put(ta.cannot.length
          ? '•  ' + ta.can.length + ' of the ' + tn + ' teachers on the list can edit this spreadsheet. 🧪 Biology Labs ▸ 🤝 Let the teachers on the list edit this spreadsheet… gives it to the other ' + ta.cannot.length + '.'
          : '✅  ' + (tn === 1 ? 'the teacher on the list can' : 'all ' + tn + ' teachers on the list can') + ' edit this spreadsheet');
      } catch (e) {}
    }
    var tpLinks = 0;
    try { tpLinks = _teacherLinksRaw_().length; } catch (e) {}
    put(tpTab ? '•  links on it: ' + tpLinks : '❌  no “' + T_LINKS + '” tab — 🔗 Add or remove links on the teacher page makes it');
  }
  sec = 'homework';
  /* Bio English Lab: its set list comes from the public site, so an unreachable site means
     English homework cannot be scored — worth saying, never a fault in the labs. */
  var enMan = null;
  try { enMan = _englishManifest_(); } catch (e) {}
  put(enMan ? '✅  Bio English Lab: its ' + (enMan.sets || []).length + ' sets can be read'
                   : '❌  Bio English Lab: ' + ENGLISH_URL + '/data/sets.json could not be read, so English homework cannot be scored just now');
  /* the Write-Up Lab the same way (3 Oct 2026) */
  var wuMan = null;
  try { wuMan = _writeupManifest_(); } catch (e) {}
  put(wuMan ? '✅  Write-Up Lab: its ' + (wuMan.parts || []).length + ' parts can be read'
                   : '❌  Write-Up Lab: ' + WRITEUP_URL + '/data/parts.json could not be read, so Write-Up homework cannot be scored just now');
  var dailyOn = false;
  try { dailyOn = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'sendDueSummaries'; }); } catch (e) {}
  put(dailyOn ? '✅  the due-date email goes out every morning'
                     : '•  the due-date email is off. 📬 in this menu switches it on.');
  /* Homework reminders (1 Oct 2026): the 15-minute check, started here if some homework wants it and it is missing,
     and the Classroom permission the reminders need. Said plainly, because a missing permission fails quietly. */
  var remWant = false, remOn = false, remNew = false;
  try {
    var hwTab = openOk ? _ss_().getSheetByName(T_HOMEWORK) : null;
    if (hwTab && hwTab.getLastRow() > 1) remWant = _hwRemindLeft_(Date.now());   /* 10 Oct 2026: only while a reminder is still to come */
  } catch (e) {}
  try { remOn = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'sendHomeworkReminders'; }); } catch (e) {}
  if (remWant && !remOn) remOn = remNew = _hwReminderTrigger_();
  put(remOn ? '✅  homework reminders: checked every 15 minutes' + (remNew ? ' (started just now)' : '')
           : remWant ? '❌  some homework has reminders switched on, but the 15-minute check could not be started. Run this check again; if it says the same, open Triggers (the clock in the left sidebar of the Apps Script editor) and see whether sendHomeworkReminders is there.'
           : '•  homework reminders: none waiting. The 15-minute check starts by itself when homework is posted in Google Classroom with “Remind pupils who have not finished” ticked, and stops when no reminder is left to send.');
  /* the due-date record (19 Nov 2026): one timer, set here (again) for the soonest due time still to come */
  var snapNext = openOk ? _hwSnapTrigger_() : 0;
  put(snapNext > 0 ? '✅  homework by the due date: what each student has done is written down at each due time; the next is ' + _hwWhen_(snapNext)
     : snapNext === 0 ? '•  homework by the due date: no homework is still to come, so nothing waits to be written down'
     : '❌  homework by the due date: its timer could not be set. Run this check again; until it is set, “By the due date” counts each part finished by the due time.');
  if (clsOk) {
    var annOk = _hwAnnounceAllowed_();
    put(annOk === true ? '✅  the reminders can be posted: Google Classroom announcements are allowed'
      : annOk === false ? '❌  the reminders CANNOT be posted: Google has not been allowed to post Classroom announcements for this script. ' +
                          'In the Apps Script editor, choose checkSetup in the list at the top and press ▶ Run. On Google’s screen, tick ' +
                          'Select all (or the line about announcements in Google Classroom) and press Allow. Then run this check again: this line turns ✅.'
      : '•  whether Google Classroom announcements are allowed (for the reminders) could not be checked here.');
  }
  if (openOk) put(_tzLine_(), 'sheet');
  try { put(_hubReadyLine_(), 'hub'); } catch (e) {}
  sec = 'jobs';
  /* 10 Oct 2026, the job engine: the script's storage (Google's 500 KB a script), a job that stopped itself for today, and
     a job that stopped part way with no run to carry it on */
  var jst = _jeStore_();
  if (jst) {
    put((jst.level === 'ok' ? '✅  ' : jst.level === 'warn' ? '⚠️  ' : '❌  ') + _jeStoreLine_(jst) +
      (jst.level === 'full' ? ' 🎨 Tidy up and the import will not start until there is room: tell Daniel.' : jst.level === 'warn' ? ' At 95 % they will not start: tell Daniel.' : ''));
    _jeStoreNotify_(jst);
  }
  Object.keys(JE_KINDS).forEach(function (k) {
    var jsk = _jeState_(k), js2 = _jeStatus_(k);
    if (jsk.day === _jeToday_() && jsk.braked) put('⛔  ' + JE_KINDS[k].title + ' stopped itself for today: ' + jsk.braked);
    if (js2.state === 'stopped') put('⚠️  ' + JE_KINDS[k].title + ' stopped part way (' + js2.how + '): ' + _jeNeverCame_(js2.at) + '. ' + _jePressAgain_(k));
  });
  _setupShow_(bucket);
}

/* 🩺 The set-up check, shown (21 Oct 2026, Daniel: "it all looks the same and it's very hard to read what is what … so it's
   easier to understand for the reader and someone that has very little understanding and runs the check"). The same
   sentences (checkSetup puts each into its part), in a window: at the top whether anything needs doing and where; then each
   part under its own heading, with a word on what it is for, each sentence with its mark (✓ working, ! worth a look,
   ✕ needs doing, i a note) and its subject in bold. "Copy the report" copies the same text as plain lines, as the old
   message box showed it. Where Google gives no window (or refuses this one), that plain text in a message box, as before. */
var SETUP_PARTS = [
  ['sheet', 'This spreadsheet', 'Where the pupils’ work from the labs is saved.'],
  ['signin', 'Signing in', 'Without these, nothing a pupil does in a lab is saved, or read back on another computer.'],
  ['classroom', 'Google Classroom', 'For importing your classes and posting homework.'],
  ['homework', 'Homework', 'Setting homework, the due-date e-mail and the reminders to pupils.'],
  ['tracker', 'Pupils’ trackers and the record card', 'Each pupil’s tracker, and the record card they see on the Biology Hub.'],
  ['teachers', 'The teacher page', 'The page where you and the other teachers see the pupils’ work.'],
  ['hub', 'The Biology Hub’s cards', 'The test, reflection and feedback cards pupils see when they sign in to the Biology Hub.'],
  ['jobs', 'Storage and long jobs', 'The script’s own storage, and the jobs that carry on by themselves.']
];
var SETUP_REMEMBER = 'Remember: editing this script changes nothing until Deploy ▸ Manage deployments ▸ pencil ▸ New version ▸ Deploy, on each of your deployments.';

function _setupShow_(bucket) {
  var ui = SpreadsheetApp.getUi(), plain = _setupPlain_(bucket);
  try { ui.showModalDialog(HtmlService.createHtmlOutput(_setupHtml_(bucket, plain)).setWidth(780).setHeight(680), 'Biology Labs — set-up check'); }
  catch (e) { ui.alert('Biology Labs — set-up', plain, ui.ButtonSet.OK); }
}
/* the plain text: each part's heading, then its sentences */
function _setupPlain_(bucket) {
  var out = [];
  SETUP_PARTS.forEach(function (p) {
    var items = bucket[p[0]] || [];
    if (!items.length) return;
    out.push('— ' + p[1] + ' —');
    items.forEach(function (t) { out.push(t); });
  });
  out.push(SETUP_REMEMBER);
  return out.join('\n\n');
}
/* a sentence's mark, from the sign it starts with */
function _setupLevel_(t) {
  var s = String(t);
  return /^(❌|⛔)/.test(s) ? 'bad' : /^⚠/.test(s) ? 'warn' : /^✅/.test(s) ? 'ok' : 'note';
}
function _setupHtml_(bucket, plain) {
  var esc = function (x) {
    return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  };
  var MARK = { ok: '✓', warn: '!', bad: '✕', note: 'i' };
  var count = { ok: 0, warn: 0, bad: 0, note: 0 }, look = [], parts = '';
  SETUP_PARTS.forEach(function (p, i) {
    var items = bucket[p[0]] || [];
    if (!items.length) return;
    var n = { ok: 0, warn: 0, bad: 0, note: 0 }, lis = '';
    items.forEach(function (t) {
      var lv = _setupLevel_(t);
      n[lv]++; count[lv]++;
      var s = String(t).replace(/^(✅|❌|⛔|⚠️|⚠|•)\s*/, '');
      s = s.charAt(0).toUpperCase() + s.slice(1);
      var h = esc(s), m = h.match(/^([^:(—]{2,48}?)(:|\s—)\s/);
      if (m) h = '<b>' + m[1] + '</b>' + h.slice(m[1].length);
      h = h.replace(/https:\/\/[^\s<]*[^\s<.,;:)]/g, function (u) { return '<a href="' + u + '" target="_blank" rel="noopener">' + u + '</a>'; });
      lis += '<li class="' + lv + '"><span class="mark ' + lv + '">' + MARK[lv] + '</span><span class="txt">' + h + '</span></li>';
    });
    if (n.bad || n.warn) look.push('<a href="#p' + i + '">' + esc(p[1]) + '</a>');
    var chip = n.bad ? '<span class="chip bad">' + n.bad + (n.bad === 1 ? ' needs' : ' need') + ' doing</span>'
             : n.warn ? '<span class="chip warn">' + n.warn + ' worth a look</span>'
             : n.ok ? '<span class="chip ok">working</span>' : '';
    parts += '<section id="p' + i + '"><h2>' + esc(p[1]) + ' ' + chip + '</h2><p class="what">' + esc(p[2]) + '</p><ul>' + lis + '</ul></section>';
  });
  var v = count.bad ? 'bad' : count.warn ? 'warn' : 'ok';
  var verdict = count.bad ? count.bad + (count.bad === 1 ? ' thing needs' : ' things need') + ' doing'
              : count.warn ? 'Working, and ' + count.warn + (count.warn === 1 ? ' thing is' : ' things are') + ' worth a look'
              : 'Everything is working';
  return '<!doctype html><html><head><meta charset="utf-8"><base target="_top"><style>' +
    '*{box-sizing:border-box}body{margin:0;font:14px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;color:#1f2328;background:#fff}' +
    '.top{padding:16px 22px 12px;background:#f6f8fa;border-bottom:1px solid #d0d7de}' +
    '.verdict{display:flex;align-items:center;gap:10px;font-size:18px;font-weight:600}.verdict.ok{color:#1a7f37}.verdict.warn{color:#9a6700}.verdict.bad{color:#cf222e}' +
    '.where{margin:4px 0 0 34px;color:#57606a}.where a{color:#0969da;font-weight:600}' +
    '.key{margin:10px 0 0 34px;color:#57606a;font-size:12.5px;display:flex;flex-wrap:wrap;gap:4px 14px}.key>span{display:inline-flex;align-items:center;gap:6px}' +
    'main{padding:4px 22px 90px}section{margin-top:18px}h2{font-size:15.5px;margin:0;display:flex;align-items:center;gap:10px}' +
    '.what{margin:2px 0 8px;color:#57606a;font-size:13px}ul{list-style:none;margin:0;padding:0;border:1px solid #d0d7de;border-radius:8px;overflow:hidden}' +
    'li{display:flex;gap:12px;padding:9px 14px;border-top:1px solid #eaeef2}li:first-child{border-top:0}li.bad{background:#ffebe9}li.warn{background:#fff8c5}' +
    '.txt{overflow-wrap:anywhere}.txt a{color:#0969da}' +
    '.mark{flex:none;width:22px;height:22px;border-radius:50%;display:inline-grid;place-items:center;color:#fff;font-size:12.5px;font-weight:700;margin-top:0}' +
    '.mark.ok{background:#1a7f37}.mark.warn{background:#bf8700}.mark.bad{background:#cf222e}.mark.note{background:#8c959f;font-style:italic;font-family:Georgia,serif}' +
    '.chip{font-size:12px;font-weight:600;padding:1px 9px;border-radius:999px}.chip.ok{background:#dafbe1;color:#1a7f37}.chip.warn{background:#fff8c5;color:#7d4e00}.chip.bad{background:#ffebe9;color:#cf222e}' +
    'footer{position:fixed;left:0;right:0;bottom:0;background:#fff;border-top:1px solid #d0d7de;padding:10px 22px;display:flex;align-items:center;gap:10px}' +
    '.remember{flex:1;color:#57606a;font-size:12.5px}button{font:inherit;font-weight:600;padding:7px 14px;border-radius:6px;border:1px solid #d0d7de;background:#f6f8fa;color:#1f2328;cursor:pointer}' +
    'button.go{background:#1f883d;border-color:#1f883d;color:#fff}#said{color:#1a7f37;font-size:12.5px}' +
    'textarea{width:100%;height:160px;margin-top:14px;font:12px/1.4 ui-monospace,Menlo,monospace}' +
    '</style></head><body>' +
    '<div class="top"><div class="verdict ' + v + '"><span class="mark ' + v + '">' + MARK[v] + '</span>' + esc(verdict) + '</div>' +
    '<div class="where">' + (look.length ? 'Look at: ' + look.join(' · ') : 'Nothing needs doing. The notes (i) say how things are set up.') + '</div>' +
    '<div class="key"><span><span class="mark ok">✓</span>working</span><span><span class="mark warn">!</span>worth a look</span>' +
    '<span><span class="mark bad">✕</span>needs doing</span><span><span class="mark note">i</span>a note: nothing to do</span></div></div>' +
    '<main>' + parts + '<textarea id="plain" readonly hidden>' + esc(plain) + '</textarea></main>' +
    '<footer><span class="remember">' + esc(SETUP_REMEMBER) + '</span><span id="said"></span>' +
    '<button onclick="copyPlain()">Copy the report</button><button class="go" onclick="google.script.host.close()">Close</button></footer>' +
    '<script>function copyPlain(){var t=document.getElementById("plain"),s=document.getElementById("said"),ok=false;t.hidden=false;t.focus();t.select();' +
    'try{ok=document.execCommand("copy")}catch(e){}s.textContent=ok?"Copied. Paste it wherever you need it.":"Select the text below and copy it (⌘C or Ctrl+C).";' +
    'if(ok)t.hidden=true;}</script></body></html>';
}
/* 🩺 The zone every due time and the reminders' night hours are read in (_tz_: the spreadsheet's own, File ▸ Settings,
   before the script's). 2 Oct 2026: the paste list asked the teacher to look this up by hand, and the script's zone
   (appsscript.json) is the one that is easy to look at by mistake. The line says which zone is used; it is ❌ when the
   spreadsheet has none, or when the two differ (then one of them is not the school's). Read straight from the
   spreadsheet, not from _tz_'s kept answer. Never throws. */
function _tzLine_() {
  var sheet = '', script = '';
  try { sheet = String(_ss_().getSpreadsheetTimeZone() || ''); } catch (e) {}
  try { script = String(Session.getScriptTimeZone() || ''); } catch (e) {}
  if (!sheet) return '❌  the spreadsheet has no time zone, so due times and the reminders’ night hours (22:00–07:00) are read in ' +
    (script ? 'the script’s, ' + script : 'UTC') + '. In the spreadsheet, open File ▸ Settings ▸ Time zone and choose your school’s. Then run this check again.';
  if (script && script !== sheet) return '❌  the spreadsheet’s time zone is ' + sheet + ', but the script’s is ' + script +
    '. Due times and the reminders’ night hours (22:00–07:00) are read in the spreadsheet’s. If ' + sheet + ' is not your school’s time zone, ' +
    'change it in the spreadsheet: File ▸ Settings ▸ Time zone. If it is, change the script’s instead: Apps Script editor ▸ Project Settings ▸ Time zone. Then run this check again.';
  return '✅  times are read in ' + sheet + ' (the spreadsheet’s time zone)';
}

/* ============================================================
   5. The tabs, and making them readable
   ============================================================ */
/* Everything the spreadsheet needs, in the right order, as a list of short STEPS (_buildSteps_), each safe to run again: it
   creates only what is missing and never touches what is in the cells. Tidy up and the end of an import run them as a job,
   a step at a time (_buildRun_), so importing a class leaves the whole spreadsheet built, dressed and up to date, and
   Google's six minutes can stop a step but never leave the spreadsheet half done: the step is done again a minute later
   (9 Oct 2026, Daniel: a long job must never stop half-way). */
/* The steps, in order: the tabs, the Students tab, a lab tab's rows each, the addresses, the other tabs, the buttons,
   the formatting (the three main tabs, then each lab, then the rest), the progress, the order of the tabs. */
function _buildSteps_() {
  var s = ['tabs', 'students'];
  LABS.forEach(function (l, i) { s.push('seed:' + i); });
  s.push('emails', 'extra', 'buttons', 'style:main');
  LABS.forEach(function (l, i) { s.push('style:' + i); });
  s.push('style:more', 'dashboard', 'order');
  return s;
}
function _buildStep_(key, notes, st) {
  var keepSkip = _STYLE_SKIP_;
  _STYLE_SKIP_ = true;   /* inside Tidy up, a tab already formatted as it was is left (10 Oct 2026) */
  try { return _buildStepRun_(key, notes, st); } finally { _STYLE_SKIP_ = keepSkip; }
}
function _buildStepRun_(key, notes, st) {
  var m;
  if (key === 'tabs') {
    _step_('Checking the Setup, Labs and Students tabs…');
    _sheet_(T_SETUP);
    var labsSaid = _labsRows_(_sheet_(T_LABS));        /* written afresh from LABS every time (labs-script-019) */
    if (labsSaid) notes.push(labsSaid);
    _sheet_(T_STUDENTS);
  } else if (key === 'students') {
    _step_('Repairing the Students tab: repeated, unused and untidy columns…');
    _repairStudentSheet_().forEach(function (x) { notes.push(x); });   /* repeated, stray and dirty columns first */
    var added = _repairStudentColumns_();             /* a lab added since this sheet was built gets its column */
    if (added) notes.push(added + ' new lab column' + (added === 1 ? '' : 's') +
                          ' added to the Students tab.');
    var trail = _studentTrailColumns_(_sheet_(T_STUDENTS));   /* and a column added to the script since (Accommodation, 8 Oct 2026) */
    if (trail.length) notes.push('Added to the Students tab: ' + trail.join(', ') + '.');
  } else if ((m = /^seed:(\d+)$/.exec(key))) {        /* every lab: a tab, and a row per student */
    var l = LABS[+m[1]];
    if (!l) return;
    _step_('Giving everyone a row: ' + l.name + '  (' + (+m[1] + 1) + ' of ' + LABS.length + ')');
    if (_seedLab_(l, notes, st) === 'more') return 'more';
  } else if (key === 'emails') {
    _step_('Checking the addresses on every lab tab…');
    _repairLabEmails_().forEach(function (x) { notes.push(x); });
  } else if (key === 'extra') {
    var gone = _ss_().getSheetByName('Summary');
    if (gone && gone.getLastRow() < 2) _ss_().deleteSheet(gone);      /* the Students tab is the summary now */
    /* Make the teacher-facing tabs exist, rather than waiting for somebody to open the window that
       happens to create them. Tidy up is where a teacher expects the workbook to be put right, and a
       tab that only appears the first time a page is opened looks like it is missing. */
    _step_('Making the homework, Bio English and teacher tabs…');
    try { _ensureHomeworkTab_(); } catch (e) {}
    try { _englishSheet_(); } catch (e) {}
    try { _ensureTeacherTabs_(); } catch (e) {}
  } else if (key === 'buttons') {
    _step_('Putting the buttons back on the Setup tab…');
    _installButtons_();
  } else if (key === 'style:main') {
    _restyleMain_();
    if (_STUDENTS_NOT_STYLED_ && st) st.studentsNote = _STUDENTS_NOT_STYLED_;   /* a step of a job: kept for the end */
  } else if ((m = /^style:(\d+)$/.exec(key))) {
    _restyleLab_(+m[1]);
  } else if (key === 'style:more') {
    _restyleMore_();
  } else if (key === 'dashboard') {
    _step_('Working out everyone’s progress…');
    refreshDashboard();
    var said = _STUDENTS_NOT_STYLED_ || (st && st.studentsNote) || '';
    if (said) { notes.push(said); if (st) st.studentsNote = said; }
  } else if (key === 'order') {
    _step_('Putting the tabs in syllabus order…');
    _orderTabs_();                     /* the teacher tabs first, then the labs in LABS order */
  }
}
/* Runs the steps from st.i (st: { i, notes, tries }, kept by the job between pieces). budgetMs 0 = no budget; else no step
   is begun after it, and false comes back (the job carries on later from st.i). A step is counted BEFORE it runs, so a
   step Google stopped twice is passed over and named (it would else be tried for ever). A busy lock (pupils saving) does
   not count: the step waits for the next piece. save() keeps st. */
var BUILD_BUSY = 'build: busy';
/* 10 Oct 2026 (Daniel: "they must finish"): a part is begun only when the time left in this run fits the slowest part so
   far (with room to spare), so Google's 6 minutes never stop one half way; the first part of a run always begins (it has
   the whole run). A part that is long by nature (the rows of pupils who left) stops itself at st.deadline between two
   short batches and says 'more': the next run goes on from what is left. A part Google still stops (it should not
   happen) is begun again at the start of the next run, with the whole run to itself; only after BUILD_MAX_TRIES such runs
   is it passed over — every other part is still done — and named in the last words (⚠️), never in silence. */
var BUILD_HARD_MS = 5 * 60 * 1000 + 15 * 1000, BUILD_FIRST_GUESS_MS = 20 * 1000, BUILD_MAX_TRIES = 4;
/* eng (10 Oct 2026, the job engine): { kind, job } — ⏹ Stop is looked for before each part (the run returns false; the
   caller ends the job in words), and a part finished, passed over, or done in part ('more') counts as progress */
function _buildRun_(st, t0, budgetMs, save, eng) {
  var steps = _buildSteps_();
  st.i = st.i || 0; st.notes = st.notes || []; st.tries = st.tries || {};
  st.deadline = budgetMs ? t0 + BUILD_HARD_MS - 30 * 1000 : 0;
  st.busyStop = false;   /* set when pupils' saves held the lock: the job counts the stop as a wait (_jeBusyWait_) */
  var began = 0;
  var moved = function () { if (eng) _jeProgress_(eng.kind); };
  while (st.i < steps.length) {
    if (eng && _jeStopWords_(eng.kind, eng.job)) return false;
    var el = Date.now() - t0;
    if (budgetMs && began && (el > budgetMs || el + 1.25 * Math.max(st.slow || 0, BUILD_FIRST_GUESS_MS) > BUILD_HARD_MS)) return false;
    var key = steps[st.i];
    if ((st.tries[key] || 0) >= BUILD_MAX_TRIES) {
      st.notes.push('Google stopped one part of the work ' + BUILD_MAX_TRIES + ' times, each time with a whole run to itself (' + _buildStepName_(key) + '): tick 🎨 Tidy up again to finish it; if it stops there again, tell Daniel.');
      st.partly = true;
      delete st.tries[key]; st.i++; save(); moved();
      continue;
    }
    st.tries[key] = (st.tries[key] || 0) + 1; save();
    began++;
    var s0 = Date.now(), r;
    try { r = _buildStep_(key, st.notes, st); }
    catch (e) {
      if (String((e && e.message) || e) === BUILD_BUSY) { st.tries[key]--; st.busyStop = true; save(); return false; }
      st.notes.push('One part of the work did not finish (' + _buildStepName_(key) + '): ' + String((e && e.message) || e).slice(0, 160));
      st.partly = true;
    }
    if (r === 'more') { st.tries[key]--; save(); moved(); return false; }   /* part done, the rest in the next run (progress made: not a try) */
    var took = Date.now() - s0;
    if (took > (st.slow || 0)) st.slow = took;
    delete st.tries[key]; st.i++;
    if (budgetMs) st.notes = _capNotes_(st.notes);   /* a job is kept in one Script Property (9 KB) */
    save(); moved();
  }
  return true;
}
/* A job's notes, kept small: each at most 400 characters, all together about 2,000 (a Korean name is 3 bytes in a
   Script Property's 9 KB), the rest counted. A part that did not finish is named first, never cut. */
function _capNotes_(notes) {
  var first = function (n) { return /^(One part of the work did not finish|Google stopped one part of the work)/.test(n); };
  var all = (notes || []).map(function (n) { n = String(n); return n.length > 400 ? n.slice(0, 397) + '…' : n; });
  var out = all.filter(first).concat(all.filter(function (n) { return !first(n) && !/^…and \d+ more notes?\.$/.test(n); }));
  var more = 0; (notes || []).forEach(function (n) { var m = /^…and (\d+) more notes?\.$/.exec(String(n)); if (m) more += +m[1]; });
  var keep = [], total = 0;
  for (var i = 0; i < out.length; i++) {
    if (!first(out[i]) && total + out[i].length > 2000) { more += out.length - i; break; }
    keep.push(out[i]); total += out[i].length;
  }
  if (more) keep.push('…and ' + more + ' more note' + (more === 1 ? '' : 's') + '.');
  return keep;
}
function _buildStepName_(key) {
  var m = /^(seed|style):(\d+)$/.exec(key);
  if (m) return (m[1] === 'seed' ? 'the rows of ' : 'the formatting of ') + ((LABS[+m[2]] || {}).name || key);
  return ({ tabs: 'the Setup, Labs and Students tabs', students: 'the Students tab', emails: 'the addresses on the lab tabs',
            extra: 'the homework, Bio English and teacher tabs', buttons: 'the buttons', 'style:main': 'the formatting of the main tabs',
            'style:more': 'the formatting of the other tabs', dashboard: 'everyone’s progress', order: 'the order of the tabs' })[key] || key;
}

/* ── One engine for the jobs that carry on by themselves (10 Oct 2026, afternoon) ──
   Daniel, 10 Oct 2026, after the trigger-time check found jobs that could start again every 8 minutes all day: "go ahead
   with the shared engine and the fixes … notifications for when the … script storage … has been reached or is going to
   be reached … if two functions should not run at the same time … a mechanism to prevent that, or … that warns the
   teachers." Google gives an account a daily allowance of trigger time (6 hours on Google Workspace, 90 minutes on a
   Gmail account) shared by ALL its scripts; when it is used up every trigger fails until the next day. 🎨 Tidy up (tidy)
   and 👥 the Classroom import (imp) now go through these functions, as the Test System's jobs do (its v4.42):
   • one piece at a time: a lease in Script Property JE_<kind> (taken under the script lock; a piece that began more than
     7 minutes ago is over, since Google stops any run at 6);
   • two triggers whenever work is left: the next run a minute out AND a safety run 8 minutes out (a hand-over used to keep
     the next one only, so a next run that died at its start left the job with none, "Paused" for ever);
   • runs that finish nothing are counted: a part is passed over after its own tries (4); after JE_NO_PROGRESS_MAX (6) runs
     in a row that finished nothing the job stops and says why; JE_ERRORS_MAX (3) errors in a row that a piece catches stop
     it at once; a wait for another job is counted apart, 2 hours at most;
   • a brake per job per day: more than JE_DAY_RUNS_MAX runs, or JE_DAY_MS_MAX of run time, and it stops itself for the day,
     says so (its line, the next press, 🩺 Check the set-up) and emails the spreadsheet's owner once;
   • ⏹ Stop, in the job's window (Tidy up's, the import's): the job ends after the part it is on and says what was done;
   • one heavy job at a time (_jeBusyWith_): Tidy up, an import and 📊 Refresh everyone's progress refuse to start while
     another runs, and say what runs, who began it, when and how far it is;
   • the script's storage (500 KB of Script Properties, Google's limit): from 80 % 🩺 and every press say how full it is
     and what fills it, and the owner is emailed once a day; from 95 % no job starts.
   gastest's "— the job engine —" tests prove it. */
var JE_NEXT_MS = 60 * 1000, JE_SAFETY_MS = 8 * 60 * 1000, JE_DEAD_MS = 7 * 60 * 1000;
var JE_NO_PROGRESS_MAX = 6, JE_ERRORS_MAX = 3, JE_BUSY_MAX = 150, JE_WAIT_MAX_MS = 2 * 60 * 60 * 1000;
var JE_DAY_RUNS_MAX = 150, JE_DAY_MS_MAX = 120 * 60 * 1000;
var JE_STORE_LIMIT = 500 * 1024, JE_STORE_WARN = 0.8, JE_STORE_FULL = 0.95;
var JE_ONEGO_CACHE = 'JE_ONEGO', JE_MAILED_KEY = 'JE_MAILED';
/* The jobs. load(): the record (null when none); end(job, words): it ends with these words first (what was done after
   them, said where its teacher looks); how(job): how far it is. */
var JE_KINDS = {
  tidy: { title: '🎨 Tidy up', fn: 'continueTidyUp_',
          load: function () { return _tidyJob_(); }, end: function (job, w) { return _tidyEnd_(job, w); },
          how: function (job) { return (job.i || 0) + ' of ' + _buildSteps_().length + ' parts done'; } },
  imp:  { title: '🎓 Import students from Classroom', fn: 'continueBatchImport_',
          load: function () { return _importJob_(); }, end: function (job, w) { return _importEnd_(job, w); },
          how: function (job) { return Math.min(job.i || 0, (job.sels || []).length) + ' of ' + (job.sels || []).length + ' classes done' + (job.phase === 'finish' ? ', building the tabs' : ''); } },
  /* 20 Nov 2026, §cohort-archive: a finished year group copied to the hidden 🗄️ tabs, then taken out of the live ones */
  arch: { title: '🗄️ Archive a finished year group', fn: 'continueCohortArchive_',
          load: function () { return _arcJob_(); }, end: function (job, w) { return _arcEnd_(job, w, false); },
          how: function (job) { return _arcHow_(job); } }
};
var _JE_TOK_ = {}, _JE_BEGAN_ = {};   /* this run's lease of each job, and when its piece began */
function _jeToday_() { return Utilities.formatDate(new Date(Date.now()), _tz_(), 'yyyyMMdd'); }
function _jeHHMM_(ms) { return Utilities.formatDate(new Date(ms), _tz_(), 'HH:mm'); }
function _jeWho_() {
  var e = ''; try { e = Session.getActiveUser().getEmail(); } catch (x) {}
  if (!e) { try { e = Session.getEffectiveUser().getEmail(); } catch (x2) {} }
  return String(e || '');
}
function _jeState_(kind) {
  try { var o = JSON.parse(PropertiesService.getScriptProperties().getProperty('JE_' + kind) || 'null'); if (o && typeof o === 'object') return o; }
  catch (e) {}
  return {};
}
function _jeSaveState_(kind, st) {
  try { PropertiesService.getScriptProperties().setProperty('JE_' + kind, JSON.stringify(st)); return true; } catch (e) { return false; }
}
/* A new job's own fields: who began it and when (for a refusal's words). */
function _jeStamp_(job) { job.by = job.by || _jeWho_(); job.began = job.began || Date.now(); return job; }
/* Made new before the old ones go: one trigger per delay, then every other trigger of the job removed. True when the FIRST
   was set (the safety at a piece's start, the next at a hand-over); a refusal of all of them leaves the old ones. */
function _jeTriggers_(kind, delays) {
  var fn = JE_KINDS[kind].fn, keep = [], first = false;
  delays.forEach(function (ms, i) {
    try {
      var t = ScriptApp.newTrigger(fn).timeBased().after(ms).create();
      var id = null; try { id = t.getUniqueId(); } catch (e) {}
      keep.push(id || t); if (i === 0) first = true;
    } catch (e) { try { Logger.log('_jeTriggers_ (' + kind + ', ' + ms + ' ms): ' + e); } catch (eL) {} }
  });
  if (!keep.length) return false;
  try {
    ScriptApp.getProjectTriggers().forEach(function (t) {
      if (t.getHandlerFunction() !== fn) return;
      var id = null; try { id = t.getUniqueId(); } catch (e) {}
      if (keep.indexOf(id) < 0 && keep.indexOf(t) < 0) { try { ScriptApp.deleteTrigger(t); } catch (e2) {} }
    });
  } catch (e) {}
  return first;
}
function _jeTriggersClear_(kind) {
  var fn = JE_KINDS[kind].fn;
  try {
    ScriptApp.getProjectTriggers().forEach(function (t) {
      if (t.getHandlerFunction() === fn) { try { ScriptApp.deleteTrigger(t); } catch (e) {} }
    });
  } catch (e) {}
}
/* A piece begins. → { tok } to go on; { busy: true } when another piece holds the job (or the script lock was busy), or
   { wait: what } when another job goes first: the caller counts the wait (_jeBusyCount_) and hands on; { gone: true } when
   the job ended since this run loaded it (it does nothing); { stop: words } when the job must end now (⏹ Stop, the day's
   brake, runs that finish nothing). */
function _jePieceBegin_(kind, job) {
  // a wait or a busy lock looks at the job again first (the reflection's engine check, 10 Oct: ⏹ Stop could end the job while
  // this run waited for the lock; the run then saved the copy it had loaded and the job came back)
  var earlier = _jeEarlier_(kind, job);
  if (earlier) return _jeStillThere_(kind, job) ? { wait: earlier } : { gone: true };
  var lk = LockService.getScriptLock(), got = false, out = null, st = null, now = Date.now(), me = _jeOwner_(), foreign = false;
  try { lk.waitLock(20000); got = true; } catch (e) { got = false; }   /* the labs' way: waitLock throws when the lock stays busy */
  if (!got) return _jeStillThere_(kind, job) ? { busy: true } : { gone: true };
  try {
    // the job as it is NOW (the engine check, 10 Oct: ⏹ Stop could end it after this run loaded it and before the lease;
    // the run then wrote it back and carried on, while the window said "Stopped")
    var live = null; try { live = JE_KINDS[kind].load(); } catch (eLd) { live = null; }
    if (!live || live.id !== job.id) return { gone: true };
    st = _jeState_(kind);
    var today = _jeToday_();
    // a trigger left by another account while this job's own chain is alive (the reflection's engine check, 10 Oct: Google
    // lets no account see or remove another's triggers; a colleague's left-over trigger ran a piece of the next job and
    // handed on, and the job ran in two chains for its whole life): this run removes its own triggers and does nothing
    if (me && st.owner && st.owner !== me && st.id === job.id && _jeChainAlive_(st, now)) { foreign = true; return { gone: true }; }
    if (st.tok && st.id === job.id && now - (st.at || 0) < JE_DEAD_MS) return { busy: true };   // a piece is running
    if (st.day !== today) { st.day = today; st.runs = 0; st.ms = 0; st.braked = ''; }
    if (st.tok && st.at) st.ms = (st.ms || 0) + Math.min(now - st.at, 6 * 60 * 1000);   // a piece Google stopped: its time
    if (st.id !== job.id) { st.id = job.id; st.n = 0; st.errs = 0; st.err1 = ''; st.busy = 0; st.busySince = 0; }
    st.tok = ''; st.at = 0; st.due = 0; st.safe = 0; st.waitFor = '';
    var stop = _jeStopWords_(kind, job);
    if (!stop && !st.braked) {
      st.runs = (st.runs || 0) + 1;
      if (st.runs > JE_DAY_RUNS_MAX || (st.ms || 0) > JE_DAY_MS_MAX) { st.braked = _jeBrakeWords_(kind, st); _jeMailOnce_('brake_' + kind, '⛔ ' + JE_KINDS[kind].title + ' stopped itself for today', st.braked); }
    }
    if (!stop && st.braked) stop = st.braked;
    if (!stop && (st.n || 0) >= JE_NO_PROGRESS_MAX) {
      stop = '⚠️ Stopped: it began ' + st.n + ' times in a row without finishing anything' +
        (st.err1 ? ' (the error: ' + st.err1 + ')' : ' (Google stopped each run before it could finish one part)') +
        '. ' + _jePressAgain_(kind) + ' If it stops like this again, tell Daniel.';
    }
    if (!stop) {
      st.n = (st.n || 0) + 1;
      st.tok = String(now) + '_' + Math.random().toString(36).slice(2, 8); st.at = now;
    }
    if (!_jeSaveState_(kind, st) && !stop) {
      out = { stop: '⚠️ Stopped: Google would not keep where the job is (the script\'s storage is full). ' + _jeStoreLine_(_jeStore_()) };
    } else out = stop ? { stop: stop } : { tok: st.tok };
  } finally {
    try { lk.releaseLock(); } catch (eR) {}
    if (foreign) _jeTriggersClear_(kind);   // only this account's own: Google lets no account see another's
  }
  if (out.tok) {
    _JE_TOK_[kind] = out.tok; _JE_BEGAN_[kind] = now;
    // if Google stops this piece, the job goes on 8 minutes from now — noted only once Google has set it (the engine check:
    // noted before, a refused safety left the job "waiting" for 11 minutes with no trigger)
    if (_jeTriggers_(kind, [JE_SAFETY_MS])) _jeUpdate_(kind, function (s2) { if (s2.tok === out.tok) { s2.safe = now + JE_SAFETY_MS; s2.owner = me; } });
  }
  return out;
}
// The job is still the one this run loaded (not ended by ⏹ Stop, nor made new, since).
function _jeStillThere_(kind, job) {
  var live = null; try { live = JE_KINDS[kind].load(); } catch (e) { live = null; }
  return !!(live && live.id === job.id);
}
// The account whose triggers carry the job on (a trigger runs as its owner; a press, as the teacher who pressed).
function _jeOwner_() {
  var e = ''; try { e = Session.getEffectiveUser().getEmail(); } catch (x) {}
  return String(e || '').toLowerCase();
}
// The job's chain of triggers is alive: a piece is running, or its next run (or its safety run) is still to come.
function _jeChainAlive_(st, now) {
  return !!((st.tok && now - (st.at || 0) < JE_DEAD_MS) || now < Math.max(st.due || 0, st.safe || 0) + JE_NEXT_MS);
}
// The engine's own record of a job, changed under the script lock (the engine check: two runs rewriting it side by side put
// an old lease back). A run that already holds the lock just changes it; one that cannot have it within 5 s changes it all
// the same (a wrong count is better than none).
function _jeUpdate_(kind, fn) {
  var lk = null, mine = false;
  try { lk = LockService.getScriptLock(); if (!(lk.hasLock && lk.hasLock())) { lk.waitLock(3000); mine = true; } } catch (e) { mine = false; }
  try { var st = _jeState_(kind), r = fn(st); if (r !== false) _jeSaveState_(kind, st); return st; }
  finally { if (mine) { try { lk.releaseLock(); } catch (e2) {} } }
}
// The piece ends (in a finally): the lease given back, its time counted for the day's brake.
function _jePieceEnd_(kind) {
  var tok = _JE_TOK_[kind]; if (!tok) return;
  delete _JE_TOK_[kind];
  var began = _JE_BEGAN_[kind] || Date.now();
  _jeUpdate_(kind, function (st) {
    if (st.tok !== tok) return false;
    st.ms = (st.ms || 0) + Math.max(0, Date.now() - began);
    st.tok = ''; st.at = 0;
  });
}
// A unit was finished (or passed over by its own tries): the runs-without-progress count starts again.
function _jeProgress_(kind) {
  _jeUpdate_(kind, function (st) {
    if (!(st.n || st.errs || st.busy || st.busySince || st.waitFor)) return false;
    st.n = 0; st.errs = 0; st.err1 = ''; st.busy = 0; st.busySince = 0; st.waitFor = '';
  });
}
// Who goes first when two jobs meet: a job begun from an edit or a trigger (a trigger's) is never refused by a
// press, and two presses at the same moment can both pass the press's check. A heavy action that holds the one-go mark (📊
// Refresh everyone's progress) and a piece that is RUNNING always go first; between jobs waiting for their next run, the one begun
// earlier goes first and the other waits (never both: a tie lets both go). The engine check, 10 Oct: in the Test System a job
// brought back after it had stopped kept its old start time and ran beside another job's piece.
function _jeEarlier_(kind, job) {
  var og = _jeOneGoNow_();
  if (og && og.what !== kind) return og.title;
  var mine = job.began || 0;
  for (var k in JE_KINDS) {
    if (k === kind) continue;
    var s = _jeStatus_(k);
    if (s.state === 'running' || (s.state === 'waiting' && (s.began || 0) < mine)) return JE_KINDS[k].title;
  }
  return '';
}
// A run that did not begin (another piece held the job, the script lock was busy, or an earlier job ran): counted apart
// from runs without progress, and what it waits for is noted for its window. "" = try again; words = it has waited too
// long and stops.
function _jeBusyCount_(kind, what) {
  return _jeWaitedTooLong_(kind, what, false);
}
// This run began, then waited for something else (pupils' saves): not counted as a run without progress, but
// counted apart. "" = wait again; words = it has waited too long and stops.
function _jeBusyWait_(kind, what) {
  return _jeWaitedTooLong_(kind, what, true);
}
// A wait is limited in time (JE_WAIT_MAX_MS, or the job's own waitMax) and in runs (JE_BUSY_MAX): then the job stops.
function _jeWaitedTooLong_(kind, what, began) {
  var now = Date.now();
  // the job's id noted too: a job whose FIRST run waits had none yet, and its window could not say what it waits for
  var jid = null; try { var jw = JE_KINDS[kind].load(); jid = jw && jw.id; } catch (eJ) { jid = null; }
  var st = _jeUpdate_(kind, function (s) {
    if (jid && s.id !== jid) { s.id = jid; s.n = 0; s.errs = 0; s.err1 = ''; s.busy = 0; s.busySince = 0; s.due = 0; s.safe = 0; }
    if (began) s.n = Math.max(0, (s.n || 0) - 1);
    s.busy = (s.busy || 0) + 1; s.busySince = s.busySince || now; s.waitFor = what || 'the script to be free';
  });
  var max = (JE_KINDS[kind] && JE_KINDS[kind].waitMax) || JE_WAIT_MAX_MS;
  return (now - (st.busySince || now) > max || st.busy > JE_BUSY_MAX)
    ? '⚠️ Stopped: it waited ' + Math.round((now - (st.busySince || now)) / 60000) + ' minutes for ' + (what || 'the script to be free') +
      (/ to be free$/.test(what || 'the script to be free') ? '' : ' to finish') + ', and did not wait any longer. ' + _jePressAgain_(kind)
    : '';
}
// An error a piece caught outside a unit: counted; the JE_ERRORS_MAX-th in a row stops the job. "" = try again.
function _jeError_(kind, e) {
  var msg = String((e && e.message) || e).slice(0, 200);
  try { Logger.log('job ' + kind + ': ' + msg + (e && e.stack ? '\n' + e.stack : '')); } catch (eL) {}
  var st = _jeUpdate_(kind, function (s) { s.errs = (s.errs || 0) + 1; if (!s.err1) s.err1 = msg; });
  return st.errs >= JE_ERRORS_MAX
    ? '⚠️ Stopped: it went wrong ' + st.errs + ' times in a row (' + st.err1 + '). ' + _jePressAgain_(kind) + ' If it stops like this again, tell Daniel.'
    : '';
}
// Work is left: the next run a minute out and the safety run 8 minutes out. False when Google would not set the next
// one (the caller ends the job in words).
function _jeHandOn_(kind, ms) {
  var ok = _jeTriggers_(kind, [ms || JE_NEXT_MS, JE_SAFETY_MS]);
  if (ok) {   // only a run Google set is noted as due (noted when refused, the job looked alive with no trigger)
    var now = Date.now();
    var me = _jeOwner_();
    _jeUpdate_(kind, function (st) { st.due = now + (ms || JE_NEXT_MS); st.safe = now + JE_SAFETY_MS; st.owner = me; });
  }
  return ok;
}
// The words for a job whose next run never came: when it was due, or (no run was set: Google refused it) that Google
// stopped its last run with nothing to carry it on (in the Test System it said "due at 09:00", midnight UTC).
function _jeNeverCame_(at) {
  return at ? 'the run due at ' + _jeHHMM_(at) + ' never came (Google did not start it)' : 'Google stopped its last run, and no run was set to carry it on';
}
// The job has ended (its own end function calls this AFTER keeping its last words): no trigger, no Stop left.
function _jeEnd_(kind) {
  _jeTriggersClear_(kind);
  try { PropertiesService.getScriptProperties().deleteProperty('JE_STOP_' + kind); } catch (e) {}
  _jeUpdate_(kind, function (st) { st.id = ''; st.n = 0; st.errs = 0; st.err1 = ''; st.busy = 0; st.busySince = 0; st.due = 0; st.safe = 0; st.waitFor = ''; st.owner = ''; });
}
/* When the next run is due, for a line that says when the job carries on ("" when not known). */
function _jeDueAt_(kind) { var st = _jeState_(kind); return st.due ? _jeHHMM_(st.due) : ''; }
function _jePressAgain_(kind) { return kind === 'tidy' ? 'Tick 🎨 Tidy up again to do the rest.' : kind === 'arch' ? 'Press Carry on (teacher page, Set homework) to do the rest: nothing is copied twice, and nothing is taken out before its copy.' : 'Import again to do the rest: nobody is added twice.'; }
/* ⏹ Stop pressed for THIS job: its words ('' when not). A Stop left from an older job is removed. */
function _jeStopWords_(kind, job) {
  var sp = PropertiesService.getScriptProperties(), o = null;
  try { o = JSON.parse(sp.getProperty('JE_STOP_' + kind) || 'null'); } catch (e) { o = null; }
  if (!o) return '';
  if (o.id !== job.id) { try { sp.deleteProperty('JE_STOP_' + kind); } catch (e2) {} return ''; }
  return '⏹ Stopped by ' + (o.by || 'a teacher') + ' at ' + _jeHHMM_(o.at) + '. What was done is kept. ' + _jePressAgain_(kind);
}
function _jeBrakeWords_(kind, st) {
  return '⛔ Stopped for today: it had begun ' + st.runs + ' times today (' + Math.round((st.ms || 0) / 60000) +
    ' minutes of Google\'s run time), more than this job ever needs, so something keeps going wrong' +
    (st.err1 ? ' (the error: ' + st.err1 + ')' : '') + '. Each run uses the account\'s daily allowance of trigger time, which ' +
    'every script of the account shares. It can be started again tomorrow; tell Daniel what this says.';
}
/* How a job is: { state: 'running' | 'waiting' | 'stopped' | 'none', how, at, by, began }. stopped: no run has come when
   one was due (Google did not start it); the next press begins it again. */
function _jeStatus_(kind) {
  var K = JE_KINDS[kind], job = null;
  try { job = K.load(); } catch (e) { job = null; }
  if (!job) return { state: 'none' };
  var st = _jeState_(kind), now = Date.now(), how = '';
  try { how = K.how(job); } catch (e2) {}
  var mine = !!job.id && st.id === job.id;   /* a job saved by the code before the engine has no id: judged by its own last save */
  var o = { how: how, by: job.by || '', began: job.began || 0, waitFor: mine ? (st.waitFor || '') : '' };
  if (st.tok && mine && now - (st.at || 0) < JE_DEAD_MS) { o.state = 'running'; return o; }
  /* the safety run only as noted for THIS job (noted once Google set it); a job no piece has begun yet counts from its own
     last save */
  var due = mine ? (st.due || 0) : 0, safe = mine ? (st.safe || 0) : ((job.tickAt || 0) + JE_SAFETY_MS);
  if (due && now < due + 3 * 60 * 1000) { o.state = 'waiting'; o.at = due; return o; }
  if (safe && now < safe + 3 * 60 * 1000) { o.state = 'waiting'; o.at = safe; return o; }
  o.state = 'stopped'; o.at = Math.max(due, safe); return o;
}
/* What else heavy runs now, as words ('' when nothing): another job (running or waiting for its next run), or a heavy menu
   action (_jeOneGoBegin_). Each press asks this first. */
function _jeBusyWith_(kind) {
  for (var k in JE_KINDS) {
    if (k === kind) continue;
    var s = _jeStatus_(k);
    if (s.state === 'running' || s.state === 'waiting') return _jeBusyWords_(JE_KINDS[k].title, s.how, s.by, s.began);
  }
  var og = _jeOneGoNow_();
  if (og && og.what !== kind) return _jeBusyWords_(og.title, '', og.by, og.at);
  return '';
}
function _jeBusyWords_(title, how, by, began) {
  return '⏳ ' + title + ' is still going' + (how ? ' (' + how + ')' : '') + (began ? ', begun at ' + _jeHHMM_(began) : '') +
    (by ? ' by ' + by : '') + '. Wait until it has finished, then try again: two heavy jobs at once can write over each other\'s work. Nothing was changed.';
}
/* A heavy action that runs in one go (📊 Refresh everyone's progress): marked as running (script cache, 6 minutes: no run
   lasts longer) so a job is not begun meanwhile. → '' to go on, or the refusal's words. */
function _jeOneGoBegin_(what, title) {
  var busy = _jeBusyWith_(what);
  if (busy) return busy;
  try { CacheService.getScriptCache().put(JE_ONEGO_CACHE, JSON.stringify({ what: what, title: title, by: _jeWho_(), at: Date.now() }), 360); } catch (e) {}
  return '';
}
function _jeOneGoEnd_(what) {
  try { var c = CacheService.getScriptCache(), o = JSON.parse(c.get(JE_ONEGO_CACHE) || 'null'); if (o && o.what === what) c.remove(JE_ONEGO_CACHE); } catch (e) {}
}
function _jeOneGoNow_() {
  try { var o = JSON.parse(CacheService.getScriptCache().get(JE_ONEGO_CACHE) || 'null'); if (o && Date.now() - (o.at || 0) < 6 * 60 * 1000) return o; } catch (e) {}
  return null;
}
/* The script's storage: { bytes, pct, level ('ok' | 'warn' | 'full'), top: [[what, bytes] …] } (null when it cannot be read).
   Google counts every Script Property's name and value; 500 KB a script. */
function _jeStore_() {
  var all = null;
  try { all = PropertiesService.getScriptProperties().getProperties() || {}; } catch (e) { return null; }
  var bytes = 0, fam = {};
  Object.keys(all).forEach(function (k) {
    var b = _jeBytes_(k) + _jeBytes_(String(all[k] == null ? '' : all[k]));
    bytes += b;
    var f = k.replace(/[_\-:.|@]?[0-9a-f]{8,}.*$/i, '').replace(/[_\-.]?\d+$/, '').replace(/@.*$/, '') || k;
    fam[f] = (fam[f] || 0) + b;
  });
  var top = Object.keys(fam).sort(function (a, b) { return fam[b] - fam[a]; }).filter(function (f, i) { return i === 0 || fam[f] >= 1024; })
    .slice(0, 3).map(function (f) { return [f, fam[f]]; });
  var pct = bytes / JE_STORE_LIMIT;
  return { bytes: bytes, pct: pct, top: top, level: pct >= JE_STORE_FULL ? 'full' : pct >= JE_STORE_WARN ? 'warn' : 'ok' };
}
function _jeBytes_(s) {
  var n = 0;
  for (var i = 0; i < s.length; i++) {
    var c = s.charCodeAt(i);
    n += c < 0x80 ? 1 : c < 0x800 ? 2 : (c >= 0xD800 && c < 0xDC00) ? 4 : (c >= 0xDC00 && c < 0xE000) ? 0 : 3;
  }
  return n;
}
function _jeStoreLine_(s) {
  if (!s) return '';
  return 'The script\'s storage is ' + Math.round(s.pct * 100) + '% full (' + Math.round(s.bytes / 1024) + ' KB of 500 KB; most of it: ' +
    s.top.map(function (t) { return t[0] + ' ' + Math.round(t[1] / 1024) + ' KB'; }).join(', ') + ').';
}
/* From 80 %: the owner is emailed, once a day for each level. Called by every press and by 🩺 Check the set-up. */
function _jeStoreNotify_(s) {
  if (!s || s.level === 'ok') return;
  _jeMailOnce_('store_' + s.level, (s.level === 'full' ? '⛔ The labs script\'s storage is almost full' : '⚠️ The labs script\'s storage is filling up'),
    _jeStoreLine_(s) + (s.level === 'full' ? ' 🎨 Tidy up and the Classroom import will not start until there is room, and other saves may fail.'
                                           : ' At 95 % 🎨 Tidy up and the Classroom import will not start.') + ' Tell Daniel: he can clear what is no longer needed.');
}
/* The day's mark is kept in the script cache AND in Document Properties (a store of its own; a full Script store does not
   stop it), so an email goes once a day. */
function _jeMailOnce_(what, subject, body) {
  try {
    var key = JE_MAILED_KEY + '_' + what, today = _jeToday_(), c = CacheService.getScriptCache(), dp = null;
    try { dp = PropertiesService.getDocumentProperties(); } catch (e0) { dp = null; }
    if (c.get(key) === today || (dp && dp.getProperty(key) === today)) return;
    var ss = _ss_(), to = '';
    try { var o = ss.getOwner(); to = o ? o.getEmail() : ''; } catch (e) {}
    if (!to) { try { to = Session.getEffectiveUser().getEmail(); } catch (e2) {} }
    if (!to) return;
    var name = '', url = '';
    try { name = ss.getName(); url = ss.getUrl(); } catch (e5) {}
    MailApp.sendEmail(to, subject + (name ? ' — ' + name : ''), body + (url ? '\n\nSpreadsheet: ' + url : ''));
    try { c.put(key, today, 21600); } catch (e3) {}
    if (dp) { try { dp.setProperty(key, today); } catch (e4) {} }
  } catch (e) { try { Logger.log('_jeMailOnce_ (' + what + '): ' + e); } catch (eL) {} }
}
/* Before a press makes a job: { refuse: words } when it must not start, else { warn: words or '' }. */
function _jeCanStart_(kind) {
  var st = _jeState_(kind);
  if (st.day === _jeToday_() && st.braked) return { refuse: JE_KINDS[kind].title + ' stopped itself earlier today: ' + st.braked };
  var busy = _jeBusyWith_(kind);
  if (busy) return { refuse: busy };
  var s = _jeStore_();
  _jeStoreNotify_(s);
  if (s && s.level === 'full') return { refuse: '⛔ ' + JE_KINDS[kind].title + ' did not start: ' + _jeStoreLine_(s) + ' A job needs room to keep where it is. Tell Daniel.' };
  return { warn: s && s.level === 'warn' ? '⚠️ ' + _jeStoreLine_(s) + ' At 95 % no job will start.' : '' };
}
/* ⏹ Stop, for a job's window: 'none' (no job), 'fail' (Google would not keep the Stop), 'ended' (it ended now)
   or 'later' (a piece is running: it ends after the part it is on). Decided under the script lock: a piece beginning holds
   it and sees the Stop itself; with the lock and no piece running, the job ends now (its end is called after the lock goes). */
function _labsStop_(kind) {
  var K = JE_KINDS[kind];
  if (!K) return 'none';
  var job = K.load();
  if (!job) return 'none';
  try { PropertiesService.getScriptProperties().setProperty('JE_STOP_' + kind, JSON.stringify({ id: job.id, by: _jeWho_(), at: Date.now() })); }
  catch (e) { return 'fail'; }
  var lk = LockService.getScriptLock(), got = false, j2 = null;
  try { lk.waitLock(10000); got = true; } catch (eL) { got = false; }
  if (got) {
    try { if (_jeStatus_(kind).state !== 'running') j2 = K.load(); } finally { try { lk.releaseLock(); } catch (eR) {} }
    if (j2 && j2.id === job.id) { K.end(j2, _jeStopWords_(kind, j2)); return 'ended'; }
  }
  return 'later';
}

/* 10 Oct 2026, late evening (Daniel): 🎨 Tidy up shows ONE window, the one place it reports. Only its first part runs from
   the press; Google runs the others in the background, with no "Running script" bar, and their pop-ups never reach the
   screen. So the window says in large letters not to close it until it says Finished (a teacher who closed it would never
   learn how it ended, or would fear something broke); while it runs, how far it is (a bar, and the part it is on); while
   it waits, when the next part should begin — an estimate: Google can start it a few minutes late — and, once that time
   has passed, that Google is starting it; ⏹ Stop (the only Stop: the menu's is gone); at the end, how it went, and that
   the window may now be closed. While it is open no pop-up repeats it (_TIDY_WINDOW_, job.window). Pressing 🎨 Tidy up
   again while it runs opens it again. The line beside the button on the Setup tab still keeps every word. */
var _TIDY_WINDOW_ = false;   /* this run showed the window: no toast repeats what it says */
var JOB_WAIT_WORDS = 'This is an estimate: Google can take a few minutes longer.';
function _labsJobWindow_(kind) {
  var K = JE_KINDS[kind];
  if (!K) return false;
  var html = '<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.5;color:#1f2937">' +
    '<div id="w" style="background:#FEF3C7;border:1px solid #F59E0B;color:#7A4B00;border-radius:8px;padding:10px 12px;font-size:16px;font-weight:bold">⚠️ Do not close this window until it says Finished.</div>' +
    '<div id="h" style="margin-top:12px;font-size:15px;font-weight:bold">Starting…</div>' +
    '<div style="margin-top:8px;height:10px;background:#E5E7EB;border-radius:5px;overflow:hidden"><div id="b" style="height:10px;width:0;background:#16A34A"></div></div>' +
    '<div id="n" style="margin-top:4px;font-size:12px;color:#64748b"></div>' +
    '<div id="l" style="margin-top:8px;color:#334155;white-space:pre-wrap"></div>' +
    '<button id="x" style="margin-top:12px;display:none;padding:6px 14px;border:1px solid #b91c1c;background:#fff;color:#b91c1c;border-radius:6px;cursor:pointer">⏹ Stop (what is done is kept)</button></div>' +
    '<script>var K=' + JSON.stringify(String(kind)) + ',T0=Date.now(),seen=false,busy=false,ended=false,STOP="⏹ Stop (what is done is kept)";' +
    'function g(i){return document.getElementById(i);}' +
    'function bar(p){if(!p.total)return;var d=Math.max(0,Math.min(p.total,p.done||0));g("b").style.width=Math.round(100*d/p.total)+"%";g("n").textContent=d+" of "+p.total+" parts done";}' +
    'function show(p){if(!p||ended)return;var x=g("x");if(p.job)seen=true;bar(p);' +
    'if(!p.job&&(seen||Date.now()-T0>20000)){ended=true;var ok=/Finished/.test(p.endHead||""),w=g("w");' +
    'w.textContent=(ok?"✅ ":"")+"You can close this window now.";w.style.background=ok?"#DCFCE7":"#F1F5F9";w.style.borderColor=ok?"#16A34A":"#94A3B8";w.style.color=ok?"#14532D":"#334155";' +
    'g("h").textContent=p.endHead||"";g("l").textContent=p.line||"";x.style.display="none";if(ok)g("b").style.width="100%";return;}' +
    'g("h").textContent=p.job?(p.head||"Working…"):"Starting…";g("l").textContent=p.job?(p.line||""):"";' +
    'x.style.display=p.job?"inline-block":"none";x.disabled=!!p.stopping||busy;x.textContent=(p.stopping||busy)?"⏹ Stopping…":STOP;setTimeout(ask,4000);}' +
    'function ask(){google.script.run.withSuccessHandler(show).withFailureHandler(function(){setTimeout(ask,8000);}).getLabsJobWindow(K);}' +
    'g("x").onclick=function(){if(busy)return;busy=true;var x=this;x.disabled=true;x.textContent="⏹ Stopping…";' +
    'google.script.run.withSuccessHandler(function(){busy=false;}).withFailureHandler(function(){busy=false;x.disabled=false;x.textContent=STOP;}).stopLabsJob(K);};' +
    'setTimeout(ask,1500);</script>';
  try { SpreadsheetApp.getUi().showModelessDialog(HtmlService.createHtmlOutput(html).setWidth(480).setHeight(300), K.title); return true; }
  catch (e) { Logger.log('_labsJobWindow_ (' + kind + '): ' + e); return false; }
}
/* What the window asks (Tidy up's). Teachers only. While the job runs or waits: { job: true, head, line, done, total,
   stopping }; once it has ended (or stopped part way with no run to carry it on): { job: false, endHead, line }. */
function getLabsJobWindow(kind) {
  if (!_isAdminCaller_()) return null;
  if (String(kind || '') !== 'tidy') return null;   /* the import has its own window (ClassroomImport.html) */
  var K = JE_KINDS.tidy, job = null;
  try { job = K.load(); } catch (e) { job = null; }
  var s = _jeStatus_('tidy'), line = '', total = _buildSteps_().length, now = Date.now();
  try { line = String(_sheet_(T_SETUP).getRange(BTN_ROW.restyle, 4).getDisplayValue() || ''); } catch (e) { line = ''; }
  if (job && s.state === 'stopped') {
    return { job: false, done: job.i || 0, total: total, endHead: '⚠️ It stopped part way',
             line: 'It stopped part way (' + s.how + '): ' + _jeNeverCame_(s.at) + '. Press 🎨 Tidy up again to finish it.' };
  }
  if (job) {
    var stopping = false; try { stopping = !!PropertiesService.getScriptProperties().getProperty('JE_STOP_tidy'); } catch (e) {}
    var w = { job: true, stopping: stopping, done: job.i || 0, total: total };
    if (s.state === 'running') {
      w.head = 'Working…';
      w.line = /^⏳\s+Tidy up/.test(line) ? '' : line.replace(/^⏳\s+/, '');   /* the part it is on (never last pause's words) */
    } else if (now < (s.at || 0)) {
      w.head = s.waitFor ? '⏸ Waiting for ' + s.waitFor + (/ to be free$/.test(s.waitFor) ? '.' : ' to finish.') : '⏸ Paused, to stay inside Google’s time limit.';
      w.line = 'It restarts by itself at about ' + _jeHHMM_(s.at) + '. ' + JOB_WAIT_WORDS;
    } else {
      w.head = '⏳ Google is starting the next part.';
      w.line = 'It is a little later than the estimate (' + _jeHHMM_(s.at) + '). This is normal: please wait.';
    }
    return w;
  }
  return { job: false, done: total, total: total, line: line.replace(/^(✅|⚠️|❌|⏳)\uFE0F?\s+/, ''),   /* its sign is in the heading */
           endHead: /^❌/.test(line) ? '❌ It did not finish' : /did not (run|start)/.test(line) ? '⚠️ Tidy up did not start'
                  : (line.indexOf('⏹') >= 0 || /^Tidy up stopped/.test(line)) ? '⏹ Stopped'
                  : /^⚠/.test(line) ? '⚠️ Finished, with a warning' : '✅ Finished' };
}
/* ⏹ Stop in a job's window (Tidy up's and the import's). Teachers only. Returns what Tidy up's window shows next. */
function stopLabsJob(kind) {
  if (!_isAdminCaller_()) return null;
  _labsStop_(String(kind || ''));
  return getLabsJobWindow(kind);
}
/* 🎨 Tidy up from the menu: the window first, then the job */
function tidyUpMENU_() {
  _TIDY_WINDOW_ = _labsJobWindow_('tidy');
  return setup();
}
/* A pop-up, only when no window shows the same words (a run that showed the window, or a later part of its job) */
function _tidyToast_(text, title, secs, job) {
  if (_TIDY_WINDOW_ || (job && job.window)) return;
  try { SpreadsheetApp.getActive().toast(text, title, secs); } catch (e) {}
}

/* ── 🎨 Tidy up as a JOB (9 Oct 2026) ──
   Daniel (8 Oct): "if I click on the tidy up or other functions that might actually take more than six minutes … we need
   to make sure that they do not stop abruptly leaving something incomplete or broken"; he chose (9 Oct) that such a job
   carries on by itself. Before: one call ran everything; after pupils left the Students tab it deleted their empty rows
   one at a time on every lab tab (minutes), and a stop left some tabs trimmed and others not, the Setup line stuck on
   "Working…". Now the steps (_buildSteps_) are a job in Script Property TIDY_JOB: no step is begun after 4 minutes, and
   a one-off trigger a minute later (continueTidyUp_) carries on, with a safety trigger 8 minutes out (the new trigger made
   before the old one goes). The line beside the Tidy up button (and a toast) says how far it is and, at the end, what it
   did. A second press while it runs says so. */
var TIDY_JOB_KEY = 'TIDY_JOB', TIDY_TRIGGER_FN = 'continueTidyUp_';
var TIDY_STEP_BY_MS = 4 * 60 * 1000, TIDY_NEXT_MS = 60 * 1000, TIDY_SAFETY_MS = 8 * 60 * 1000, TIDY_STALE_MS = 10 * 60 * 1000;
var _TIDY_CONTINUES_ = false, _TIDY_PARTLY_ = false;   /* set when this call handed the rest to the trigger (the button's line says so) */
/* a part that did not finish, or was passed over: the line beside the button is amber (⚠️), not ✅ */
function _tidyPartly_(notes, st) {
  return !!(st && st.partly) || (notes || []).some(function (n) { return /^(One part of the work did not finish|Google stopped one part of the work)/.test(String(n)); });
}

function setup() {
  if (!_isAdminCaller_()) return;   /* reachable by anyone via google.script.run: these are expensive owner-privileged writes */
  var t0 = Date.now();
  _TIDY_CONTINUES_ = false;
  var imp = _importJob_(), impS = imp ? _jeStatus_('imp').state : 'none';
  if (impS === 'running' || impS === 'waiting') {
    _TIDY_CONTINUES_ = true;
    /* 10 Oct 2026: amber, with the time, not ⏳ — nothing will come back to this line (it stayed "⏳" for ever) */
    var impSaid = 'Tidy up did not run at ' + _hhmm_(new Date()) + ': a Classroom import is still going. It builds and formats every tab itself at its end, so Tidy up is not needed now.';
    _tidyToast_(impSaid, 'Biology Labs', 15);
    if (_PROGRESS_ROW) { try { _btnSays_(_PROGRESS_ROW, '⚠️  ' + impSaid); } catch (e) {} }
    return impSaid;
  }
  var cur = _tidyJob_(), curS = cur ? _jeStatus_('tidy').state : 'none';
  if (curS === 'running' || curS === 'waiting') {
    _TIDY_CONTINUES_ = true;
    var busy = 'Tidy up is already running (' + _jeStatus_('tidy').how + '). Its window shows how far it is.';
    if (_TIDY_WINDOW_) return busy;   /* the window just opened shows the job that runs: nothing else to say */
    _tidyToast_(busy, 'Biology Labs', 15);
    if (_PROGRESS_ROW) { try { _btnSays_(_PROGRESS_ROW, '\u23F3  ' + busy); } catch (e) {} }
    return busy;
  }
  /* 10 Oct 2026, the job engine: another heavy job, a full storage or the day's brake refuses it, in words */
  var can = _jeCanStart_('tidy');
  if (can.refuse) {
    _TIDY_CONTINUES_ = true;
    var no = 'Tidy up did not start at ' + _hhmm_(new Date()) + ': ' + can.refuse;
    _tidyToast_(no, 'Biology Labs', 30);
    if (_PROGRESS_ROW) { try { _btnSays_(_PROGRESS_ROW, '⚠️  ' + no); } catch (e) {} }
    return no;
  }
  /* the job always reports on the Tidy up button's line (a menu Tidy up that carried on had no end words anywhere: the
     audit, 9 Oct); fromButton: the button's own handler writes the end of a press it saw finish */
  var job = _jeStamp_({ id: 'tidy_' + t0, i: 0, notes: [], tries: {}, row: BTN_ROW.restyle, fromButton: !!_PROGRESS_ROW, window: !!_TIDY_WINDOW_, started: t0, tickAt: t0 });
  if (!_saveTidyJob_(job)) {
    /* 10 Oct 2026: Google would not keep where it is. It used to do the work in one go, which Google stops at 6 minutes
       part way: now it says so and does nothing */
    _TIDY_CONTINUES_ = true;
    var full = 'Tidy up did not start at ' + _hhmm_(new Date()) + ': Google would not keep where it is (the script\'s storage is full). ' + _jeStoreLine_(_jeStore_()) + ' Tell Daniel.';
    _tidyToast_(full, 'Biology Labs', 30);
    if (_PROGRESS_ROW) { try { _btnSays_(_PROGRESS_ROW, '❌  ' + full); } catch (e) {} }
    return full;
  }
  return _tidyPiece_(t0, true);
}
/* The trigger that carries Tidy up on. Private: a trigger runs it, google.script.run cannot. */
function continueTidyUp_() {
  if (!_tidyJob_()) { _jeTriggersClear_('tidy'); return; }
  _LABS_JOB_TRUSTED_ = true;
  try { _tidyPiece_(Date.now(), false); }
  finally { _LABS_JOB_TRUSTED_ = false; }
}
var TIDY_NO_TRIGGER = 'Google would not let Tidy up carry on by itself, so it stopped part way. Tick 🎨 Tidy up again: it does only what is still to do, and nothing twice that matters.';
/* fromPress: the piece the press itself runs (the button's own handler then writes the end line, as before).
   10 Oct 2026, the job engine: one piece at a time by its lease (_jePieceBegin_: it also sets the safety run, and ends the
   job for ⏹ Stop, the day's brake, or runs that finish nothing); an error outside a part is counted (_jeError_; three in
   a row stop it, in words — it used to be _tidyFailed_, for the trigger's runs only). */
function _tidyPiece_(t0, fromPress) {
  var job = _tidyJob_();
  if (!job) { _jeTriggersClear_('tidy'); return ''; }
  var b = _jePieceBegin_('tidy', job);
  if (b.gone) return '';
  if (b.busy || b.wait) {
    var tooLong = _jeBusyCount_('tidy', b.wait || '');
    if (tooLong) return _tidyEnd_(job, tooLong);
    if (!_jeHandOn_('tidy')) return _tidyEnd_(job, TIDY_NO_TRIGGER);
    _TIDY_CONTINUES_ = true;
    var waitLine = 'Tidy up: waiting for ' + (b.wait || 'the script to be free') + '; it carries on by itself at about ' + _jeDueAt_('tidy') + '.';
    if (job.row) { try { _btnSays_(job.row, '⏳  ' + waitLine); } catch (e) {} }
    return waitLine;
  }
  if (b.stop) return _tidyEnd_(job, b.stop);
  try { return _tidyPieceRun_(t0, fromPress, job); }
  catch (e) {
    var why = String((e && e.message) || e).slice(0, 160), w = _jeError_('tidy', e), now = _tidyJob_() || job;
    if (w) return _tidyEnd_(now, w);
    if (!_jeHandOn_('tidy')) return _tidyEnd_(now, TIDY_NO_TRIGGER);
    _TIDY_CONTINUES_ = true;
    var again = 'Tidy up: something went wrong (' + why + '). It tries again by itself at about ' + _jeDueAt_('tidy') + '.';
    if (now.row) { try { _btnSays_(now.row, '⏳  ' + again); } catch (eB) {} }
    return again;
  }
  finally { _jePieceEnd_('tidy'); }
}
function _tidyPieceRun_(t0, fromPress, job) {
  var keepRow = _PROGRESS_ROW, keepWin = _TIDY_WINDOW_;
  if (job.row) _PROGRESS_ROW = job.row;             /* the button's line follows the job, piece after piece */
  if (job.window) _TIDY_WINDOW_ = true;             /* its window shows the words: no pop-up repeats them */
  try {
    var save = function () { job.tickAt = Date.now(); _saveTidyJob_(job); };
    var done = _buildRun_(job, t0, TIDY_STEP_BY_MS, save, { kind: 'tidy', job: job });
    if (!done) {
      var stopW = _jeStopWords_('tidy', job);   /* ⏹ Stop pressed: it ends here, in words */
      if (stopW) return _tidyEnd_(job, stopW);
      /* pupils' saves held the lock: a wait, counted apart from runs that finish nothing (10 Oct 2026: _jeBusyWait_ was
         never called here, so six busy runs in a row stopped Tidy up "without finishing anything"); 2 hours at most */
      if (job.busyStop) { var tooLongB = _jeBusyWait_('tidy', 'pupils’ saves'); if (tooLongB) return _tidyEnd_(job, tooLongB); }
      job.tickAt = Date.now();
      if (!_saveTidyJob_(job) || !_jeHandOn_('tidy')) return _tidyEnd_(job, TIDY_NO_TRIGGER);
      _TIDY_CONTINUES_ = true;
      var steps = _buildSteps_().length;
      /* the time of the next run — an estimate (Google can start it a few minutes late) — so a line that stays long after
         it shows the job has stopped */
      var line = (job.busyStop ? 'Waiting for pupils’ saves to finish' : 'Paused, to stay inside Google’s time limit') +
                 ' (' + job.i + ' of ' + steps + ' parts done). It restarts by itself at about ' + _jeDueAt_('tidy') + '. ' + JOB_WAIT_WORDS;
      if (job.row) { try { _btnSays_(job.row, '⏳  Tidy up: ' + line); } catch (e) {} }
      _tidyToast_(line, 'Tidy up', 20, job);
      return line;
    }
    /* the words first, then the job goes (the engine audit, 10 Oct 2026: cleared first, a run Google stopped in between left
       the line on "Paused … carries on at HH:MM" for good, with no job behind it) */
    _TIDY_PARTLY_ = _tidyPartly_(job.notes, job);
    var said = _tidySaid_(job.notes, (fromPress && job.fromButton) ? null : job);
    _clearTidyJob_(); _jeEnd_('tidy');
    try { PropertiesService.getScriptProperties().deleteProperty(IMPORT_BUILD_KEY); } catch (e) {}   /* what a stopped import owed */
    return said;
  } finally { _PROGRESS_ROW = keepRow; _TIDY_WINDOW_ = keepWin; }
}
/* Tidy up ends in words before it is done (⏹ Stop, the day's brake, too many errors, Google refusing a trigger): the line
   beside the button says them (❌, or ⏹ for a Stop) and what was done; the job and its triggers go. */
function _tidyEnd_(job, words) {
  _TIDY_CONTINUES_ = true;   /* the button's handler must not write ✅ over this line */
  var done = (job.i || 0) + ' of ' + _buildSteps_().length + ' parts were done';
  var line = (/^⏹/.test(words) ? '' : '❌  ') + 'Tidy up stopped at ' + _hhmm_(new Date()) + ' (' + done + '): ' + words.replace(/^⚠️ /, '');
  if (job.row) { try { _btnSays_(job.row, line); } catch (e) {} }
  _tidyToast_(line, 'Biology Labs', 30, job);
  _clearTidyJob_(); _jeEnd_('tidy');
  return line;
}
/* The end: the toast, and (job: a job begun from the button and ended by the trigger) the button's line. */
function _tidySaid_(notes, job) {
  var said = notes && notes.length ? notes.join('  ')
           : 'Every tab is built and styled. Nothing needed repairing.';
  _tidyToast_(said, 'Biology Labs', 20, job);
  if (job && job.row) {
    try { _btnSays_(job.row, ((job.studentsNote || _tidyPartly_(notes, job)) ? '⚠️  ' : '✅  ') + 'Tidied up at ' + _hhmm_(new Date()) +
                     ' (took ' + Math.round((Date.now() - (job.started || Date.now())) / 60000) + ' min). ' + said); } catch (e) {}   /* the time first (it read "… repairing. at 23:41") */
  }
  return said;
}
function _tidyJob_() {
  try { var raw = PropertiesService.getScriptProperties().getProperty(TIDY_JOB_KEY); return raw ? JSON.parse(raw) : null; }
  catch (e) { return null; }
}
function _saveTidyJob_(job) {
  try { PropertiesService.getScriptProperties().setProperty(TIDY_JOB_KEY, JSON.stringify(job)); return true; } catch (e) { return false; }
}
function _clearTidyJob_() { try { PropertiesService.getScriptProperties().deleteProperty(TIDY_JOB_KEY); } catch (e) {} }

/* 10 Oct 2026 (Daniel: "if everything was already there, why is it reformatting it?"): Tidy up formatted every tab from
   scratch every time — the font on every cell, the headings, widths, banding, filter, borders, dropdowns, number formats and
   colour rules — about two thirds of its time, for nothing when the tab was already right. Each tab now remembers how it was
   last formatted (its columns, its size, the style version: Script Property TIDY_STYLED_<sheet id>), and Tidy up first takes
   a quick look (the headings and their colours, the frozen row, the banding, the filter, the colour rules). When all of it
   matches, the tab is left as it is; a tab whose pupils, columns or look changed is formatted as before, and every tab is
   formatted in full at least once a week. Only inside Tidy up (_STYLE_SKIP_): 📊 Refresh and a new tab format as before. */
var STYLE_VERSION = 1, STYLE_KEY = 'TIDY_STYLED_', STYLE_FULL_EVERY_MS = 7 * 24 * 60 * 60 * 1000, _STYLE_SKIP_ = false;
function _styleSig_(sh, cols) {
  var parts = [STYLE_VERSION, sh.getLastRow(), sh.getMaxRows(), sh.getMaxColumns()];
  cols.forEach(function (c) {
    parts.push([c.h, c.w || '', c.edit ? 1 : 0, c.fmt || '', c.align || '', c.wrap ? 1 : 0, (c.list || []).join('|'), c.hide ? 1 : 0,
                c.group ? 1 : 0, c.bold ? 1 : 0, c.head || '', c.note || ''].join('~'));
  });
  var str = parts.join('§'), h = 5381;
  for (var i = 0; i < str.length; i++) h = ((h * 33) ^ str.charCodeAt(i)) >>> 0;
  return h.toString(36) + '.' + str.length.toString(36);
}
function _styleLooksRight_(sh, cols, rules) {
  try {
    var n = cols.length, head = sh.getRange(1, 1, 1, n), got = head.getValues()[0], bg = head.getBackgrounds()[0];
    for (var i = 0; i < n; i++) {
      if (String(got[i]) !== (cols[i].edit ? '✎ ' : '') + cols[i].h) return false;
      if (String(bg[i]).toLowerCase() !== String(cols[i].head || (cols[i].edit ? HDR_EDIT : HDR_AUTO)).toLowerCase()) return false;
    }
    if (sh.getFrozenRows() !== 1) return false;
    if (sh.getLastRow() > 1) {
      if (sh.getBandings().length !== 1 || !sh.getFilter()) return false;
      if (sh.getConditionalFormatRules().length !== rules) return false;
    }
    return true;
  } catch (e) { return false; }
}
/* true: this tab is formatted as it was, and Tidy up leaves it */
function _styleSkip_(sh, cols) {
  if (!_STYLE_SKIP_) return false;
  var was = null;
  try { was = JSON.parse(PropertiesService.getScriptProperties().getProperty(STYLE_KEY + sh.getSheetId()) || 'null'); } catch (e) { was = null; }
  if (!was || was.sig !== _styleSig_(sh, cols) || !(Date.now() - (was.at || 0) < STYLE_FULL_EVERY_MS)) return false;
  return _styleLooksRight_(sh, cols, was.rules || 0);
}
function _styleNoted_(sh, cols) {
  try {
    PropertiesService.getScriptProperties().setProperty(STYLE_KEY + sh.getSheetId(),
      JSON.stringify({ sig: _styleSig_(sh, cols), rules: sh.getConditionalFormatRules().length, at: Date.now() }));
  } catch (e) {}
}

/* The formatting in three parts, so Tidy up's job does them as separate steps (9 Oct 2026) */
function _restyleMain_() {
  _step_('Formatting the Setup, Labs and Students tabs…');
  _styleSetup_(); _styleLabs_(); _styleStudents_();
}
function _restyleLab_(i) {
  var l = LABS[i], sh = l ? _ss_().getSheetByName(l.name) : null;
  if (!sh) return;
  if (_styleSkip_(sh, LAB_COLS)) return;   /* already formatted as it was (10 Oct 2026) */
  _step_('Formatting ' + l.name + '  (' + (i + 1) + ' of ' + LABS.length + ')');
  _styleLab_(sh);
  _styleNoted_(sh, LAB_COLS);
}
function _restyleMore_() {
  /* The tabs added later were never in here, so they never got their date formats, their
     dropdown or their banding: _dress2_ only runs when a tab is FIRST made, and at that moment
     it has no rows to dress. */
  _step_('Formatting the homework, Bio English and Write-Up Lab tabs…');
  /* 👩‍🏫 Teachers and 🔗 Teacher links are dressed when they are made (_ensureTeacherTabs_), not here */
  [[T_HOMEWORK, _hwColDefs_(), '#F59E0B']].forEach(function (t) {
    var sh = _ss_().getSheetByName(t[0]);
    if (!sh || !t[1] || _styleSkip_(sh, t[1])) return;
    _dress2_(sh, t[1], { tab: t[2] }); _styleNoted_(sh, t[1]);
  });
  var en = _ss_().getSheetByName(T_ENGLISH);
  if (en && !_styleSkip_(en, ENGLISH_COLS)) { _dress2_(en, ENGLISH_COLS, { tab: EN_TAB, freezeCols: 2 }); _styleNoted_(en, ENGLISH_COLS); }
  var wu = _ss_().getSheetByName(T_WRITEUP);
  if (wu && !_styleSkip_(wu, WRITEUP_COLS)) { _dress2_(wu, WRITEUP_COLS, { tab: WU_TAB, freezeCols: 2 }); _styleNoted_(wu, WRITEUP_COLS); }
  var pr = _ss_().getSheetByName(T_PRACT);
  if (pr && !_styleSkip_(pr, PRACT_COLS)) { _dress2_(pr, PRACT_COLS, { tab: PRACT_TAB, freezeCols: 2 }); _styleNoted_(pr, PRACT_COLS); }
}

/* ------------------------------------------------------------
   One place decides what a tab looks like.

   Each column is described once — its heading, what it is for, whether it is filled
   in for you or yours to edit — and everything else follows from that: a width that
   never makes a heading wrap, a hover note so nobody has to guess what a column is,
   a dropdown wherever the answer is one of a few, and formatting that stops at the
   last row with something in it rather than painting a thousand empty ones.

   COL = { h:heading, w:width, note:hover, fmt:number format, align:, wrap:true,
           edit:true (yours to change), list:[dropdown options], hide:true }
   ------------------------------------------------------------ */
/* The palette. Ordinary numbers stay quiet; strong colour is kept for the few things that
   actually need looking at — a low score, a refused save.
   (Dashboard convention: a muted base, high contrast reserved for the exception.) */
var HDR_AUTO = '#14572B';     /* filled in for you */
var HDR_EDIT = '#8A6A12';     /* yours to change  */
var HDR_SOON = '#5C8A72';     /* a lab not built yet (questions: 0 in LABS): its Students column waits, empty */
var BAND_A   = '#FFFFFF';
var BAND_B   = '#F4F8F5';     /* the faintest green, so banding guides the eye without shouting */
var RULE     = '#D6E2DA';     /* the line between one group of columns and the next */
var LOW      = '#F7D9D5';
var MID      = '#FBEED2';
var HIGH     = '#DDEBDD';
var FONT     = 'Inter';

/* Wide enough that the heading never breaks across two lines. */
function _wide_(text, min) {
  var px = Math.ceil(String(text).length * 7.4) + 26;
  return Math.max(min || 64, px);
}

function _dress2_(sh, cols, opts) {
  opts = opts || {};
  var n = cols.length;
  if (sh.getMaxColumns() < n) sh.insertColumnsAfter(sh.getMaxColumns(), n - sh.getMaxColumns());
  if (sh.getMaxColumns() > n) {
    var spare = sh.getRange(1, n + 1, sh.getMaxRows(), sh.getMaxColumns() - n);
    try { if (spare.isBlank()) sh.deleteColumns(n + 1, sh.getMaxColumns() - n); } catch (e) {}
  }

  /* one typeface, one size, everywhere */
  sh.getRange(1, 1, sh.getMaxRows(), n).setFontFamily(FONT).setFontSize(10);

  /* headings */
  var head = sh.getRange(1, 1, 1, n);
  head.setValues([cols.map(function (c) { return (c.edit ? '✎ ' : '') + c.h; })])
      .setFontWeight('bold').setFontColor('#FFFFFF').setFontSize(10)
      .setVerticalAlignment('middle').setHorizontalAlignment('left')
      .setWrap(false);
  /* One write for the whole heading row rather than three per column. */
  head.setBackgrounds([cols.map(function (c) { return c.head || (c.edit ? HDR_EDIT : HDR_AUTO); })]);
  head.setNotes([cols.map(function (c) {
    return (c.note || '') + (c.edit ? '\n\nYou can change this.' : '\n\nFilled in for you.');
  })]);
  cols.forEach(function (c, i) {
    sh.setColumnWidth(i + 1, c.w || _wide_((c.edit ? '  ' : '') + c.h));
  });
  sh.setRowHeight(1, 30);
  sh.setFrozenRows(1);
  if (opts.freezeCols) sh.setFrozenColumns(opts.freezeCols);

  /* only the rows that have something in them get dressed */
  var last = Math.max(1, sh.getLastRow());
  var rows = last - 1;
  if (sh.getMaxRows() > last + 6) {
    try { sh.deleteRows(last + 7, sh.getMaxRows() - last - 6); } catch (e) {}
  }

  sh.getBandings().forEach(function (b) { b.remove(); });
  var f = sh.getFilter(); if (f) f.remove();
  sh.setHiddenGridlines(true);          /* banding and spacing do this job better than a grid */

  if (rows > 0) {
    var body = sh.getRange(2, 1, rows, n);
    body.setVerticalAlignment('middle').setFontColor('#26332A');
    var band = sh.getRange(1, 1, last, n)
      .applyRowBanding(SpreadsheetApp.BandingTheme.LIGHT_GREY, true, false);
    try { band.setHeaderRowColor(HDR_AUTO).setFirstRowColor(BAND_A).setSecondRowColor(BAND_B); } catch (e) {}
    sh.getRange(1, 1, last, n).createFilter();
    /* setRowHeight is one round trip per row: 130 students across 20 tabs was 2,600 of them,
       and it is the single reason Tidy up took minutes. setRowHeights does the lot in one. */
    sh.setRowHeights(2, last - 1, 24);

    /* a hairline where one group of columns ends and the next begins */
    cols.forEach(function (c, i) {
      if (!c.group) return;
      sh.getRange(1, i + 1, last, 1)
        .setBorder(null, true, null, null, null, null, RULE, SpreadsheetApp.BorderStyle.SOLID);
    });
  }

  cols.forEach(function (c, i) { if (c.hide) sh.hideColumns(i + 1); });
  _dressRows_(sh, cols, 2, rows);
  if (opts.tab) { try { sh.setTabColor(opts.tab); } catch (e) {} }
  return rows;
}

/* The per-column look — number format, alignment, dropdowns — applied to a block of rows.
   _dress2_ uses it for the whole sheet; doPost uses it for the single row it has just
   filled in. Without that, a row added after the last tidy-up carries no format at all,
   and a percentage arrives as 0.008849557522 instead of 0.9%. */
function _dressRows_(sh, cols, from, rows) {
  if (!rows || rows < 1) return;
  sh.getRange(from, 1, rows, cols.length).setVerticalAlignment('middle').setFontColor('#26332A');
  sh.setRowHeights(from, rows, 24);
  /* Wrapping and dropdowns were set one column at a time — every column, every tab, every
     Tidy up. Both take a grid, so both are one call now. A number format or an alignment is
     still per column, because only a few columns ask for one and skipping the rest leaves
     what is already there alone. */
  var rule = {};
  cols.forEach(function (c, i) {
    if (c.list && c.list.length) {
      rule[i] = SpreadsheetApp.newDataValidation()
        .requireValueInList(c.list, true).setAllowInvalid(true)
        .setHelpText('One of: ' + c.list.join(', ')).build();
    }
  });
  var wrapGrid = [], ruleGrid = [];
  for (var r = 0; r < rows; r++) {
    var wr = [], rr = [];
    for (var i = 0; i < cols.length; i++) { wr.push(!!cols[i].wrap); rr.push(rule[i] || null); }
    wrapGrid.push(wr); ruleGrid.push(rr);
  }
  var body2 = sh.getRange(from, 1, rows, cols.length);
  body2.setWraps(wrapGrid);
  body2.setDataValidations(ruleGrid);
  /* Number formats and alignments were set one column at a time — about ten columns, two calls
     each, on every tab on every Tidy up, which was two thirds of the whole job. Both take a grid
     like the two above, so read what is there once, overlay only the columns that ask for
     something (leaving the rest exactly as they were), and write once. */
  var wantsFmt = false, wantsAlign = false;
  cols.forEach(function (c) { if (c.fmt) wantsFmt = true; if (c.align) wantsAlign = true; });
  if (wantsFmt) {
    var fg = body2.getNumberFormats();
    for (var r1 = 0; r1 < fg.length; r1++)
      for (var i1 = 0; i1 < cols.length; i1++) if (cols[i1].fmt) fg[r1][i1] = cols[i1].fmt;
    body2.setNumberFormats(fg);
  }
  if (wantsAlign) {
    var ag = body2.getHorizontalAlignments();
    for (var r2 = 0; r2 < ag.length; r2++)
      for (var i2 = 0; i2 < cols.length; i2++) if (cols[i2].align) ag[r2][i2] = cols[i2].align;
    body2.setHorizontalAlignments(ag);
  }
  cols.forEach(function (c, i) {                       /* rare enough to leave alone */
    if (c.bold) sh.getRange(from, i + 1, rows, 1).setFontWeight('bold');
  });
}

/* The classes actually in use, for the dropdowns. TEST is always offered: trying a lab as
   yourself, on a row of your own, is the ordinary way to check the whole chain works, and it
   should not be marked wrong for it. Anything else typed here is accepted too — the dropdown
   only warns, it never blocks — and it joins this list the next time Tidy up runs. */
function _classList_() {
  var sh = _ss_().getSheetByName(T_STUDENTS);
  var out = { TEST: 1 }, list = ['TEST'];
  if (sh && sh.getLastRow() > 1) {
    sh.getRange(2, 2, sh.getLastRow() - 1, 1).getValues().forEach(function (r) {
      var v = String(r[0] || '').trim().toUpperCase();
      if (v && !out[v] && !_isLeftClass_(v)) { out[v] = 1; list.push(v); }   /* LEFT … is no class to choose (7 Oct 2026) */
    });
  }
  list.sort();
  return list;
}

/* The Setup tab is where you press things: the checkboxes are buttons — tick one and it
   runs, then unticks itself. These two constants are the rows those things are written
   on, and must match the `lines` array inside _styleSetup_. */
var URL_ROW = 12;
var BTN_ROW = { refresh: 18, restyle: 19 };

function _styleSetup_() {
  var sh = _sheet_(T_SETUP);
  var url = '';
  try { url = String(sh.getRange(URL_ROW, 2).getValue() || '').trim(); } catch (e) {}
  if (!/^https?:/i.test(url)) url = PropertiesService.getScriptProperties().getProperty('WEB_APP_URL') || '';
  /* 9 Oct 2026: an address typed in the cell is kept before the tab is cleared, so a stop between the clear and the
     rewrite cannot lose it (everything else on this tab is written by the script) */
  else { try { if (PropertiesService.getScriptProperties().getProperty('WEB_APP_URL') !== url) PropertiesService.getScriptProperties().setProperty('WEB_APP_URL', url); } catch (e) {} }
  if (!url) url = '(paste your /exec URL here, so you can find it again)';
  sh.clear();
  sh.getBandings().forEach(function (b) { b.remove(); });

  var lines = [
    ['Biology Labs', 'one spreadsheet for every lab'],
    ['', ''],
    ['Students', 'every student, every lab, best score so far. Filter the Class column to see one class.'],
    ['Labs', 'one row for each lab in the script, written afresh by every Tidy up, with how many saves it has had.'],
    ['Digestion, Circulation, …', 'your class list again, one tab per lab. Every student has a row from the moment you import them; their first save fills it in. Every later save updates the same row and keeps the better score.'],
    ['Rejected', 'a save from one of your students whose numbers did not add up.'],
    ['', ''],
    ['Only your students land here', 'work is kept when the Google account that signed in is on the Students tab. The lab sends it on its own while they work — nothing is handed in. The labs are public, so anyone in the world may use them — their work is not recorded anywhere.'],
    ['', ''],
    ['Reading a heading', 'dark green = filled in for you.   ✎ amber = yours to change.   Hover any heading to see what it is for.'],
    ['', ''],
    ['Web app URL', url],
    ['', ''],
    ['Buttons', 'tick one. It unticks itself straight away and gets on with the job — watch the line that appears to the right of it, which stays until you use that button again.'],
    ['', ''],
    ['Import students from Classroom', 'on the 🧪 Biology Labs menu (it opens a window, so it cannot be a checkbox)'],
    ['', ''],
    ["Refresh everyone's progress", ''],
    ['Tidy up — rebuild anything missing, re-apply the formatting', ''],
    ['', ''],
    ['If something looks wrong', '🧪 Biology Labs ▸ Check the set-up'],
    ['After editing the script', 'Deploy ▸ Manage deployments ▸ pencil ▸ Version: New version ▸ Deploy, on each of your deployments']
  ];
  sh.getRange(1, 1, lines.length, 2).setValues(lines);
  sh.getRange('A1').setFontSize(17).setFontWeight('bold').setFontColor(INK);
  sh.getRange('B1').setFontColor('#6B7B6F');
  sh.getRange(3, 1, lines.length - 2, 1).setFontWeight('bold').setFontColor(INK);
  sh.getRange(14, 1).setFontSize(13);
  sh.getRange(1, 1, lines.length, 2).setVerticalAlignment('middle').setWrap(true);
  sh.setColumnWidth(1, 260); sh.setColumnWidth(2, 720); sh.setColumnWidth(3, 60);
  sh.setColumnWidth(4, 430);
  for (var r = 1; r <= lines.length; r++) sh.setRowHeight(r, r === 1 ? 34 : 24);

  /* the buttons */
  Object.keys(BTN_ROW).forEach(function (k) {
    var r = BTN_ROW[k];
    sh.getRange(r, 3).insertCheckboxes().setValue(false).setHorizontalAlignment('center');
    sh.getRange(r, 1, 1, 3).setBackground('#EFF5F0');
  });
  sh.getRange(BTN_ROW.refresh, 1, 2, 1).setFontColor(INK);
  sh.setHiddenGridlines(true);
}

/* Ticking a button runs it. Installed by setup(); a simple onEdit could not do this. */
function _installButtons_() {
  var have = ScriptApp.getProjectTriggers().some(function (t) {
    return t.getHandlerFunction() === 'onButtonTicked';
  });
  if (have) return;
  ScriptApp.newTrigger('onButtonTicked')
    .forSpreadsheet(_ss_()).onEdit().create();
}

function onButtonTicked(e) {
  if (!e || !e.range) return;
  var sh = e.range.getSheet();
  if (sh.getName() !== T_SETUP) return;

  if (e.range.getColumn() !== 3) return;
  if (e.range.getValue() !== true) return;
  var row = e.range.getRow();

  /* The box unticks itself the moment you tick it, and some of these take a while. Without
     something that STAYS on the screen you cannot tell the difference between "it is working"
     and "nothing happened" — a toast is gone in a few seconds, and you may not be looking. So
     the message is written into the sheet beside the button and left there. */
  var started = new Date();
  _btnSays_(row, '⏳  Working… started ' + _hhmm_(started) + '. Please wait — do not tick again.');
  e.range.setValue(false);
  SpreadsheetApp.flush();

  try {
    var did = '';
    /* 10 Oct 2026: a person who may not run these was given "✅ Tidied up. undefined" (setup() refused in silence) */
    if (!_isAdminCaller_()) { _btnSays_(row, '❌  Only the owner of this spreadsheet, or a teacher on its 👩‍🏫 Teachers list, can use this button (' + _hhmm_(new Date()) + ').'); return; }
    _PROGRESS_ROW = row;
    if (row === BTN_ROW.refresh) {
      var busyR = _jeOneGoBegin_('refresh', '📊 Refresh everyone\'s progress');   /* 10 Oct 2026: one heavy job at a time */
      if (busyR) { _PROGRESS_ROW = null; _btnSays_(row, '⚠️  Not refreshed at ' + _hhmm_(new Date()) + ': ' + busyR); return; }
      try { refreshDashboard(); } finally { _jeOneGoEnd_('refresh'); }
      did = 'Progress refreshed';
    }
    else if (row === BTN_ROW.restyle) {
      _TIDY_PARTLY_ = false;
      _TIDY_WINDOW_ = _labsJobWindow_('tidy');   /* 10 Oct 2026: where it reports while Google runs its later parts in the background */
      var tidied = setup();
      did = 'Tidied up';
      /* 9 Oct 2026: a Tidy up that carries on by itself (or one already running) has written its own line; the job
         writes the last one when it ends */
      if (_TIDY_CONTINUES_) { _PROGRESS_ROW = null; return; }
    }
    else { _btnSays_(row, ''); return; }
    _PROGRESS_ROW = null;
    var secs = Math.round((new Date() - started) / 1000);
    /* the Students tab not restyled (its guard) is a warning: amber, the time first, then what to do (Tidy up's own text
       already carries the note; Refresh's gets it here) */
    _btnSays_(row, (_STUDENTS_NOT_STYLED_ || (row === BTN_ROW.restyle && _TIDY_PARTLY_) ? '⚠️  ' : '✅  ') + did + ' at ' + _hhmm_(new Date()) + ' (took ' + secs + 's)' +
                   (row === BTN_ROW.restyle && tidied ? '. ' + tidied : '') +
                   (_STUDENTS_NOT_STYLED_ && row === BTN_ROW.refresh ? '. ' + _STUDENTS_NOT_STYLED_ : ''));
  } catch (err) {
    _PROGRESS_ROW = null;
    _btnSays_(row, '❌  That did not work: ' + err);
    SpreadsheetApp.getActive().toast('That button failed: ' + err, 'Biology Labs', 30);
  }
}

function _hhmm_(d) {
  return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
}

/* A long job talks while it works. "Working…" for two minutes is indistinguishable from a
   script that has died, so each step says what it is on and how far along it is, written into
   the sheet beside the button and flushed so it appears at once rather than at the end. */
var _PROGRESS_ROW = null;
var _PROGRESS_JOB = null;      /* an import in progress, so the dialog can be told as well */
var _PROGRESS_SEEN = null;
function _step_(msg) {
  /* A toast shows wherever this was started from. _PROGRESS_ROW is only set when a button on the
     Setup tab was ticked, so running Tidy up from the MENU used to report nothing whatsoever until
     the alert at the very end. */
  if (!_TIDY_WINDOW_ && !_PROGRESS_JOB) { try { _ss_().toast(msg, 'Working…', -1); } catch (e) {} }   /* a window shows it */
  if (_PROGRESS_ROW) {
    try { _btnSays_(_PROGRESS_ROW, '\u23F3  ' + msg); SpreadsheetApp.flush(); } catch (e) {}
  }
  if (_PROGRESS_JOB) {
    try { _publish_(_PROGRESS_JOB.id, _PROGRESS_JOB.results, false, msg); } catch (e) {}
  }
}

/* The line beside a button. It stays until that button is used again. */
function _btnSays_(row, text) {
  var sh = _sheet_(T_SETUP);
  sh.getRange(row, 4).setValue(text)
    .setFontColor(text.indexOf('❌') === 0 ? '#A3342A' : (text.indexOf('⏳') === 0 || text.indexOf('⚠') === 0 ? '#7A5B00' : '#265C33'))
    .setFontWeight('bold').setVerticalAlignment('middle').setWrap(false);
}

var _STUDENTS_NOT_STYLED_ = '';   /* set by _styleStudents_ when its guard refused; Tidy up and Refresh say it */
function _styleStudents_() {
  var sh = _sheet_(T_STUDENTS);
  /* _dress2_ below writes the heading row BY POSITION: a trailing heading the tab lacks is inserted first (Tidy up, 📊 Refresh
     everyone's progress, the restyle: every path comes here; the audit, 8 Oct 2026, found Refresh writing "Accommodation"
     over a teacher's own column), and the guard below refuses to write over any heading that is not the one planned */
  _studentTrailColumns_(sh);
  _cohortFill_(sh);   /* 20 Nov 2026: a pupil with no Cohort yet, in a class of this school year, gets that class's */
  var built = {};
  /* built = live: its questions are counted in LABS, as Lab progress on the teacher page reads it. Every lab has a tab
     from the first Tidy up, so a tab is no sign of a built lab (labs-script-025, 1 Oct 2026). */
  LABS.forEach(function (l) { built[l.id] = (l.questions || 0) > 0; });

  var cols = [
    { h:'Name', w:210, edit:true,
      note:'The student, as Google Classroom spells it. Correct a spelling here and it follows them into every lab tab the next time you import or Tidy up. Work is matched by school email, not by this, so a correction cannot lose anybody\'s work.' },
    { h:'Class', w:88, align:'center', bold:true, edit:true, list:_classList_(),
      note:'Which class they are in. Used by the filter, and shown on every lab tab.\n\n' +
           'TEST is always here, for a row of your own used to check a lab end to end.\n\n' +
           'A class not on this list still works — the box only warns. Press Tidy up and it ' +
           'joins the list.' }
  ];
  /* In the order the sheet already has them, not the order LABS happens to be in. A sheet
     built before a lab existed has its own order, and relabelling a column would write one
     lab's heading over another lab's marks. Labs the sheet has never seen go on the end. */
  var order = _labOrderOnSheet_(sh);
  order.forEach(function (l, i) {
    cols.push({ h:l.name, w:_wide_(l.name, 108), align:'center', fmt:'0%', group: i === 0,
                head: built[l.id] ? HDR_AUTO : HDR_SOON,
                note:'Topic ' + l.topic + '.\n\nTheir best score in this lab so far.' +
                     (built[l.id] ? '' : '\n\nThis lab is not built yet, so the column stays empty.') });
  });
  cols.push({ h:'Labs started', w:112, align:'center', fmt:'0', group:true,
              note:'How many labs they have saved something in.' });
  cols.push({ h:'Average', w:94, align:'center', fmt:'0%', bold:true,
              note:'The average of the labs they have started. Labs they have not touched are not counted against them.' });
  cols.push({ h:'School email', w:240, hide:true, note:'From Classroom. This is what stops a student being imported twice.' });
  cols.push({ h:'Classroom course', w:230, hide:true, note:'The course they were imported from.' });
  cols.push({ h:'Imported', w:110, fmt:'dd MMM yyyy', hide:true, note:'When they were first imported.' });
  cols.push({ h:'Classroom user id', w:160, hide:true, note:'Needed to post homework to Google Classroom (Set homework, on the teacher page).' });
  cols.push({ h:'Course id', w:140, hide:true, note:'Needed to post homework to Google Classroom (Set homework, on the teacher page).' });
  /* 8 Oct 2026 (Daniel): help for the pupils who need it, by the teacher's choice. At the END: Tidy up writes these
     headings by position, so a new column only ever goes last. */
  cols.push({ h:'Accommodation', w:132, align:'center', edit:true, list:['Yes'], group:true,
              note:'Yes = this pupil gets help the others do not, after a SECOND, different wrong try: an explanation of what they ' +
                   'got wrong, where one is written (the labs\' multiple-choice questions; Bio English\'s fix, trim, mark, keyword and ' +
                   'exam cards; the Write-Up tests). Bio English also shows keyword meanings in Korean or Chinese (the pupil chooses). Empty = no help, ' +
                   'as for everyone else.\n\nType Yes here, or use ' +
                   'the teacher page (Students, a pupil\'s card). Not X: in Korea X means no. The pupil sees it the next time a page ' +
                   'loads. Keep it right after Course id: while a column is out of its place, Tidy up does not restyle this tab, and says so.' });
  /* 20 Nov 2026 (§cohort-archive): the year group, kept, so a year group that has left can be archived after its class codes are
     used again. At the END, for the same reason as Accommodation. */
  cols.push({ h:'Cohort', w:96, align:'center', fmt:'0', edit:true,
              note:'The year group, by the year it finishes Year 11: in 2026–27, Y11 is 2027, Y10 is 2028 and Y9 is 2029. Written when the ' +
                   'pupil is put in a class (an import, or Move on the teacher page) and kept when they leave, so a year group that has left ' +
                   'can be archived even after its class codes are used again (the teacher page, Set homework). Change it only if a pupil ' +
                   'changes year group. Keep it right after Accommodation.' });
  /* 25 Nov 2026 (§boarders): who boards, with the dates the teacher page writes. At the END, for the same reason as Accommodation. */
  cols.push({ h:'Boarder', w:190, edit:true,
              note:'A boarder: their boarding house (Pyoseon, Aewol, Yongduam, Iho), or Yes. Empty = a day pupil.\n\nBoarders hand in their ' +
                   'devices at 21:00, so ⏱️ Homework habits (the teacher page) marks 📱 when a boarder worked on homework between 21:45 and ' +
                   '06:00 on a school night (one that begins Sunday to Thursday).\n\nUse the teacher page (Students: the Boarder button on a ' +
                   'pupil\'s card, or the Boarders box for a whole list). It writes the dates: "Iho · until 2026-11-25" = they stopped boarding ' +
                   'that day, and their nights as a boarder before it still count; "Iho · from 2026-12-02" = they began that day. Keep it ' +
                   'right after Cohort.' });

  /* THE GUARD (the verification audit, 8 Oct 2026): _dress2_ writes the heading row BY POSITION, so it may only run where
     every column already carries its own heading, or none. A column out of its place (Accommodation or Labs started
     dragged next to the names, a lab among the trailing columns, a lab added to LABS before Tidy up gave it a column, a
     teacher's own column among them) would otherwise take its neighbour's heading, and School email with it: every save
     refused, and the next 📊 Refresh wrote over the addresses. Then the tab is NOT restyled, and Tidy up and Refresh say
     which column is where. Saving, the import and Refresh find every column by its heading, so they go on working. */
  _STUDENTS_NOT_STYLED_ = '';
  var have = sh.getLastColumn() ? sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0]
               .map(function (h) { return String(h || '').replace(/^✎\s*/, '').trim(); }) : [];
  var ORDER = ' Put the columns back in their order (Name, Class, the labs, Labs started, Average, School email, Classroom course, ' +
              'Imported, Classroom user id, Course id, Accommodation, Cohort, Boarder; columns of your own after those), then press Tidy up again ' +
              '(it also gives a newly added lab its column).';
  for (var gi = 0; gi < cols.length; gi++) {
    /* a heading twice (the script reads the first, which may be the empty one); the planned heading standing somewhere else
       (an empty column inserted before it: written over, the empty one became the column every save reads); a different
       heading in a planned column (the final verification audit, 8 Oct 2026) */
    var want = cols[gi].h, seenAt = have.indexOf(want), twice = seenAt >= 0 ? have.indexOf(want, seenAt + 1) : -1, why = '';
    if (twice >= 0) why = 'two columns are headed "' + want + '" (' + _colA1_(seenAt + 1) + ' and ' + _colA1_(twice + 1) + '), and ' +
      'the script reads only the first. Keep the one that holds your entries and delete the other (Tidy up removes it by itself ' +
      'when it is empty), then press Tidy up again.';
    else if (seenAt >= 0 && seenAt !== gi) why = '"' + want + '" stands in column ' + _colA1_(seenAt + 1) + ', but belongs in column ' +
      _colA1_(gi + 1) + (have[gi] ? ', where "' + have[gi] + '" is.' + ORDER
        : ', which has no heading. Tidy up removes that column when it is empty; if it holds something of yours, move it after ' +
          'the last column (Boarder), then press Tidy up again.');
    else if (have[gi] && have[gi] !== want) {
      var k1 = have[gi].toLowerCase().replace(/[^a-z]/g, ''), k2 = want.toLowerCase().replace(/[^a-z]/g, '');
      why = 'column ' + _colA1_(gi + 1) + ' holds "' + have[gi] + '", where "' + want + '" belongs.' + (k1.indexOf(k2) === 0 || k2.indexOf(k1) === 0
        ? ' If it is that column, type "' + want + '" as its heading, exactly so, then press Tidy up again.'   /* retyped: "accommodation", "Accommodations" */
        : ORDER);
    }
    if (why) {
      _STUDENTS_NOT_STYLED_ = 'The Students tab was NOT restyled, so that no heading is written over another column: ' + why +
                              ' Saving and the progress figures still work.';
      return;
    }
  }

  if (_styleSkip_(sh, cols)) return;   /* already formatted as it was (10 Oct 2026): Tidy up formatted this tab twice a run */
  var rows = _dress2_(sh, cols, { freezeCols: 2, tab:'#14572B' });
  if (!rows) { _styleNoted_(sh, cols); return; }

  var first = 3, L = LABS.length;
  var rules = [
    SpreadsheetApp.newConditionalFormatRule()
      .setGradientMinpointWithValue(LOW, SpreadsheetApp.InterpolationType.NUMBER, '0')
      .setGradientMidpointWithValue(MID, SpreadsheetApp.InterpolationType.NUMBER, '0.6')
      .setGradientMaxpointWithValue(HIGH, SpreadsheetApp.InterpolationType.NUMBER, '1')
      .setRanges([sh.getRange(2, first, rows, L), sh.getRange(2, first + L + 1, rows, 1)]).build()
  ];
  /* the grey of a lab not built yet goes on THAT lab's column: the headings above are in the sheet's order, which can
     differ from LABS' (labs-script-006) */
  order.forEach(function (l, i) {
    if (built[l.id]) return;
    rules.push(SpreadsheetApp.newConditionalFormatRule().whenCellEmpty()
      .setBackground('#F2F2EF').setRanges([sh.getRange(2, first + i, rows, 1)]).build());
  });
  sh.setConditionalFormatRules(rules);
  _styleNoted_(sh, cols);
}

/* The dashboard: every student, every lab, best score so far. Read straight out of each lab's tab, which
   holds one row per student — so a name is matched by email, not by how it was typed — and written as
   values rather than formulas, so a lab nobody has used simply leaves its column empty. */
/* 📊 Refresh everyone's progress from the menu: one heavy job at a time (10 Oct 2026). Tidy up's own "everyone's progress"
   part calls refreshDashboard itself, so the guard is here and on the button, never inside it. */
function refreshDashboardMENU_() {
  if (!_isAdminCaller_()) return;
  var busy = _jeOneGoBegin_('refresh', '📊 Refresh everyone\'s progress');
  if (busy) { try { SpreadsheetApp.getUi().alert('📊 Refresh everyone\'s progress', busy, SpreadsheetApp.getUi().ButtonSet.OK); } catch (e) {} return; }
  try { refreshDashboard(); } finally { _jeOneGoEnd_('refresh'); }
}
function refreshDashboard() {
  if (!_isAdminCaller_()) return;   /* reachable by anyone via google.script.run: these are expensive owner-privileged writes */
  var sh = _sheet_(T_STUDENTS);
  var rows = Math.max(0, sh.getLastRow() - 1);
  if (!rows) {
    _styleStudents_();
    if (_STUDENTS_NOT_STYLED_) { try { SpreadsheetApp.getActive().toast(_STUDENTS_NOT_STYLED_, 'Biology Labs', 30); } catch (e) {} }
    return;
  }

  var EMAIL_COL = _emailCol_(sh);
  var emails = sh.getRange(2, EMAIL_COL, rows, 1).getValues();
  var rowOf = {};
  emails.forEach(function (r, i) { var e = _cleanEmail_(r[0]); if (e) rowOf[e] = i; });

  var L = LABS.length;
  var grid = emails.map(function () { var a = []; for (var i = 0; i < L + 2; i++) a.push(''); return a; });

  LABS.forEach(function (lab, c) {
    var tab = _ss_().getSheetByName(lab.name);
    if (!tab || tab.getLastRow() < 2) return;
    var n = tab.getLastRow() - 1;
    var pct = tab.getRange(2, 5, n, 1).getValues();
    var mail = tab.getRange(2, LAB_EMAIL, n, 1).getValues();
    for (var i = 0; i < n; i++) {
      var e = _cleanEmail_(mail[i][0]);
      if (!e || !(e in rowOf) || pct[i][0] === '') continue;
      grid[rowOf[e]][c] = Number(pct[i][0]) || 0;
    }
  });

  grid.forEach(function (row) {
    var done = 0, sum = 0;
    for (var c = 0; c < L; c++) if (row[c] !== '') { done++; sum += row[c]; }
    row[L] = done || '';
    row[L + 1] = done ? sum / done : '';
  });

  /* labs-script-006 (30 Sep 2026) — each figure goes under ITS OWN heading, found by name, never by where the lab sits
     in LABS. The sheet keeps its lab columns in the order they were made (_labOrderOnSheet_), and a lab added to LABS
     later gets a column at the END of the labs (_repairStudentColumns_), so the two orders can part: written by LABS
     position, Plants (put in the middle of LABS on 8 Sep) showed under Inheritance, and every lab after it one heading
     to the right. A lab with no column yet (Tidy up adds one) is left out, never written over its neighbour; its work
     still counts in Labs started and Average. */
  var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0]
               .map(function (h) { return String(h || '').replace(/^✎\s*/, '').trim(); });
  var put = [];                                     /* [sheet column, place in a grid row] */
  LABS.map(function (l) { return l.name; }).concat(['Labs started', 'Average']).forEach(function (name, k) {
    var at = head.indexOf(name);
    if (at >= 0) put.push([at + 1, k]);
  });
  put.sort(function (a, b) { return a[0] - b[0]; });
  /* one write per run of neighbouring columns: a single write on a sheet laid out as Tidy up lays it out */
  for (var lo = 0; lo < put.length; ) {
    var hi = lo;
    while (hi + 1 < put.length && put[hi + 1][0] === put[hi][0] + 1) hi++;
    var a0 = lo, a1 = hi;
    sh.getRange(2, put[lo][0], rows, hi - lo + 1).setValues(grid.map(function (row) {
      var out = []; for (var j = a0; j <= a1; j++) out.push(row[put[j][1]]); return out;
    }));
    lo = hi + 1;
  }
  _styleStudents_();
  SpreadsheetApp.getActive().toast('Progress updated for ' + rows + ' students.' + (_STUDENTS_NOT_STYLED_ ? ' ' + _STUDENTS_NOT_STYLED_ : ''),
                                   'Biology Labs', _STUDENTS_NOT_STYLED_ ? 30 : 5);
}


function _styleLabs_() {
  _dress2_(_sheet_(T_LABS), [
    { h:'Lab id', w:170, note:'What the lab\'s own page sends, from the script\'s own list of labs. Tidy up writes this tab afresh, so a change typed here does not last.' },
    { h:'Lab', w:130, note:'The name of this lab\'s tab in this spreadsheet.' },
    { h:'Topic', w:200, note:'Which IGCSE topic it covers.' },
    { h:'Saves', w:100, align:'center', fmt:'0', note:'How many saves that lab has had. Counted for you.' }
  ], { freezeCols: 2, tab:'#6E8F7C' });
}

/* "Saves" on the Labs tab (labs-script-007, 30 Sep 2026): each lab tab's own Saves column (J), added up. It used to
   count the Class column, which every pupil has from the moment they are imported, so it showed the size of the
   roster. The formula is the script's ("Counted for you"): _labsRows_ writes it into every lab's row. */
function _labsSaves_(row) {
  return '=IFERROR(SUM(INDIRECT("\'"&B' + row + '&"\'!J2:J")),0)';
}
/* The Labs tab, written afresh from LABS by every Tidy up (labs-script-019; Daniel's choice, 1 Oct 2026): one row
   per lab, in LABS order, so a lab the script no longer has (Plant nutrition and Plant transport, before plants-lab)
   goes, and a new lab gets its row. The old Questions column goes too: nothing read it (a save is checked against
   LABS). A column of the teacher's own (any other heading, or notes typed under none) is kept, as _labColsReady_ keeps
   one on a lab tab: it stays to the right of ours, and each of its cells stays with its lab (found by Lab id, else by
   Lab). A row of a lab the script no longer has is kept only while the teacher's own columns hold something on it.
   Returns a line for Tidy up's message, or ''. */
var LABS_TAB_COLS = ['Lab id', 'Lab', 'Topic', 'Saves'];
function _labsRows_(sh) {
  /* a heading read as its letters only, so "✎ Questions" is still the old Questions column */
  var norm = function (v) { return String(v == null ? '' : v).toLowerCase().replace(/[^a-z]/g, ''); };
  var typed = function (v) { return String(v == null ? '' : v).trim() !== ''; };
  var ours = LABS_TAB_COLS.map(norm), said = [];
  /* The Questions column goes as a whole column, so a column of the teacher's to its right moves left with its own
     width, colours and notes. */
  var lastC = sh.getLastColumn();
  if (lastC > 0) {
    var h0 = sh.getRange(1, 1, 1, lastC).getValues()[0];
    for (var q = h0.length - 1; q >= 0; q--) {
      if (norm(h0[q]) !== 'questions') continue;
      sh.deleteColumn(q + 1);
      if (!said.length) said.push('the Questions column went (nothing read it)');
    }
  }
  var lastR = sh.getLastRow(), vals = [], forms = [];
  lastC = sh.getLastColumn();
  if (lastR > 0 && lastC > 0) {
    var all = sh.getRange(1, 1, lastR, lastC);
    vals = all.getValues();
    forms = all.getFormulas();
  }
  /* a cell as the teacher left it: its formula if it has one, else its value (text that looks like a formula is
     written back as text, through _plain_) */
  var cell = function (r, c) {
    if (forms[r] && forms[r][c]) return forms[r][c];
    return typeof vals[r][c] === 'string' ? _plain_(vals[r][c]) : vals[r][c];
  };
  /* ours by heading (the first of each); any other column with something in it is the teacher's */
  var at = {}, own = [];
  (vals[0] || []).forEach(function (h, c) {
    var k = norm(h);
    if (ours.indexOf(k) >= 0 && at[k] === undefined) { at[k] = c; return; }
    for (var r = 0; r < vals.length; r++) if (typed(cell(r, c))) { own.push(c); return; }
  });
  var text = function (r, k) { return at[k] === undefined ? '' : String(vals[r][at[k]] == null ? '' : vals[r][at[k]]).trim(); };
  var theirs = function (r) { return own.map(function (c) { return r > 0 ? cell(r, c) : ''; }); };
  var used = {};
  var rows = LABS.map(function (l, i) {
    var from = -1;
    for (var r = 1; r < vals.length && from < 0; r++) {
      if (used[r]) continue;
      if (text(r, 'labid') === l.id || (text(r, 'lab') !== '' && text(r, 'lab') === l.name)) { used[r] = 1; from = r; }
    }
    return [l.id, l.name, l.topic, _labsSaves_(i + 2)].concat(theirs(from));
  });
  var gone = [], kept = [];
  for (var r = 1; r < vals.length; r++) {
    if (used[r]) continue;
    var label = text(r, 'lab') || text(r, 'labid');
    if (!own.some(function (c) { return typed(cell(r, c)); })) { if (label) gone.push(label); continue; }
    kept.push(label || 'a row with no lab');
    rows.push([text(r, 'labid'), text(r, 'lab'), text(r, 'topic'), ''].concat(theirs(r)));
  }
  if (gone.length) said.push('removed ' + gone.join(', ') + ', which the script no longer has');
  if (kept.length) said.push('kept ' + kept.join(', ') + ', which the script no longer has, because you typed on ' +
                             (kept.length === 1 ? 'its row: delete it' : 'their rows: delete them') + ' when you are done');
  var out = [LABS_TAB_COLS.concat(own.map(function (c) { return cell(0, c); }))].concat(rows);
  var width = out[0].length;
  if (sh.getMaxColumns() < width) sh.insertColumnsAfter(sh.getMaxColumns(), width - sh.getMaxColumns());
  _room_(sh, out.length);
  /* 9 Oct 2026: written over, then what is left beyond it cleared — never cleared first, so a stop between the two
     calls cannot leave the tab blank (the teacher's own cells were held only in this call) */
  sh.getRange(1, 1, out.length, width).setValues(out);
  if (lastC > width) sh.getRange(1, width + 1, Math.min(lastR, out.length), lastC - width).clearContent();
  if (lastR > out.length) sh.deleteRows(out.length + 1, lastR - out.length);
  return said.length ? 'Labs tab: ' + said.join('; ') + '.' : '';
}

function _styleLab_(sh) {
  var rows = _dress2_(sh, LAB_COLS, { freezeCols: 2, tab:'#3D7A54' });
  if (!rows) return;
  sh.setConditionalFormatRules([
    SpreadsheetApp.newConditionalFormatRule()
      .setGradientMinpointWithValue(LOW, SpreadsheetApp.InterpolationType.NUMBER, '0')
      .setGradientMidpointWithValue(MID, SpreadsheetApp.InterpolationType.NUMBER, '0.6')
      .setGradientMaxpointWithValue(HIGH, SpreadsheetApp.InterpolationType.NUMBER, '1')
      .setRanges([sh.getRange(2, 5, rows, 1)]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('progress')
      .setBackground(MID).setFontColor('#7A5B00')
      .setRanges([sh.getRange(2, 6, rows, 1)]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('complete')
      .setBackground(HIGH).setFontColor('#265C33')
      .setRanges([sh.getRange(2, 6, rows, 1)]).build(),
    /* nothing saved yet: the row is a name waiting, not a bad mark */
    SpreadsheetApp.newConditionalFormatRule().whenCellEmpty()
      .setBackground('#FAFAF7')
      .setRanges([sh.getRange(2, 3, rows, 1)]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenNumberLessThan(0.4)
      .setFontColor('#A3342A').setBold(true)
      .setRanges([sh.getRange(2, 5, rows, 1)]).build()
  ]);
}



/* ============================================================
   6. Plumbing
   ============================================================ */
/* Which spreadsheet this is.
   If the script lives inside the Sheet (Extensions ▸ Apps Script), it works this out on
   its own the first time you run anything from the Sheet, and remembers it — so pasting a
   fresh copy of this file never breaks the deployment. SHEET_ID is only needed for a
   stand-alone script, or to point it at a different Sheet. */
var _SHEET_ID_CACHE = null;
function _sheetId_() {
  if (SHEET_ID && SHEET_ID !== 'PASTE_YOUR_SHEET_ID_HERE') return SHEET_ID;
  if (_SHEET_ID_CACHE) return _SHEET_ID_CACHE;
  var props = PropertiesService.getScriptProperties();
  var kept = props.getProperty('SHEET_ID');
  if (kept) { _SHEET_ID_CACHE = kept; return kept; }
  var active = SpreadsheetApp.getActiveSpreadsheet();      /* null in a web app; set from the Sheet */
  if (active) { props.setProperty('SHEET_ID', active.getId()); _SHEET_ID_CACHE = active.getId(); return active.getId(); }
  throw new Error('This script does not know which spreadsheet to use. Open the Sheet and run ' +
                  '🧪 Biology Labs ▸ Check the set-up once — that remembers it — then Deploy ▸ ' +
                  'Manage deployments ▸ pencil ▸ New version ▸ Deploy.');
}
/* openById is a round trip to the Sheets service, and this is called from inside loops over
   every lab, so Tidy up was paying for it hundreds of times. One call per execution is enough:
   a script run is short-lived, and the handle stays good for all of it. */
var _SS_CACHE = null;
function _ss_() {
  if (!_SS_CACHE) _SS_CACHE = SpreadsheetApp.openById(_sheetId_());
  return _SS_CACHE;
}
function _sheet_(name) {
  var ss = _ss_(), sh = ss.getSheetByName(name);
  if (sh) return sh;
  sh = ss.insertSheet(name);
  if (name === T_LABS) {
    _labsRows_(sh);                                  /* one row per lab in LABS: _labsRows_ is this tab's one writer */
  } else if (name === T_STUDENTS) {
    var head = ['Name', 'Class'].concat(LABS.map(function (l) { return l.name; })).concat(STUDENT_TRAIL);
    /* A new sheet has 26 columns and there are more headings than that once every topic has
       a lab, so make room before writing or the write is outside the grid. */
    if (sh.getMaxColumns() < head.length) {
      sh.insertColumnsAfter(sh.getMaxColumns(), head.length - sh.getMaxColumns());
    }
    sh.getRange(1, 1, 1, head.length).setValues([head]);
  }
  return sh;
}

/* ------------------------------------------------------------
   Tidy up has to be safe to press in November, on a sheet holding a term of marks. Everything
   below works to one rule:

       NOTHING THAT HOLDS DATA IS MOVED, RELABELLED OR DELETED.

   A column is removed only when every cell under its heading is empty. A column with figures
   in it is kept and named in the report instead. So anything unexpected is something you read
   straight away, not something you find in a mark book months later. The report is written
   beside the button and stays there.
   ------------------------------------------------------------ */
function _studentHeadings_() {
  return ['Name', 'Class']
         .concat(LABS.map(function (l) { return l.name; }))
         .concat(STUDENT_TRAIL);
}

function _repairStudentSheet_() {
  var sh = _sheet_(T_STUDENTS), notes = [];
  if (sh.getLastColumn() < 3) return notes;

  function heads() {
    return sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0]
             .map(function (h) { return String(h || '').replace(/^\u270E\s*/, '').trim(); });
  }
  function rowCount() { return Math.max(0, sh.getLastRow() - 1); }
  function isEmpty(c) {
    var rows = rowCount();
    if (!rows) return true;
    var v = sh.getRange(2, c, rows, 1).getValues();
    for (var i = 0; i < v.length; i++) {
      if (String(v[i][0] === null || v[i][0] === undefined ? '' : v[i][0]).trim() !== '') return false;
    }
    return true;
  }
  /* Right to left, so deleting one column cannot shift the next one still to be looked at. */
  function dropEmpty(cols, what) {
    var head = heads(), gone = 0, kept = [];
    cols.sort(function (a, b) { return b - a; }).forEach(function (c) {
      if (isEmpty(c)) { sh.deleteColumn(c); gone++; }
      else kept.push(head[c - 1]);
    });
    if (gone) notes.push(gone + ' empty ' + what + ' column' + (gone === 1 ? '' : 's') + ' removed.');
    if (kept.length) {
      notes.push('Kept, because there is still something in ' +
                 (kept.length === 1 ? 'it' : 'them') + ': ' + kept.join(', ') +
                 '. Move what you want out of the way, then press Tidy up again.');
    }
  }

  /* 1. the same heading twice. The leftmost is the real one — it is where the script reads and writes. So an EMPTY leftmost
        copy before a copy that holds entries goes first (an empty column given the heading by hand, as a note once said:
        every save then read the empty one; the final verification audit, 8 Oct 2026), then every other empty copy. */
  var head = heads(), copies = Object.create(null), lead = [];
  head.forEach(function (h, i) { if (h) (copies[h] = copies[h] || []).push(i + 1); });
  Object.keys(copies).forEach(function (h) {
    var c = copies[h];
    if (c.length > 1 && isEmpty(c[0]) && c.slice(1).some(function (x) { return !isEmpty(x); })) lead.push(c[0]);
  });
  if (lead.length) {
    var leadNames = lead.map(function (c) { return '"' + head[c - 1] + '"'; }).join(', ');
    lead.sort(function (a, b) { return b - a; }).forEach(function (c) { sh.deleteColumn(c); });
    notes.push('An empty column headed ' + leadNames + ' stood before the column of that name that holds your entries, so the ' +
               'script read the empty one. Removed.');
  }
  head = heads();
  var firstAt = {}, dupes = [];
  head.forEach(function (h, i) {
    if (!h) return;
    if (firstAt[h] === undefined) firstAt[h] = i; else dupes.push(i + 1);
  });
  if (dupes.length) dropEmpty(dupes, 'repeated');

  /* 1b. an EMPTY column with no heading among the script's own columns (put in by hand): the headings are written by
         position, so it would take the next column's heading and place (the final verification audit, 8 Oct 2026). Removed
         only when every cell in it is empty; one that holds something is left where it is, and the guard in
         _styleStudents_ names it. */
  head = heads();
  var planned = _studentHeadings_(), lastPlanned = -1, blanks = [];
  head.forEach(function (h, i) { if (h && planned.indexOf(h) >= 0) lastPlanned = i; });
  for (var bi = 2; bi < lastPlanned; bi++) { if (!head[bi] && isEmpty(bi + 1)) blanks.push(bi + 1); }
  if (blanks.length) {
    blanks.sort(function (a, b) { return b - a; }).forEach(function (c) { sh.deleteColumn(c); });
    notes.push(blanks.length + ' empty column' + (blanks.length === 1 ? '' : 's') + ' with no heading removed from among the ' +
               'Students tab’s columns.');
  }

  /* 2. a heading this script no longer knows: a lab taken out of LABS, a renamed lab under its
        old name, or something typed in by hand. */
  head = heads();
  var known = _studentHeadings_(), strays = [];
  head.forEach(function (h, i) { if (h && known.indexOf(h) < 0) strays.push(i + 1); });
  if (strays.length) dropEmpty(strays, 'unrecognised');

  /* 3. an address carries whatever was pasted with it, and a save is matched on the address.
        A trailing space is invisible and loses every mark that student ever saves. */
  head = heads();
  var ec = head.indexOf('School email') + 1, rows = rowCount(), fixed = 0;
  if (ec > 0 && rows > 0) {
    var v = sh.getRange(2, ec, rows, 1).getValues(), out = [];
    for (var i = 0; i < v.length; i++) {
      var was = String(v[i][0] === null || v[i][0] === undefined ? '' : v[i][0]);
      var now = _cleanEmail_(was);
      if (now && now.indexOf('@') > 0 && now !== was) { out.push([now]); fixed++; }
      else out.push([was]);
    }
    if (fixed) {
      sh.getRange(2, ec, rows, 1).setValues(out);
      notes.push(fixed + ' school address' + (fixed === 1 ? '' : 'es') +
                 ' had spaces or hidden characters around ' + (fixed === 1 ? 'it' : 'them') +
                 ', which stops their work being matched. Cleaned.');
    }
  }
  /* 4. two rows sharing one address. Nothing is deleted, because either row might be the right
        one, but it has to be said: a save is matched on the address and the first row wins,
        so the other student's name is written over theirs on every lab tab the next time this
        runs. On the sheet it looks like marks moving between people. */
  head = heads();
  ec = head.indexOf('School email') + 1;
  rows = rowCount();
  if (ec > 0 && rows > 0) {
    var addr = sh.getRange(2, ec, rows, 1).getValues();
    var who = sh.getRange(2, 1, rows, 1).getValues();
    var at = {}, clashes = [];
    for (var j = 0; j < addr.length; j++) {
      var a = _cleanEmail_(addr[j][0]);
      if (!a) continue;
      if (at[a] === undefined) { at[a] = j; continue; }
      clashes.push(a + ' (rows ' + (at[a] + 2) + ' and ' + (j + 2) + ': ' +
                   String(who[at[a]][0]) + ', ' + String(who[j][0]) + ')');
    }
    if (clashes.length) {
      notes.push('TWO ROWS SHARE ONE ADDRESS, so one student\u2019s marks will be filed under ' +
                 'the other: ' + clashes.join('; ') + '. Nothing was changed \u2014 correct the ' +
                 'address and press Tidy up again.');
    }
  }

  return notes;
}

/* The same on every lab tab: a student's row is found by the address in it, so a stray space
   there loses their marks just as surely. */
function _repairLabEmails_() {
  var fixed = 0, tabs = 0, busyTabs = [];
  LABS.forEach(function (l) {
    var sh = _ss_().getSheetByName(l.name);
    if (!sh || sh.getLastRow() < 2) return;
    /* 9 Oct 2026: read and written under the script lock, so a row deleted or added meanwhile cannot shift what is
       written back (a busy lock: this tab is passed over, and the next Tidy up cleans it) */
    var lock = LockService.getScriptLock();
    try { lock.waitLock(5000); } catch (e) { busyTabs.push(l.name); return; }
    try {
      if (sh.getLastRow() < 2) return;
      var rows = sh.getLastRow() - 1;
      var v = sh.getRange(2, LAB_EMAIL, rows, 1).getValues(), out = [], n = 0;
      for (var i = 0; i < v.length; i++) {
        var was = String(v[i][0] === null || v[i][0] === undefined ? '' : v[i][0]);
        var now = _cleanEmail_(was);
        if (now && now.indexOf('@') > 0 && now !== was) { out.push([now]); n++; }
        else out.push([was]);
      }
      if (n) { sh.getRange(2, LAB_EMAIL, rows, 1).setValues(out); fixed += n; tabs++; }
    } finally { lock.releaseLock(); }
  });
  var said = busyTabs.length ? ['The addresses on ' + busyTabs.join(', ') + ' were not checked this time (pupils were saving); the next Tidy up checks them.'] : [];
  if (!fixed) return said;
  return [fixed + ' address' + (fixed === 1 ? '' : 'es') + ' on ' + tabs + ' lab tab' +
          (tabs === 1 ? '' : 's') + ' had spaces or hidden characters around them. Cleaned.'].concat(said);
}

/* The labs in the order this sheet already lists them, then any it has not seen. */
function _labOrderOnSheet_(sh) {
  var out = [], seen = {}, n = sh.getLastColumn();
  if (n > 0) {
    sh.getRange(1, 1, 1, n).getValues()[0].forEach(function (h) {
      var name = String(h || '').replace(/^✎\s*/, '').trim();
      for (var i = 0; i < LABS.length; i++) {
        if (LABS[i].name === name && !seen[LABS[i].id]) { seen[LABS[i].id] = 1; out.push(LABS[i]); }
      }
    });
  }
  LABS.forEach(function (l) { if (!seen[l.id]) { seen[l.id] = 1; out.push(l); } });
  return out;
}

/* Formatting trims a tab down to six spare rows, so a fresh sheet's thousand are long gone by
   the time a second class is imported. Writing past the last row throws, and the import dies
   part way with some tabs done and some not. Every append asks for room first. */
function _room_(sh, needRow) {
  var have = sh.getMaxRows();
  if (needRow > have) sh.insertRowsAfter(have, needRow - have + 10);
  return sh;
}

/* Where the school email actually is on the Students tab.
   It used to be worked out as 3 + LABS.length + 2 — Name, Class, one column per lab, then
   Labs started and Average. That is right for a sheet built by THIS version of the script,
   and wrong for one built before a lab was added: the sheet still has the old number of lab
   columns, so the count points a column too far and nobody is found on the roster. Every
   save then comes back "not on this class list", with nothing to say why.
   So: read the heading row and find it. Falls back to the old arithmetic only if the sheet
   has no heading yet. */
function _emailCol_(sh) {
  var n = sh.getLastColumn();
  if (n > 0) {
    var head = sh.getRange(1, 1, 1, n).getValues()[0];
    for (var i = 0; i < head.length; i++) {
      if (String(head[i] || '').replace(/^✎\s*/, '').trim() === 'School email') return i + 1;
    }
  }
  return 3 + LABS.length + 2;
}

/* A lab added since the Students tab was built has no column there. Insert one at the end of the
   labs already there, so no existing column moves and no heading is written over values that
   belong to something else. */
function _repairStudentColumns_() {
  var sh = _sheet_(T_STUDENTS);
  var n = sh.getLastColumn();
  if (n < 3) return 0;
  var head = sh.getRange(1, 1, 1, n).getValues()[0]
               .map(function (h) { return String(h || '').replace(/^✎\s*/, '').trim(); });
  if (head.indexOf('Labs started') < 0 && head.indexOf('School email') < 0) return 0;
  var added = 0;
  /* In LABS order among themselves. The sheet's lab columns can then stand in another order than
     LABS', and that is fine: _styleStudents_ follows the sheet (_labOrderOnSheet_) and refreshDashboard
     finds each lab by its heading (labs-script-006). */
  for (var i = 0; i < LABS.length; i++) {
    if (head.indexOf(LABS[i].name) >= 0) continue;
    var at = head.indexOf('Labs started');      /* on the end of the labs already there, so no
                                                   existing column is ever moved or relabelled */
    if (at < 0) at = head.indexOf('School email');
    sh.insertColumnBefore(at + 1);
    sh.getRange(1, at + 1).setValue(LABS[i].name);
    head.splice(at, 0, LABS[i].name);
    added++;
  }
  return added;
}

/* The columns after the labs, in their order (_studentHeadings_). A heading the sheet lacks is decided by the column right
   after its neighbour, where it belongs:
   - nothing there, or the NEXT heading of this list (its column was deleted): it is INSERTED there;
   - for Accommodation, the one heading added after tabs were in use (STUDENT_TRAIL_NEW; every tab has had the others since
     7 Sep 2026), a column of the teacher's own (another heading, or notes under none): it is INSERTED before it, never
     written over it (found 8 Oct 2026, adding Accommodation);
   - a column with NO heading that is empty or holds only this column's own kind of value (its heading cleared by mistake),
     or one headed like it ("Accommodations"): nothing is inserted. The first gets its heading back from _dress2_; the
     second is named by _styleStudents_' guard. An inserted empty column would have become the one every save reads, the
     real one pushed aside (the final verification audit, 8 Oct 2026: School email, Accommodation).
   Nothing is ever MOVED: a first version moved a misplaced column back next to its neighbour, and with Labs started dragged
   next to the names it pulled the hidden addresses along and every save was refused (the verification audit, 8 Oct 2026).
   A column out of its place is left where it is; the guard then refuses to restyle the tab and says which one. A heading
   whose neighbour is missing too is left to _repairStudentSheet_ and the teacher. Returns the headings added. */
var STUDENT_TRAIL = ['Labs started', 'Average', 'School email', 'Classroom course', 'Imported', 'Classroom user id', 'Course id', 'Accommodation', 'Cohort', 'Boarder'];
/* §boarders (25 Nov 2026): NLCS Jeju's boarding houses; a house already on the Students tab counts too (_boardHouses_) */
var BOARD_HOUSES = ['Pyoseon', 'Aewol', 'Yongduam', 'Iho'];
var STUDENT_TRAIL_NEW = {                     /* the headings added after tabs were in use, and the values their own column holds */
  'Accommodation': /^(yes|y|true|no|n|x|o|false|[✓✔✅☑✗✘]️?)$/i,
  'Cohort': /^(19|20)\d\d$/,                    /* 20 Nov 2026, §cohort-archive */
  'Boarder': new RegExp('^(yes|y|true|no|n|x|false|boarder|' + BOARD_HOUSES.join('|') + ')?( · (from|until) \\d{4}-\\d\\d-\\d\\d){0,2}$', 'i') };   /* 25 Nov 2026, §boarders */
function _studentTrailColumns_(sh) {
  var n = sh.getLastColumn(), done = [];
  if (n < 3) return done;
  var heads = function () { return sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function (h) { return String(h || '').replace(/^✎\s*/, '').trim(); }); };
  var key = function (h) { return String(h || '').toLowerCase().replace(/[^a-z]/g, ''); };
  var ownKind = function (c, like) {          /* every cell under column c is empty, or a value of that column's own kind */
    var rows = sh.getLastRow() - 1;
    if (rows < 1) return true;
    return sh.getRange(2, c, rows, 1).getValues().every(function (r) { var v = String(r[0] == null ? '' : r[0]).trim(); return !v || like.test(v); });
  };
  var head = heads();
  for (var t = 1; t < STUDENT_TRAIL.length; t++) {
    var want = STUDENT_TRAIL[t], prev = head.indexOf(STUDENT_TRAIL[t - 1]);
    if (prev < 0 || head.indexOf(want) >= 0) continue;
    var next = prev + 1 < head.length ? head[prev + 1] : null, insert;
    if (next === null || STUDENT_TRAIL.indexOf(next) > t) insert = true;
    else if (!STUDENT_TRAIL_NEW[want]) insert = false;
    else if (next) insert = key(next).indexOf(key(want)) !== 0;
    else insert = !ownKind(prev + 2, STUDENT_TRAIL_NEW[want]);
    if (!insert) continue;
    sh.insertColumnAfter(prev + 1);
    sh.getRange(1, prev + 2).setValue(want);
    try { sh.showColumns(prev + 2); } catch (e) {}   /* inserted beside a hidden column (Course id), it must not be hidden too */
    done.push(want);
    head = heads();
  }
  return done;
}

/* The Cohort column (20 Nov 2026, §cohort-archive): the year a pupil finishes Year 11, so a year group that has left can be found
   after its class codes are used again (last year's 11C and this year's 11C). Written when a pupil is put in a class (an import,
   Move on the teacher page) and kept when they leave (LEFT …). Filled here, once, for a pupil with none, from their class: only a
   class of THIS school year (never before a class has been imported since 1 August, nor for a pupil in none of this year's
   classes, whose class code may be last year's). The teacher may type it too. Returns how many were filled. */
function _cohortFill_(sh) {
  try {
    var SC = _studentCols_(sh);
    if (!SC.cohort || sh.getLastRow() < 2 || SC.cohort > sh.getLastColumn()) return 0;
    var n = sh.getLastRow() - 1, cls = sh.getRange(2, 2, n, 1).getValues(), coh = sh.getRange(2, SC.cohort, n, 1).getValues(), blank = [];
    for (var i = 0; i < n; i++) if (String(coh[i][0] == null ? '' : coh[i][0]).trim() === '') blank.push(i);
    if (!blank.length) return 0;
    var L = _notThisYear_();
    if (!L.imported) return 0;
    var away = {}; L.rows.forEach(function (r) { away[r.email] = 1; });
    var em = sh.getRange(2, SC.email, n, 1).getValues(), w = [];
    blank.forEach(function (k) {
      var c = String(cls[k][0] || '').trim().toUpperCase(), e = _cleanEmail_(em[k][0]);
      if (!e || !c || c === 'TEST' || _isLeftClass_(c) || away[e]) return;
      var co = _classCohort_(c); if (co) w.push([k, co.grad]);
    });
    _writeRuns_(sh, SC.cohort, w, false);
    return w.length;
  } catch (e) { return 0; }
}

/* Put the tabs in order: Setup, Labs, Students, ✍️ Bio English, 📚 Homework, 👩‍🏫 Teachers,
   🔗 Teacher links, then one tab per lab in LABS order (the syllabus order, except that Plants,
   topic 6, comes after Reproduction), then Rejected. A new tab lands on the end, so without this
   the order would be the order the tabs happened to be made in. This moves them instead of
   rebuilding anything, so no data is touched. Any tab of your own that is not in this list is
   left where it is, after the ones that are. */
function _orderTabs_() {
  var ss = _ss_();
  /* the tabs a teacher actually opens sit at the front; the twenty lab tabs are data behind them */
  /* Bio English, the Write-Up Lab and 🔬 Practicals sit with the people, after Students and before the homework, not among the labs */
  var want = [T_SETUP, T_LABS, T_STUDENTS, T_ENGLISH, T_WRITEUP, T_PRACT, T_HOMEWORK, T_TEACHERS, T_LINKS]
             .concat(LABS.map(function (l) { return l.name; }))
             .concat([T_REJECTED]);
  var looking = null;
  try { looking = ss.getActiveSheet(); } catch (e) {}     /* put the teacher back where they were */
  var pos = 0, moved = 0;
  for (var i = 0; i < want.length; i++) {
    var sh = ss.getSheetByName(want[i]);
    if (!sh) continue;                                    /* a lab with no tab yet */
    pos++;
    if (sh.getIndex() === pos) continue;                  /* already in the right place */
    ss.setActiveSheet(sh);
    ss.moveActiveSheet(pos);
    moved++;
  }
  if (looking) { try { ss.setActiveSheet(looking); } catch (e) {} }
  return moved;
}

function _labById_(id) {
  for (var i = 0; i < LABS.length; i++) if (LABS[i].id === id) return LABS[i];
  return null;
}
/* A lab's tab is the class list for that lab: every student has a row from the moment
   they are imported, empty until their first save. So you can see at a glance who has done it
   and who has not, rather than waiting for rows to appear. */
function _labSheet_(lab) {
  var ss = _ss_(), sh = ss.getSheetByName(lab.name);
  if (!sh) {
    sh = ss.insertSheet(lab.name);
    sh.getRange(1, 1, 1, LAB_COLS.length).setValues([LAB_COLS.map(function (c) { return c.h; })]);
  }
  return _labColsReady_(sh);
}
/* A tab made before columns were added to LAB_COLS is narrower than LAB_COLS, and reading or writing past a
   sheet's last column THROWS — every save to it would fail until somebody pressed Tidy up. So the columns
   are added the moment a tab is used, with their headings. A heading cell that already holds something else
   (a column of the teacher's own) is never written over: a fresh column goes in front of it. Checked once
   per tab per six hours. */
function _labColsReady_(sh) { return _colsReady_(sh, LAB_COLS, LAB_SNAP, 'LABCOLS'); }
/* `cols` is a tab's column list, `from` how many of its columns every copy of the tab already has. */
function _colsReady_(sh, cols, from, tag) {
  var need = cols.length, cache = null, key = tag + need + '_' + sh.getName();
  try { cache = CacheService.getScriptCache(); } catch (e) {}
  var have = sh.getMaxColumns();
  if (have >= need && cache && cache.get(key)) return sh;
  if (have < need) sh.insertColumnsAfter(have, need - have);
  /* a heading read as its letters only, so "✎ Practised again" or "Practised again ✓" is still ours */
  var norm = function (v) { return String(v == null ? '' : v).toLowerCase().replace(/[^a-z]/g, ''); };
  var last = sh.getLastRow();
  for (var i = from; i < need; i++) {                    /* only the columns added later */
    var v = sh.getRange(1, i + 1).getValue();
    if (norm(v) === norm(cols[i].h)) continue;
    /* free only when its heading AND everything under it are blank; anything else is somebody's own column
       (notes typed under no heading too), moved one to the right and kept */
    if (String(v == null ? '' : v).trim() !== '' || (last >= 2 && !sh.getRange(2, i + 1, last - 1, 1).isBlank()))
      sh.insertColumnBefore(i + 1);
    sh.getRange(1, i + 1).setValue(cols[i].h);
    /* a column inserted beside a hidden one can come out hidden too: say which it is */
    if (cols[i].hide) sh.hideColumns(i + 1); else sh.showColumns(i + 1);
  }
  try { if (cache) cache.put(key, '1', 21600); } catch (e) {}
  return sh;
}
/* The rows of a lab tab, LAB_COLS wide, whatever the tab's own width: a read past the last column throws,
   and a column the tab does not have yet reads as blank. For the readers that must never write (the pull a
   student's page makes). */
function _labRows_(sh, from, n) {
  var w = Math.min(LAB_COLS.length, sh.getMaxColumns());
  return sh.getRange(from, 1, n, w).getValues().map(function (r) {
    while (r.length < LAB_COLS.length) r.push('');
    return r;
  });
}

/* Give every student on the roster a row here, and leave the ones already present alone.
   Safe to run as often as you like — it is keyed on the school email.
   9 Oct 2026: under the script lock, the lock a pupil's save takes, with every read made inside it. Before, the rows of
   pupils who left were deleted with no lock, one call a row (minutes for a year group), so a save that had found its row
   could then write it one row too high — over the pupil below. Now the empty rows go as runs of neighbours, bottom up,
   a call a run. A busy lock (pupils saving for 20 s) throws BUILD_BUSY: Tidy up's job does this lab again later. */
/* 10 Oct 2026 (Daniel: "they must finish"): the empty rows of pupils who left go in short batches (SEED_BATCH_MS), the
   lock given back between two batches (pupils' saves wait only a few seconds), and a job's step stops at st.deadline
   with 'more' — the next run goes on with the rows still left. Before, a lab with many scattered leavers was one long
   stretch under the lock, and a run Google stopped began it again from the start. */
var SEED_BATCH_MS = 4 * 1000, _SEED_GONE_ = {};   /* 10 Oct 2026: 4 s (8 s held the lock as long as a pupil's save waits for it) */
function _seedLab_(lab, notes, st) {
  for (;;) {
    var lock = LockService.getScriptLock();
    try { lock.waitLock(20000); } catch (e) { throw new Error(BUILD_BUSY); }
    var r;
    try { r = _seedLabLocked_(lab, notes, st); }
    finally { lock.releaseLock(); }
    if (r !== 'again') return r;
    if (st && st.deadline && Date.now() > st.deadline) return 'more';
  }
}
function _seedLabLocked_(lab, notes, st) {
  var sh = _labSheet_(lab);
  var roster = _sheet_(T_STUDENTS);
  if (roster.getLastRow() < 2) return sh;
  var EMAIL_COL = _emailCol_(roster);      /* the ROSTER's email column, not this lab tab's */
  var people = roster.getRange(2, 1, roster.getLastRow() - 1, EMAIL_COL).getValues();

  var have = {};
  if (sh.getLastRow() > 1) {
    sh.getRange(2, LAB_EMAIL, sh.getLastRow() - 1, 1).getValues()
      .forEach(function (r, i) { var e = _cleanEmail_(r[0]); if (e) have[e] = i + 2; });
  }
  /* Somebody taken off the Students tab should not linger on a lab tab. Their row goes only
     if nothing was ever saved in it. A row with marks on it is kept and named instead:
     deleting it would destroy the only record that the work was ever done, and a name can be
     removed from a roster by accident far more easily than a term of marks can be got back. */
  var onRoster = {};
  people.forEach(function (p) {
    var e = _cleanEmail_(p[EMAIL_COL - 1]);
    if (e) onRoster[e] = true;
  });
  if (sh.getLastRow() > 1) {
    var all = sh.getRange(2, 1, sh.getLastRow() - 1, LAB_COLS.length).getValues();
    var gone = 0, held = [], runEnd = -1;              /* runEnd: the lowest row of a run of rows to delete, waiting */
    var b0 = Date.now(), cut = false;
    var flush = function (k) { if (runEnd >= 0) { sh.deleteRows(k + 3, runEnd - k); runEnd = -1; if (Date.now() - b0 > SEED_BATCH_MS) cut = true; } };
    for (var k = all.length - 1; k >= 0; k--) {          /* bottom up, so a delete cannot shift the rest */
      if (cut) break;                                    /* this batch is long enough: the lock goes back, the rest next */
      var em = _cleanEmail_(all[k][LAB_EMAIL - 1]);
      var del = false;
      if (em && !onRoster[em]) {
        var saved = String(all[k][2]).trim() !== '' || Number(all[k][9]) > 0;
        if (saved) held.push(String(all[k][0] || em));
        else { del = true; gone++; delete have[em]; }
      }
      if (del) { if (runEnd < 0) runEnd = k; }
      else flush(k);
    }
    if (!cut) flush(-1);
    var seedKey = 'seedGone' + lab.id;
    if (cut) {                                           /* counted for the note at the end of this lab */
      if (st) st[seedKey] = (st[seedKey] || 0) + gone;
      else _SEED_GONE_[lab.id] = (_SEED_GONE_[lab.id] || 0) + gone;
      return 'again';
    }
    gone += (st ? (st[seedKey] || 0) : (_SEED_GONE_[lab.id] || 0));
    if (st) delete st[seedKey]; else delete _SEED_GONE_[lab.id];
    if (notes && gone) {
      notes.push(gone + ' row' + (gone === 1 ? '' : 's') + ' removed from ' + lab.name +
                 ' for people no longer on the Students tab.');
    }
    if (notes && held.length) {
      notes.push('Still on ' + lab.name + ' though no longer on the Students tab, because ' +
                 (held.length === 1 ? 'there are marks' : 'there are marks') + ' against ' +
                 (held.length === 1 ? 'them' : 'them') + ': ' + held.join(', ') + '.');
    }
  }

  /* Keeping every name and class true to the roster used to ask the sheet for one row, then write
     one row, PER PUPIL PER LAB — three hundred pupils across twenty labs is twelve thousand calls,
     and that is what made Tidy up run for minutes. Now: read the tab once, fix the names in memory,
     and write the two columns back in a single call only if something actually changed. */
  var add = [];
  var nLeft = sh.getLastRow() - 1;                 /* re-read AFTER the deletions above */
  var cur = nLeft > 0 ? sh.getRange(2, 1, nLeft, LAB_EMAIL).getValues() : [];
  var rowOf = {}, nameClass = [];
  cur.forEach(function (r, i) {
    nameClass.push([r[0], r[1]]);
    var e = _cleanEmail_(r[LAB_EMAIL - 1]);
    if (e) rowOf[e] = i;
  });
  var changed = false;
  people.forEach(function (p) {
    var email = _cleanEmail_(p[EMAIL_COL - 1]);
    if (!email) return;
    if (rowOf[email] !== undefined) {              /* already here: keep the name and class true to the roster */
      var i = rowOf[email];
      if (nameClass[i][0] !== p[0] || nameClass[i][1] !== p[1]) { nameClass[i] = [p[0], p[1]]; changed = true; }
      return;
    }
    var row = new Array(LAB_COLS.length).fill('');
    row[0] = p[0];                 /* name  */
    row[1] = p[1];                 /* class */
    row[LAB_EMAIL - 1] = email;
    add.push(row);
  });
  if (changed && nameClass.length) sh.getRange(2, 1, nameClass.length, 2).setValues(nameClass);
  if (add.length) {
    var at2 = sh.getLastRow() + 1;
    _room_(sh, at2 + add.length - 1);
    sh.getRange(at2, 1, add.length, LAB_COLS.length).setValues(add);
  }
  return sh;
}
/* Where this student's row is, adding one if they arrived after the last import. */
function _rowFor_(sh, email, student) {
  var last = sh.getLastRow();
  if (last > 1) {
    var col = sh.getRange(2, LAB_EMAIL, last - 1, 1).getValues();
    for (var i = 0; i < col.length; i++) {
      if (_cleanEmail_(col[i][0]) === email) return i + 2;
    }
  }
  var row = new Array(LAB_COLS.length).fill('');
  row[0] = student.name; row[1] = student.cls; row[LAB_EMAIL - 1] = email;
  _room_(sh, last + 1);
  sh.getRange(last + 1, 1, 1, LAB_COLS.length).setValues([row]);
  return last + 1;
}

/** "mouth 9/9 in 14 · stomach 8/9 in 21" — readable in one cell. */
function _stations_(o) {
  if (!o || typeof o !== 'object') return '';
  var out = [], n = 0;
  Object.keys(o).forEach(function (k) {
    if (n >= 40) return;                                     /* no lab has anything like 40 stations */
    if (!/^[A-Za-z0-9][A-Za-z0-9_-]{0,39}$/.test(k)) return;  /* ids only: also refuses __proto__ */
    out.push(k + ' ' + String(o[k]).slice(0, 40));
    n++;
  });
  /* uncapped, an oversized cell threw AFTER the score had been written, leaving a row with a new
     mark beside a stale code and stale per-station text */
  return out.join(' \u00b7 ').slice(0, 900);
}
/** "40 min" / "6 h" / "3 days" since the first question was checked. */
function _since_(iso) {
  if (!iso) return '';
  var then = new Date(iso);
  if (isNaN(then)) return '';
  var mins = Math.round((new Date() - then) / 60000);
  if (mins < 90) return mins + ' min';
  if (mins < 60 * 36) return Math.round(mins / 60) + ' h';
  return Math.round(mins / 1440) + ' days';
}
/* ============================================================
   5b. Completion codes — retired, September 2026
   ------------------------------------------------------------
   Every hand-in used to show the student a code (DL-3CL9-Q3MP), a checksum of name, class,
   score and lab that the Setup tab could read back. The page computed it with the same
   function as the server, so it proved nothing a student could not simply say — and now
   that a lab saves on its own, the "hand-in that never arrived" it existed for no longer
   happens. The Code column stays, hidden, for the rows that carry old ones.
   ============================================================ */
/* ============================================================
   Giving a student their own scores back
   ------------------------------------------------------------
   A student's progress lives in their browser. Clear the history, or open a lab on another
   device, and it is gone. What was SAVED is here, so the hubs ask for it back.

   Read only, and only ever the row belonging to the person holding the token. The email comes
   from the verified token, never from the request, so nobody can ask for anybody else's — and
   nothing about the class, the roster or another student is returned.
   ============================================================ */
function _ownProgress_(d) {
  /* answered for anyone with a Google account before now, and each answer read every lab tab in
     full — twenty full-sheet reads, as the owner, to discover the caller has no row */
  if (!_clientId_()) return _json_({ ok: false, why: 'sign-in is not set up' });
  var who = _whoSaving_(d);                       /* their own practice: this script's pass is enough */
  if (!who) return _json_({ ok: false, why: 'not signed in' });

  var out = {}, ss;
  try { ss = _ss_(); } catch (err) { return _json_({ ok: false, why: 'no spreadsheet' }); }
  /* answer nothing to anyone who is not on the roster, BEFORE reading a single lab tab */
  var me = _studentOf_(who.email);
  if (!me) return _json_({ ok: true, labs: {} });

  for (var i = 0; i < LABS.length; i++) {
    var lab = LABS[i];
    var sh = ss.getSheetByName(lab.name);          /* a lab with no tab yet is simply skipped */
    if (!sh) continue;
    var last = sh.getLastRow();
    if (last < 2) continue;

    var vals = _labRows_(sh, 2, last - 1);
    for (var r = 0; r < vals.length; r++) {
      if (_cleanEmail_(vals[r][LAB_EMAIL - 1]) !== who.email) continue;
      var score = Number(vals[r][2]);              /* Score */
      var here = String(vals[r][LAB_SNAP - 1] || ''), first = String(vals[r][LAB_FIRST - 1] || ''), best = String(vals[r][LAB_BEST - 1] || '');
      /* nothing saved yet. A row whose answers are all still wrong (Score 0) does come back: its "tried" letters
         stop another computer calling the next right answer "right first time". */
      if (!(score > 0) && !here && !first && !best) break;
      var rok = _roundsColOk_(sh);
      out[lab.id] = {
        done:      score > 0 ? score : 0,
        total:     Number(vals[r][3]) || lab.questions || 0,
        complete:  String(vals[r][5] || '') === 'complete',
        checks:    Number(vals[r][6]) || 0,
        firstTime: Number(vals[r][7]) || 0,
        handIns:   Number(vals[r][9]) || 0,
        handedIn:  true,
        at:        vals[r][10] ? new Date(vals[r][10]).toISOString() : null,
        /* `snap` is all a page from before goes reads, and it sends it straight back as its go 1. So a station on
           a later go gives its FIRST go there, never this go's letters: a redo must not become first-go answers.
           A page that knows goes reads `here`. */
        snap:      _snapForOldPages_(here, first),
        here:      here,                                     /* this go (goes, Sept 2026) */
        first:     first,                                    /* first go */
        best:      best,                                     /* best ever */
        /* every round and its checks, and the whole-lab resets (7 Oct 2026): the page keeps each count at the larger */
        rounds:    rok ? String(vals[r][LAB_ROUNDS - 1] || '') : '',
        resets:    rok ? _rParse_(vals[r][LAB_ROUNDS - 1]).resets : 0
      };
      break;
    }
  }
  /* their own homework in the labs, scored as the teacher's page scores it (29 Sep 2026); a page from before ignores it.
     acc: the teacher's accommodation for THIS pupil (8 Oct 2026), only when it is on */
  var ans = { ok: true, name: who.name || '', labs: out, homework: _ownHomework_(who.email, me.cls) };
  if (me.acc) ans.acc = 1;
  /* year: the pupil's own year group as a number, 9 for 9A (30 Nov 2026). A lab may show a part to some years only: the Cells
     Lab's photograph to draw from, August to November (js/views/micro.js LabYear). Nothing for a class that names no year. */
  var yr = _classCohort_(me.cls), yn = yr && yr.yearGroup ? Number(String(yr.yearGroup).replace(/\D/g, '')) : 0;
  if (yn) ans.year = yn;
  return _json_(ans);
}

/* A pupil's own open homework in the labs, for the lab pages to colour each homework station and say what is left.
   Each station is scored ON ITS OWN by the teacher's rule, _hwScoreOne_ on the same tabs and manifest the Set homework
   page reads (so the pupil and the teacher never disagree): done when every question has been answered right, part
   done when some have, not started when none have; for homework set since 4 Dec 2026 the rule of §hw80 (every question
   tried and at least 80% right at the first check of a round), with `r80` on each station for the lab page's summary and
   its hold on "Start this station again". Lab stations only (Bio English Lab lists its own homework, through
   english.mine); a station the lab no longer has is left out; homework stays until a month past its due date, as on
   the English site. Read only. Never throws: [] when anything is missing, so homework can never cost a pupil their
   progress. */
function _ownHomework_(email, cls) {
  var out = [];
  try {
    if (!email || !_ss_().getSheetByName(T_HOMEWORK)) return out;   /* no tab: nothing set (and none is made here) */
    var now = Date.now(), MONTH = 28 * 24 * 3600 * 1000, mine = [];
    _homeworkRows_().forEach(function (hw) {
      if (hw.waiting || !_hwIsFor_(hw, email, cls)) return;  /* set for a later date: not theirs yet */
      var dms = hw.due ? new Date(hw.due).getTime() : 0;
      if (dms && now - dms > MONTH) return;                         /* a month past its date: off their list */
      var tasks = hw.tasks.filter(function (t) { return t.labId !== ENGLISH_ID && t.labId !== WRITEUP_ID && (t.stationIds || []).length; });
      if (tasks.length) mine.push({ hw: hw, tasks: tasks });
    });
    if (!mine.length) return out;
    /* the labs' station list only: these are lab stations, so the English list is not needed (its entries are not read) */
    var m0 = _manifest_(), man = { labs: (m0 && m0.labs) || {} }, ids = [], need = {};
    need[email] = 1;
    mine.forEach(function (m) { m.tasks.forEach(function (t) { if (ids.indexOf(t.labId) < 0) ids.push(t.labId); }); });
    var index = _hwLabIndex_(ids, need);
    mine.forEach(function (m) {
      var stations = [];
      m.tasks.forEach(function (t) {
        var lm = man && man.labs ? man.labs[t.labId] : null, nameOf = {};
        if (lm) (lm.stations || []).forEach(function (x) { nameOf[x.id] = x.name; });
        t.stationIds.forEach(function (sid) {
          var s = _hwScoreOne_(_hwPart_(m.hw, t.labId, sid), email, index, man);
          if (s.missing.length || !s.total) return;
          var o = { lab: t.labId, id: sid, name: String(nameOf[sid] || sid), done: s.done, total: s.total, state: s.state };
          /* §hw80: what the lab page needs to say the rule's summary and to hold "Start this station again" (homework.js) */
          var v = s.r80 && s.r80.st[0];
          if (v) o.r80 = { v: v.state, used: v.used, opens: v.opens, go: v.go, full: v.full ? 1 : 0, f: v.f, need: v.need, help: v.help ? 1 : 0 };
          if (v && v.g) { o.r80.g = v.g; o.r80.q = v.q; }   /* §qk: the Quick check's places, and where it stands */
          stations.push(o);
        });
      });
      if (!stations.length) return;
      var all = _hwScoreOne_({ tasks: m.tasks, rule: m.hw.rule, from: m.hw.from, created: m.hw.created }, email, index, man);
      var one = { id: m.hw.id, title: m.hw.title, due: m.hw.dueText, dueAt: m.hw.due || '', overdue: m.hw.overdue, soon: m.hw.soon,
                  state: all.state, done: all.done, total: all.total, stations: stations };
      /* §hw80: nx is when a round that ended now would open the next one (the page words it in the pupil's own clock) */
      if (m.hw.rule) { one.rule = m.hw.rule; one.nx = _hw80Opens_(now); one.rounds = HW80_ROUNDS; }
      out.push(one);
    });
    out.sort(function (a, b) { return String(a.dueAt || '9').localeCompare(String(b.dueAt || '9')); });
  } catch (e) { out = []; }
  return out;
}

/* ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
   §hw-mine — 📚 A PUPIL'S OWN HOMEWORK, FOR MY ASSESSMENTS (Daniel, 19 Nov 2026)
   "Their homework should appear in their personalized website" (My assessments, the page the reflection system makes for
   each pupil), as its last tab, with one sentence at the top on WHEN they work: ahead, on time, at the last minute, or
   missing homework. He chose the live way: My assessments (the reflection's script, which knows the pupil from Google's own
   school sign-in) asks this script, and this script answers with the SAME functions the teacher page uses, so a pupil and
   their teacher never see different numbers:
     • whose: _hwIsFor_, the Set homework rule (a pupil who joined the class after it was set is not in it; a pupil who
       moved keeps it); homework set for a later date that has not started is not theirs yet (as ⏱️ Homework habits);
     • done, total and state: _hwScoreOne_; each part's own count: _hwScoreOne_ on that part alone (as _ownHomework_);
     • when they finished: _hwHabitCell_ and its bands (_hwHabitCat_), exactly as ⏱️ Homework habits shows them to the
       teacher: before it was set · early · in good time · last minute (after 85% of the time, the second reminder) ·
       late · not done · still open. Work finished before the times began to be kept (1 Oct 2026) is "when is not known"
       and counts in no sentence; a homework with no due date (words typed in Due) has no band and is never "missed".
   There are no lesson dates anywhere in the estate, so "ahead" means "finished before the homework was set" (Daniel was
   told, 19 Nov 2026).
   The sentence (_hwPupilSays_) reads the pupil's last HW_HABIT_LAST homework that have a band, oldest first, and the first
   rule that holds wins: late or not done in a third or more of them → "missing"; last minute, late or not done in half or
   more → "last minute"; done before it was set in half or more → "ahead"; otherwise → "on time".
   WHO MAY ASK (action homework.pupil): only a script running as this script's owner. My assessments is deployed "Execute
   as: Me" by the same account and sends its own Google access token (ScriptApp.getOAuthToken()); Google's tokeninfo turns
   it into an address, and anything that is not the owner's is refused. The pupil's address in the request is trusted only
   then: My assessments takes it from Session.getActiveUser(), and a teacher's view of a pupil only after its own teacher
   check. No page, pupil or browser can ask: they never hold the owner's token. Read only: nothing is written anywhere.
   ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════ */
/* The pupil's words, one place. `next` is the next step under the sentence. */
var HW_PUPIL_SAYS = {
  miss:   { say: 'You are missing homework.',
            next: 'Finish your open homework first. It is in the list below.',
            nextNoOpen: 'Finish each homework before its due date. Start it on the day your teacher sets it.' },
  last:   { say: 'You finish your homework at the last minute.',
            next: 'Start each homework on the day your teacher sets it. Then you have time to ask about the questions you get wrong.' },
  ahead:  { say: 'You are ahead: you finish the work before your teacher sets it.',
            next: 'Do the same with the next topic: study it in the labs before the lesson.' },
  ontime: { say: 'You are doing your job: you finish your homework on time.',
            next: 'Study each topic in the labs before the lesson. Then the lesson makes what you already understand stronger, and it is not new to you.' },
  none:   { say: 'Your teacher has not set you any homework in the Biology Hub labs yet.',
            why: 'When they do, it appears here, with its due date.' },
  wait:   { say: 'When you finish your next homework, this page says when you do your homework.' },
  list:   { say: 'Your school account is not on the Biology Hub class list, so this page cannot show your homework.',
            why: 'Ask your teacher to check that your email address is on the class list.' }
};
/* a band (_hwHabitCat_) → the pupil's kind: the four colours of the page, and the words of each homework */
var HW_PUPIL_KIND = { before: 'ahead', early: 'ontime', good: 'ontime', last: 'last', late: 'late', none: 'none',
                      open: 'open', unknown: 'unknown', nodue: 'nodue' };

/* "1 ahead, 3 on time and 1 at the last minute": a list in words */
function _hwAnd_(a) { return a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a.join(''); }

/* The sentence. `cats`: [{ c }] the bands of every homework that has one (before … none), oldest due first; `open`: the
   homework still open and not done, soonest due first ([{ due: words or '' }]); `any`: some homework is set at all;
   `past` (§ by school year, 20 Nov 2026): a year group that is over (9 …), said in the past tense, with no next step.
   { kind, say, why, next, n (homework read), k (how many of each) }. */
var HW_PUPIL_SAID = { miss: 'you missed homework.', last: 'you finished your homework at the last minute.',
                      ahead: 'you were ahead: you finished the work before your teacher set it.',
                      ontime: 'you did your job: you finished your homework on time.' };
function _hwPupilSays_(cats, open, any, past) {
  var use = (cats || []).filter(function (x) { return HW_CAT_PLACE[x.c] !== undefined; });
  var more = use.length > HW_HABIT_LAST;
  use = use.slice(-HW_HABIT_LAST);
  var k = { ahead: 0, ontime: 0, last: 0, late: 0, none: 0 };
  use.forEach(function (x) { k[HW_PUPIL_KIND[x.c]]++; });
  var n = use.length, o = open || [];
  if (!n && past) return { kind: 'wait', say: 'This page cannot say when you did your Year ' + past + ' homework.', why: '', next: '', n: 0, k: k };
  if (!n) {
    if (!any) return { kind: 'none', say: HW_PUPIL_SAYS.none.say, why: HW_PUPIL_SAYS.none.why, next: '', n: 0, k: k };
    if (o.length) {
      var due = String(o[0].due || '');
      return { kind: 'open', n: 0, k: k,
               say: o.length === 1 ? 'You have 1 homework open.' + (due ? ' It is due on ' + due + '.' : '')
                                   : 'You have ' + o.length + ' homework open.' + (due ? ' The next one is due on ' + due + '.' : ''),
               why: 'When you finish your homework, this page says when you do it: before your teacher sets it, on time or at the last minute.',
               next: o.length === 1 ? 'Finish it early, before the lesson.' : 'Finish them early, before the lesson.' };
    }
    return { kind: 'wait', say: HW_PUPIL_SAYS.wait.say, why: '', next: '', n: 0, k: k };
  }
  var said = [];
  if (k.ahead) said.push(k.ahead + ' ahead');
  if (k.ontime) said.push(k.ontime + ' on time');
  if (k.last) said.push(k.last + ' at the last minute');
  if (k.late) said.push(k.late + ' finished after the due date');
  if (k.none) said.push(k.none + ' not finished by the due date');
  var inY = past ? ' in Year ' + past : '';
  var why = (more ? 'Your last ' + n + ' homework' + inY + ': ' : past ? 'Your homework' + inY + ': ' : 'Your homework so far: ') + _hwAnd_(said) + '.';
  var kind = (k.late + k.none) * 3 >= n ? 'miss'
           : (k.last + k.late + k.none) * 2 >= n ? 'last'
           : k.ahead * 2 >= n ? 'ahead' : 'ontime';
  var W = HW_PUPIL_SAYS[kind];
  if (past) return { kind: kind, say: 'In Year ' + past + ' ' + HW_PUPIL_SAID[kind], why: why, next: '', n: n, k: k };
  return { kind: kind, say: W.say, why: why, next: (kind === 'miss' && !o.length) ? W.nextNoOpen : W.next, n: n, k: k };
}

/* One homework's "when", in the pupil's words, or '': c the band, e the finish (ms; positive only when known exactly), D due */
function _hwPupilWhen_(c, e, D) {
  if (c === 'before') return 'Ahead: done before your teacher set it';
  if ((c === 'early' || c === 'good') && e > 0) return 'On time: done ' + _hwSpanWords_(D - e) + ' before the due date';
  if (c === 'last' && e > 0) return 'Last minute: done ' + _hwSpanWords_(D - e) + ' before the due date';
  if (c === 'late' && e > 0) return 'Late: done ' + _hwSpanWords_(e - D) + ' after the due date';
  if (c === 'none') return 'Not finished by the due date';
  return '';
}

/* One pupil's homework, at `now` (ms; the tests pass a fake clock). Read only. Every homework of theirs, of every school year
   (until 20 Nov 2026 only the last 12 months, as ⏱️ Homework habits reads it), and all that is still to come; a homework with
   no due date counts from when it was set. Never throws for a missing tab: no Homework tab is nothing set.
   By school year (Daniel, 20 Nov 2026: "show per year how they were doing … if they were very lazy in year 9, and then in
   year 10 actually they're doing better, and in year 11 they're excellent … the toggle should be there" even with no data):
   each homework's `yr` is the year group it was set in (_hwYearOf_: the graduation year of the class it was set for — its
   Cohort column, written once — else the pupil's own, at the moment they got it, the school year starting 1 August);
   `yearNow` is the pupil's year now (from their class on the Students tab); `years` lists Year 9, 10 and 11 always (and any
   other year with homework), each { y, state: past | now | next, n, sum, says }: the same numbers and sentence as before,
   for that year only (a year that is over in the past tense), or, with no homework, why (not yet; homework in the labs began
   after it; none was set). `sum` and `says` are the year now's (a My assessments page from before reads them).
   Two numbers (Daniel, 19 Nov 2026: "one percentage that shows actually how you're doing the homework, and then another one
   that … encourages you to finish that homework in the labs"): `done`/`total`, everything done today, whenever (it can reach
   100%); `dueDone`/`dueTotal`, what was done by each due time, of the homework past it (_hwByDue_; never changed by later
   work). The counters count a homework past its due time as it was then, when that can be told; `state` on each homework
   stays today's, and `atDue` is the record. */
function _hwPupilData_(email, now) {
  now = now || Date.now();
  email = _cleanEmail_(email);
  var zero = function () { return { n: 0, done: 0, total: 0, finished: 0, partly: 0, notStarted: 0, missed: 0, dueN: 0, dueDone: 0, dueTotal: 0 }; };
  var out = { ok: true, onList: false, at: new Date(now).toISOString(), homework: [], says: null, sum: zero(), yearNow: 0, years: [],
              rule80: HW80_PUPIL_RULE };
  var me = email ? _studentOf_(email) : null;
  if (!me) { out.says = { kind: 'list', say: HW_PUPIL_SAYS.list.say, why: HW_PUPIL_SAYS.list.why, next: '', n: 0, k: {} }; return out; }
  out.onList = true;
  var co = _classCohort_(me.cls, new Date(now)), grad = co ? co.grad : 0, first = 0;
  var yNow = co && co.yearGroup ? Number(co.yearGroup.slice(1)) : 0;
  var list = [];
  if (_ss_().getSheetByName(T_HOMEWORK)) {
    _homeworkRows_().forEach(function (hw) {
      if (hw.start && _hwMs_(hw.start) > now) return;                  /* set for a later date: nobody has it yet */
      var S = _hwMs_(hw.from || hw.created), D = _hwMs_(hw.due);
      if (S && (!first || S < first)) first = S;                        /* when homework in the labs began (any class) */
      if (!_hwIsFor_(hw, email, me.cls)) return;
      hw.S = S; hw.D = D; hw.Y = _hwYearOf_(hw, grad, S || D); list.push(hw);
    });
  }
  if (!yNow) list.forEach(function (hw) { if (hw.Y > yNow) yNow = hw.Y; });   /* a class with no year in its name: their newest */
  out.yearNow = yNow;
  var B = {};                                                           /* each year group's own numbers, sentence and list */
  var inYear = function (y) { return B[y] || (B[y] = { sum: zero(), cats: [], open: [], n: 0 }); };
  var man = _hwManifest_(), ids = [], need = {};
  need[email] = 1;
  list.forEach(function (hw) { hw.tasks.forEach(function (t) { if (ids.indexOf(t.labId) < 0) ids.push(t.labId); }); });
  var index = ids.length ? _hwLabIndex_(ids, need) : {}, extra = ids.length ? _hwTimesIndex_(ids, need) : {};
  var rows = [];
  list.forEach(function (hw) {
    var s = _hwScoreOne_(hw, email, index, man);
    if (!s.total) return;                                               /* nothing in it can be scored: the labs no longer have it */
    var yr = hw.Y || yNow, Y = inYear(yr);
    var parts = [];
    _hwSections_(hw, man).secs.forEach(function (x) {
      var one = _hwScoreOne_(_hwPart_(hw, x.lab, x.id), email, index, man);
      if (one.missing.length || !one.total) return;
      var lm = man && man.labs ? man.labs[x.lab] : null;
      parts.push({ kind: x.kind, lab: x.lab, id: x.id, name: String(x.name || x.id), d: one.done, n: one.total,
                   say: _hw80PupilSays_(one.r80 && one.r80.st[0], now),
                   labName: x.kind === 'en' ? 'Bio English Lab' : x.kind === 'wu' ? 'Write-Up Lab' : String((lm && lm.name) || x.lab),
                   url: x.kind === 'en' ? ENGLISH_URL + '/#/hw/' + encodeURIComponent(hw.id)
                      : x.kind === 'wu' ? WRITEUP_URL + '/#/hw/' + encodeURIComponent(hw.id)
                      : 'https://nlcsbiology.com/' + x.lab + '/?tab=practise#' + encodeURIComponent(x.id) });
    });
    var S = hw.S, D = hw.D, c, e = 0;
    if (!D) c = 'nodue';
    else {
      var cell = (S && D > S) ? _hwHabitCell_(hw, email, index, extra, man, {}, now) : null;
      if (cell) { c = cell.c; e = cell.e; }
      else c = s.state === 'done' ? 'unknown' : (now > D ? 'none' : 'open');
    }
    var open = !D || now <= D;
    if (HW_CAT_PLACE[c] !== undefined) Y.cats.push({ c: c, D: D });
    if (open && s.state !== 'done') Y.open.push({ due: hw.dueText || '', D: D || Infinity });
    var bd = open ? null : _hwByDue_(hw, email, s, index, extra, man, now);
    if (bd && bd.unknown) bd = null;                                    /* work from before the times were kept: today's numbers only */
    rows.push({ D: D, hw: hw, o: {
      id: hw.id, title: hw.title, yr: yr, set: S ? _hwWhen_(S) : '', due: hw.dueText || '', open: open,
      soon: !!D && D >= now && D - now < 3 * 864e5,
      state: s.state, tried: !!s.tried, done: s.done, total: s.total,
      /* §hw80: rule 'r80' = set under the rule of 4 Dec 2026 (the page says the rule); v: help · wait · '' */
      rule: hw.rule || '', v: _hw80Flag_(s, now),
      atDue: bd ? { d: bd.d, n: bd.n, state: bd.state, how: bd.how } : null,
      k: HW_PUPIL_KIND[c] || 'unknown', when: _hwPupilWhen_(c, e, D), parts: parts } });
    var sum = Y.sum, st = bd ? bd.state : s.state;
    Y.n++; sum.n++; sum.done += s.done; sum.total += s.total;
    if (bd) { sum.dueN++; sum.dueDone += bd.d; sum.dueTotal += bd.n; }
    if (st === 'done') sum.finished++;
    else if (st === 'partly') sum.partly++;
    else if (open) sum.notStarted++;
    else sum.missed++;
  });
  /* open first, the soonest due first (no due date last); then the ones past their due date, the newest first */
  rows.sort(function (a, b) {
    var ao = a.o.open ? 0 : 1, bo = b.o.open ? 0 : 1;
    if (ao !== bo) return ao - bo;
    if (ao === 0) return (a.D || Infinity) - (b.D || Infinity);
    return b.D - a.D;
  });
  out.homework = rows.map(function (r) { return r.o; });
  /* the years: 9, 10 and 11 always, and any other year with homework */
  var ys = [9, 10, 11];
  Object.keys(B).concat(yNow ? [yNow] : []).forEach(function (y) { y = Number(y); if (y && ys.indexOf(y) < 0) ys.push(y); });
  ys.sort(function (a, b) { return a - b; });
  var d0 = new Date(now), start0 = d0.getMonth() >= 7 ? d0.getFullYear() : d0.getFullYear() - 1;   /* this school year began 1 Aug start0 */
  var others = rows.length > 0;
  out.years = ys.map(function (y) {
    var Y = B[y], state = !yNow ? 'past' : y < yNow ? 'past' : y === yNow ? 'now' : 'next', says;
    var begins = start0 + (yNow ? y - yNow : 0);                        /* the 1 August that year group begins (began) */
    if (Y && Y.n) {
      Y.cats.sort(function (a, b) { return a.D - b.D; });
      Y.open.sort(function (a, b) { return a.D - b.D; });
      says = state === 'past' ? _hwPupilSays_(Y.cats, [], true, y) : _hwPupilSays_(Y.cats, Y.open, true);
    } else if (state === 'next') {
      says = { kind: 'next', say: 'Your Year ' + y + ' homework will show here from August ' + begins + '.', why: '', next: '', n: 0, k: {} };
    } else if (state === 'now') {
      says = others ? { kind: 'none', say: 'Your teacher has not set you any Year ' + y + ' homework yet.', why: HW_PUPIL_SAYS.none.why, next: '', n: 0, k: {} }
                    : _hwPupilSays_([], [], false);
    } else if (!first || first >= new Date(begins + 1, 7, 1).getTime()) {
      var f = new Date(first || now), then = grad ? _cohortLabel_(grad, f) : null, ty = then && then.yearGroup ? Number(then.yearGroup.slice(1)) : 0;
      says = { kind: 'before', say: 'You have no Year ' + y + ' homework here.', next: '', n: 0, k: {},
               why: 'Homework in the labs started in ' + HW_MONTHS[f.getMonth()] + ' ' + f.getFullYear() + (ty ? ', when you were in Year ' + ty : '') + '.' };
    } else {
      says = { kind: 'none', say: 'Your teacher set you no homework in the labs in Year ' + y + '.', why: '', next: '', n: 0, k: {} };
    }
    return { y: y, state: state, n: Y ? Y.n : 0, sum: Y ? Y.sum : zero(), says: says };
  });
  var cur = out.years.filter(function (x) { return x.state === 'now'; })[0];
  if (cur) { out.sum = cur.sum; out.says = cur.says; }
  else out.says = _hwPupilSays_([], [], rows.length > 0);
  return out;
}
/* The year group a homework was set in, for the pupil: the graduation year of the class it was set for (its Cohort column,
   written once at Set), else the pupil's own (`grad`), at the moment they got it (`t`, ms), the school year from 1 August;
   0 when it cannot be told (the pupil's year now is used then). */
function _hwYearOf_(hw, grad, t) {
  var co = t ? _cohortLabel_(Number(hw.cohort) || grad, new Date(t)) : null;
  return co && co.yearGroup ? Number(co.yearGroup.slice(1)) : 0;
}

/* Is this access token the owner's own (a script of theirs, "Execute as: Me")? Asked of Google's tokeninfo once per token,
   then remembered until it runs out (at most 50 minutes); a token Google refuses is remembered for five minutes. It must
   name the owner, verified, still in date, and carry Apps Script's own permission to reach other websites
   (script.external_request): a website or app the owner once signed in to holds tokens with their address too, but never
   that permission, so it cannot use one here. The token is never written anywhere (_noCredentials_ drops `key`). */
function _ownerToken_(key) {
  key = String(key || '');
  if (!/^[A-Za-z0-9._~+\/-]{20,4096}$/.test(key)) return false;
  var own = _owner_();
  if (!own) return false;
  var cache = CacheService.getScriptCache();
  var h = 'OT_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, key)).slice(0, 40);
  var hit = cache.get(h);
  if (hit === 'ok') return true;
  if (hit === 'no') return false;
  var res;
  try { res = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?access_token=' + encodeURIComponent(key), { muteHttpExceptions: true }); }
  catch (e) { return false; }
  if (res.getResponseCode() !== 200) { if (res.getResponseCode() === 400) cache.put(h, 'no', 300); return false; }
  var t; try { t = JSON.parse(res.getContentText()); } catch (e) { return false; }
  var left = Number(t.expires_in) || 0;
  var scopes = String(t.scope || '').split(/\s+/);
  if (_cleanEmail_(t.email) !== own || String(t.email_verified) !== 'true' || !(left > 0) ||
      scopes.indexOf('https://www.googleapis.com/auth/script.external_request') < 0) { cache.put(h, 'no', 300); return false; }
  cache.put(h, 'ok', Math.max(1, Math.min(left - 60, 3000)));
  return true;
}
/* action homework.pupil — { key: the owner's access token, email: the pupil } → _hwPupilData_. Always JSON. */
function _hwForMyAssessments_(d) {
  if (!_ownerToken_(d && d.key)) return _json_({ ok: false, why: 'not allowed' });
  var email = _cleanEmail_(d.email);
  if (!email) return _json_({ ok: false, why: 'no pupil' });
  return _json_(_hwPupilData_(email, Date.now()));
}

/* ============================================================
   Has this student got a reflection record?
   ------------------------------------------------------------
   The Assessment Reflection System builds each student a page of their own after every
   test. That page lives at ONE address for the whole school: which student it shows is
   decided by the Google account that opens it, verified at the far end, not by anything
   in the address. So this does NOT go looking for a personal link — there isn't one.

   It answers three things the hub cannot know on its own: what the school calls this
   person, whether they have a record yet, and the address to send them to. Nothing about
   another student, no scores, no class, no roster — a student is told what they already
   know about themselves, and the page itself does the rest behind the school's own gate.

   The email comes from the verified token, never from the request. Read only.
   ============================================================ */
/* Whether a pupil has any practice recorded in this spreadsheet: an answer in a lab row, or in a Bio English
   set. A yes is remembered for six hours (a record never empties); a no is asked again next time, so a first
   answer opens the door at once. Read only. Never throws. */
function _hasPractice_(email) {
  var cache = null, key = 'PRAC_' + email, yes = false;
  try { cache = CacheService.getScriptCache(); if (cache.get(key)) return true; } catch (e) {}
  try {
    var ss = _ss_();
    for (var i = 0; i < LABS.length && !yes; i++) {
      var sh = ss.getSheetByName(LABS[i].name);
      if (!sh || sh.getLastRow() < 2) continue;
      /* School email … Best ever, as far as the tab goes (a read past its last column throws) */
      var v = sh.getRange(2, LAB_EMAIL, sh.getLastRow() - 1, Math.min(LAB_BEST, sh.getMaxColumns()) - LAB_EMAIL + 1).getValues();
      for (var r = 0; r < v.length; r++) {
        if (_cleanEmail_(v[r][0]) !== email) continue;
        for (var c = 0; c < 3 && !yes; c++) {
          var snap = v[r][[LAB_SNAP, LAB_FIRST, LAB_BEST][c] - LAB_EMAIL];
          yes = _snapCount_(snap, 'right') + _snapCount_(snap, 't') > 0;
        }
        break;
      }
    }
    var en = yes ? null : ss.getSheetByName(T_ENGLISH);
    if (en && en.getLastRow() >= 2) {
      var e = en.getRange(2, EN_EMAIL, en.getLastRow() - 1, 2).getValues();         /* School email, the sets */
      for (var k = 0; k < e.length; k++) {
        if (_cleanEmail_(e[k][0]) !== email) continue;
        var kept = _enParse_(e[k][1]);
        yes = Object.keys(kept).some(function (sid) { var x = kept[sid]; return x.d > 0 || /[1tfs]/.test(x.s + x.s1 + x.b); });
        break;
      }
    }
  } catch (err) { return false; }
  try { if (yes && cache) cache.put(key, '1', 21600); } catch (e) {}
  return yes;
}
function _ownRecord_(d) {
  if (!_trackerId_()) return _json_({ ok: false, why: 'no record system' });
  if (!_clientId_())  return _json_({ ok: false, why: 'sign-in is not set up' });
  var who = _whoIs_(d.token);
  if (!who) return _json_({ ok: false, why: 'not signed in' });

  /* A personal account is told so plainly. Without this they would sign in, be found
     nowhere, and be shown "nothing recorded yet" — which is true of the workbook and quite
     untrue of them. */
  var dom = _schoolDomain_();
  if (dom && !_inDomain_(who.email, dom))
    return _json_({ ok: false, why: 'not a school account', email: who.email, domain: dom });
  /* a teacher on the list is told so, with the teacher page's address; nobody else hears of either */
  var isTeacher = _isTeacher_(who.email);

  var wb;
  try { wb = SpreadsheetApp.openById(_trackerId_()); }
  catch (err) { return _json_({ ok: false, why: 'cannot reach the record' }); }
  try { _tellTrackerOurSheet_(wb); } catch (eT) {}   /* 19 Oct 2026: My assessments reads the test list from here */

  var sheets = wb.getSheets(), name = '', at = 0, latest = '';
  var finished = {}, unfinished = {}, unfinishedNames = [], fromTest = 0, fromCohort = 0;

  /* TWO numbers a student is told, never mixed up:
       reflected    digital reflections they finished (below, the cohort tabs and TEST)
       assessments  the tests they COULD reflect on: those finished, those left unfinished, and
                    those whose result the reflection system holds because they never finished
                    or never opened the reflection (the "🕓 Held results" tab, reflection §40.206).
                    So "2 of 3 reflected" is what the student sees.
     11 Nov 2026 (Daniel, a pupil's "2 of 8 reflected": "it should be about the ones that they could
     reflect, not all of the assessments … some assessments were prior assessments that they couldn't
     reflect because they didn't do them with the reflection system"): until then `assessments` was
     every test with a teacher's score, prior-assessment columns included (earlier years, lab reports,
     written tasks). Those scores are no longer counted here; My assessments still shows them.
     One test, counted once: the tracker's "📦 Registry" tab (the reflection script's "Sync registry
     to tracker") says which prior-assessment column a reflection stands for, in its PAID column, so
     two versions of one test (Test T11T12 and ·B share PA_T11T12) are one. Without the tab nothing
     breaks: each paper is counted by its own id. */
  var paIdOf = {};
  try {
    var reg = wb.getSheetByName('📦 Registry');
    if (reg && reg.getLastRow() >= 2) {
      var rh = reg.getRange(1, 1, 1, reg.getLastColumn()).getValues()[0];
      var rId = rh.indexOf('AssessmentID'), rPa = rh.indexOf('PAID');
      if (rId >= 0 && rPa >= 0) {
        reg.getRange(2, 1, reg.getLastRow() - 1, reg.getLastColumn()).getValues().forEach(function (row) {
          var id = String(row[rId] || '').trim(), pa = String(row[rPa] || '').trim();
          if (id && pa) paIdOf[id] = pa;
        });
      }
    }
  } catch (e) { /* no mirror: counted without the link, as above */ }
  var UNFINISHED_TAB = 'Unfinished reflections', UNFINISHED_EMAIL = 'Student Email';

  /* Two passes. FINISHED reflections live in the cohort tabs ("Class of 2028") and in
     "TEST", where a teacher's own trial submissions go — included because students never
     have rows there, so it changes nothing for them, and it lets a teacher testing the
     form see the card behave exactly as a student's would. UNFINISHED reflections live in
     their own tab, "Unfinished reflections", whose email column is "Student Email". */
  for (var si = 0; si < sheets.length; si++) {
    var tabName = sheets[si].getName();
    var isTest = tabName === 'TEST';
    if (!isTest && !/^Class of \d{4}$/.test(tabName)) continue;
    var sh = sheets[si], last = sh.getLastRow();
    if (last < 2) continue;
    var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
    var cEmail = head.indexOf('Email');
    if (cEmail < 0) continue;
    var cName = head.indexOf('StudentName'), cAss = head.indexOf('AssessmentName'),
        cId = head.indexOf('AssessmentID'), cWhen = head.indexOf('LastUpdated'), cDate = head.indexOf('AssessmentDate');
    /* 22 Oct 2026 (the tracker export; Daniel: "consider how quickly this can grow"): the Email column, then only this
       pupil's rows. Every tab was read whole, every column, at each record: about 6 MB that night, growing with every
       reflection (a Y10 Annual row is near 50 KB, nearly all of it other pupils' JSON). */
    var lcAll = sh.getLastColumn(), vals = [];
    var emCol = sh.getRange(2, cEmail + 1, last - 1, 1).getValues();
    for (var er = 0; er < emCol.length; er++)
      if (_cleanEmail_(emCol[er][0]) === who.email) vals.push(sh.getRange(er + 2, 1, 1, lcAll).getValues()[0]);
    for (var r = 0; r < vals.length; r++) {
      if (_cleanEmail_(vals[r][cEmail]) !== who.email) continue;
      /* A row with no AssessmentID is not an assessment. Older copies of the reflection
         script appended such rows from "Update deployment URL". */
      var aid = cId >= 0 ? String(vals[r][cId] || '').trim() : '';
      if (!aid) continue;
      if (cName >= 0 && !name) name = String(vals[r][cName] || '').trim();
      /* One row per student PER ASSESSMENT; counted once per paper all the same. */
      if (finished[aid]) continue;
      finished[aid] = true;
      if (isTest) fromTest++; else fromCohort++;
      var t = 0;
      if (cWhen >= 0) { try { t = new Date(vals[r][cWhen]).getTime() || 0; } catch (e) {} }
      if (!t && cDate >= 0) { try { t = new Date(vals[r][cDate]).getTime() || 0; } catch (e) {} }
      if (t >= at) {
        at = t;
        var nm = cAss >= 0 ? String(vals[r][cAss] || '').trim() : '';
        latest = nm || aid;
      }
    }
  }

  var unf = wb.getSheetByName(UNFINISHED_TAB);
  if (unf && unf.getLastRow() >= 2) {
    var uh = unf.getRange(1, 1, 1, unf.getLastColumn()).getValues()[0];
    var uE = uh.indexOf(UNFINISHED_EMAIL), uId = uh.indexOf('AssessmentID'),
        uNm = uh.indexOf('AssessmentName'), uCls = uh.indexOf('Class'), uStu = uh.indexOf('StudentName');
    if (uE >= 0 && uId >= 0) {
      var uv = unf.getRange(2, 1, unf.getLastRow() - 1, unf.getLastColumn()).getValues();
      for (var q = 0; q < uv.length; q++) {
        if (_cleanEmail_(uv[q][uE]) !== who.email) continue;
        var uid = String(uv[q][uId] || '').trim();
        /* Unfinished is not an assessment done — the reflection IS the work — so it is
           counted apart. A paper that also has a finished row was finished after all
           (the unfinished record can outlive the finish), so it does not count here. */
        if (!uid || finished[uid] || unfinished[uid]) continue;
        unfinished[uid] = true;
        unfinishedNames.push((uNm >= 0 && String(uv[q][uNm] || '').trim()) || uid);
        if (!name && uStu >= 0) name = String(uv[q][uStu] || '').trim();
        if (uCls >= 0 && String(uv[q][uCls] || '').trim().toUpperCase() === 'TEST') fromTest++; else fromCohort++;
      }
    }
  }
  var count = Object.keys(finished).length, incomplete = unfinishedNames.length;

  /* The tests they could reflect on but have no reflection of: the reflection system's ✅ Sync teacher
     marks keeps such a pupil's result in "🕓 Held results" (one row per pupil and paper; its Email and
     AssessmentID columns only, as _heldResults_ reads them: the other cells are big). A held row stays
     there after a teacher releases it, and it still means a reflection was possible. */
  var held = {};
  try {
    var ht = wb.getSheetByName(HELD_TAB);
    if (ht && ht.getLastRow() >= 2) {
      var hh = ht.getRange(1, 1, 1, ht.getLastColumn()).getValues()[0];
      var hE = hh.indexOf('Email'), hA = hh.indexOf('AssessmentID');
      if (hE >= 0 && hA >= 0) {
        var hn = ht.getLastRow() - 1, hEm = ht.getRange(2, hE + 1, hn, 1).getValues(), hId = ht.getRange(2, hA + 1, hn, 1).getValues();
        for (var hr = 0; hr < hn; hr++) {
          var hid = String(hId[hr][0] == null ? '' : hId[hr][0]).trim();
          if (hid && _cleanEmail_(hEm[hr][0]) === who.email) held[hid] = true;
        }
      }
    }
  } catch (eH) { /* no held tab: only the reflections are counted */ }

  /* Every test they could reflect on, once: by the PA id it stands for, or by its own id when it
     stands for none. */
  var events = {};
  Object.keys(finished).concat(Object.keys(unfinished), Object.keys(held)).forEach(function (aid) {
    events[paIdOf[aid] || aid] = true;
  });
  var assessments = Object.keys(events).length;

  return _json_({ ok: true, name: name || who.name || '',
                 /* `count` is the number of finished reflections, kept under its old name for any
                    copy of the hub that has not yet learned the two numbers below */
                 count: count, reflected: count, assessments: assessments, incomplete: incomplete,
                 unfinishedNames: unfinishedNames,
                 latest: latest, at: at ? new Date(at).toISOString() : null,
                 /* true when every row found is a teacher's TEST submission */
                 testOnly: fromTest > 0 && fromCohort === 0,
                 /* true when they have practice recorded here, in a lab or Bio English: My assessments shows
                    it before any reflection (§40.72 in the reflection spec). Absent otherwise. */
                 practice: _hasPractice_(who.email) || undefined,
                 /* true when they are on this spreadsheet's class list (the Students tab, from the Classroom import): the hub
                    then opens their My assessments door even before any reflection or practice, so a pupil who joined late, or
                    a Year 9 before their first test, still reaches their homework and the topics (2 Dec 2026, Daniel: "a
                    student might arrive late … therefore that student does not have access to any personalised website").
                    Absent otherwise. */
                 onList: _onClassList_(who.email) || undefined,
                 /* absent — not false — for everybody who is not a teacher on the list */
                 teacher: isTeacher || undefined,
                 teacherPage: isTeacher ? _teacherPageUrl_() : undefined,
                 /* where My assessments lives now: the reflection copy running the newest code (§front-door).
                    Absent until a copy has registered; the hub then keeps the address in its local.js. */
                 myAssessments: _frontDoorUrl_(wb) || undefined });
}

/* Is this school address on the class list (the Students tab)? Never throws: a list that cannot be read just now says no,
   and the record answer is still given. */
function _onClassList_(email) {
  try { return !!_studentOf_(_cleanEmail_(email)); } catch (e) { return false; }
}

/* ============================================================
   §front-door (reflection spec §40.78, 28 Sep 2026) — MY ASSESSMENTS FOLLOWS THE NEWEST COPY.
   Daniel makes a new reflection spreadsheet, with its own web-app address, for every assessment, and the newest
   one carries the newest code. The reflection copy running the newest code writes its address into the Student
   Progress Tracker's "🚪 My assessments address" tab (the reflection Code.gs's _frontDoorClaim_); this script reads
   it, gives it to a signed-in student with the `record` answer, and the hub's door opens it instead of the one
   address in its local.js. Daniel's "Keep students here" tick in that tab is the reflection side's business. The
   labels are a contract with the reflection Code.gs: IGCSE/AppScript/Test System harness/check_front_door.mjs runs
   the writer there and this reader on one stand-in tracker.
   ============================================================ */
var FRONT_DOOR_TAB = '🚪 My assessments address';
/* the tab's Address, Code edition and Build, or null — never a guess, never an address that is not a web app */
function _frontDoor_(wb) {
  var sh = wb ? wb.getSheetByName(FRONT_DOOR_TAB) : null;
  if (!sh) return null;
  var n = Math.min(Math.max(sh.getLastRow(), 1), 40), v = sh.getRange(1, 1, n, 2).getValues(), m = {};
  for (var i = 0; i < v.length; i++) { var k = String(v[i][0] || '').trim(); if (k && !(k in m)) m[k] = v[i][1]; }
  var url = String(m['Address'] || '').trim();
  if (!/^https:\/\/script\.google\.com\/(?:a\/macros\/[a-z0-9.-]+\/|macros\/)s\/[A-Za-z0-9_-]{20,}\/exec\?page=student$/.test(url)) return null;
  return { url: url, edition: String(m['Code edition'] || '').replace(/[\r\n]+/g, ' ').trim().slice(0, 120), build: Number(m['Build']) || 0 };
}
function _frontDoorUrl_(wb) { try { var d = _frontDoor_(wb); return d ? d.url : ''; } catch (e) { return ''; } }
/* §front-door, the other way (19 Oct 2026, Daniel: "the student data spreadsheet does look inside … the department's shared
   drive … this should be done automatically") — My assessments shows released test feedback, and its 📝 To do banner, from
   the test spreadsheets the reflection can find; alone it finds only the ones Daniel OWNS (a Drive search), never the
   department's shared drive, where the tests live. This script already knows every test spreadsheet, so it writes, into the
   tab above, rows of its own (from row 12: the reflection writes rows 1–8 and its note on row 10):
     "Biology Hub's Student data"      its Student data spreadsheet's id (19 Oct 2026; the reflection then reads the
                                       "Test" rows of its 🔗 Teacher links itself, _teacherLinksTestIds_)
     "Biology Hub's test spreadsheets" (20 Oct 2026, Daniel: the HPV 📝 To do still missing) its FINISHED list,
                                       _testSheetIds_: every "Test" row resolved as its own card resolves it — a smart chip
                                       too (the reflection's reader cannot read chips: Daniel's HPV row is one), a cohort
                                       still in school, nothing in the bin; ids, separated by commas.
   The reflection reads both (_hubRowsFromTracker_ in its Code.gs). From _ownRecord_, which has the tracker open: every half
   hour (ten minutes while no reflection copy has made the tab; this never makes the tab), a write only when a row is
   missing or differs. */
var FRONT_DOOR_HUB_ROW = "Biology Hub's Student data";
var FRONT_DOOR_HUB_TESTS_ROW = "Biology Hub's test spreadsheets";
function _tellTrackerOurSheet_(wb) {
  var cache = null;
  try { cache = CacheService.getScriptCache(); if (cache.get('hubsheet-told')) return false; } catch (e) { return false; }
  var wrote = false, keep = 1800;
  try {
    var sh = wb ? wb.getSheetByName(FRONT_DOOR_TAB) : null, id = '', tests = '', testIds = [];
    try { id = String(_sheetId_() || ''); } catch (e) {}
    try { testIds = _testSheetIds_(false) || []; tests = testIds.join(', '); } catch (e) {}
    if (!sh) keep = 600;
    else {
      var put = function (label, val) {   /* this label's row: found by its words in column A, or added after the last row */
        var n = Math.min(Math.max(sh.getLastRow(), 1), 40), v = sh.getRange(1, 1, n, 2).getValues(), at = -1;
        for (var i = 0; i < v.length; i++) if (String(v[i][0] || '').trim() === label) { at = i + 1; break; }
        if (at < 0) { sh.getRange(Math.max(sh.getLastRow() + 1, 12), 1, 1, 2).setValues([[label, val]]); return true; }
        if (String(v[at - 1][1] || '').trim() !== val) { sh.getRange(at, 2).setValue(val); return true; }
        return false;
      };
      if (/^[A-Za-z0-9_-]{20,}$/.test(id) && put(FRONT_DOOR_HUB_ROW, id)) wrote = true;
      if (tests) {
        var changed = put(FRONT_DOOR_HUB_TESTS_ROW, tests);
        if (changed) wrote = true;
        if (_namesBeside_(sh, FRONT_DOOR_HUB_TESTS_ROW, testIds, changed)) wrote = true;   // reflection §40.187
      }
    }
  } catch (e) {}
  try { cache.put('hubsheet-told', '1', keep); } catch (e) {}
  return wrote;
}
/* Reflection §40.187 (20 Oct 2026, Daniel, of the row above: "the test spreadsheets, are they comma separated? I don't know") —
   column D of that row: the spreadsheets' names, " · " between them, so a person can read it (the tracker's own script writes
   column C, what each row means). The names are looked up (one Drive look-up per spreadsheet) when the list changed, when
   D is empty, or when no record says they were made for this very list in the last 6 hours (Script Cache "hubnames-for":
   a run stopped part way is redone, and a renamed spreadsheet shows its new name within 6 hours). This runs inside a sign-in,
   so only one run at a time looks them up ("hubnames-busy", 2 minutes): a class signing in together waits for none of it.
   D is written only when the names differ. Every reader of this tab reads columns A and B only. True when it wrote. */
function _namesBeside_(sh, label, ids, changed) {
  var cache = null, key = (ids || []).join(','), made = '';
  try { cache = CacheService.getScriptCache(); made = cache.get('hubnames-for') || ''; } catch (e) { cache = null; }
  var n = Math.min(Math.max(sh.getLastRow(), 1), 40), v = sh.getRange(1, 1, n, 4).getValues();
  for (var i = 0; i < v.length; i++) {
    if (String(v[i][0] || '').trim() !== label) continue;
    if (!changed && String(v[i][3] || '').trim() && made === key) return false;
    try { if (cache) { if (cache.get('hubnames-busy')) return false; cache.put('hubnames-busy', '1', 120); } } catch (e) {}
    var names = (ids || []).map(function (x) { var nm = ''; try { nm = DriveApp.getFileById(x).getName(); } catch (e) {} return nm || x; }).join(' · ');
    try { if (cache) cache.put('hubnames-for', key, 21600); } catch (e) {}
    if (!names || String(v[i][3] || '') === names) return false;
    sh.getRange(i + 1, 4).setValue(names).setWrap(true);
    return true;
  }
  return false;
}
/* For the health line: which code students' My assessments runs, so `node tools/status.mjs` can compare it with
   the reflection code on Daniel's Mac without signing in. Read at most every ten minutes; says nothing when the
   record card is off. */
function _frontDoorHealth_() {
  try {
    if (!_trackerId_()) return '';
    var cache = CacheService.getScriptCache(), hit = cache.get('frontdoor-health');
    if (hit !== null && hit !== undefined) return hit;
    var d = _frontDoor_(SpreadsheetApp.openById(_trackerId_()));
    var line = d ? ' · My assessments: ' + (d.edition || 'no edition') + ' (build ' + d.build + ')' : ' · My assessments: no reflection copy has registered yet';
    cache.put('frontdoor-health', line, 600);
    return line;
  } catch (e) { return ''; }
}

/* ============================================================
   "SIT A TEST" — when the signed-in person's own test opens, and the way in.

   The test system (its own spreadsheet, its own web app) publishes its schedule into a tab of
   its spreadsheet, "⏰ Hub schedule", written by its OWN functions (§hub-mirror, in its
   2_TestPlatform.gs). The hub cannot ask that web app — it is restricted to the school, so a
   cross-site request meets Google's sign-in page — but this script can open the spreadsheet
   by id, the same way it opens the tracker.

   From that tab, the Marks tabs (the roster), LiveProgress and TestResponses, this works out
   what the test's own form will do for this one person, by the same rules in the same order:
       which version    the letter on their Marks tab; a class tab wins over "Marks · Test"
       when it opens    their own override  →  their class's window  →  the whole test's time
                        (the test's §family-schedule, 18 Sep 2026: one set of times for every
                        version; an override left under the active test still counts)
       when it closes   the same, plus extra time as the test adds it in "window" timer mode
       done?            TestResponses says submitted, marking, marked or failed
   Each rule below is a copy of the test system's, named after the one it copies. They are
   copies because the hub cannot call across; if the test system changes a rule, change it here.
   One rule is left out on purpose: the test's §tick-list (its v4.07) keeps a pupil the teacher
   has not ticked waiting, while this banner still shows them their class's times. Copying it
   would publish pupils' emails in the ⏰ Hub schedule tab (Daniel's decision, 29 Sep 2026).

   Which spreadsheets: every "Test" row of 🔗 Teacher links whose Link is a Google Sheet, for a
   cohort still in school (or no cohort). A sheet without the tab is simply not a test system.
   A teacher is seated exactly as a pupil is — on "Marks · Test" — so test mode shows them what a
   pupil sees, by the same path.

   Returned: ONLY this person's own — the state, the test's name, their own open and close
   instants, the way in; and, once their teacher has released it, the way to their own feedback
   (below). Never the class map, anyone else's time, anyone's status, a question.

   FEEDBACK (§feedback-release, 25 Sep 2026) — the test system's Marker Review can release a
   pupil's approved, marked test to them. It writes the time into TestResponses' "Feedback
   Released" column, and empties it again whenever the work is re-opened, re-marked or re-sat.
   A released row names the test (from the ⏰ Hub schedule tab's `names`, for every registered
   test: feedback outlives its test being the active one) and the test system's own read-only
   page for it, the form's address + ?page=feedback. That page shows each visitor only their own
   feedback, and re-checks the release itself; this banner is only the way to it. The link is the
   form's own address: it tells this pupil nothing new, because feedback exists only for someone
   who has already sat a test at that address.
   The email comes from the verified token, never from the request. Read only.
   ============================================================ */
var T_HUB_SCHEDULE   = '⏰ Hub schedule';
var HUB_SCHEDULE_KEY = 'HUB_SCHEDULE_JSON';
var TEST_SNAP_SECONDS = 60;   /* one read of a test spreadsheet serves every student for this long */
var TEST_SNAP_KEY = 'tsnap7:';   /* + the spreadsheet's id: bump when the snapshot's shape changes (4: fb, names; 5: at, exp;
   6: fba, 30 Oct 2026 — first shipped without a bump, and a light read keeps an old copy's fields while the schedule's text
   is the same, so a copy without `fba` never gained it and the teacher page's Feedback answers button never showed;
   7: classLengths, 4 Dec 2026) */
var FEEDBACK_CARD_DAYS = 5;   /* the "New feedback" card: this many days after a release, then it goes (26 Sep 2026,
                                 Daniel) — the feedback itself stays reachable from My assessments. Longer while its
                                 review is still to write: until the pupil hands it in, also after its due day, and also
                                 with no due day (19 Oct 2026, Daniel: "as a banner, I want it to be shown forever, as long
                                 as the students have not submitted"; _readTestSnapshot_) */

function _ownTest_(d) {
  if (!_clientId_()) return _json_({ ok: false, why: 'sign-in is not set up' });
  var who = _whoIs_(d.token);
  if (!who) return _json_({ ok: false, why: 'not signed in' });
  var dom = _schoolDomain_();
  if (dom && !_inDomain_(who.email, dom))
    return _json_({ ok: false, why: 'not a school account', email: who.email, domain: dom });
  var email = _cleanEmail_(who.email), teacher = _isTeacher_(email);
  var now = Date.now(), best = null, why = [];
  var ids = _testSheetIds_(teacher);
  if (!ids.length) {
    var chips = [];
    var trouble = '';
    try { var sc = _teacherLinksScan_(); trouble = sc.chipTrouble || ''; chips = sc.unreadable.filter(function (u) { return _typeClass_(u.type) === 'test'; }); } catch (e) {}
    if (chips.length) why.push('the Link of \u201c' + chips[0].name + '\u201d in \ud83d\udd17 Teacher links is a smart chip' +
                               (chips[0].shown ? ' (\u201c' + chips[0].shown + '\u201d)' : '') +
                               (_chipsOn_()
                                 ? ', and its address could not be read' + (trouble ? ' (' + trouble + ')' : '') + ' \u2014 use the spreadsheet\u2019s plain address instead'
                                 : ', which the hub reads only once the Google Sheets API is switched on in its script (Services \u25b8 + \u25b8 Google Sheets API) \u2014 or use the spreadsheet\u2019s plain address'));
    else why.push('no "Test" row in \ud83d\udd17 Teacher links has a Google Sheet as its Link (for a cohort still in school, or with no year)');
  }
  var fb = [], pre = null;
  /* §hub-ready: every test's copy, and the job's marks, in ONE cache call, so a check does not grow slower with every test */
  try { pre = CacheService.getScriptCache().getAll((teacher ? [] : ids.map(function (id) { return TEST_SNAP_KEY + id; })).concat(HUB_READY_MARKS)) || {}; }
  catch (e) { pre = null; }
  var kept = !!(pre && pre[HUB_READY_BEAT]);        /* the job keeps the copies: a pupil's own hand-in is worth a read now */
  ids.forEach(function (id) {
    var key = TEST_SNAP_KEY + id, cached = !teacher && !!pre && pre.hasOwnProperty(key);
    var snap = _testSnapshot_(id, teacher, cached ? pre[key] : undefined);   /* a teacher testing sees it as it is NOW */
    if (cached && kept) snap = _hubQuickCheck_(id, snap, email, now);    /* §hub-ready: ⏰ Start now, ⏹ Close now: at once */
    if (!snap || snap.fail) { why.push((snap && snap.fail) || 'a Test spreadsheet could not be read'); return; }
    /* §feedback-release — released feedback needs no seat: last term's test is still theirs */
    var f = snap.fb && snap.fb[email];                /* [newest test id, its time, how many released] */
    if (snap.url && f) fb.push({ name: String((snap.names && snap.names[f[0]]) || ''), at: Number(f[1]) || 0,
                                 count: Number(f[2]) || 1,
                                 url: snap.url + '?page=feedback&test=' + encodeURIComponent(String(f[0])) });   /* opens on that test */
    var mine = _testFor_(snap, email, now);
    if (!mine) { why.push('\u201c' + snap.title + '\u201d does not list ' + email + ' on any of its Marks tabs'); return; }
    if (!best || _testBefore_(mine, best)) best = mine;
  });
  var out = { ok: true, teacher: teacher, state: best ? best.state : 'none' };
  /* A teacher testing the banner is told WHY nothing shows — a guess sends them to fix the wrong
     thing. A pupil is never told: the reasons name spreadsheets and the roster. */
  if (teacher && !best && why.length) out.why = why.slice(0, 3);
  if (best) {
    out.name = best.name; out.opensAt = best.opensAt; out.closesAt = best.closesAt;
    /* The way in only once it is OPEN. The page shows no link before then, but hiding it there is
       not enough: a link sitting in this answer is one look at the browser's network tab away from
       opening the test early. */
    if (best.url && best.state === 'open') out.url = best.url;
  }
  /* §hub-card — "Your reflection" (reflection spec §40.80): this person's own card, when a reflection is switched on.
     A teacher testing it is told why none shows, but only once something is switched on. */
  var reflOn = 0;
  try {
    var rc = _ownReflectCard_(email, teacher, now);
    reflOn = rc.on;
    if (rc.card) out.reflect = rc.card;
    else if (teacher && rc.on && rc.why.length) out.reflectWhy = rc.why.slice(0, 3);
  } catch (e) {}
  if (fb.length) {                                   /* the newest; "and N more" on the same page */
    fb.sort(function (a, b) { return b.at - a.at; });
    var f0 = fb[0];
    /* The link is the form's own address. It is no secret from this person: feedback exists only for someone
       who sat a test there, so they have opened that address already. */
    out.feedback = { name: f0.name, at: f0.at, url: f0.url, more: f0.count - 1 };
  }
  /* 🔐 the model pages open for this person (14 Nov 2026): the hub's card is the pupils' only way there. Nothing is read
     while no model page has its file (MODEL_ON), so a pupil's check still asks Google nothing then. */
  try { if (_modelOn_()) { var mc = _modelCards_(email, teacher, now); if (mc.length) out.models = mc; } } catch (e) {}
  if (ids.length || reflOn) _hubReadyEnsure_(pre);  /* §hub-ready: the job that keeps these copies ready, made once */
  return _json_(out);
}

/* the one to show when someone sits more than one: open now, then the soonest to open, then the rest */
function _testBefore_(a, b) {
  var rank = { open: 0, upcoming: 1, waiting: 2, done: 3, closed: 4 };
  if (rank[a.state] !== rank[b.state]) return rank[a.state] < rank[b.state];
  return (a.opensAt || 0) < (b.opensAt || 0);
}

function _testSheetIds_(fresh) {
  /* read on every student's visit, and a chip costs a call to the Sheets API: the list is kept a
     minute for students; a teacher (`fresh`) always reads it now */
  var cache = null, key = 'testids1';
  try { cache = CacheService.getScriptCache(); if (!fresh) { var hit = cache.get(key); if (hit) return JSON.parse(hit); } } catch (e) {}
  var seen = {}, ids = [];
  _teacherLinksRaw_().forEach(function (l) {
    if (_typeClass_(l.type) !== 'test') return;
    var co = _cohortLabel_(l.grad);
    if (co && !co.yearGroup) return;                              /* a cohort no longer in school */
    /* every shape Google writes a Sheet's address in: signed in to two accounts it is
       …/spreadsheets/u/1/d/<id>/…, and a Workspace link can read …/a/<school>/spreadsheets/d/<id>/… */
    var id = _sheetIdOf_(l.url);
    if (id && !seen[id]) { seen[id] = 1; ids.push(id); }
  });
  var dead = _goneFiles_(ids);                                       /* a test in the bin or deleted: no banner, no card */
  ids = ids.filter(function (id) { return !dead[id]; });
  try { if (cache) cache.put(key, JSON.stringify(ids), 60); } catch (e) {}
  return ids;
}

/* One test spreadsheet, read once and shared by every student for TEST_SNAP_SECONDS: at the start
   of a test a whole year group opens the hub within a minute, and this script's executions are a
   shared, limited pool. So a submission or an override reaches the banner within a minute, not at
   once — the test's own page is always exact. null = not a test system (or unreadable). */
function _testSnapshot_(id, fresh, pre) {
  var key = TEST_SNAP_KEY + id, cache = null, hit = null;
  /* `fresh`: a teacher checking their own change reads the sheet now — one person, not a class of
     thirty — and that reading still refreshes the shared copy the students are served.
     `pre`: the copy as _ownTest_ already fetched it with every other test's in one call (null: none there) */
  try { cache = CacheService.getScriptCache(); if (!fresh) hit = pre !== undefined ? pre : cache.get(key); } catch (e) {}
  if (hit) { try { return hit === '-' ? null : JSON.parse(hit); } catch (e) {} }
  var snap = null;
  try { snap = _readTestSnapshot_(id); } catch (e) { snap = null; }
  if (cache) {   /* a failure is kept 10 s, not a minute, so fixing it shows almost at once */
    try { var s = snap ? JSON.stringify(snap) : '-'; if (s.length < 95000) cache.put(key, s, snap && !snap.fail ? TEST_SNAP_SECONDS : 10); } catch (e) {}
  }
  return snap;
}

function _readTestSnapshot_(id, open) {
  var wb = open || null, readAt = Date.now();        /* §hub-ready: the copy's time, for the quick question */
  /* `open`: the spreadsheet the light read has open already (_readTestPart_), so it is not opened twice */
  if (!wb) try { wb = SpreadsheetApp.openById(id); }
  catch (e) { return { fail: 'the hub cannot open one of the Test spreadsheets \u2014 share it with the account this script runs as (Viewer is enough)' }; }
  var title = ''; try { title = String(wb.getName() || ''); } catch (e) {}
  var tab = wb.getSheetByName(T_HUB_SCHEDULE);
  if (!tab) return { fail: '\u201c' + title + '\u201d has no \u23f0 Hub schedule tab \u2014 paste the new test-system code, then open that spreadsheet once' };
  var raw = _tsMirrorRaw_(tab), mirror = null;
  if (raw) { try { mirror = JSON.parse(raw); } catch (e) {} }
  if (!mirror || mirror.v !== 1 || !mirror.versions || !mirror.marks ||
      !(mirror.marks.email > 0) || !(mirror.marks.cls > 0) || !(mirror.marks.dataStart > 0))
    return { fail: '\u201c' + title + '\u201d: its \u23f0 Hub schedule tab cannot be read \u2014 open that spreadsheet once to rewrite it' };
  var M = mirror.marks;

  /* The way in comes out of a cell, so it is only ever accepted as a Google Apps Script web app. */
  var url = String(mirror.formUrl || '').replace(/[?#].*$/, '');
  if (!/^https:\/\/script\.google\.com\/(a\/macros\/[^\/?#]+|macros)\/s\/[A-Za-z0-9_-]+\/exec$/.test(url)) url = '';

  var ids = _tsIds_(mirror);

  /* seats — copies getStudentContext: every Marks tab, each read with ITS OWN version's columns (the test's
     §version-tabs: a "Marks · 9A · B" tab is laid out for Version B, and T3T4's versions differ in Section B, so
     Extra time sits in another column on a B or C tab); the first class tab that has you wins, and beats
     "Marks · Test" (where the last hit stands). Class is the cell, or the tab's class when the cell is blank.
     The columns come from the ⏰ Hub schedule: `marks.byVersion` gives each version's own (test-169: the Test System
     publishes it since 30 Sep 2026); a Test System from before then gives only the active test's, and those are
     used for every tab, exactly as before.
     §narrow-tab — each tab is read no wider than it is. A class tab left by ANOTHER test can be narrower than this
     test's Extra time column; reading past it threw, and no pupil of that spreadsheet got the banner or the
     feedback card (labs-script-004). A column the tab does not have counts as blank: no extra time. */
  var seats = {}, BV = (M.byVersion && typeof M.byVersion === 'object') ? M.byVersion : {};
  wb.getSheets().forEach(function (sh) {
    var info = _marksTabInfo_(sh.getName(), String(M.prefix || 'Marks · '));
    if (!info) return;
    var last = sh.getLastRow();
    if (last < M.dataStart) return;
    var own = info.version ? BV[info.version] : null;
    var C = (own && own.email > 0 && own.cls > 0) ? own : M;
    var xt = C.extraTime > 0 ? C.extraTime : 0;
    var width = Math.min(Math.max(C.email, C.cls, xt), sh.getMaxColumns());
    sh.getRange(M.dataStart, 1, last - M.dataStart + 1, width).getValues().forEach(function (r) {
      var em = String(r[C.email - 1] || '').toLowerCase();
      if (!em) return;
      var prev = seats[em];
      if (prev && !prev.t) return;                                /* a class tab already has them */
      seats[em] = { c: String(r[C.cls - 1] || '') || info.className, v: info.version,
                    x: (xt && r.length >= xt) ? _extraTimePct_(r[xt - 1]) : 0, t: info.isTest ? 1 : 0 };
    });
  });

  /* per-student overrides (LiveProgress) and submissions (TestResponses), for this test's versions only */
  var ld = _tsLiveDone_(wb, ids, mirror), live = ld.live, done = ld.done, rel = ld.rel;
  /* §feedback-release — and released feedback, for ANY test: a marked row with a time in "Feedback Released" */
  var fb = {}, fbIds = {}, fbEnd = 0;               /* fbEnd: when the first "New feedback" card in here ends (§hub-ready) */
  var addFb = function (em, tid, at) {               /* per pupil only the newest and a count: _ownTest_ needs no more,
                                                         and the cached snapshot must stay under the cache's size limit */
    var p = fb[em];
    if (!p) fb[em] = [tid, at, 1];
    else { p[2]++; if (at > p[1]) { p[0] = tid; p[1] = at; } }
  };
  /* Which releases get the card: NEW feedback, for FEEDBACK_CARD_DAYS…
     …or feedback whose review is still to write (18 Oct 2026, Daniel: pupils given a week to write their HPV review found
     no card from day 6, "you have no test, reflection or new feedback now"). The Test System's ⏰ Feedback releases tab
     gives the review's due time (the end of that day) on a released row, and 📝 Student reviews whether the pupil handed
     it in; both are read by their headings. The pupil's FIRST row for a test in ⏰ Feedback releases is theirs, whatever
     it says, as the Test System's own _readPlan_ reads it.
     19 Oct 2026 (Daniel: "as a banner, I want it to be shown forever. As long as the students have not submitted"): the
     card stays until the review is handed in, also after its due day; and a test that asks for a review (the ⏰ Hub
     schedule's `reviews`, Test System v4.77) counts too when it was released with no due day (🌐 Release to student, a
     teacher's own try). A Test System from before v4.77 lists no `reviews`: then only a released row with a due day counts.
     20 Oct 2026 (Daniel: "I thought the new feedback card would stay there until they submit"): a pupil who has handed in
     the review of THAT test has no card for it, also within the 5 days; nothing is left to do. 📝 Student reviews is read
     whenever a release is there, ⏰ Feedback releases only when a release older than the 5 days is there to decide. */
  var reviewTests = {};
  (Array.isArray(mirror.reviews) ? mirror.reviews : []).forEach(function (t) { reviewTests[String(t)] = 1; });
  if (rel.length) {
    var due = {}, handed = {}, nowMs = Date.now(), NEW_MS = FEEDBACK_CARD_DAYS * 864e5;
    if (rel.some(function (r) { return nowMs - r[2] > NEW_MS; }))
      _eachRow_(wb.getSheetByName('\u23f0 Feedback releases'), ['Email', 'Test ID', 'Review due', 'Status'], function (v) {
        var k = String(v[0]).trim().toLowerCase() + '|' + String(v[1]);
        if (k in due) return;
        due[k] = String(v[3]).trim().toLowerCase() === 'released' ? _releasedAt_(v[2]) : 0;
      });
    _eachRow_(wb.getSheetByName('\ud83d\udcdd Student reviews'), ['Email', 'Test ID', 'Status'], function (v) {
      if (String(v[2]).trim().toLowerCase() === 'submitted') handed[String(v[0]).trim().toLowerCase() + '|' + String(v[1])] = 1;
    });
    rel.forEach(function (r) {
      var k = r[0] + '|' + r[1];
      if (handed[k]) return;                                     /* its review is in: no card */
      if (nowMs - r[2] <= NEW_MS) {                              /* NEW feedback… */
        addFb(r[0], r[1], r[2]);
        if (!fbEnd || r[2] + NEW_MS < fbEnd) fbEnd = r[2] + NEW_MS;
      }
      else if (due[k] || reviewTests[r[1]]) addFb(r[0], r[1], r[2]);   /* …or a review still to write, however old */
    });
  }
  Object.keys(fb).forEach(function (em) { fbIds[fb[em][0]] = 1; });
  var names = {};
  Object.keys(fbIds).forEach(function (tid) {
    var n = mirror.names && mirror.names[tid];
    if (!n) Object.keys(mirror.versions).forEach(function (k) { var e = mirror.versions[k] || {}; if (String(e.id) === tid) n = e.name; });
    names[tid] = String(n || '').slice(0, 120);
  });

  var versions = {};
  Object.keys(mirror.versions).forEach(function (k) {
    var e = mirror.versions[k] || {};
    versions[k] = { id: String(e.id || ''), name: String(e.name || e.id || 'Test').slice(0, 120),
                    releaseAt: String(e.releaseAt || ''), lockoutAt: String(e.lockoutAt || ''),
                    classes: (e.classes && typeof e.classes === 'object') ? e.classes : {} };
  });
  return { title: title, url: url, activeId: String(mirror.activeId || ''), timerMode: String(mirror.timerMode || ''),
           timeLimitMinutes: Number(mirror.timeLimitMinutes) || 90,
           /* Test System v4.169: each class's own test length now, { class: minutes }; {} from an older Test System */
           classLengths: (mirror.classLengths && typeof mirror.classLengths === 'object' && !Array.isArray(mirror.classLengths)) ? mirror.classLengths : {},
           versions: versions, seats: seats, live: live, done: done, fb: fb, names: names, at: readAt, exp: fbEnd,
           mh: _hubHash_(raw), wr: readAt,
           fba: mirror.fba === true };   /* Test System v4.152: its feedback questions have answers (the teacher page's button) */
}

/* The ⏰ Hub schedule's JSON as written (the last row with its key whose text is JSON), or ''. */
function _tsMirrorRaw_(tab) {
  var raw = '';
  var head = tab.getRange(1, 1, Math.min(Math.max(tab.getLastRow(), 1), 12), 2).getValues();
  for (var i = 0; i < head.length; i++)
    if (String(head[i][0]).trim() === HUB_SCHEDULE_KEY) { var t = String(head[i][1]); try { JSON.parse(t); raw = t; } catch (e) {} }
  return raw;
}
/* this test's versions' ids, from its schedule */
function _tsIds_(mirror) {
  var ids = {};
  Object.keys(mirror.versions || {}).forEach(function (k) { if (mirror.versions[k] && mirror.versions[k].id) ids[String(mirror.versions[k].id)] = 1; });
  return ids;
}
/* Each pupil's own times (LiveProgress: ⏰ Start now, ⏹ Close now, Extend or ↩ Reopen for one pupil) and the hand-ins
   (TestResponses), for this test's versions only; and the released feedback rows (`rel`), for any test still listed. */
function _tsLiveDone_(wb, ids, mirror) {
  var live = {}, done = {}, rel = [];
  _eachRow_(wb.getSheetByName('LiveProgress'), ['Email', 'Test ID', 'Release Override', 'Lockout Override'], function (v) {
    if (!ids[String(v[1])]) return;
    var r = _ms_(v[2]), lock = _ms_(v[3]);
    if (r || lock) live[String(v[0]).toLowerCase() + '|' + String(v[1])] = [r, lock];
  });
  _eachRow_(wb.getSheetByName('TestResponses'), ['Email', 'Test ID', 'Status', 'Feedback Released'], function (v) {
    var st = String(v[2]).trim().toLowerCase();
    if (ids[String(v[1])] && /^(submitted|marking|marked|failed)$/.test(st))
      done[String(v[0]).toLowerCase() + '|' + String(v[1])] = 1;
    var at = st === 'marked' ? _releasedAt_(v[3]) : 0;
    /* a test since taken off the test system's list cannot be drawn by its feedback page any more: no card for it
       (`names` lists every registered test; an older tab without it hides nothing) */
    if (at && mirror.names && !mirror.names[String(v[1])]) at = 0;
    if (at) rel.push([String(v[0]).trim().toLowerCase(), String(v[1]), at]);
  });
  return { live: live, done: done, rel: rel };
}
/* §hub-ready light read (21 Oct 2026, Daniel: "do the reading less"): while a test is running, pupils' answers change its
   spreadsheet every minute, and the whole read (every Marks tab, the feedback tabs) took 8–10 s each time. What a teacher
   does DURING a test lands in three places only: the ⏰ Hub schedule (⏰ Start now / ⏹ Close now for the whole test or a
   class), LiveProgress (the same for one pupil, Extend, ↩ Reopen) and TestResponses (hand-ins). So the light read opens
   the spreadsheet and reads those: the schedule tab's two columns and four columns of each of the other two — and keeps
   everything else from the copy (seats and extra time from the Marks tabs, feedback, reviews). Returns { s, light }: the
   light copy (light: true), or — the schedule's own text changed (its hash, `mh`) — the whole read, on the spreadsheet
   already open (light: false). null for a copy from before (no `mh`), or a spreadsheet that cannot be opened: the caller
   reads it whole. */
function _readTestPart_(id, copy) {
  if (!copy || copy.fail || !copy.mh || !copy.seats) return null;
  var wb, readAt = Date.now();
  try { wb = SpreadsheetApp.openById(id); } catch (e) { return null; }
  var tab = null;
  try { tab = wb.getSheetByName(T_HUB_SCHEDULE); } catch (e) { tab = null; }
  if (!tab) return null;
  var raw = _tsMirrorRaw_(tab), mirror = null;
  if (!raw || _hubHash_(raw) !== copy.mh) return { s: _readTestSnapshot_(id, wb), light: false };   /* the schedule changed */
  try { mirror = JSON.parse(raw); } catch (e) { mirror = null; }
  if (!mirror || !mirror.versions) return { s: _readTestSnapshot_(id, wb), light: false };
  var ld = _tsLiveDone_(wb, _tsIds_(mirror), mirror), out = {};
  Object.keys(copy).forEach(function (k) { out[k] = copy[k]; });
  out.live = ld.live; out.done = ld.done; out.at = readAt;
  return { s: out, light: true };
}
/* When a copy's seats (Marks tabs) and feedback were read: its whole read (`wr`; a light copy keeps its base's), or `at`
   for a copy from before. A light copy is never written over a copy whose whole read is newer (the independent review,
   21 Oct 2026: a sign-in's light read finishing after the job's whole read put the older seats back for another 3 minutes). */
function _hubWr_(v) {
  try { var o = typeof v === 'string' ? JSON.parse(v) : v; return (o && typeof o === 'object') ? (Number(o.wr) || Number(o.at) || 0) : 0; }
  catch (e) { return 0; }
}
/* a short fingerprint of a text (no call to Google): its length and a 32-bit hash */
function _hubHash_(t) {
  t = String(t == null ? '' : t);
  var h = 5381;
  for (var i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0;
  return t.length + ':' + h.toString(36);
}

/* copies _releasedMs_: only a real date counts, so a note typed into the column shows nobody anything */
function _releasedAt_(v) {
  if (v && typeof v.getTime === 'function') { var t = v.getTime(); return (isFinite(t) && t > 0) ? t : 0; }
  var s = String(v == null ? '' : v).trim();
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(s)) return 0;
  var ms = Date.parse(s);
  return (isFinite(ms) && ms > 0) ? ms : 0;
}

/* Read only the named columns of a tab — found by their headings, one column at a time — and hand
   each row's values to fn in that order. LiveProgress carries a long event log in one column;
   reading whole rows would drag all of it across for four small cells.
   The heading row is FOUND, not assumed: LiveProgress and TestResponses both put a title in row 1
   and their column names in row 2 (the test system's LIVE_HEADER_ROWS / RESPONSES_HEADER_ROWS = 2).
   Assuming row 1 found no columns at all, so every override and every submission went unseen and
   a student who had already handed in was told their test was open — caught by the side-by-side
   test against the test system's own code, 18 Sep 2026. */
function _eachRow_(sh, names, fn) {
  if (!sh) return;
  var last = sh.getLastRow(), wide = sh.getLastColumn();
  if (last < 2 || wide < 1) return;
  var top = sh.getRange(1, 1, Math.min(last, 5), wide).getValues(), hr = -1, at = null;
  for (var r = 0; r < top.length && hr < 0; r++) {
    var hdr = top[r].map(function (h) { return String(h).trim(); });
    var a = names.map(function (n) { return hdr.indexOf(n); });
    if (a[0] >= 0 && a[1] >= 0) { hr = r + 1; at = a; }            /* 1-based heading row */
  }
  if (hr < 0 || last <= hr) return;
  var n = last - hr;
  var cols = at.map(function (c) { return c < 0 ? null : sh.getRange(hr + 1, c + 1, n, 1).getValues(); });
  for (var i = 0; i < n; i++) fn(cols.map(function (c) { return c ? c[i][0] : ''; }));
}

/* This person's test in one snapshot, or null if they have no seat there. */
function _testFor_(snap, email, now) {
  if (!snap || snap.fail || !snap.seats) return null;
  var seat = snap.seats[email];
  if (!seat) return null;
  var e = snap.versions[seat.v] || snap.versions[''];                /* copies _resolveAssessmentForStudent_'s fallback */
  if (!e || !e.id) return null;
  var k = email + '|' + e.id;
  /* copies _readReleaseLockoutOverride_: their own row; else a row left under the active test */
  var ov = snap.live[k] || (snap.activeId && e.id !== snap.activeId ? snap.live[email + '|' + snap.activeId] : null) || [0, 0];
  var cw = _classWindow_(e.classes, seat.c);
  var rel  = ov[0] || cw[0] || _ms_(e.releaseAt);
  var lock = ov[1] || cw[1] || _ms_(e.lockoutAt);
  lock = _extraClose_(lock, rel, seat.x, snap.timerMode, _classLength_(snap.classLengths, seat.c) || snap.timeLimitMinutes);
  /* copies the form's own gate: Begin is enabled only once a start time EXISTS and has passed
     (getTestBootstrap's `released`). No start time at all is not "open" — the form says "Waiting for
     your teacher to start the test" until one is set or ⏰ Start now is pressed. */
  var state = snap.done[k] ? 'done' : (lock && now > lock) ? 'closed' : !rel ? 'waiting' : (now < rel) ? 'upcoming' : 'open';
  return { state: state, name: e.name, opensAt: rel || 0, closesAt: lock || 0, url: snap.url };
}

/* copies parseMarksTabName_: "Marks · 10A · B" → 10A, version B; "Marks · Test" is the teachers' seat */
function _marksTabInfo_(name, prefix) {
  if (!name || name.indexOf(prefix) !== 0) return null;
  var rest = name.substring(prefix.length).trim();
  if (!rest) return null;
  var version = '', className = rest;
  var m = rest.match(/^(.+?)\s*[·]\s*([A-Za-z])$/);
  if (m) { className = m[1].trim(); version = m[2].toUpperCase(); }
  return { className: className, version: version, isTest: className.toUpperCase() === 'TEST' };
}

/* copies _readClassSchedule_: the class's own key first, then the same label ignoring case and spaces */
function _classWindow_(map, cls) {
  cls = String(cls == null ? '' : cls).trim();
  if (!cls || !map) return [0, 0];
  var e = map[cls];
  if (!e) {
    var norm = function (x) { return String(x == null ? '' : x).trim().toLowerCase().replace(/\s+/g, ''); };
    for (var key in map) if (map.hasOwnProperty(key) && norm(key) === norm(cls)) { e = map[key]; break; }
  }
  return e ? [_ms_(e.releaseAt), _ms_(e.lockoutAt)] : [0, 0];
}

/* copies _lengthFor_ for a pupil who has not begun, as _windowExtraClose_ asks it: the class's own test length now, in
   minutes, or 0 when the class has the school's. The Test System publishes them as classLengths since its v4.169
   (4 Dec 2026). Before that this script knew only the school's length, so with no start time the card of a pupil with
   extra time closed before their paper did. The class is matched as _classLengthHist_ matches it: its own key first,
   then the same label ignoring case and spaces. */
function _classLength_(map, cls) {
  cls = String(cls == null ? '' : cls).trim();
  if (!cls || !map || typeof map !== 'object') return 0;
  var m = map[cls];
  if (m == null) {
    var norm = function (x) { return String(x == null ? '' : x).trim().toLowerCase().replace(/\s+/g, ''); };
    for (var key in map) if (map.hasOwnProperty(key) && norm(key) === norm(cls)) { m = map[key]; break; }
  }
  m = Number(m);
  return m > 0 ? m : 0;
}

/* copies _windowExtraClose_: only in "window" timer mode is extra time added to the close; with no start time it is a
   share of the test length, the class's own (_classLength_) or else the school's */
function _extraClose_(lockoutMs, releaseMs, pct, mode, limitMin) {
  if (!lockoutMs) return lockoutMs;
  if (String(mode) !== 'window') return lockoutMs;
  if (pct < 0) return 0;                                            /* unlimited: no close at all */
  if (!pct) return lockoutMs;
  var winLen = (releaseMs && lockoutMs > releaseMs) ? (lockoutMs - releaseMs) : ((Number(limitMin) || 90) * 60000);
  return lockoutMs + Math.round(pct / 100 * winLen);
}

/* copies _parseExtraTimePercent_ */
function _extraTimePct_(v) {
  if (v == null) return 0;
  if (/unlim/i.test(String(v))) return -1;
  if (typeof v === 'number' && isFinite(v)) {
    var num = v;
    if (num > 0 && num <= 2) num = num * 100;
    return Math.max(0, Math.min(200, Math.round(num)));
  }
  var s = String(v).trim();
  if (!s) return 0;
  var m = s.match(/(\d+)/);
  if (!m) return 0;
  var n = parseInt(m[1], 10);
  return Math.max(0, Math.min(200, isFinite(n) ? n : 0));
}

/* copies _parseIsoMs_ */
function _ms_(s) {
  if (!s) return 0;
  if (s instanceof Date) return s.getTime();
  var n = Date.parse(String(s));
  return isNaN(n) ? 0 : n;
}

/* ============================================================
   "YOUR REFLECTION" — a card for a reflection the teacher has switched on for the hub (§hub-card, the reflection
   spec's §40.80, 28 Sep 2026).

   Daniel: the reflection's link on the hub, "only for the students that are in the different tabs", and a card that
   "should not disappear until they have made a complete submission". A reflection spreadsheet switches itself on in
   ONE tab of the Student Progress Tracker, "📣 Reflections on the hub" (its 🧰 ToolBox ▸ 👥 Classes & rostering ▸
   📣 Share the form link… → 2, the Biology Hub; until 1 Oct 2026: Show form link on the Biology Hub…): one row per spreadsheet — its id, the assessment's name, the form's address,
   the time zone its script writes times in, and "Showing". For each one showing, this reads that spreadsheet (by
   id, as it reads the tracker) and works out what its FORM would do for this one person, by the form's own rules,
   copied:
       on its list?     getStudentClassFromRoster: every Marks tab, the Email in column A from row 6; a class tab
                        beats "Marks · Test" (the teachers' seat), whose work goes to "Reflections (Test)"
       handed in?       checkReflectionsForSubmission_: the FIRST row of their email in Reflections (or Reflections
                        (Test)) with a Timestamp and a Submission Count of 1 or more; "INCOMPLETE-SUBMISSION" in its
                        Validation flags = only part of it
       let back in?     isRetryAllowed_: "Retry Allowed" is YES, or RETRY_UNTIL a time still to come (ms, or
                        dd/MM/yyyy HH:mm:ss in the reflection script's time zone); the next hand-in clears it
       started? out     _isStudentLockedOut_: the first LiveProgress row — Screen #, "Started Screen 1 At" (for a row
       of time?         stuck without it, "Started" once that is two lockouts old), and 80 minutes from then
   giving ONE of
       start   not started yet                                     "Start your reflection"; the form then waits
                                                                   until the teacher lets them in
       going   started, still inside the 80 minutes               "Continue your reflection"
       again   handed in, and the teacher has let them back in     "Continue your reflection"
       part    handed in only part of it, not let back in yet      a reminder to ask, no link: the form would only
       time    started and ran out of time before handing in       say "submitted" or "locked out"
   asked in the form's own order (checkExistingSession): out of time first, then a session under way, then what was
   handed in. Nothing once a complete reflection is in, or for anyone not on its Marks tabs. Two showing for one
   person: a card with a way in before a reminder, then the one switched on last.
   IGCSE/AppScript/Test System harness/check_reflect_card.mjs runs these copies beside the reflection's own
   functions on one stand-in spreadsheet: if the form's rules change, change them here. Returned: only this
   person's own card — its state, the assessment's name and, for a card with a way in, the form's address (the one
   posted to Classroom). Never a classmate, never the list. Read only.
   ============================================================ */
var REFL_CARD_TAB = '📣 Reflections on the hub';
var REFL_LOCKOUT_MS = 80 * 60 * 1000;   /* copies FORM_LOCKOUT_MIN */
var REFL_SNAP_SECONDS = 60;             /* one read of a reflection spreadsheet serves every student for this long */
var REFL_RANK = { again: 0, going: 1, start: 2, part: 3, time: 3 };

/* The reflections switched on for the hub, from the tracker: [{ id, name, url, tz, at }], kept a minute
   (a teacher, `fresh`, reads it now). */
function _reflCardList_(fresh) {
  var key = 'rflon1', cache = null;
  try { cache = CacheService.getScriptCache(); if (!fresh) { var hit = cache.get(key); if (hit) return JSON.parse(hit); } } catch (e) {}
  var list = [], failed = false;
  try {
    var tid = _trackerId_();
    if (tid) _eachRow_(SpreadsheetApp.openById(tid).getSheetByName(REFL_CARD_TAB),
      ['Spreadsheet id', 'Showing', 'Assessment', 'Form address', 'Time zone', 'Switched on'], function (v) {
        var on = v[1] === true || /^(true|yes)$/i.test(String(v[1]).trim());
        var id = String(v[0]).trim(), url = String(v[3]).trim();
        if (!on || !/^[A-Za-z0-9_-]{20,}$/.test(id)) return;
        /* the way in comes out of a cell, so it is only ever accepted as a Google Apps Script web app */
        if (!/^https:\/\/script\.google\.com\/(a\/macros\/[a-z0-9.-]+\/|macros\/)s\/[A-Za-z0-9_-]{20,}\/exec$/.test(url)) return;
        list.push({ id: id, name: String(v[2] || '').replace(/\s+/g, ' ').trim().slice(0, 120), url: url,
                    tz: String(v[4] || '').trim(), at: _ms_(v[5]) });
      });
  } catch (e) { failed = true; list = []; }
  try { if (cache) cache.put(key, JSON.stringify(list), failed ? 10 : REFL_SNAP_SECONDS); } catch (e) {}
  return list;
}

/* One reflection spreadsheet, read once and shared by every student for REFL_SNAP_SECONDS (a class opens the hub
   within the same minute). Raw facts only — the card is worked out per request, against the clock. */
function _reflSnapshot_(id, tz, fresh) {
  var key = 'rsnap1:' + id, cache = null, hit = null;   /* bump when the snapshot's shape changes */
  try { cache = CacheService.getScriptCache(); if (!fresh) hit = cache.get(key); } catch (e) {}
  if (hit) { try { return hit === '-' ? null : JSON.parse(hit); } catch (e) {} }
  var snap = null;
  try { snap = _readReflSnapshot_(id, tz); } catch (e) { snap = null; }
  if (cache) {   /* a failure is kept 10 s, so fixing it shows almost at once */
    try { var s = snap ? JSON.stringify(snap) : '-'; if (s.length < 95000) cache.put(key, s, snap && !snap.fail ? REFL_SNAP_SECONDS : 10); } catch (e) {}
  }
  return snap;
}

function _readReflSnapshot_(id, tz) {
  var wb;
  try { wb = SpreadsheetApp.openById(id); }
  catch (e) { return { fail: 'the hub cannot open a reflection spreadsheet that is switched on for it — share it with the account this script runs as (Viewer is enough)' }; }
  var title = ''; try { title = String(wb.getName() || ''); } catch (e) {}
  if (!tz) { try { tz = String(wb.getSpreadsheetTimeZone() || ''); } catch (e) {} }
  /* who is on its list, and where: 0 = a class tab, 1 = only "Marks · Test" */
  var seat = {};
  wb.getSheets().forEach(function (sh) {
    var info = _reflMarksTab_(sh.getName());
    if (!info) return;
    var last = sh.getLastRow();
    if (last < 6) return;
    sh.getRange(6, 1, last - 5, 1).getValues().forEach(function (r) {
      var em = String(r[0] == null ? '' : r[0]).toLowerCase().trim();
      if (!em || seat[em] === 0) return;           /* a class tab already has them */
      seat[em] = info.isTest ? 1 : 0;
    });
  });
  /* LiveProgress: [Screen #, Started Screen 1 At, Started] of the first row of each email */
  var live = {};
  _eachRow_(wb.getSheetByName('LiveProgress'), ['Email', 'Screen #', 'Started Screen 1 At', 'Started'], function (v) {
    var em = String(v[0]).trim().toLowerCase();
    if (!em || live.hasOwnProperty(em)) return;
    live[em] = [parseInt(v[1], 10) || 0, Number(v[2]) || 0, _reflLooseMs_(v[3], tz)];
  });
  /* Reflections (0) and Reflections (Test) (1): [handed in, only part of it, let back in until (-1 = for good)] */
  var subs = {};
  ['Reflections', 'Reflections (Test)'].forEach(function (nm, k) {
    _eachRow_(wb.getSheetByName(nm), ['Email', 'Timestamp', 'Submission Count', 'Retry Allowed', 'Validation flags'], function (v) {
      var em = String(v[0]).trim().toLowerCase(), key = em + '|' + k;
      if (!em || subs.hasOwnProperty(key)) return;  /* the first row of an email decides */
      var ts = String(v[1] == null ? '' : v[1]).trim(), cnt = parseInt(v[2], 10) || 0;
      subs[key] = [ts && cnt >= 1 ? 1 : 0, /INCOMPLETE-SUBMISSION/i.test(String(v[4] == null ? '' : v[4])) ? 1 : 0, _reflRetryUntil_(v[3], tz)];
    });
  });
  return { title: title.slice(0, 120), seat: seat, live: live, subs: subs };
}

/* copies parseMarksTabName_: "Marks · 10A", "Marks·10A · B", "Marks · Test" (the teachers' seat) */
function _reflMarksTab_(name) {
  var sn = String(name);
  if (sn.indexOf('Marks · ') !== 0 && sn.indexOf('Marks·') !== 0 && sn.indexOf('Marks ·') !== 0) return null;
  var parts = sn.split('·').map(function (p) { return p.trim(); });
  if (parts.length < 2 || !parts[1]) return null;
  return { isTest: parts[1].toUpperCase() === 'TEST' };
}

/* copies isRetryAllowed_, as a time: -1 = YES (for good), a later ms = until then, 0 = not let back in */
function _reflRetryUntil_(val, tz) {
  if (!val) return 0;
  var raw = String(val).trim(), upper = raw.toUpperCase();
  if (upper === 'YES') return -1;
  if (upper.indexOf('RETRY_UNTIL:') !== 0) return 0;
  var p = raw.substring('RETRY_UNTIL:'.length).trim();
  if (!p) return 0;
  if (/^\d+$/.test(p)) { var n = parseInt(p, 10); return isNaN(n) ? 0 : n; }
  var m = p.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2}):(\d{2})$/);
  return m ? _reflWallMs_(+m[3], +m[2], +m[1], +m[4], +m[5], +m[6], tz) : 0;
}

/* copies _parseSheetTimestampMs_ for LiveProgress "Started", read in the reflection script's time zone: a date or a
   number as it is; "dd/mm/yyyy, hh:mm:ss" text DAY first, as the reflection reads it since its §40.90 (29 Sep 2026 —
   it used to take V8's month-first reading, "5/3/2026, 14:23:45" as 3 May, which timed a stuck row wrongly on many
   days); other text as Date.parse reads it */
function _reflLooseMs_(v, tz) {
  if (v === null || v === undefined || v === '') return 0;
  if (v instanceof Date) { var t = v.getTime(); return (t && !isNaN(t)) ? t : 0; }
  if (typeof v === 'number') return v > 0 ? v : 0;
  var s = String(v).trim();
  if (!s) return 0;
  var m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})[,\s]+(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if (m) {
    var w = _reflWallMs_(+m[3], +m[2], +m[1], +m[4], +m[5], +(m[6] || 0), tz);
    if (w) return w;
  }
  var n = Date.parse(s);
  return isNaN(n) ? 0 : n;
}

/* A wall-clock time in time zone `tz` as ms: what new Date(y, mo - 1, d, h, mi, s) gives in a script running there */
function _reflWallMs_(y, mo, d, h, mi, s, tz) {
  var guess = Date.UTC(y, mo - 1, d, h, mi, s);
  if (isNaN(guess)) return 0;
  if (!tz) return new Date(y, mo - 1, d, h, mi, s).getTime();
  var off = function (t) {
    var w = String(Utilities.formatDate(new Date(t), tz, "yyyy-MM-dd'T'HH:mm:ss"));
    var x = w.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})$/);
    return x ? Date.UTC(+x[1], +x[2] - 1, +x[3], +x[4], +x[5], +x[6]) - t : 0;
  };
  return guess - off(guess - off(guess));
}

/* copies _computeEffectiveStamp1Ms_ */
function _reflStamp1_(raw, screen, startedMs, now) {
  if (raw > 0) return raw;
  if (screen < 1 || screen >= 8) return 0;
  return (startedMs > 0 && (now - startedMs) >= 2 * REFL_LOCKOUT_MS) ? startedMs : 0;
}

/* This person's card in one reflection: { state } — 'start' | 'going' | 'again' | 'part' | 'time' — or
   { state: '', why: 'not-listed' | 'complete' } */
function _reflCardFor_(snap, email, now) {
  var seat = snap.seat[email];
  if (seat !== 0 && seat !== 1) return { state: '', why: 'not-listed' };
  var sub = snap.subs[email + '|' + seat], L = snap.live[email] || [0, 0, 0];
  /* in the form's own order (checkExistingSession): out of time first — a pupil let back in who then runs out of
     time again meets the lockout screen, so a "Continue" there would lead nowhere; then a session under way (screens
     1–7, or a start stamp on a row cleared back to 0), which the form resumes whatever Reflections says; only then
     what was handed in */
  var s1 = _reflStamp1_(L[1], L[0], L[2], now);
  if (s1 > 0 && L[0] < 8 && now >= s1 + REFL_LOCKOUT_MS) return { state: 'time' };
  if ((L[0] >= 1 && L[0] < 8) || (L[0] === 0 && s1 > 0)) return { state: 'going' };
  if (sub && sub[0]) {
    if (sub[2] === -1 || sub[2] > now) return { state: 'again' };
    return sub[1] ? { state: 'part' } : { state: '', why: 'complete' };
  }
  if (L[0] >= 8) return { state: '', why: 'complete' };        /* the form's own wall: handed in */
  return { state: 'start' };
}

/* The card for this person across every reflection switched on: { card: {state, name, url?} | null, why: [], on } */
function _ownReflectCard_(email, teacher, now) {
  var list = _reflCardList_(teacher), best = null, why = [];
  list.forEach(function (r) {
    var snap = _reflSnapshot_(r.id, r.tz, teacher);    /* a teacher testing sees it as it is NOW */
    if (!snap || snap.fail) { why.push((snap && snap.fail) || 'a reflection spreadsheet could not be read'); return; }
    var c = _reflCardFor_(snap, email, now), nm = r.name || snap.title || 'Your reflection';
    if (!c.state) {
      why.push(c.why === 'complete' ? 'you have handed in a complete reflection for “' + nm + '”'
                                    : '“' + nm + '” does not list ' + email + ' on any of its Marks tabs');
      return;
    }
    var card = { state: c.state, name: nm, rank: REFL_RANK[c.state], at: r.at || 0 };
    if (c.state === 'start' || c.state === 'going' || c.state === 'again') card.url = r.url;
    if (!best || card.rank < best.rank || (card.rank === best.rank && card.at > best.at)) best = card;
  });
  var out = { card: null, why: why, on: list.length };
  if (best) { out.card = { state: best.state, name: best.name }; if (best.url) out.card.url = best.url; }
  return out;
}
/* §hub-card end */

/* ============================================================
   §hub-ready — the Biology Hub's cards kept ready (20 Oct 2026)
   ------------------------------------------------------------
   Daniel (20 Oct 2026): signing in to the Biology Hub ("Checking if you have a test, a reflection or new feedback…")
   took a very long time, and it must not grow slower with every test. Each check (_ownTest_) read every test spreadsheet
   and every reflection switched on for the hub, column by column, and each shared copy lasted one minute: a class signing
   in together read them all again at the same moment, and every new test spreadsheet added its reads to every check.
   Daniel: "Up to 2 minutes for the Hub cards is fine."
   So ONE job, hubReadyRun_ (a trigger every minute), does that reading and writes the copies a check already reads —
   testids1, TEST_SNAP_KEY<id>, and the §hub-card block's rflon1 and rsnap1:<id>, unchanged — to last HUB_READY_KEEP_S. A
   check then finds them in the script's cache and opens no spreadsheet. A teacher's change reaches the cards within about
   2 minutes. When it works: every day from 08:35 to 22:00 in the school's time zone (_tz_; Daniel, 20 Oct 2026: pupils
   revise in the evenings and at weekends, and a first lesson begins at 08:40), and from 07:00 and until 23:00 within an
   hour of a sign-in check (HUB_READY_WANT); never at night. Outside its hours the first check reads for itself, as before.
   - What it reads again, the one read longest ago first: a spreadsheet Drive says changed since its last read (10 minutes'
     margin, as the reflection's §ma-ready: Drive's time can be a little behind a write), one whose copy is missing, one
     whose "New feedback" card's 5 days end (the snapshot's `exp`), and each one at least every 2 hours — each at its
     turn (below). A copy is written as soon as it is read, and never over a copy someone wrote meanwhile.
   - Every good copy that is there is kept HUB_READY_KEEP_S more, whoever wrote it (a teacher's own check writes one for
     a minute); never a failure ('-', { fail }), never an empty list; after 4 minutes of a run only a copy it read in the
     last 3 minutes.
   - A spreadsheet it cannot read: nothing is written and its copy is not kept, so within 5 minutes a check reads it
     itself and a teacher is told why, as before; the job asks again after HUB_READY_RETRY_MS. A copy too big for the
     cache (100 KB) is read by each check, as before; the job reads it again every 2 hours, or once a check could
     write a copy of it. With no permission to ask Drive, it keeps and reads nothing for half an hour at a time (each
     check reads for itself), then asks again.
   - It rests (the copies run out within 5 minutes, and every check reads for itself, exactly as before) at night, outside
     its hours with no check in the last hour, after the day's brake, and while this run's code is not the version
     deployed (HUB_READY_ED_PROP, written by the deployed code's checks). A trigger the web app made runs the version its
     deployment serves (Apps Script ▸ Triggers shows "Version N"; seen 21 Oct 2026), so after ✏️ New version the job runs
     the new code with the checks. A trigger made otherwise (the morning wake-up, the editor) may run the code saved in
     the editor: then it removes itself and the next check makes it again (_hubReadyHeals_).
   - §hub-sleep (21 Oct 2026, Daniel: the jobs used 103 minutes of the 6 hours by 09:41, against 5 minutes the day before;
     each wake-up of this big script costs about 3 s even when it does nothing): at night (23:00 to 07:00), from 22:00
     with nobody signing in, and after the day's brake it removes its own every-minute trigger (_hubReadySleep_). A
     second trigger, hubReadyWake_, once a day at about 08:15, makes it again; so does a sign-in from 07:00 (a sign-in at
     night makes only the wake-up). The day's brake is kept in the script's properties too (the cache forgot it by the
     evening). 🩺 says it sleeps, and when it wakes.
   - The light read (_readTestPart_, 21 Oct 2026): a test running now is read lightly each minute — its ⏰ Hub schedule,
     its pupils' own times (LiveProgress) and its hand-ins (TestResponses) — and whole every 3 minutes
     (HUB_READY_BUSY_FULL_MS), or at once when its schedule changed. So ⏰ Start now, ⏹ Close now, Extend and a hand-in
     show within a minute (at once with the quick question); a pupil added, a Marks tab's extra time and feedback within
     3 minutes. Each copy carries when its seats were read (`wr`, its whole read); a light copy is never written over a
     copy whose whole read is newer, and the job's whole read is written over a light copy built on older seats.
   - The independent review of these (21 Oct 2026): the first check of each New version removes every trigger of the job
     and makes both again (HUB_READY_MADE_BY), so none an older version made is kept, whatever version a trigger runs;
     opening the web app's address (doGet's health line) writes the deployed edition (_hubReadyMarkDeployed_), so a paste
     checked there at night is known before the first sign-in; the sleep clears the deployed edition's flag too; the
     evening's sleep looks again for a sign-in once it holds the lock, and the check writes its flag while it holds it.
   - How often (Daniel, 20 Oct 2026: what a teacher does during a test must show fast — "start now should be seen as fast
     as possible", extra time "at least within 1 minute"; the rest "3 minutes, there's no problem"): a test that is BUSY
     — a pupil on its list with no start time yet (waiting for ⏰ Start now), or within an hour before their opening to 3
     hours after their closing (_hubTestBusy_, from the copy: it needs no read to become busy) — is asked about every
     minute; any other test every 5 minutes (HUB_READY_QUIET_MS); a reflection every 3 (HUB_READY_REFL_MS); the
     reflections switched on every run (switched on → within a minute); 🔗 Teacher links' tests every 10 minutes.
   - The quick question (_hubQuickCheck_): while the job keeps the copies (HUB_READY_BEAT), a pupil whose test, in the copy,
     has no start time yet, opens within the hour or is open asks Google at their sign-in whether that spreadsheet changed
     since the copy was read; if it did, it is read there and then — lightly (_readTestPart_), or whole when its schedule
     changed — for everyone after them (one such read per spreadsheet per HUB_FRESH_GAP_S). ⏰ Start now and ⏹ Close now
     show to the next pupil who opens or refreshes the hub.
   - Opening and closing times are worked out at each check against the clock, as before: exact.
   - One run at a time (a cache mark set under a moment of the script lock); nothing begun after 4 minutes; never
     throws (Google e-mails the owner about every failed trigger run); it never writes a spreadsheet.
   - The day's brake: HUB_READY_DAY_MS of work in one day (HUB_READY_DAY_MS_GMAIL when the script runs as a gmail.com
     account, whose triggers get 90 minutes a day in all), and it rests until tomorrow (🩺 says so).
   - _hubReadyEnsure_ (from a check that finds a test or a reflection; a cache flag per edition, 6 hours, claimed before
     the lock so a class arriving together asks once) makes ONE trigger and ONE morning wake-up; the job removes both
     after HUB_READY_IDLE_MS of daytime runs with nothing to keep ready (its record is in the script cache, which keeps
     nothing longer than 6 hours: a night forgets it), and the next check that finds one makes them again.
   - Going back to a labs script from before this: delete the hubReadyRun_ and hubReadyWake_ triggers first (Triggers ▸ ⋮
     ▸ Delete), or they fail every time they fire.
   IGCSE/AppScript/Test System harness/check_hub_ready.mjs proves it on stand-ins, beside the code from before.
   ============================================================ */
var HUB_READY_FN = 'hubReadyRun_';
var HUB_READY_EVERY_MS = 50 * 1000;          /* the trigger fires every minute: a run at most this soon after the last */
var HUB_READY_LIST_MS = 10 * 60 * 1000;      /* 🔗 Teacher links' tests: every 10 minutes (the teacher page's own adds show at once) */
var HUB_READY_REFL_LIST_MS = 50 * 1000;      /* the reflections switched on: every run (switched on → within a minute) */
var HUB_READY_QUIET_MS = 5 * 60 * 1000;      /* a test that is not busy: asked about every 5 minutes */
var HUB_READY_REFL_MS = 3 * 60 * 1000;       /* a reflection: every 3 minutes */
var HUB_READY_SOON_MS = 60 * 60 * 1000;      /* busy from an hour before a pupil's opening… */
var HUB_READY_AFTER_MS = 3 * 3600 * 1000;    /* …to 3 hours after their closing (extra time, late hand-ins, ⏹ Close now) */
var HUB_QUICK_MARGIN_MS = 5 * 1000;          /* the quick question: Drive's time this close before the copy's counts as after */
var HUB_READY_KEEP_S = 300;                  /* its copies last 5 minutes: a few missed runs are covered */
var HUB_READY_MARGIN_MS = 10 * 60 * 1000;    /* Drive's last change this close before a read: read it again */
var HUB_READY_AGAIN_MS = 2 * 3600 * 1000;    /* each spreadsheet read again at least this often */
var HUB_READY_NODRIVE_MS = 110 * 1000;       /* Drive did not say, this once: read again this often */
var HUB_READY_RETRY_MS = 5 * 60 * 1000;      /* a read that failed: asked again after this */
var HUB_READY_NODRIVE_REST_MS = 30 * 60 * 1000;   /* no permission to ask Drive: it rests this long, then asks again */
var HUB_READY_BY_MS = 4 * 60 * 1000;         /* nothing begun after this */
var HUB_READY_LATE_KEEP_MS = 3 * 60 * 1000;  /* past its 4 minutes, a copy is kept only if read this recently */
var HUB_READY_DAY_MS = 90 * 60 * 1000;       /* the day's brake: a Workspace account's triggers get 6 hours a day in all */
var HUB_READY_DAY_MS_GMAIL = 30 * 60 * 1000; /* …a gmail.com account's 90 minutes */
var HUB_READY_IDLE_MS = 2 * 3600 * 1000;     /* nothing to keep ready for this long (by day): its trigger removed */
var HUB_READY_ON_FROM = '08:35', HUB_READY_ON_TO = '22:00';   /* at work every day (Daniel, 20 Oct 2026: 08:40 to 22:00, pupils revise
                                                               in the evenings and at weekends; 08:35 so it is ready for an 08:40 lesson) */
var HUB_READY_FROM_H = 7, HUB_READY_TO_H = 23;                /* before and after that, from the first sign-in only; never at night */
var HUB_READY_REC = 'hubready1', HUB_READY_MARK = 'hubready:run';
/* that the triggers were made: one flag per edition, so the first check of a New version makes them at once (its morning
   wake-up too), not up to 6 hours later when the last edition's flag runs out */
var HUB_READY_ENS = _hubReadyEnsKey_(SCRIPT_EDITION);
var HUB_READY_WAKE_FN = 'hubReadyWake_';      /* §hub-sleep: the morning wake-up, a trigger once a day */
var HUB_READY_WAKE_H = 8, HUB_READY_WAKE_M = 15;   /* about 08:15 (Google fires it within 15 minutes of that): ready by 08:35 */
var HUB_READY_BUSY_FULL_MS = 3 * 60 * 1000;   /* a test running now: the light read every minute, the whole read every 3 minutes */
var HUB_READY_TRIG_PROP = 'HUB_READY_TRIGGER_MADE';   /* who made the job's trigger: '<edition>|web' (a check) or '<edition>|wake' */
var HUB_READY_BRAKE_PROP = 'HUB_READY_BRAKED';        /* '<day>|<why>': the day's brake, kept longer than the 6-hour cache */
var HUB_READY_MADE_PROP = 'HUB_READY_MADE_BY';        /* the edition whose check last made BOTH triggers afresh */
function _hubReadyEnsKey_(ed) { return 'hubready:ens:' + String(ed || '').replace(/[^0-9A-Za-z]/g, '').slice(0, 80); }
var HUB_READY_WANT = 'hubready:want', HUB_READY_ED = 'hubready:ed', HUB_READY_BEAT = 'hubready:beat', HUB_READY_WHY = 'hubready:why';
var HUB_READY_ED_PROP = 'HUB_READY_EDITION';   /* the edition the DEPLOYED code is, written by its checks */
var HUB_READY_MARKS = [HUB_READY_ENS, HUB_READY_WANT, HUB_READY_ED, HUB_READY_BEAT];   /* a check reads these with the copies */
var HUB_FRESH_GAP_S = 10;

/* The trigger's run. Never throws: Google e-mails the owner about every trigger run that fails. */
function hubReadyRun_() {
  try { _hubReadyRun_(); } catch (e) { try { Logger.log('hubReadyRun_: ' + e); } catch (eL) {} }
}
function _hubReadyRun_() {
  var t0 = Date.now(), cache = null, tok = null, rec = null;
  try { cache = CacheService.getScriptCache(); } catch (e) { return; }
  rec = _hubReadyRec_(cache);
  if (rec.at && t0 - rec.at < HUB_READY_EVERY_MS) return;                /* ran less than a minute ago */
  var tz = rec.tz || '';
  if (!tz) { try { tz = _tz_(); } catch (e) { tz = ''; } }
  var day = _hubReadyDayOf_(t0, tz);
  /* §hub-sleep (21 Oct 2026): asleep, it removes its own every-minute trigger, so Google does not wake it 60 times an hour
     to do nothing (each wake-up of this big script costs about 3 s of the 6 hours a day all this account's triggers get);
     the morning wake-up (hubReadyWake_, about 08:15) or a sign-in from 07:00 makes the trigger again. */
  if (!day.on) { _hubReadySleep_(cache, 'night'); return; }               /* 23:00 to 07:00: each check reads for itself */
  if (_hubReadyBraked_(rec, day)) { _hubReadySleep_(cache, 'brake'); return; }   /* the day's brake: until tomorrow */
  var why = _hubReadyRests_(cache, day);
  if (why === 'quiet' && day.hm >= HUB_READY_ON_TO) { _hubReadySleep_(cache, 'night', true); return; }   /* 22:00 on, nobody signing in */
  if (why === 'edition' && _hubReadyHeals_()) { _hubReadySleep_(cache, 'edition'); return; }
  if (why) { try { if (cache.get(HUB_READY_WHY) !== why) cache.put(HUB_READY_WHY, why, 900); } catch (e) {} return; }
  try {
    var lk = LockService.getScriptLock();
    if (lk.tryLock(3000)) {
      try { if (!cache.get(HUB_READY_MARK)) { tok = String(t0) + Math.random(); cache.put(HUB_READY_MARK, tok, 420); } }
      finally { lk.releaseLock(); }
    }
  } catch (e) { tok = null; }
  if (!tok) return;                                                      /* another run is going, or the script is busy */
  rec = _hubReadyRec_(cache);                                            /* as the run before this one left it */
  if (rec.at && t0 - rec.at < HUB_READY_EVERY_MS) { try { if (cache.get(HUB_READY_MARK) === tok) cache.remove(HUB_READY_MARK); } catch (e) {} return; }
  if (rec.day !== day.d) { rec.day = day.d; rec.dayMs = 0; rec.runs = 0; rec.braked = ''; }
  rec.tz = tz;
  if (!rec.max) rec.max = _hubReadyDayMax_();
  try { _hubReadyWork_(rec, t0, cache); }
  catch (e) { rec.err = String((e && e.message) || e).slice(0, 300); try { Logger.log('hubReadyRun_: ' + e); } catch (eL) {} }
  finally {
    rec.ms = Date.now() - t0; rec.at = t0; rec.runs = (rec.runs || 0) + 1; rec.dayMs = (rec.dayMs || 0) + rec.ms;
    if (!rec.braked && rec.dayMs > rec.max) {
      rec.braked = 'it worked more than ' + Math.round(rec.max / 60000) + ' minutes today (' + rec.runs + ' runs)';
      try { PropertiesService.getScriptProperties().setProperty(HUB_READY_BRAKE_PROP, rec.day + '|' + rec.braked); } catch (e) {}
    }
    try { cache.put(HUB_READY_REC, JSON.stringify(rec), 21600); } catch (e) {}
    try { if (cache.get(HUB_READY_MARK) === tok) cache.remove(HUB_READY_MARK); } catch (e) {}
    if (rec.n && (rec.n.read || rec.n.light)) { try { Logger.log('hubReadyRun_: ' + (rec.n.read || 0) + ' of ' + rec.n.sheets + ' spreadsheets read again, ' + (rec.n.light || 0) + ' read lightly, ' + rec.ms + ' ms'); } catch (eL) {} }
  }
}
/* its record (script cache, 6 hours: gone after a night, so the morning's first run reads everything, as it must anyway):
   { at, ms, tz, day, dayMs, runs, braked, max, err, noDrive, ids, refl, listAt, reflAt, empty, n, s: { 't:<id>' | 'r:<id>': note } } */
function _hubReadyRec_(cache) {
  var rec = null;
  try { rec = JSON.parse(cache.get(HUB_READY_REC) || 'null'); } catch (e) { rec = null; }
  return (rec && typeof rec === 'object') ? rec : { s: {} };
}
/* the day in the school's zone; whether the job may work now (07:00 to 23:00) and whether it is always at work now
   (HUB_READY_ON_FROM to HUB_READY_ON_TO, every day) */
function _hubReadyDayOf_(ms, tz) {
  var d = '', hm = '12:00';
  try { var z = tz || 'Etc/UTC', t = new Date(ms); d = Utilities.formatDate(t, z, 'yyyy-MM-dd'); hm = Utilities.formatDate(t, z, 'HH:mm'); } catch (e) {}
  var h = Number(hm.slice(0, 2));
  return { d: d, hm: hm, on: h >= HUB_READY_FROM_H && h < HUB_READY_TO_H, always: hm >= HUB_READY_ON_FROM && hm < HUB_READY_ON_TO };
}
/* Why the job rests now, '' when it works: 'quiet' (outside its hours, no sign-in check in the last hour) or 'edition'
   (the code saved in the editor is not the deployed version). */
function _hubReadyRests_(cache, day) {
  if (!day.always) { var w = null; try { w = cache.get(HUB_READY_WANT); } catch (e) {} if (!w) return 'quiet'; }
  var ed = '';
  try { ed = String(PropertiesService.getScriptProperties().getProperty(HUB_READY_ED_PROP) || ''); } catch (e) {}
  return ed && ed !== SCRIPT_EDITION ? 'edition' : '';
}
/* The day's brake: in the job's record (the script cache, 6 hours) or, longer, in the script's properties — a cache that
   forgot it by the evening let the job work again after its brake. Returns the words, or ''. */
function _hubReadyBraked_(rec, day) {
  if (rec && rec.braked && rec.day === day.d) return rec.braked;
  var p = '';
  try { p = String(PropertiesService.getScriptProperties().getProperty(HUB_READY_BRAKE_PROP) || ''); } catch (e) {}
  var i = p.indexOf('|');
  return i > 0 && p.slice(0, i) === day.d ? p.slice(i + 1) : '';
}
/* 'edition' (this run's code is not the version deployed): remove the trigger, so the next check — the deployed code —
   makes it again, running the deployed version (a trigger made by the web app runs the version its deployment serves:
   Apps Script ▸ Triggers shows "Version N"; one made by the morning wake-up or from the editor may run other code). Made
   by the deployed code's own check and still running other code, removing it would only bring the same back at the next
   check: then it only rests. */
function _hubReadyHeals_() {
  try {
    var p = PropertiesService.getScriptProperties();
    return String(p.getProperty(HUB_READY_TRIG_PROP) || '') !== String(p.getProperty(HUB_READY_ED_PROP) || '') + '|web';
  } catch (e) { return false; }
}
/* §hub-sleep: its own every-minute trigger removed (the morning wake-up stays; made if it is missing), the flag that the
   triggers are made cleared (so a sign-in from 07:00 makes the trigger again), and why it sleeps, for 🩺. Never throws. */
function _hubReadySleep_(cache, why, ifQuiet) {
  var lk = null;
  try { lk = LockService.getScriptLock(); if (!lk.tryLock(3000)) return; } catch (e) { return; }
  try {
    if (ifQuiet) { var w = null; try { w = cache.get(HUB_READY_WANT); } catch (e) {} if (w) return; }   /* a sign-in came meanwhile */
    var all = ScriptApp.getProjectTriggers(), wake = 0;
    all.forEach(function (t) {
      var fn = t.getHandlerFunction();
      if (fn === HUB_READY_FN) { try { ScriptApp.deleteTrigger(t); } catch (e) {} }
      else if (fn === HUB_READY_WAKE_FN) wake++;
    });
    if (!wake && why !== 'edition') { try { _hubReadyWakeMake_(); } catch (e) { try { Logger.log('_hubReadySleep_ wake: ' + e); } catch (eL) {} } }
    /* this code's flag, and the deployed edition's (when this run's code is not the deployed one, its checks use that one) */
    var dep = '';
    try { dep = String(PropertiesService.getScriptProperties().getProperty(HUB_READY_ED_PROP) || ''); } catch (e) {}
    try { cache.removeAll(dep ? [HUB_READY_ENS, _hubReadyEnsKey_(dep)] : [HUB_READY_ENS]); } catch (e) {}
    try { if (cache.get(HUB_READY_WHY) !== why) cache.put(HUB_READY_WHY, why, 21600); } catch (e) {}
  } catch (e) { try { Logger.log('_hubReadySleep_: ' + e); } catch (eL) {} }
  finally { try { lk.releaseLock(); } catch (eR) {} }
}
/* the morning wake-up's trigger: every day at about 08:15 in the school's time zone */
function _hubReadyWakeMake_() {
  var tz = '';
  try { tz = _tz_(); } catch (e) { tz = ''; }
  var b = ScriptApp.newTrigger(HUB_READY_WAKE_FN).timeBased().everyDays(1).atHour(HUB_READY_WAKE_H).nearMinute(HUB_READY_WAKE_M);
  if (tz) { try { b = b.inTimezone(tz); } catch (e) {} }
  b.create();
}
/* §hub-sleep — the morning wake-up (a trigger once a day, about 08:15): the job's every-minute trigger made again before the
   first lesson, so its copies are ready by 08:35. Never throws (Google e-mails the owner about every failed trigger run). */
function hubReadyWake_() {
  try {
    var lk = LockService.getScriptLock();
    if (!lk.tryLock(10000)) return;
    try {
      var have = ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === HUB_READY_FN; });
      if (!have.length) {
        ScriptApp.newTrigger(HUB_READY_FN).timeBased().everyMinutes(1).create();
        try { PropertiesService.getScriptProperties().setProperty(HUB_READY_TRIG_PROP, SCRIPT_EDITION + '|wake'); } catch (e) {}
      }
    } finally { try { lk.releaseLock(); } catch (eR) {} }
    try { CacheService.getScriptCache().remove(HUB_READY_WHY); } catch (e) {}
  } catch (e) { try { Logger.log('hubReadyWake_: ' + e); } catch (eL) {} }
}
/* seconds from now until 07:00 in the school's zone (at least a minute, at most the cache's 6 hours) */
function _hubReadyUntilMorning_(day) {
  var hm = String(day.hm || '12:00'), m = Number(hm.slice(0, 2)) * 60 + Number(hm.slice(3, 5));
  var mins = (HUB_READY_FROM_H * 60 - m + 1440) % 1440;
  return Math.max(60, Math.min(21600, mins * 60));
}
/* the day's brake for the account the script runs as */
function _hubReadyDayMax_() {
  var em = '';
  try { em = String(Session.getEffectiveUser().getEmail() || ''); } catch (e) {}
  return /@(gmail|googlemail)\.com$/i.test(em) ? HUB_READY_DAY_MS_GMAIL : HUB_READY_DAY_MS;
}

function _hubReadyWork_(rec, t0, cache) {
  var now = t0, late = function () { return Date.now() - t0 > HUB_READY_BY_MS; };
  var n = { sheets: 0, read: 0, light: 0, big: 0, bad: 0 };
  rec.err = ''; rec.n = n;
  if (!rec.s || typeof rec.s !== 'object') rec.s = {};
  if (rec.noDrive && now - rec.noDrive < HUB_READY_NODRIVE_REST_MS) return;   /* no permission to ask Drive: it rests, and asks again later */
  /* 1. the lists: the test spreadsheets (🔗 Teacher links) and the reflections switched on (the tracker), read now
        (each writes its own copy for a minute; kept below). A list that cannot be read keeps the last one. */
  if (!rec.listAt || now - rec.listAt >= HUB_READY_LIST_MS || !Array.isArray(rec.ids)) {
    try { rec.tz = _tz_() || rec.tz; } catch (e) {}
    try { rec.ids = _testSheetIds_(true); } catch (e) { rec.err = 'the test list: ' + String((e && e.message) || e).slice(0, 200); }
    rec.listAt = now;
  }
  if (!rec.reflAt || now - rec.reflAt >= HUB_READY_REFL_LIST_MS || !Array.isArray(rec.refl)) {
    try { rec.refl = _reflCardList_(true).map(function (r) { return { id: r.id, tz: r.tz }; }); }
    catch (e) { rec.err = 'the reflection list: ' + String((e && e.message) || e).slice(0, 200); }
    rec.reflAt = now;
  }
  var S = rec.s;
  var items = (rec.ids || []).map(function (id) { return { k: 't:' + id, id: id, key: TEST_SNAP_KEY + id }; })
    .concat((rec.refl || []).map(function (r) { return { k: 'r:' + r.id, id: r.id, tz: r.tz, key: 'rsnap1:' + r.id }; }));
  if (!items.length) {                                                   /* nothing to keep ready */
    rec.s = {};
    if (!rec.empty) rec.empty = now;
    else if (now - rec.empty > HUB_READY_IDLE_MS) { try { _hubReadyTriggers_(false); } catch (e) {} rec.empty = 0; rec.gone = now; }
    return;
  }
  rec.empty = 0;
  /* 2. each spreadsheet at its turn (a busy test every run, another test every 5 minutes, a reflection every 3), the one
        read longest ago first (a run that reaches its 4 minutes leaves the freshest for the next): read again when it
        changed, when its copy is missing, when a feedback card ends, after 2 hours */
  items.sort(function (a, b) { return ((S[a.k] && S[a.k].r) || 0) - ((S[b.k] && S[b.k].r) || 0); });
  var have = {};
  try { have = cache.getAll(items.map(function (x) { return x.key; })) || {}; } catch (e) { have = {}; }
  var seen = {}, keep = ['testids1', 'rflon1'], stop = false;
  items.forEach(function (x) {
    var s = S[x.k] || (S[x.k] = {}), good = _hubGoodCopy_(have[x.key]);
    seen[x.k] = 1; n.sheets++;
    if (s.big && good) s.big = 0;                                        /* small again: a check could write its copy */
    if (stop) return;
    if (late()) { if (good && !s.f && s.r && now - s.r < HUB_READY_LATE_KEEP_MS) keep.push(x.key); return; }
    var need = _hubReadyNeeds_(x, s, now, good);
    if (x.k.charAt(0) === 't' && _hubBusyNow_(s, now)) n.busy = (n.busy || 0) + 1;
    if (need === 'nodrive') { stop = true; rec.noDrive = now; return; }
    if (!need) { if (good && !s.f) keep.push(x.key); return; }           /* after a failed read its copy is let run out */
    var began = Date.now(), snap = null, light = false, part = null;
    /* a test running now, read whole in the last 3 minutes: the light read (_readTestPart_: its schedule, its pupils' own
       times, its hand-ins); the whole read when its schedule changed, or every 3 minutes */
    /* s.r is when that read began, later than its run began: half a minute's slack keeps the whole read at the third
       minute, not the fourth (the independent review, 21 Oct 2026) */
    if (x.k.charAt(0) === 't' && good && s.r && now - s.r < HUB_READY_BUSY_FULL_MS - 30000 && !(s.e && now >= s.e) && _hubBusyNow_(s, now)) {
      var was = null;
      try { was = JSON.parse(have[x.key]); } catch (e) { was = null; }
      try { part = _readTestPart_(x.id, was); } catch (e) { part = null; }
      if (part) { snap = part.s; light = part.light; }
    }
    if (!part) { try { snap = x.k.charAt(0) === 't' ? _readTestSnapshot_(x.id) : _readReflSnapshot_(x.id, x.tz); } catch (e) { snap = null; } }
    if (!snap || snap.fail) { s.f = now; n.bad++; return; }
    var str = JSON.stringify(snap);
    if (light) { s.q = began; s.f = 0; }                                 /* a light read is its turn; the whole read stays due */
    else { s.r = began; s.q = began; s.f = 0; s.t = String(snap.title || '').slice(0, 80); s.e = Number(snap.exp) || 0; }   /* a read is its turn */
    if (x.k.charAt(0) === 't') { var bz = _hubTestBusy_(snap); s.w = bz.w; s.iv = bz.iv; }
    if (str.length >= 95000) { s.big = 1; n.big++; return; }
    s.big = 0;
    if (light) n.light++; else n.read++;
    /* written now, not at the end of the run; and not over a copy a pupil's or a teacher's own check wrote meanwhile —
       unless this is a whole read and that copy's seats are older (a sign-in's light copy, built on the copy before) */
    var cur = null;
    try { cur = cache.get(x.key); } catch (e) {}
    if (cur === (have.hasOwnProperty(x.key) ? have[x.key] : null) ||
        (!light && x.k.charAt(0) === 't' && _hubWr_(cur) < (Number(snap.wr) || 0))) { try { cache.put(x.key, str, HUB_READY_KEEP_S); } catch (e) {} }
  });
  Object.keys(S).forEach(function (k) { if (!seen[k]) delete S[k]; });
  n.bigs = Object.keys(S).filter(function (k) { return S[k].big; }).map(function (k) { return S[k].t || 'a spreadsheet'; }).slice(0, 3);
  if (stop) return;                                    /* no permission to ask Drive: nothing kept, every check reads itself */
  rec.noDrive = 0;
  /* 3. every good copy there NOW (asked again just before: a copy a pupil's own check wrote a moment ago is the one
        kept), each for HUB_READY_KEEP_S; and the mark that the job is keeping them */
  var cur = {};
  try { cur = cache.getAll(keep.concat([HUB_READY_WHY])) || {}; } catch (e) { cur = {}; }
  var wrote = {};
  keep.forEach(function (k) {
    var v = cur[k];
    if (k === 'testids1' || k === 'rflon1') { if (typeof v === 'string' && v.charAt(0) === '[' && v !== '[]') wrote[k] = v; }
    else if (_hubGoodCopy_(v)) wrote[k] = v;
  });
  wrote[HUB_READY_BEAT] = String(now);
  _hubPutAll_(cache, wrote, HUB_READY_KEEP_S);
  if (cur[HUB_READY_WHY]) { try { cache.remove(HUB_READY_WHY); } catch (e) {} }
}

/* Read again? `s` is the job's note on one spreadsheet: r = when its last read began, q = when Drive was last asked about
   it, f = when a read last failed, big = too big to keep, e = when a "New feedback" card in it ends, w / iv = when a test
   is busy (_hubTestBusy_), t = its name (for 🩺). A missing copy, the 2-hour read and a card's end need no question;
   otherwise Drive is asked at the item's turn, before the read, so a change during it is read next time. 'nodrive': this
   script may not ask Drive at all. */
function _hubReadyNeeds_(x, s, now, good) {
  if (s.f && now - s.f < HUB_READY_RETRY_MS) return false;
  if (s.big) return !s.r || now - s.r >= HUB_READY_AGAIN_MS;
  if (!good || !s.r || now - s.r >= HUB_READY_AGAIN_MS) return true;
  if (s.e && now >= s.e) return true;
  var every = x.k.charAt(0) === 'r' ? HUB_READY_REFL_MS : _hubBusyNow_(s, now) ? 0 : HUB_READY_QUIET_MS;
  if (every && s.q && now - s.q < every - 5000) return false;              /* not its turn yet */
  s.q = now;
  var u = 0;
  try { var d = DriveApp.getFileById(x.id).getLastUpdated(); u = (d && d.getTime) ? d.getTime() : 0; }
  catch (e) {
    if (/permission to call|Required permissions|not authori[sz]ed/i.test(String((e && e.message) || e))) return 'nodrive';
    u = 0;                                                               /* this one file: read it as if it changed, now and then */
  }
  if (!u) return now - s.r >= HUB_READY_NODRIVE_MS;
  return u > s.r - HUB_READY_MARGIN_MS;
}

/* When a test spreadsheet is busy (asked about every minute), from its copy, by each pupil's own times (_testFor_, which
   the banner uses): a pupil still to hand in with no start time at all (waiting for ⏰ Start now: w = 1), or the stretch
   from an hour before their opening to 3 hours after their closing (open-ended with no closing). The stretches are joined;
   more than 12 become one. */
function _hubTestBusy_(snap) {
  var w = 0, iv = [];
  Object.keys((snap && snap.seats) || {}).forEach(function (em) {
    var t = _testFor_(snap, em, 0);                                      /* at time 0 only 'done' / 'waiting' / 'upcoming' */
    if (!t || t.state === 'done') return;
    if (!t.opensAt) { w = 1; return; }
    iv.push([t.opensAt - HUB_READY_SOON_MS, t.closesAt ? t.closesAt + HUB_READY_AFTER_MS : 0]);
  });
  iv.sort(function (a, b) { return a[0] - b[0]; });
  var out = [];
  iv.forEach(function (p) {
    var last = out[out.length - 1];
    if (last && (!last[1] || p[0] <= last[1])) { if (last[1] && (!p[1] || p[1] > last[1])) last[1] = p[1]; }
    else out.push([p[0], p[1]]);
  });
  if (out.length > 12) out = [[out[0][0], out.some(function (p) { return !p[1]; }) ? 0 : Math.max.apply(null, out.map(function (p) { return p[1]; }))]];
  return { w: w, iv: out };
}
function _hubBusyNow_(s, now) {
  if (s.w) return true;
  return (s.iv || []).some(function (p) { return now >= p[0] && (!p[1] || now <= p[1]); });
}

/* a copy worth keeping: a snapshot, not '-' (nothing there), not { fail } and not '' (a list cleared on purpose) */
function _hubGoodCopy_(v) {
  return typeof v === 'string' && v.length > 2 && v.charAt(0) === '{' && v.indexOf('{"fail"') !== 0;
}
function _hubPutAll_(cache, map, secs) {
  var part = {}, size = 0;
  var flush = function () {
    if (!size) return;
    try { cache.putAll(part, secs); }
    catch (e) { Object.keys(part).forEach(function (k) { try { cache.put(k, part[k], secs); } catch (e2) {} }); }
    part = {}; size = 0;
  };
  Object.keys(map).forEach(function (k) { if (size && size + map[k].length > 400000) flush(); part[k] = map[k]; size += map[k].length; });
  flush();
}

/* §hub-ready — the quick question (Daniel, 20 Oct 2026: "start now should be seen as fast as possible"). A pupil whose test,
   in the job's copy, has no start time yet, opens within the hour or is open asks Google one question at their sign-in:
   has this test spreadsheet changed since the copy was read? If it has, it is read now (one such read per spreadsheet per
   HUB_FRESH_GAP_S, for everyone), and the new copy serves everyone after them: ⏰ Start now, ⏹ Close now, a teacher's
   change for one pupil and their own hand-in show at once. Only for a copy the job keeps (_ownTest_ asks); a question
   Drive does not answer, or a read that fails, changes nothing: the copy stands. */
function _hubQuickCheck_(id, snap, email, now) {
  if (!snap || snap.fail || !snap.at) return snap;
  var mine = _testFor_(snap, email, now);
  if (!mine || !(mine.state === 'open' || mine.state === 'waiting' ||
                 (mine.state === 'upcoming' && mine.opensAt - now <= HUB_READY_SOON_MS))) return snap;
  var u = 0;
  try { var d = DriveApp.getFileById(id).getLastUpdated(); u = (d && d.getTime) ? d.getTime() : 0; } catch (e) { return snap; }
  if (!(u > snap.at - HUB_QUICK_MARGIN_MS) || !_hubFreshClaim_('t:' + id)) return snap;
  var again = null, part = null;
  try { part = _readTestPart_(id, snap); } catch (e) { part = null; }   /* the light read; the whole read when the schedule changed */
  if (part) again = part.s;
  else { try { again = _readTestSnapshot_(id); } catch (e) { again = null; } }
  if (!again || again.fail) return snap;
  var newer = false;                                 /* a light copy never over a newer whole read (the job's, a teacher's) */
  if (part && part.light) { try { newer = _hubWr_(CacheService.getScriptCache().get(TEST_SNAP_KEY + id)) > (Number(again.wr) || 0); } catch (e) {} }
  if (!newer) _hubPutCopy_(TEST_SNAP_KEY + id, again, TEST_SNAP_SECONDS);
  return again;
}
/* one such read per spreadsheet at a time: false when another began in the last HUB_FRESH_GAP_S seconds */
function _hubFreshClaim_(k) {
  try {
    var c = CacheService.getScriptCache(), key = 'hubfresh:' + k;
    if (c.get(key)) return false;
    c.put(key, String(Date.now()), HUB_FRESH_GAP_S);
    return true;
  } catch (e) { return false; }
}
function _hubPutCopy_(key, snap, secs) {
  try { var s = JSON.stringify(snap); if (s.length < 95000) CacheService.getScriptCache().put(key, s, secs); } catch (e) {}
}

/* The job's triggers. `on` true: ONE every-minute trigger and ONE morning wake-up (any extra removed, so calling this again
   never makes two); 'wake': the wake-up only (asleep for the night or the day's brake: the morning makes the other);
   false: both removed (nothing to keep ready). `fresh`: every one removed first and made again by THIS code — the first
   check of a New version does it once, so no trigger made by an older version is kept (were a trigger to run the
   version that made it rather than what its deployment serves, an old one would otherwise run for ever). The
   every-minute trigger is made first; a wake-up that cannot be made never stops it. Returns 'made' when it made the
   every-minute trigger. */
function _hubReadyTriggers_(on, fresh) {
  var all = ScriptApp.getProjectTriggers();
  var have = all.filter(function (t) { return t.getHandlerFunction() === HUB_READY_FN; });
  var wake = all.filter(function (t) { return t.getHandlerFunction() === HUB_READY_WAKE_FN; });
  var keep = (on && !fresh) ? 1 : 0;
  for (var i = keep; i < have.length; i++) { try { ScriptApp.deleteTrigger(have[i]); } catch (e) {} }
  for (var j = keep; j < wake.length; j++) { try { ScriptApp.deleteTrigger(wake[j]); } catch (e) {} }
  if (fresh) { have = []; wake = []; }
  var out = have.length ? 'had' : '';
  if (on === true && !have.length) { ScriptApp.newTrigger(HUB_READY_FN).timeBased().everyMinutes(1).create(); out = 'made'; }
  if (on && !wake.length) { try { _hubReadyWakeMake_(); } catch (e) { try { Logger.log('_hubReadyTriggers_ wake-up: ' + e); } catch (eL) {} } }
  if (!on) { try { CacheService.getScriptCache().remove(HUB_READY_ENS); } catch (e) {} }
  return out;
}
/* From a check that found a test or a reflection (`pre`: the marks it already fetched with the copies): that a check
   was here (the job works out of school time only within an hour of one); which edition the DEPLOYED code is; and the
   trigger made once — a cache flag for 6 hours (half an hour after a refusal), claimed BEFORE the script lock, so a
   class arriving together asks once and nobody waits on the lock for it. */
function _hubReadyEnsure_(pre) {
  var cache = null, now = Date.now();
  try { cache = CacheService.getScriptCache(); if (!pre) pre = cache.getAll(HUB_READY_MARKS) || {}; } catch (e) { return; }
  if (!(now - Number(pre[HUB_READY_WANT] || 0) < 10 * 60000)) { try { cache.put(HUB_READY_WANT, String(now), 3600); } catch (e) {} }
  if (pre[HUB_READY_ED] !== SCRIPT_EDITION) {
    try { PropertiesService.getScriptProperties().setProperty(HUB_READY_ED_PROP, SCRIPT_EDITION); cache.put(HUB_READY_ED, SCRIPT_EDITION, 21600); } catch (e) {}
  }
  if (pre[HUB_READY_ENS]) return;
  try { cache.put(HUB_READY_ENS, 'asking', 120); } catch (e) { return; }
  /* §hub-sleep: asleep (the night, or the day's brake), only the morning wake-up is made, and the flag lasts until 07:00 */
  var rec = _hubReadyRec_(cache), tz = rec.tz || '';
  if (!tz) { try { tz = _tz_(); } catch (e) { tz = ''; } }
  var day = _hubReadyDayOf_(now, tz), asleep = !day.on || !!_hubReadyBraked_(rec, day);
  var props = null, fresh = false;
  try { props = PropertiesService.getScriptProperties(); fresh = String(props.getProperty(HUB_READY_MADE_PROP) || '') !== SCRIPT_EDITION; } catch (e) {}
  var ok = true, made = '', lk = null;
  try { lk = LockService.getScriptLock(); if (!lk.tryLock(2000)) { try { cache.remove(HUB_READY_ENS); } catch (eR) {} return; } }
  catch (e) { return; }
  try {
    made = _hubReadyTriggers_(asleep ? 'wake' : true, fresh);
    if (props && made === 'made') props.setProperty(HUB_READY_TRIG_PROP, SCRIPT_EDITION + '|web');
    if (props && fresh) props.setProperty(HUB_READY_MADE_PROP, SCRIPT_EDITION);
  }
  catch (e) { ok = false; try { Logger.log('_hubReadyEnsure_: ' + e); } catch (eL) {} }
  /* the flag written while the lock is held: the job's sleep, waiting for the lock, then removes it with the trigger */
  try { cache.put(HUB_READY_ENS, '1', !ok ? 1800 : asleep ? _hubReadyUntilMorning_(day) : 21600); } catch (e) {}
  finally { try { lk.releaseLock(); } catch (eR) {} }
}
/* The web app's own address opened (doGet's health line): this IS the deployed code, so its edition is the one deployed. */
function _hubReadyMarkDeployed_() {
  try { var p = PropertiesService.getScriptProperties(); if (p.getProperty(HUB_READY_ED_PROP) !== SCRIPT_EDITION) p.setProperty(HUB_READY_ED_PROP, SCRIPT_EDITION); } catch (e) {}
  try { CacheService.getScriptCache().put(HUB_READY_ED, SCRIPT_EDITION, 21600); } catch (e) {}
}

/* 🩺 one line: is the job keeping the hub's cards ready, and when did it last run. Read from its record first: the
   trigger belongs to the account the web app runs as, and a colleague running 🩺 does not see it. */
function _hubReadyLine_() {
  var cache = null, rec = null, why = '', on = false, now = Date.now();
  try { cache = CacheService.getScriptCache(); rec = JSON.parse(cache.get(HUB_READY_REC) || 'null'); why = String(cache.get(HUB_READY_WHY) || ''); } catch (e) {}
  var wake = false;
  try { ScriptApp.getProjectTriggers().forEach(function (t) { var f = t.getHandlerFunction(); if (f === HUB_READY_FN) on = true; if (f === HUB_READY_WAKE_FN) wake = true; }); } catch (e) {}
  var tz = (rec && rec.tz) || _tz_(), day = _hubReadyDayOf_(now, tz), what = 'the Biology Hub’s cards (a test, a reflection, new feedback)';
  var slow = ' Until then each sign-in reads the spreadsheets itself, which is slower.';
  var hh = function (h) { return ('0' + h).slice(-2) + ':00'; };
  var hours = ' (every minute, ' + HUB_READY_ON_FROM + ' to ' + HUB_READY_ON_TO + ' every day; from ' + hh(HUB_READY_FROM_H) + ' and until ' + hh(HUB_READY_TO_H) + ' after a sign-in)';
  var ran = !!(rec && rec.at && now - rec.at <= 10 * 60000), braked = _hubReadyBraked_(rec, day);
  var wakeAt = ('0' + HUB_READY_WAKE_H).slice(-2) + ':' + ('0' + HUB_READY_WAKE_M).slice(-2);
  if (braked)
    return '⛔  keeping ' + what + ' ready stopped itself for today: ' + braked + '.' + slow.replace('Until then', 'Until tomorrow') +
           ' It wakes by itself at about ' + wakeAt + ' tomorrow.';
  if (ran && rec.noDrive)
    return '⚠️  ' + what + ' are not kept ready: this script may not ask Google Drive when a spreadsheet last changed. In the Apps Script editor choose checkSetup, press ▶ Run and Allow.' + slow;
  if (ran) {
    var nn = rec.n || {}, at = Utilities.formatDate(new Date(rec.at), tz, 'd MMM, HH:mm');
    var words = '✅  ' + what + ' are kept ready' + hours + ': last run ' + at + ', ' + (nn.sheets || 0) + ' spreadsheets (' + (nn.busy || 0) +
                ' tests running now or about to start: every minute; the others every 5 minutes, reflections every 3), ' + (nn.read || 0) + ' read again' +
                (nn.light ? ', ' + nn.light + ' running test' + (nn.light === 1 ? '' : 's') + ' read lightly (the schedule, pupils’ own times, hand-ins; the whole spreadsheet every 3 minutes)' : '') +
                ', ' + (Math.round((rec.ms || 0) / 100) / 10) + ' s. A teacher’s change reaches the cards: ⏰ Start now and ⏹ Close now at once, more time for one pupil and a hand-in within a minute, anything else within 3 to 5 minutes.' +
                (rec.day === day.d ? ' Today it has worked ' + Math.round((rec.dayMs || 0) / 60000) + ' of its ' + Math.round((rec.max || HUB_READY_DAY_MS) / 60000) +
                                     ' minutes (Google gives all of this account’s scheduled jobs ' + (rec.max === HUB_READY_DAY_MS_GMAIL ? '90 minutes' : '6 hours') + ' a day).' : '');
    if (nn.big) words += ' ⚠️ Too big to keep ready, so each sign-in reads it (slower): ' + (nn.bigs || []).join(', ') + '.';
    if (nn.bad) words += ' ⚠️ ' + nn.bad + ' could not be read just now.';
    if (rec.err) words += ' ⚠️ ' + rec.err;
    return words;
  }
  if (why === 'edition')
    return '⚠️  ' + what + ' are not kept ready now: the code this job runs is not the version deployed — or no sign-in has reached a version deployed a moment ago. If you have just pasted, Deploy ▸ Manage deployments ▸ ✏️ ▸ New version (on both deployments), then open the web app’s address once; it starts again within a minute.' + slow.replace('Until then', 'Meanwhile');
  var asleep = !on && (wake || why === 'night'), night = !day.on || day.hm >= HUB_READY_ON_TO || why === 'night';
  var noWake = wake ? '' : ' ⚠️ Its morning wake-up is not installed yet: the first sign-in that finds a test or a reflection installs it.';
  if (asleep && !night && day.always)
    return '•  ' + what + ' are not kept ready at this moment: the next sign-in that finds a test or a reflection starts it again (within a minute).' + noWake + slow.replace('Until then', 'Until that sign-in');
  if (asleep || on || why || (rec && rec.at)) {
    if (asleep || !day.on || why === 'quiet' || !day.always)
      return '✅  ' + what + ' are kept ready' + hours + '. It ' + (asleep ? 'sleeps' : 'rests') + ' now (' + (day.on && !asleep
        ? 'no sign-in in the last hour): the next sign-in reads the spreadsheets itself and starts it again.'
        : 'at night): it wakes by itself at about ' + wakeAt + ', or at ' + (day.on ? 'the next sign-in' : 'the first sign-in from ' + hh(HUB_READY_FROM_H)) + '; until then each sign-in reads the spreadsheets itself.' + noWake);
    return '⚠️  ' + what + ' should be kept ready' + hours + ', but it has not run in the last ' + (rec && rec.at ? Math.round((now - rec.at) / 60000) + ' minutes' : 'hours') +
           '. Open Triggers (the clock in the left side of the Apps Script editor) and look at hubReadyRun_ for an error.' + slow.replace('Until then', 'Meanwhile');
  }
  return '•  ' + what + ' are not kept ready yet: this starts by itself at the first sign-in that finds a test or a reflection (in the account the web app runs as).' + slow;
}

/* ============================================================
   The teacher page
   ------------------------------------------------------------
   What it is and why it is safe is at the top, under "The teacher page". In short: it is meant for
   a deployment Google itself restricts to the school, and on any deployment it opens only for a
   teacher on the list. Besides the rows of the "🔗 Teacher links" tab, its tabs hold the roster
   (names, classes, school addresses), the lab and Bio English marks, and the homework. A link on
   it opens only for people that file is shared with: the page lists the spreadsheets, it does not
   share them.
   ============================================================ */
var T_LINKS = '🔗 Teacher links';
var T_TEACHERS = '👩‍🏫 Teachers';

/* Pupils have addresses at …@pupils.<school> and staff at …@<school>: both are the school's. */
function _inDomain_(email, dom) {
  var host = String(email || '').split('@').pop().toLowerCase();
  return !!dom && (host === dom || host.slice(-(dom.length + 1)) === '.' + dom);
}

function _owner_() {
  try { return _cleanEmail_(Session.getEffectiveUser().getEmail()); } catch (e) { return ''; }
}

/* ── Who counts as a teacher ────────────────────────────────────────────────
   Two sources, unioned: the "👩‍🏫 Teachers" tab (managed from the dialog), and the older
   TEACHERS line/property, for anyone who set it that way. Both are read live, so adding a
   teacher from the dialog takes effect at once — no code change, no redeploy. */
function _headerCol_(sh, name, dflt) {
  try {
    var hdr = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
    /* headers dressed by _dress2_ carry a leading "✎ " on the editable ones; strip it before matching */
    for (var i = 0; i < hdr.length; i++)
      if (String(hdr[i]).replace(/^\s*✎\s*/, '').trim().toLowerCase() === name.toLowerCase()) return i + 1;
  } catch (e) {}
  return dflt;
}
function _teacherEmails_() {
  var seen = {}, list = [];
  function add(e) {
    e = _cleanEmail_(e);
    if (e && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e) && !seen[e]) { seen[e] = 1; list.push(e); }
  }
  try {
    var sh = _ss_().getSheetByName(T_TEACHERS);
    if (sh && sh.getLastRow() >= 2) {
      var ec = _headerCol_(sh, 'Email', 2);
      sh.getRange(2, ec, sh.getLastRow() - 1, 1).getValues().forEach(function (r) { add(r[0]); });
    }
  } catch (e) {}
  var raw = String(_keptSetting_(TEACHERS, 'TEACHERS') || '');
  if (!/^\s*none\s*$/i.test(raw)) raw.split(/[\s,;]+/).forEach(add);
  return list;
}

/* You, always. Anybody else must be on the list AND have an address at the school's own domain —
   never under it — so a pupil's address added by mistake still opens nothing. */
function _isTeacher_(email) {
  email = _cleanEmail_(email);
  if (!email) return false;
  if (email === _owner_()) return true;
  var dom = _schoolDomain_();
  if (dom && email.split('@').pop() !== dom) return false;
  return _teacherEmails_().indexOf(email) >= 0;
}

/* Only the owner or a listed teacher, working inside the spreadsheet, may run the dialog's
   actions — so nothing here can be reached from the public web app. Mirrors the reflection
   system's own guard: in a bound menu/dialog the effective user is the owner; a call with no
   identity can only be the bound spreadsheet itself (the web app has no UI). */
/* 10 Oct 2026: true only inside a job's own trigger (continueTidyUp_, continueBatchImport_ — private, so no page can call
   them): a part such as 📊 everyone's progress must not be turned away there when Google gives the trigger no user */
var _LABS_JOB_TRUSTED_ = false;
function _isAdminCaller_() {
  if (_LABS_JOB_TRUSTED_) return true;
  var act = '';
  try { act = _cleanEmail_(Session.getActiveUser().getEmail()); } catch (e) {}
  if (act && (act === _owner_() || _isTeacher_(act))) return true;
  if (!act) { try { SpreadsheetApp.getUi(); return true; } catch (e) {} }
  return false;
}

/* The teacher page's own address, from TEACHER_PAGE_URL, pointed at the page. Anything that is not
   an Apps Script /exec address is ignored rather than handed to the hub. */
function _teacherPageUrl_() {
  var u = String(_keptSetting_(TEACHER_PAGE_URL, 'TEACHER_PAGE_URL') || '').trim();
  return _isExecUrl_(u) ? u.replace(/\?.*$/, '') + '?page=teachers' : '';
}
function _isExecUrl_(u) {
  return /^https:\/\/script\.google\.com\/[^\s?#]+\/exec$/.test(String(u || '').replace(/\?.*$/, ''));
}

/* Write a kept setting (the dialog's Save). Kept in Script Properties exactly where _keptSetting_
   reads it, so a value set here survives pasting a fresh copy of this file. */
function _setKept_(key, value) {
  try { PropertiesService.getScriptProperties().setProperty(key, String(value == null ? '' : value)); }
  catch (e) {}
}

/* The two tabs the dialog manages. Made on demand, so the dialog works the first time it opens (Tidy up makes them too). */
function _ensureTeacherTabs_() {
  var ss = _ss_();
  if (!ss.getSheetByName(T_TEACHERS)) {
    var t = ss.insertSheet(T_TEACHERS);
    t.getRange(1, 1, 1, 3).setValues([['Name', 'Email', 'Added']]);
    _dress2_(t, [
      { h:'Name',  w:220, edit:true, note:'The teacher’s name, for your own reference. The address is what actually decides access.' },
      { h:'Email', w:260, edit:true, note:'Their school address. Staff addresses only — a pupil address here still opens nothing.' },
      { h:'Added', w:150, fmt:'dd MMM, HH:mm', note:'When they were added.' }
    ], { tab:'#9D3FB0' });
  }
  var lk = ss.getSheetByName(T_LINKS);
  if (!lk) {
    lk = ss.insertSheet(T_LINKS);
    lk.getRange(1, 1, 1, _LINK_HEADERS_.length).setValues([_LINK_HEADERS_]);
    var tid = _trackerId_(), seed = [], selfUrl = '';
    if (tid) seed.push(['Records', 'Student Progress Tracker', '', 'Student Progress Tracker',
                        'https://docs.google.com/spreadsheets/d/' + tid + '/edit', 'Every cohort, every reflection', '']);
    try { selfUrl = ss.getUrl(); } catch (e) {}
    if (selfUrl) seed.push(['Records', 'Student data (the labs)', '', 'Student data',
               selfUrl, 'Lab work and the class lists', '']);
    if (seed.length) lk.getRange(2, 1, seed.length, _LINK_HEADERS_.length).setValues(seed);
    _dress2_(lk, _linkColDefs_(), { tab:'#0ea5e9' });
  } else {
    _migrateLinksTab_(lk);
    _fixDashCells_(lk);
  }
  return { teachers: T_TEACHERS, links: T_LINKS };
}

var _LINK_HEADERS_ = ['Type', 'Assessment', 'Graduation year', 'Name', 'Link', 'Note', 'Dashboard'];
function _linkColDefs_() {
  return [
    { h:'Type',            w:130, edit:true, note:'What kind of thing this is — Reflection, Test, Survey, Records … Anything you like; the page groups by it.' },
    { h:'Assessment',      w:230, edit:true, note:'What the test, topic or survey is — for example “Topic 7 · Human Nutrition”.' },
    { h:'Graduation year', w:130, edit:true, note:'The cohort, by the year it graduates — in 2026–27, Y11 is 2027, Y10 is 2028 and Y9 is 2029. The same test for another cohort is another row. Leave blank for something that is not tied to one cohort (a tracker, say).' },
    { h:'Name',            w:210, edit:true, note:'What the link is called on the page. Left blank, the Assessment is used.' },
    { h:'Link',            w:420, edit:true, note:'The full address, starting https:// — from the spreadsheet or form’s address bar, or Share ▸ Copy link.' },
    { h:'Note',            w:280, edit:true, note:'One line under the name. Optional.' },
    { h:'Dashboard',       w:420, edit:true, note:'Optional — a second way in, beside the spreadsheet. Both the test system and the reflection system serve a live teacher dashboard at their own web-app address ending /exec?page=dashboard; paste that here and the card offers it. Left blank, the card just opens the spreadsheet as before.' }
  ];
}

/* The address a cell holds, however Sheets is keeping it. Four ways, all met in practice:
     typed or pasted as text         the value IS the address
     a link put on some text         Insert ▸ Link: the value is the words, the address is the link
     a smart chip                    NOT here. Paste a Drive link and Sheets offers to turn it into a
                                     chip; the value is then only the file's name, and neither getValues
                                     nor getRichTextValues ever returns the address. The Sheets API's
                                     chipRuns does — see _chipGrid_ (no Drive permission: that is only
                                     for WRITING chips). A chip still unread is reported, not dropped.
     =HYPERLINK("address", "label")  the value is the label, the address is in the formula
   `rich` is the cell's RichTextValue (null for a number or a date); `formula` its formula, or ''. */
function _cellUrl_(value, rich, formula) {
  var isUrl = function (x) { return /^https:\/\//i.test(String(x || '').trim()); };
  var v = String(value == null ? '' : value).trim();
  if (isUrl(v)) return v;
  if (rich) {
    var u = '';
    try { u = rich.getLinkUrl() || ''; } catch (e) {}
    if (!u) {
      try {                                  /* a link on only part of the text: look run by run */
        var runs = rich.getRuns();
        for (var i = 0; i < runs.length && !u; i++) u = runs[i].getLinkUrl() || '';
      } catch (e) {}
    }
    if (isUrl(u)) return String(u).trim();
  }
  var m = String(formula || '').match(/^=\s*HYPERLINK\(\s*"([^"]+)"/i);
  if (m && isUrl(m[1])) return m[1].trim();
  return '';
}

/* SMART CHIPS. Apps Script's own reading gives only a chip's name (see _cellUrl_); the address comes
   from the Sheets API, which needs the "Google Sheets API" service switched on in this script:
   Services  ▸  + (Add a service)  ▸  Google Sheets API  ▸  Add, identifier "Sheets". No new
   permission: it uses the spreadsheet access this script already has (Google asks for Drive access
   only to WRITE a chip, which this never does). One call for a whole block. Returns a grid of
   addresses ('' where a cell holds no chip), or null when the service is off or the read fails —
   the chips are then reported (_teacherLinksScan_), never guessed at. */
function _chipsOn_() { return typeof Sheets !== 'undefined' && !!Sheets && !!Sheets.Spreadsheets; }
function _colA1_(n) { var s = ''; while (n > 0) { var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; }
var _CHIP_TROUBLE_ = '';   /* why the last chip read gave no address — told to teachers, never pupils */
function _chipGrid_(sh, row, nRows, nCols) {
  if (nRows < 1 || nCols < 1) return null;
  _CHIP_TROUBLE_ = '';
  var id, range, trouble = [];
  try {                                   /* never throws: the teacher page and the banner both rest on this */
    id = sh.getParent().getId();
    range = "'" + sh.getName().replace(/'/g, "''") + "'!A" + row + ':' + _colA1_(nCols) + (row + nRows - 1);
  } catch (e) { _CHIP_TROUBLE_ = 'the tab could not be located: ' + String(e && e.message || e).slice(0, 160); return null; }
  var fields = 'sheets.data.rowData.values(chipRuns)';
  /* 1 · through the Sheets service, when it is switched on */
  if (_chipsOn_()) {
    try {
      var g1 = _chipParse_(Sheets.Spreadsheets.get(id, { ranges: [range], fields: fields }), nRows, nCols);
      if (_chipAny_(g1)) return g1;
      trouble.push('the Sheets service answered without any chip address');
    } catch (e) { trouble.push('the Sheets service said: ' + String(e && e.message || e).slice(0, 160)); }
  }
  /* 2 · the same API asked directly. The service is a ready-made copy of Google's API and can lag
     behind it, leaving newer fields such as chipRuns out; the raw answer has everything Google sent. */
  try {
    var res = UrlFetchApp.fetch('https://sheets.googleapis.com/v4/spreadsheets/' + id +
                                '?ranges=' + encodeURIComponent(range) + '&fields=' + encodeURIComponent(fields),
                                { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
    var code = res.getResponseCode(), text = res.getContentText();
    if (code === 200) {
      var g2 = _chipParse_(JSON.parse(text), nRows, nCols);
      if (_chipAny_(g2)) return g2;
      trouble.push('Google answered without any chip address');
    } else {
      var msg = ''; try { msg = JSON.parse(text).error.message; } catch (e) { msg = text; }
      trouble.push('asked directly, Google said ' + code + ': ' + String(msg).replace(/\s+/g, ' ').slice(0, 160));
    }
  } catch (e) { trouble.push('asking Google directly failed: ' + String(e && e.message || e).slice(0, 160)); }
  _CHIP_TROUBLE_ = trouble.join('; ');
  return null;
}
/* Google's answer as a grid of addresses, '' where a cell holds no chip */
function _chipParse_(res, nRows, nCols) {
  var data = (((res && res.sheets) || [])[0] || {}).data || [];
  var rows = (data[0] && data[0].rowData) || [], out = [];
  for (var i = 0; i < nRows; i++) {
    var vals = (rows[i] && rows[i].values) || [], line = [];
    for (var j = 0; j < nCols; j++) {
      var runs = (vals[j] && vals[j].chipRuns) || [], u = '';
      for (var k = 0; k < runs.length && !u; k++) {
        var p = runs[k] && runs[k].chip && runs[k].chip.richLinkProperties;
        if (p && /^https:\/\//i.test(String(p.uri || ''))) u = String(p.uri).trim();
      }
      line.push(u);
    }
    out.push(line);
  }
  return out;
}
function _chipAny_(g) { return !!g && g.some(function (r) { return r.some(function (u) { return !!u; }); }); }

/* A block of the links tab as its values AND as the address each cell holds. Three reads for the
   whole block, never three per cell — and a fourth, to the Sheets API, only when one of `chipCols`
   (0-based: the Link and Dashboard columns) has words in it but no address: a smart chip. */
function _linkGrid_(sh, row, nRows, nCols, chipCols) {
  if (nRows < 1 || nCols < 1) return { values: [], urls: [] };
  var rg = sh.getRange(row, 1, nRows, nCols);
  var values = rg.getValues(), rich = [], forms = [];
  try { rich = rg.getRichTextValues(); } catch (e) {}
  try { forms = rg.getFormulas(); } catch (e) {}
  var urls = values.map(function (r, i) {
    return r.map(function (v, j) { return _cellUrl_(v, rich[i] ? rich[i][j] : null, forms[i] ? forms[i][j] : ''); });
  });
  var cols = (chipCols || []).filter(function (c) { return c >= 0 && c < nCols; });
  var gap = cols.length > 0 && values.some(function (r, i) {
    return cols.some(function (c) { return String(r[c] == null ? '' : r[c]).trim() !== '' && !urls[i][c]; });
  });
  if (gap) {
    var chips = _chipGrid_(sh, row, nRows, nCols);
    if (chips) urls = urls.map(function (r, i) { return r.map(function (u, j) { return u || (chips[i] && chips[i][j]) || ''; }); });
  }
  return { values: values, urls: urls };
}

/* Read one row of the links tab into a clean object, whatever shape the tab is in. The address is
   found by the Link column when its header is present and that cell really holds a link, and
   otherwise by looking for the one cell in the row that holds an https address — which is what lets
   a tab left half-migrated, or one an old version wrote, still be read correctly. The other fields
   are then taken by their position relative to the address:
     address at column 5 (0-based 4)  →  Type · Assessment · Graduation year · Name · [Link] · Note · Dashboard
     address at column 3 (0-based 2)  →  old  Section · Name · [Link] · Note
   `r` is the row's values and `urls` the address each of its cells holds (see _linkGrid_); with no
   `urls`, only a typed address is seen. `kHead` / `dHead` are the 0-based Link and Dashboard
   columns from the header, or -1. */
function _readLinkRow_(r, kHead, rowNum, dHead, urls) {
  urls = urls || r;
  var isUrl = function (x) { return /^https:\/\//i.test(String(x || '').trim()); };
  var k = (kHead >= 0 && isUrl(urls[kHead])) ? kHead : -1;
  /* Never the Dashboard column. When the Link is a smart chip (see _cellUrl_: a chip's address
     cannot be read), the first address left in the row IS the dashboard — taking it made "Open"
     go to the students' form and, being the wrong column, lost the row's graduation year. */
  if (k < 0) for (var i = 0; i < urls.length; i++) if (i !== dHead && isUrl(urls[i])) { k = i; break; }
  if (k < 0) return null;
  var url = String(urls[k]).trim();
  if (!/^https:\/\/[^\s"'<>]+$/i.test(url)) return null;
  var type, assessment, grad = '', name = '', note = '';
  if (k === 4) {                                       /* the six- and seven-column shapes */
    type = String(r[0] || '').trim(); assessment = String(r[1] || '').trim();
    grad = String(r[2] || '').trim(); name = String(r[3] || '').trim(); note = String(r[5] || '').trim();
  } else if (k === 2) {                                /* the old four-column shape (Section · Name · Link · Note) */
    type = String(r[0] || '').trim(); assessment = String(r[1] || '').trim(); note = String(r[3] || '').trim();
  } else {                                             /* anything else: best effort */
    type = String(r[0] || '').trim(); assessment = String(r[k - 1] || r[1] || '').trim(); note = String(r[k + 1] || '').trim();
  }
  /* a chip shows the file's own name: the best label there is when the row gives none */
  var shown = String(r[k] == null ? '' : r[k]).trim();
  if (isUrl(shown)) shown = '';
  /* The dashboard address is optional, and is read by its own header wherever the tab has one,
     falling back to the seventh column of the current shape. It is deliberately NOT found by
     scanning the row for an https cell the way the address above is: on a tab still six columns
     wide the only other address in the row IS the spreadsheet, and a scan would hand it back as
     a dashboard, giving every card two buttons that go to the same place. */
  var dash = '', form = '';
  var dRaw = String(((dHead != null && dHead >= 0) ? urls[dHead] : (k === 4 ? urls[6] : '')) || '').trim();
  if (/^https:\/\/[^\s"'<>]+$/i.test(dRaw) && dRaw !== url) dash = dRaw;
  /* Form, Dashboard and Spreadsheet (11 Oct 2026). Daniel: "The dashboard, that link actually takes you to the form …
     you should have form, dashboard, and spreadsheet." The reflection and the Test System both serve the students'
     form at their web app's /exec address and the teacher dashboard at that address + ?page=dashboard. A Dashboard cell
     holding the bare /exec address (typed by hand) opened the students' form: it is read as the form now, and the
     dashboard is that address + ?page=dashboard. A dashboard address gives its form by dropping ?page=dashboard (for a
     Test System with a separate dashboard web app, that one's form, which a teacher can open; the students' link is in
     Classroom). Anything that is not an Apps Script web app stays as it is, with no form. */
  var app = dash.match(_EXEC_RE_);
  if (app && !app[2]) { form = app[1]; dash = app[1] + '?page=dashboard'; }
  else if (app && /(^|&)page=dashboard(&|$)/.test(app[2])) form = app[1];
  /* Marker Review (13 Oct 2026). Daniel: "next to any test system … add a pill for marker review so that it's easy for them
     to access it from there". The Test System serves Marker Review from the same web app as its dashboard, at that
     address + ?page=review (as its own 🔗 Links tab gives it: the dashboard's deployment, or the form's when it has only
     one); the reflection has none. So a Test row whose dashboard is an Apps Script web app gets one, beside its Dashboard
     and on the same web app (a bare /exec here is read as above; _fixDashCells_ writes it as ?page=dashboard). */
  var review = '';
  if (app && /test/i.test(type) && !/reflect/i.test(type) && (!app[2] || /(^|&)page=dashboard(&|$)/.test(app[2]))) review = app[1] + '?page=review';
  /* Feedback answers (30 Oct 2026, Test System v4.152). Daniel: "a link in the teacher page in the hub … to the left of
     marker review": the answers to the Test System's feedback questions as charts, on the same web app at ?page=answers. */
  var answers = review ? app[1] + '?page=answers' : '';   /* offered only when that test has answers: _fbaOnly_ */

  return { row: rowNum, type: type || 'Other', assessment: assessment, grad: grad,
           name: name || assessment || shown || 'Spreadsheet', url: url, note: note, dash: dash, form: form, review: review, answers: answers };
}

/* An Apps Script web app's address: [1] the /exec address itself, [2] what follows its "?" (undefined when nothing does). */
var _EXEC_RE_ = /^(https:\/\/script\.google\.com\/(?:a\/macros\/[^\/?#\s]+|macros)\/s\/[A-Za-z0-9_-]+\/exec)(?:\?([^#\s]*))?$/;

/* The Dashboard column says the dashboard (11 Oct 2026, Daniel: "when I go to the teacher links the dashboard links are
   actually not for dashboards"). A Dashboard cell holding a web app's bare /exec address opens the students' form. The page
   and 🔗 Add or remove links read such a cell as the form, with the dashboard at that address + ?page=dashboard
   (_readLinkRow_), but the tab itself still showed the form's address under "Dashboard". Each such cell is now written as
   the dashboard's own address. Only a typed address is changed — never a formula, a chip or words carrying a link — one
   cell at a time, so nothing else in the row or the column is touched. Safe to run every time; returns how many it put right. */
function _fixDashCells_(sh) {
  var d = _headerCol_(sh, 'Dashboard', 0), last = sh.getLastRow();
  if (d < 1 || last < 2) return 0;
  var rg = sh.getRange(2, d, last - 1, 1), vals = rg.getValues(), forms = [], fixed = 0;
  try { forms = rg.getFormulas(); } catch (e) {}
  for (var i = 0; i < vals.length; i++) {
    if (forms[i] && forms[i][0]) continue;
    var m = String(vals[i][0] == null ? '' : vals[i][0]).trim().match(_EXEC_RE_);
    if (!m || m[2]) continue;                                   /* not a web app, or already says which page */
    sh.getRange(i + 2, d).setValue(m[1] + '?page=dashboard');
    fixed++;
  }
  return fixed;
}

/* The links tab has had three shapes: the old four columns (Section · Name · Link · Note), then six
   (Type · Assessment · Graduation year · Name · Link · Note), now seven, with Dashboard last.
   Upgrading only ever ADDS. It never rewrites a row it cannot read, because a row lost here cannot
   be got back, while a tab left in an older shape still reads perfectly well (_readLinkRow_ takes
   any of them):
     six columns → seven   the Dashboard heading is written into column G and nothing else is
                           touched, so a smart chip, a link on some words or a =HYPERLINK() in the
                           Link column stays exactly as it was. (The first version of this rebuilt
                           every row from its values — and a row whose link was a chip has no
                           address among its values, so it was dropped. Caught on 18 Sep 2026,
                           before it ran on a live tab.)
     column G already used by something of yours   left alone.
     the old four columns  rebuilt, reading each address as _linkGrid_ does; if even one row
                           cannot be read, the tab is left exactly as it is.
   Safe to run every time. */
function _migrateLinksTab_(sh) {
  var need = _LINK_HEADERS_.length;
  var wide = Math.max(sh.getLastColumn(), 1);
  var hdr = sh.getRange(1, 1, 1, wide).getValues()[0].map(function (h) {
    return String(h).replace(/^\s*✎\s*/, '').trim().toLowerCase();
  });
  var same = function (n) {
    for (var i = 0; i < n; i++) if (hdr[i] !== _LINK_HEADERS_[i].toLowerCase()) return false;
    return true;
  };
  if (wide === need && same(need)) return;                        /* already current */

  if (same(need - 1)) {                                           /* the six-column shape */
    if (wide >= need) {                                           /* is column G free — heading and every cell? */
      var colG = sh.getRange(1, need, Math.max(sh.getLastRow(), 1), 1).getValues();
      for (var g = 0; g < colG.length; g++) if (String(colG[g][0]).trim() !== '') return;
    }
    if (sh.getMaxColumns() < need) sh.insertColumnsAfter(sh.getMaxColumns(), need - sh.getMaxColumns());
    sh.getRange(1, need).setValue(_LINK_HEADERS_[need - 1]);
    _dress2_(sh, _linkColDefs_(), { tab:'#0ea5e9' });
    return;
  }

  /* an older shape: rebuild, but only if every row can be read */
  var last = sh.getLastRow();
  var kHead = _headerCol_(sh, 'Link', 0) - 1;            /* 0-based, or -1 */
  var dHead = _headerCol_(sh, 'Dashboard', 0) - 1;      /* 0-based, or -1 when the tab predates it */
  var grid = _linkGrid_(sh, 2, last - 1, wide, [kHead, dHead]);
  var out = [];
  for (var i = 0; i < grid.values.length; i++) {
    var r = grid.values[i];
    if (r.every(function (c) { return String(c == null ? '' : c).trim() === ''; })) continue;   /* a blank row */
    var o = _readLinkRow_(r, kHead, 0, dHead, grid.urls[i]);
    if (!o) return;                                               /* one we cannot read: touch nothing */
    out.push([o.type, o.assessment, o.grad, o.name, o.url, o.note, o.dash]);
  }

  if (sh.getMaxColumns() < need) sh.insertColumnsAfter(sh.getMaxColumns(), need - sh.getMaxColumns());
  var data = [_LINK_HEADERS_].concat(out);
  sh.getRange(1, 1, data.length, need).setValues(data);
  if (sh.getMaxRows() > data.length)
    sh.getRange(data.length + 1, 1, sh.getMaxRows() - data.length, sh.getMaxColumns()).clearContent();
  if (sh.getLastColumn() > need)
    sh.getRange(1, need + 1, sh.getMaxRows(), sh.getLastColumn() - need).clearContent();
  _dress2_(sh, _linkColDefs_(), { tab:'#0ea5e9' });
}

/* Every link row, in full, for the dialog and for the page. Format-robust: it reads a tab in the
   current shape, one an earlier version wrote, or one left half-migrated (see _readLinkRow_), and it
   reads an address however the cell holds it (see _cellUrl_) — a smart chip included. */
function _teacherLinksRaw_() { return _teacherLinksScan_().rows; }

/* The rows it can read, and the rows it cannot — a row with something in it but no address this
   script can see, which in practice is a smart chip in the Link column. Those are named back to
   the teacher (the page, the dialog, test mode) instead of disappearing or being misread.
   A Link TYPED as an address that is not https (http://…, docs.google.com/… with no https://, a
   javascript:) is not a chip. That row never becomes a card and its address never reaches a page;
   it is only NAMED, in `typed`, so the typo can be found (Daniel, 25 Sep 2026). From 18 to 25 Sep
   2026 such a row was reported as a "smart chip", javascript: text and all, which is what gastest's
   teacher-page test caught. */
function _teacherLinksScan_() {
  var sh = _ss_().getSheetByName(T_LINKS);
  if (!sh || sh.getLastRow() < 2) return { rows: [], unreadable: [], typed: [], chipsOn: _chipsOn_() };
  var last = sh.getLastRow(), wide = sh.getLastColumn();
  var kHead = _headerCol_(sh, 'Link', 0) - 1;            /* 0-based, or -1 */
  var dHead = _headerCol_(sh, 'Dashboard', 0) - 1;      /* 0-based, or -1 when the tab predates it */
  var grid = _linkGrid_(sh, 2, last - 1, wide, [kHead, dHead]);
  var rows = [], unreadable = [], typed = [];
  /* a typed row's name and type, unless the address was pasted into them as well */
  var label = function (x) { x = String(x || '').trim(); return _typedAddress_(x) ? '' : x; };
  grid.values.forEach(function (r, i) {
    var o = _readLinkRow_(r, kHead, i + 2, dHead, grid.urls[i]);
    if (o) { rows.push(o); return; }
    if (!r.some(function (c) { return String(c == null ? '' : c).trim() !== ''; })) return;   /* a blank row */
    var shown = kHead >= 0 ? String(r[kHead] == null ? '' : r[kHead]).trim() : '';
    if (_typedAddress_(shown)) {                        /* not https, and not a chip: named, never shown */
      typed.push({ row: i + 2, type: label(r[0]), name: label(r[3]) || label(r[1]) || 'row ' + (i + 2) });
      return;
    }
    unreadable.push({ row: i + 2, type: String(r[0] || '').trim(),
                      name: String(r[3] || r[1] || '').trim() || 'a row', shown: shown });
  });
  return { rows: rows, unreadable: unreadable, typed: typed, chipsOn: _chipsOn_(), chipTrouble: unreadable.length ? _CHIP_TROUBLE_ : '' };
}

/* A Google Sheet's id from its address, in every shape Google writes one (see _testSheetIds_), or ''. */
function _sheetIdOf_(url) {
  var m = String(url || '').match(/^https:\/\/docs\.google\.com\/(?:a\/[^\/]+\/)?spreadsheets\/(?:u\/\d+\/)?d\/([A-Za-z0-9_-]{20,})/);
  return m ? m[1] : '';
}
/* Any Google file's id from its address (a Sheet, a Form, a Doc, a Drive file), or '' (a published form's
   /forms/d/e/… address is not the file's id, so it gives ''). */
function _driveIdOf_(url) {
  var u = String(url || ''), m = u.match(/^https:\/\/(?:docs|drive)\.google\.com\/(?:a\/[^\/]+\/)?(?:spreadsheets|forms|document|presentation|file)\/(?:u\/\d+\/)?d\/(?!e\/)([A-Za-z0-9_-]{20,})/);
  return m ? m[1] : '';
}

/* ============================================================
   A deleted spreadsheet is not shown (18 Oct 2026)
   ============================================================
   Daniel: once an assessment's data is in the tracker an old spreadsheet may be deleted, "so that if a spreadsheet has
   been erased, it can be detected and not shown". _goneFiles_(ids) → { id: 'bin' | 'gone' }: 'bin' = Drive says it is in
   the bin (a script can still OPEN a file in the bin, so opening it proves nothing); 'gone' = Drive cannot find a file
   this script could open before (LINKS_SEEN): a file it was never let into (a colleague's, not shared with this account)
   is never called deleted. No Drive for this script at all: nothing is called gone. Each answer is kept an hour, and one
   call asks Drive about at most GONE_BUDGET files (the rest wait for the next call, shown meanwhile), so a page of 60 links
   costs a few calls once an hour. Used by the teacher page's Spreadsheets (_teacherPageGroups_) and the hub's tests
   (_testSheetIds_: no "Sit a test" banner or feedback card from a test in the bin). The teacher page also REMOVES the row
   of a spreadsheet deleted for good (_dropGoneLinks_; Daniel chose "removed by themselves"): one in the bin is only
   hidden, so restoring it brings it back. Only a teacher's page load removes anything, never a pupil's. */
var LINKS_SEEN = 'LINKS_SEEN_IDS';   /* Script Property: [file id] this script has found in Drive (the newest 180) */
var GONE_BUDGET = 12;
function _goneFiles_(ids) {
  var out = {}, cache = null, hit = {}, uniq = [];
  (ids || []).forEach(function (id) { if (id && uniq.indexOf(id) < 0) uniq.push(id); });
  if (!uniq.length) return out;
  try { cache = CacheService.getScriptCache(); hit = cache.getAll(uniq.map(function (id) { return 'gone1:' + id; })) || {}; } catch (e) {}
  var seen = null, seenAdd = [], put = {}, asked = 0, noDrive = false;
  uniq.forEach(function (id) {
    var h = hit['gone1:' + id];
    if (h) { if (h === 'bin' || h === 'gone') out[id] = h; return; }
    if (noDrive || asked >= GONE_BUDGET) return;
    asked++;
    var state = 'ok';
    try { state = DriveApp.getFileById(id).isTrashed() ? 'bin' : 'ok'; }
    catch (e) {
      if (/permission to call|Required permissions|not authori[sz]ed/i.test(String((e && e.message) || e))) { noDrive = true; return; }
      if (!seen) seen = _linksSeen_();
      state = seen.indexOf(id) >= 0 ? 'gone' : 'unknown';
    }
    if (state === 'ok') { if (!seen) seen = _linksSeen_(); if (seen.indexOf(id) < 0) seenAdd.push(id); }
    put['gone1:' + id] = state;
    if (state === 'bin' || state === 'gone') out[id] = state;
  });
  try { if (cache && Object.keys(put).length) cache.putAll(put, 3600); } catch (e) {}
  if (seenAdd.length) {
    try { PropertiesService.getScriptProperties().setProperty(LINKS_SEEN, JSON.stringify(seen.concat(seenAdd).slice(-180))); } catch (e) {}
  }
  return out;
}
/* The 🔗 Teacher links rows of files deleted for good ('gone' in `dead`): read the tab again inside the lock, so a row
   that moved since is never the one deleted, and delete from the bottom up. { id: true } for each id whose rows went;
   {} when the lock is busy (the next load tries again). */
function _dropGoneLinks_(dead) {
  var ids = Object.keys(dead || {}).filter(function (id) { return dead[id] === 'gone'; }), out = {};
  if (!ids.length) return out;
  var lock = LockService.getScriptLock();
  try { lock.waitLock(5000); } catch (e) { return out; }
  try {
    var sh = _ss_().getSheetByName(T_LINKS);
    if (!sh) return out;
    _teacherLinksScan_().rows.filter(function (l) { return ids.indexOf(_driveIdOf_(l.url)) >= 0; })
      .sort(function (a, b) { return b.row - a.row; })
      .forEach(function (l) { sh.deleteRow(l.row); out[_driveIdOf_(l.url)] = true; Logger.log('🔗 Teacher links: row ' + l.row + ' (' + l.name + ') removed, its spreadsheet deleted'); });
  } finally { try { lock.releaseLock(); } catch (e) {} }
  return out;
}
function _linksSeen_() {
  try { var v = JSON.parse(PropertiesService.getScriptProperties().getProperty(LINKS_SEEN) || '[]'); return Array.isArray(v) ? v.map(String) : []; }
  catch (e) { return []; }
}

/* ============================================================
   🔎 Find new reflection and test spreadsheets (26 Sep 2026)
   ============================================================
   A reflection spreadsheet (the reflection system's _labelForHub_) and a test spreadsheet (the Test System's
   §hub-label) each write ONE line into their own Drive description:
     🪞 Biology reflection spreadsheet | name: Topic 7 · Human Nutrition | class of: 2028 | dashboard: https://…/exec?page=dashboard | …
     🧪 Biology Test System spreadsheet | name: … | class of: … | dashboard: … | …
   A teacher presses 🔎 Find new… (in the Teacher page window, or the menu), and every labelled spreadsheet not yet in
   🔗 Teacher links becomes an ordinary row there — type, name, class, link, dashboard — so teachers reach it from the
   teacher page like any other, and a test gets its "Sit a test" banner. Daniel (26 Sep 2026): "click a button, runs
   the check, it's added, and that's it, but not constantly" — nothing searches Drive on its own, and a row, once added,
   is never checked again: it is yours to edit or remove. A spreadsheet removed in the window is left out of the next
   Finds (Script Property FIND_SKIP_SHEETS) until "Add back". Records and surveys (Forms run none of this code) are
   still added by hand. A labelled spreadsheet counts when it belongs to the account this script runs as or to a
   teacher on the list AND sits in a folder that belongs to that account, a listed teacher or someone at the school's
   own domain (_findTrusts_: never a pupil, whose address sits UNDER the domain), or when it sits in a shared-drive
   folder a teacher chose to watch (FIND_FOLDERS, below). A look-alike a pupil made and handed over stays in THEIR
   folder, so a pupil cannot plant a card whose dashboard is their own page (and a dashboard must be an Apps Script
   address). A copy carries its original's label until it writes its own, so the same card twice is one spreadsheet —
   the older file. */
var FOUND_KINDS = [{ phrase: 'Biology reflection spreadsheet', type: 'Reflection' },
                   { phrase: 'Biology Test System spreadsheet', type: 'Test' }];
var FIND_SKIP = 'FIND_SKIP_SHEETS';   /* Script Property: [{id, name}] removed in the window; Find leaves them out */
/* Shared drives (26 Sep 2026: Daniel's department keeps its tests in a SHARED DRIVE). A file there belongs to the
   drive, not to a person, so neither the owner rule nor Drive's owner search can vouch for it. A teacher vouches for a
   FOLDER instead: "Add it" on a spreadsheet in a shared drive also adds that folder here, and from then on every Find
   also lists the spreadsheets IN it (DriveApp, no search: a folder listing sees shared drives and needs no index) and
   adds the labelled ones. ✕ in the window stops it. */
var FIND_FOLDERS = 'FIND_FOLDERS';   /* Script Property: [{id, name}] folders Find also looks in */
function _findFolders_() {
  try {
    var v = JSON.parse(PropertiesService.getScriptProperties().getProperty(FIND_FOLDERS) || '[]');
    return (Array.isArray(v) ? v : []).filter(function (x) { return x && /^[A-Za-z0-9_-]{10,}$/.test(String(x.id)); })
      .map(function (x) { return { id: String(x.id), name: String(x.name || '').slice(0, 120) }; });
  } catch (e) { return []; }
}
function _setFindFolders_(list) {
  PropertiesService.getScriptProperties().setProperty(FIND_FOLDERS, JSON.stringify(list.slice(-40)));
}

/* Whose folders Find trusts (26 Sep 2026: Daniel's tests live in a department folder shared with him, which he does
   not own): yours; a teacher on the 👩‍🏫 Teachers list; anyone at the school's own domain (SCHOOL_DOMAIN) — a shared
   department folder belongs to a member of staff. Never a pupil: pupils' addresses sit UNDER the domain
   (…@pupils.<domain>), which is not the domain itself. */
function _findTrusts_(email) {
  email = _cleanEmail_(email);
  if (!email) return false;
  if (email === _owner_() || _isTeacher_(email)) return true;
  var dom = _schoolDomain_();
  return !!dom && email.split('@').pop() === dom;
}

/* One search of Drive → { cards: [{ id, url, type, name, grad, dash }], trouble: '' or why it could not look }.
   Spreadsheets that belong to you or to a teacher on the list, in a folder Find trusts (_findTrusts_). */
function _findLabelledSheets_() {
  var cards = {}, order = [], looked = [], folderTrouble = [];
  /* one card per spreadsheet; a copy carries its original's line (dashboard included) until it has a web app of its
     own and writes its own — and it may still carry an OLD line after the original's changed. One dashboard is one
     web app, so one spreadsheet: the same dashboard twice keeps the older file; with no dashboard, the same card. */
  function take(f, card) {
    card.id = f.getId();
    card.url = 'https://docs.google.com/spreadsheets/d/' + card.id + '/edit';
    var made = f.getDateCreated();
    card.made = made && made.getTime ? made.getTime() : 0;
    var k = card.dash ? 'd|' + card.dash : ['n', card.type, card.name, card.grad].join('|');
    if (cards[k] && cards[k].made <= card.made) return;
    if (!cards[k]) order.push(k);
    cards[k] = card;
  }
  try {
    if (typeof DriveApp === 'undefined' || !DriveApp || typeof DriveApp.searchFiles !== 'function') return { cards: [], trouble: 'this script cannot use Drive' };
    var me = String(Session.getEffectiveUser().getEmail() || '').trim().toLowerCase();
    if (!me || me.indexOf("'") >= 0) return { cards: [], trouble: 'the account this script runs as is unknown' };
    var owners = [me].concat(_teacherEmails_().filter(function (e) { return e !== me && _isTeacher_(e) && e.indexOf("'") < 0; })).slice(0, 30);
    var q = "mimeType = 'application/vnd.google-apps.spreadsheet' and trashed = false and (" +
            owners.map(function (e) { return "'" + e + "' in owners"; }).join(' or ') + ") and (" +
            FOUND_KINDS.map(function (k) { return "fullText contains '\"" + k.phrase + "\"'"; }).join(' or ') + ')';
    var it = DriveApp.searchFiles(q);
    for (var seen = 0; it.hasNext() && seen < 300 && order.length < 150; seen++) {
      var f = it.next();
      var card = _readHubLabel_(f.getDescription());
      if (!card) continue;                                   /* the words were in a cell, not in its label */
      var trusted = false, ps = f.getParents();
      while (!trusted && ps.hasNext()) { var o = ps.next().getOwner(); trusted = !!o && _findTrusts_(o.getEmail()); }
      if (!trusted) continue;
      take(f, card);
    }
  } catch (e) { Logger.log('_findLabelledSheets_: ' + e); return { cards: [], trouble: String(e && e.message || e).slice(0, 200) }; }
  /* the folders a teacher vouched for (shared drives): list them, no search */
  _findFolders_().forEach(function (fd) {
    try {
      var folder = DriveApp.getFolderById(fd.id), files = folder.getFiles();
      looked.push(folder.getName() || fd.name);
      for (var n = 0; files.hasNext() && n < 400; n++) {
        var g = files.next();
        if (g.getMimeType() !== 'application/vnd.google-apps.spreadsheet' || (g.isTrashed && g.isTrashed())) continue;
        var c2 = _readHubLabel_(g.getDescription());
        if (c2) take(g, c2);
      }
    } catch (e) { folderTrouble.push((fd.name || fd.id) + ': ' + String(e && e.message || e).slice(0, 120)); }
  });
  var out = order.map(function (k) { var c = cards[k]; return { id: c.id, url: c.url, type: c.type, name: c.name, grad: c.grad, dash: c.dash }; });
  return { cards: out, trouble: '', looked: looked, folderTrouble: folderTrouble };
}

/* The labelled line of a Drive description → { type, name, grad, dash }, or null when there is none. */
function _readHubLabel_(desc) {
  var lines = String(desc == null ? '' : desc).split(/\r?\n/);
  for (var i = 0; i < lines.length; i++) {
    for (var j = 0; j < FOUND_KINDS.length; j++) {
      if (lines[i].indexOf(FOUND_KINDS[j].phrase) < 0) continue;
      var card = { type: FOUND_KINDS[j].type, name: '', grad: '', dash: '' };
      lines[i].split(' | ').slice(1).forEach(function (part) {
        var m = part.match(/^\s*(name|class of|dashboard):\s*(.*?)\s*$/i);
        if (!m) return;
        var key = m[1].toLowerCase(), v = m[2];
        if (key === 'name') card.name = v.slice(0, 120);
        else if (key === 'class of' && /^\d{4}$/.test(v)) card.grad = v;
        else if (key === 'dashboard' && /^https:\/\/script\.google\.com\/[^\s"'<>|]+\/exec\?page=dashboard$/i.test(v)) card.dash = v;
      });
      if (!card.name) card.name = card.type === 'Test' ? 'A test spreadsheet' : 'A reflection spreadsheet';
      return card;
    }
  }
  return null;
}

/* The spreadsheets removed in the window, which Find leaves out: [{ id, name }]. */
function _findSkip_() {
  try {
    var v = JSON.parse(PropertiesService.getScriptProperties().getProperty(FIND_SKIP) || '[]');
    return (Array.isArray(v) ? v : []).filter(function (x) { return x && /^[A-Za-z0-9_-]{20,}$/.test(String(x.id)); })
      .map(function (x) { return { id: String(x.id), name: String(x.name || '').slice(0, 120) }; });
  } catch (e) { return []; }
}
function _setFindSkip_(list) {
  PropertiesService.getScriptProperties().setProperty(FIND_SKIP, JSON.stringify(list.slice(-300)));
}

/* One press: every labelled spreadsheet that is neither in the tab nor removed before is added as a row. */
function _findAndAdd_() {
  var res = _findLabelledSheets_(), added = [], leftOut = [];
  if (res.trouble) return { added: added, leftOut: leftOut, trouble: res.trouble, looked: 0, folders: [], folderTrouble: [] };
  var sh = _ensureTeacherTabs_() && _ss_().getSheetByName(T_LINKS);
  var have = {}, haveDash = {}, skip = {};
  _teacherLinksScan_().rows.forEach(function (r) {
    var id = _sheetIdOf_(r.url); if (id) have[id] = true;
    if (r.dash) haveDash[r.dash] = true;                 /* a card with the same dashboard is a copy of that row */
  });
  _findSkip_().forEach(function (x) { skip[x.id] = true; });
  var when = '';
  try { when = Utilities.formatDate(new Date(), Session.getScriptTimeZone() || 'Asia/Seoul', 'd MMM yyyy'); } catch (e) {}
  res.cards.forEach(function (c) {
    if (have[c.id] || (c.dash && haveDash[c.dash])) return;
    if (skip[c.id]) { leftOut.push({ id: c.id, type: c.type, name: c.name }); return; }
    sh.appendRow([c.type, c.name, c.grad, c.name, c.url, 'Added by 🔎 Find new spreadsheets' + (when ? ', ' + when : ''), c.dash]);
    have[c.id] = true;
    added.push({ type: c.type, name: c.name });
  });
  if (added.length) { try { CacheService.getScriptCache().put('testids1', '', 1); } catch (e) {} }   /* the banner follows at once */
  return { added: added, leftOut: leftOut, trouble: '', looked: res.cards.length, folders: res.looked || [], folderTrouble: res.folderTrouble || [] };
}
function _findSummary_(r) {
  if (r.trouble) return 'Could not look in Drive: ' + r.trouble + '.\n\nOpen Extensions ▸ Apps Script, run any function once and allow it to see your Drive, then press Find again.';
  var s = r.added.length ? 'Added to 🔗 Teacher links:\n' + r.added.map(function (a) { return '•  ' + a.type + ': ' + a.name; }).join('\n')
                         : 'Nothing new: every labelled reflection and test spreadsheet is already in 🔗 Teacher links.\n\nOne missing? In the Teacher page window, paste its address under \u201cMissing one?\u201d to see why.';
  if (r.leftOut.length) s += '\n\nLeft out, because you removed ' + (r.leftOut.length === 1 ? 'it' : 'them') + ' before: ' +
                             r.leftOut.map(function (a) { return a.name; }).join(', ') + ' (Add back in the Teacher page window).';
  if ((r.folders || []).length) s += '\n\nAlso looked in the shared-drive folder' + (r.folders.length === 1 ? '' : 's') + ': ' + r.folders.join(', ') + '.';
  if ((r.folderTrouble || []).length) s += '\n\nCould not look in: ' + r.folderTrouble.join('; ');
  return s;
}
function teacherFindSpreadsheets() {
  if (!_isAdminCaller_()) return { ok: false, why: 'Not allowed.' };
  var r = _findAndAdd_(), d = teacherPanelData();
  d.find = r;
  return d;
}
/* "Add back": forget that it was removed, and find again. */
function teacherFindAgain(id) {
  if (!_isAdminCaller_()) return { ok: false, why: 'Not allowed.' };
  _setFindSkip_(_findSkip_().filter(function (x) { return x.id !== String(id); }));
  return teacherFindSpreadsheets();
}
/* What gives a copied spreadsheet a web app of its own, said for the system it belongs to (labs-script-008, 30 Sep
   2026: a copied reflection was sent to the Test System's menu). A reflection writes its label from the address that
   ⚙️ 🔗 Rebuild 🔗 Links tab… → Yes (until 1 Oct 2026: Update deployment URL) stores, each time its form opens, at most every six hours. */
function _ownWebAppFix_(type) {
  if (type === 'Reflection')
    return 'Give it a web app of its own: in that spreadsheet, Deploy ▸ New deployment, then 🧰 ToolBox ▸ ⚙️ Setup & config ▸ 🔗 Rebuild 🔗 Links tab… (answer Yes) with the new address. Its label is rewritten the next time its form opens (at most once every six hours); then check again.';
  return 'Give it a web app of its own (Deploy ▸ New deployment, both deployments), paste the new addresses in 🧪 Test System ▸ 🔗 Rebuild Links / readiness tab, then check again.';
}
/* "Missing one? Check its address" (26 Sep 2026: Daniel's new test was not found and nothing said why). ONE address,
   opened directly — so it does not wait for Google's search to catch up with a new label — and every reason Find
   would or would not add it, in plain words. "Add it" then adds it from its label even when Find would not (it is a
   colleague's, or sits in someone else's folder): the teacher's explicit choice. Never a copy that still names
   another spreadsheet's dashboard (the page would open the wrong test), and never twice. */
function _checkSpreadsheet_(url) {
  var raw = String(url || '').trim();
  /* 🔐 a model page's file (14 Nov 2026, Daniel: "I would like to be able to check, and then the system be like, oh, yeah,
     okay, I recognize this"): a Drive file's link is no spreadsheet, but it may be a model page's .model.gz (_modelCheck_) */
  var driveId = (/drive\.google\.com\/(?:file\/d\/|(?:open|uc)\?(?:[^#]*&)?id=)([-\w]{25,})/.exec(raw) || [])[1];
  if (driveId) return _modelCheck_(driveId);
  var id = _sheetIdOf_(raw) || (/^[A-Za-z0-9_-]{25,}$/.test(raw) ? raw : '');
  if (!id) return { verdict: 'bad', say: ['That is not a Google Sheets address. Open the spreadsheet and copy the address from the browser’s address bar.'] };
  var me = String(Session.getEffectiveUser().getEmail() || '').trim().toLowerCase();
  var rows = _teacherLinksScan_().rows;
  var listed = rows.filter(function (r) { return _sheetIdOf_(r.url) === id; })[0];
  if (listed) {
    var lo = { id: id, verdict: 'listed', say: ['It is already in the list: “' + listed.name + '” (row ' + listed.row + ' of 🔗 Teacher links).'] };
    /* added before its folder was watched (or with an older "Add it"): offer to let Find look in its shared-drive folder */
    try {
      var lf = DriveApp.getFileById(id);
      if (!lf.getOwner()) {
        var lps = lf.getParents();
        if (lps.hasNext()) {
          var lp = lps.next(), lpid = lp.getId();
          if (!_findFolders_().some(function (x) { return x.id === lpid; })) {
            lo.watchable = { id: lpid, name: lp.getName() };
            lo.say.push('It is in a shared drive (folder “' + lp.getName() + '”), where 🔎 Find does not look yet. Press “Let Find look in this folder”, and the next test or reflection there is added by Find.');
          }
        }
      }
    } catch (e) {}
    return lo;
  }
  var f;
  try { f = DriveApp.getFileById(id); }
  catch (e) {
    var em = String(e && e.message || e);
    if (/permission|authori[sz]/i.test(em) && /DriveApp/.test(em))
      return { id: id, verdict: 'nodrive', say: ['This script is not allowed to look in Drive yet. Open Extensions ▸ Apps Script, run any function once and allow it to see your Drive, then check again.'] };
    return { id: id, verdict: 'unreadable', say: ['This script cannot open it (' + em.slice(0, 120) + ').',
             'If it is a colleague’s, ask them to share it with ' + (me || 'this account') + ' (Viewer is enough); then check again or add it with ➕ Add a link.'] };
  }
  /* a bare id of a file that is no spreadsheet: perhaps a model page's file */
  if (typeof f.getMimeType === 'function' && f.getMimeType() !== 'application/vnd.google-apps.spreadsheet') return _modelCheck_(id);
  var card = _readHubLabel_(f.getDescription());
  if (!card) return { id: id, verdict: 'nolabel', url: 'https://docs.google.com/spreadsheets/d/' + id + '/edit', say: [
    'It has no label yet, so Find cannot recognise it (its Drive description has no “Biology Test System spreadsheet” or “Biology reflection spreadsheet” line).',
    'A test spreadsheet writes its label when you run 🧪 Test System ▸ 🔗 Rebuild Links / readiness tab in it — with the current Test System code pasted. A reflection spreadsheet writes it when its page or dashboard is opened after its current code is deployed (✏️ New version), or when 🧰 ToolBox ▸ ⚙️ Setup & config ▸ 🔗 Rebuild 🔗 Links tab… is run in it.',
    'Or add it now with ➕ Add a link below (its address is filled in for you).'] };
  var o = f.getOwner(), owner = o ? String(o.getEmail() || '').toLowerCase() : '';
  var fo = '', pid = '', pname = '', ps = f.getParents();
  if (ps.hasNext()) { var pf = ps.next(), po = pf.getOwner(); fo = po ? String(po.getEmail() || '').toLowerCase() : ''; pid = pf.getId(); pname = pf.getName(); }
  var watched = !!pid && _findFolders_().some(function (x) { return x.id === pid; });
  var out = { id: id, card: { type: card.type, name: card.name, grad: card.grad, dash: card.dash }, say: [], canAdd: true };
  out.say.push('Its label: ' + card.type + ' · “' + card.name + '”' + (card.grad ? ' · Class of ' + card.grad : ' · no class') +
               (card.dash ? ' · with its dashboard' : ' · no dashboard address') + '.');
  var rowTwin = card.dash ? rows.filter(function (r) { return r.dash === card.dash; })[0] : null;
  var skipped = _findSkip_().some(function (x) { return x.id === id; });
  if (rowTwin) {
    out.verdict = 'copy'; out.canAdd = false;
    out.say.push('Its label names the same dashboard as “' + rowTwin.name + '”, which is already in the list — so it looks like a copy of that spreadsheet, and the page would open the wrong dashboard.',
                 _ownWebAppFix_(card.type));
    return out;
  }
  if (skipped) { out.verdict = 'removed'; out.say.push('You removed it from the list before, so Find leaves it out. “Add it” puts it back.'); return out; }
  if (!owner && !watched) {
    out.verdict = 'shareddrive'; out.folder = { id: pid, name: pname };
    out.say.push('It is in a shared drive' + (pname ? ' (folder “' + pname + '”)' : '') + '. Files there belong to the drive, not to a person, so Find cannot vouch for them on its own.',
                 'Press Add it: it adds this one, and from then on 🔎 Find also looks in that folder and adds new tests and reflections there by itself.');
    return out;
  }
  if (owner && !(owner === me || _isTeacher_(owner))) {
    out.verdict = 'notmine';
    out.say.push('It belongs to ' + (owner || 'a shared drive') + ': Find looks only at spreadsheets that belong to you or to a teacher on your \ud83d\udc69\u200d\ud83c\udfeb Teachers list (below). Add them there to have Find pick up their spreadsheets \u2014 or add this one here.');
    return out;
  }
  if (owner && !_findTrusts_(fo)) {
    out.verdict = 'folder';
    out.say.push('It sits in a folder that belongs to ' + (fo || 'a shared drive') + ', which is not yours, a listed teacher\u2019s or the school\u2019s own (' + (_schoolDomain_() ? '@' + _schoolDomain_() : 'set SCHOOL_DOMAIN') + '): Find leaves those out, so nobody can slip a spreadsheet in. If you trust it, add it here.');
    return out;
  }
  var res = _findLabelledSheets_();
  if (res.cards.some(function (x) { return x.id === id; })) { out.verdict = 'find'; out.say.push('Find sees it and will add it: press 🔎 Find, or “Add it” here.'); return out; }
  var twin = res.cards.filter(function (x) { return card.dash ? x.dash === card.dash : (x.type === card.type && x.name === card.name && x.grad === card.grad); })[0];
  if (twin) {
    out.verdict = 'copy'; out.canAdd = false;
    out.say.push('An older spreadsheet carries the same label' + (card.dash ? ' (the same dashboard)' : '') + ' — so Find takes this one for a copy of it: ' + twin.url,
                 _ownWebAppFix_(card.type));
    return out;
  }
  out.verdict = 'unindexed';
  out.say.push('Everything is right, but Google’s search has not caught up with its label yet (that can take a few minutes after the label is written). “Add it” adds it now.');
  return out;
}
function teacherCheckSpreadsheet(url) {
  if (!_isAdminCaller_()) return { ok: false, why: 'Not allowed.' };
  var d = teacherPanelData();
  try { d.check = _checkSpreadsheet_(url); } catch (e) { d.check = { verdict: 'bad', say: ['Could not check it: ' + String(e && e.message || e).slice(0, 160)] }; }
  return d;
}
function teacherAddChecked(id) {
  if (!_isAdminCaller_()) return { ok: false, why: 'Not allowed.' };
  var c = _checkSpreadsheet_('https://docs.google.com/spreadsheets/d/' + String(id || '') + '/edit');
  if (!c.card || !c.canAdd) { var d0 = teacherPanelData(); d0.check = c; return d0; }
  _setFindSkip_(_findSkip_().filter(function (x) { return x.id !== c.id; }));
  var when = '';
  try { when = Utilities.formatDate(new Date(), Session.getScriptTimeZone() || 'Asia/Seoul', 'd MMM yyyy'); } catch (e) {}
  var sh = _ensureTeacherTabs_() && _ss_().getSheetByName(T_LINKS);
  sh.appendRow([c.card.type, c.card.name, c.card.grad, c.card.name, 'https://docs.google.com/spreadsheets/d/' + c.id + '/edit',
                'Added from 🔎 Check' + (when ? ', ' + when : ''), c.card.dash]);
  try { CacheService.getScriptCache().put('testids1', '', 1); } catch (e) {}
  var watch = '';
  if (c.verdict === 'shareddrive' && c.folder && c.folder.id) {        /* the teacher vouched for it: watch its folder */
    _setFindFolders_(_findFolders_().filter(function (x) { return x.id !== c.folder.id; }).concat([{ id: c.folder.id, name: c.folder.name }]));
    watch = ' From now on 🔎 Find also looks in “' + (c.folder.name || 'its folder') + '”.';
  }
  var d = teacherPanelData();
  d.check = { id: c.id, verdict: 'added', say: ['Added: “' + c.card.name + '”.' + watch] };
  return d;
}

/* "Let Find look in this folder": for a listed spreadsheet in a shared drive whose folder is not watched yet. */
function teacherWatchFolder(id) {
  if (!_isAdminCaller_()) return { ok: false, why: 'Not allowed.' };
  var c = _checkSpreadsheet_('https://docs.google.com/spreadsheets/d/' + String(id || '') + '/edit');
  if (c.watchable && c.watchable.id) {
    _setFindFolders_(_findFolders_().filter(function (x) { return x.id !== c.watchable.id; }).concat([c.watchable]));
    c = { id: c.id, verdict: 'watching', say: ['From now on 🔎 Find also looks in “' + (c.watchable.name || 'its folder') + '”.'] };
  }
  var d = teacherPanelData();
  d.check = c;
  return d;
}

/* ✕ beside a folder in the window: Find stops looking in it (links already added stay). */
function teacherUnwatchFolder(id) {
  if (!_isAdminCaller_()) return { ok: false, why: 'Not allowed.' };
  _setFindFolders_(_findFolders_().filter(function (x) { return x.id !== String(id); }));
  return teacherPanelData();
}

/* Menu: 🔎 Find new reflection and test spreadsheets — the same press, answered in a box. */
/* 🤝 Let the teachers on the list edit this spreadsheet (Daniel, 2 Oct 2026: "the Student data spreadsheet has no editor
   access for the teachers… every teacher that is already in the list, give them access").
   Who: the teachers of the "👩‍🏫 Teachers" tab (and the older TEACHERS line), by the rule _isTeacher_ uses: an address at
   the school's own domain, never under it, so a pupil's address typed there by mistake is never given the roster.
   What: each one who cannot edit yet is added as an editor, after ONE question that names them and says what an editor
   can do. Nobody is ever removed here. One address failing does not stop the others. From the menu only (the name ends
   in _, so no page can call it), and gated like the other menu items. */
function _teacherAccess_() {
  var ss = _ss_(), dom = _schoolDomain_(), have = {}, out = { can: [], cannot: [], skipped: [], known: true };
  try {
    ss.getEditors().forEach(function (u) { have[_cleanEmail_(u.getEmail())] = 1; });
    try { var ow = ss.getOwner(); if (ow) have[_cleanEmail_(ow.getEmail())] = 1; } catch (e) {}
  } catch (e) { out.known = false; }
  _teacherEmails_().forEach(function (e) {
    if (dom && e.split('@').pop() !== dom) out.skipped.push(e);
    else if (have[e]) out.can.push(e);
    else out.cannot.push(e);
  });
  return out;
}
function shareWithTeachersMENU_() {
  if (!_isAdminCaller_()) return;
  var ui = SpreadsheetApp.getUi(), ss = _ss_(), name = '', T = '🤝 Let the teachers edit this spreadsheet';
  try { name = ss.getName(); } catch (e) {}
  var a = _teacherAccess_();
  var skip = a.skipped.length ? '\n\nLeft out, because the address is not at the school’s own domain: ' + a.skipped.join(', ') + '.' : '';
  if (!a.known) { ui.alert(T, 'The list of people who can edit this spreadsheet could not be read, so nothing was changed. Only its owner, or an editor who may share it, can run this.', ui.ButtonSet.OK); return; }
  if (!a.can.length && !a.cannot.length) { ui.alert(T, 'There are no teachers on the list yet. Add them first: 🧪 Biology Labs ▸ 👥 Teacher page: teachers and addresses…' + skip, ui.ButtonSet.OK); return; }
  if (!a.cannot.length) { ui.alert(T, 'Nothing to do: ' + (a.can.length === 1 ? 'the 1 teacher on the list can' : 'all ' + a.can.length + ' teachers on the list can') + ' already edit this spreadsheet.' + skip, ui.ButtonSet.OK); return; }
  var ask = ui.alert(T, 'Give ' + (a.cannot.length === 1 ? 'this teacher' : 'these ' + a.cannot.length + ' teachers') + ' edit access to “' + (name || 'this spreadsheet') + '”?\n\n' + a.cannot.join('\n') +
    '\n\nAn editor can change any cell in it (the roster and the pupils’ lab results included), use the 🧪 Biology Labs menu, and open its script. Google may send each of them its usual “shared with you” email.' +
    (a.can.length ? '\n\nAlready able to edit: ' + a.can.length + '.' : '') + skip, ui.ButtonSet.YES_NO);
  if (ask !== ui.Button.YES) return;
  var done = [], failed = [];
  a.cannot.forEach(function (e) {
    try { ss.addEditor(e); done.push(e); }
    catch (err) { failed.push(e + ' (' + String((err && err.message) || err).slice(0, 80) + ')'); }
  });
  ui.alert(T, (done.length ? 'Done. ' + (done.length === 1 ? '1 teacher can' : done.length + ' teachers can') + ' now edit this spreadsheet:\n' + done.join('\n') : 'Nobody was added.') +
    (failed.length ? '\n\nCould not be added:\n' + failed.join('\n') + '\n\nShare the spreadsheet with them by hand: the Share button, top right.' : '') +
    '\n\nA teacher you add to the list later is not given access by itself: run this again.', ui.ButtonSet.OK);
}

function findSpreadsheetsMENU_() {
  if (!_isAdminCaller_()) return;
  var ui = SpreadsheetApp.getUi();
  ui.alert('🔎 Find new reflection and test spreadsheets', _findSummary_(_findAndAdd_()), ui.ButtonSet.OK);
}

/* Is this cell's text an address somebody typed, rather than a smart chip? A chip shows its file's
   own name ("T3T4: Test A", "Data: class results"), never anything shaped like an address. Tabs and
   line breaks inside it, and anything blank in front, are dropped first, because a browser drops
   them too: "java<tab>script:" is still javascript:. */
function _typedAddress_(v) {
  var s = String(v == null ? '' : v).replace(/[\t\n\r]+/g, '').replace(/^[\s\u0000-\u001f]+/, '').toLowerCase();
  return /^(javascript|vbscript|https?|ftp|file|mailto):/.test(s)
      || /^data:([a-z]+\/[\w.+-]+)?(;[^,]*)?,/.test(s)              /* data:text/html,… (it needs the comma) */
      || /^[a-z][a-z0-9+.-]*:\/\//.test(s)                          /* any other scheme:// */
      || /^(\/\/|www\.)/.test(s)                                    /* //host/… or www.… */
      || /^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}(:\d+)?\//.test(s);  /* docs.google.com/… with no https:// */
}

/* The cohort a spreadsheet belongs to, named by the year it graduates — the stable handle, because
   a year group rolls forward every 1 August (this year's Y10 is next year's Y11). From the
   graduation year and today's date the CURRENT year group is worked out and shown alongside, so a
   teacher sees both "Class of 2028" and "Y10 this year", and it stays right on its own next year.
   The rule matches the school's: in 2026–27 Y10 graduates 2028, Y11 2027, Y9 2029 — so year group =
   12 − graduation + the year the current school year began (on 1 August). `now` is passed for testing. */
function _cohortLabel_(grad, now) {
  var m = String(grad == null ? '' : grad).match(/\d{4}/);
  if (!m) return null;
  var g = Number(m[0]);
  now = now || new Date();
  var startYear = now.getMonth() >= 7 ? now.getFullYear() : now.getFullYear() - 1;   /* Aug onward = new school year */
  var yg = 12 - g + startYear;
  return {
    grad: g,
    title: 'Class of ' + g,
    yearGroup: (yg >= 7 && yg <= 13) ? 'Y' + yg : '',
    academic: startYear + '–' + String(startYear + 1).slice(-2)
  };
}

/* Everything the page shows, organised. `records` (no graduation year, or Type "Records") are
   pinned at the top because they span every cohort. The rest are grouped by cohort — nearest to
   graduating first — and within a cohort by Type, so many spreadsheets stay easy to scan. Anything
   with no graduation year that is not a record falls into a plain "No graduation year" group at the
   end, so nothing is ever lost. */
/* Feedback answers only where there is something to see (30 Oct 2026, Daniel: "only … if MCQ questions are present and
   have been answered. Otherwise, it makes no sense to add the links to something empty"). The Test System says so in its
   ⏰ Hub schedule (`fba`, written when a teacher opens the spreadsheet or uses its menus); the copies §hub-ready keeps are
   read in ONE cache call and no spreadsheet is opened, so the page is no slower. No copy (the job rests at night): no button. */
function _fbaOnly_(entries) {
  var want = entries.filter(function (e) { return e.answers; }), ids = {};
  if (!want.length) return;
  want.forEach(function (e) { var id = _driveIdOf_(e.url); if (id) ids[TEST_SNAP_KEY + id] = 1; });
  var got = {};
  try { got = CacheService.getScriptCache().getAll(Object.keys(ids)) || {}; } catch (e) { got = {}; }
  want.forEach(function (e) {
    var snap = null, raw = got[TEST_SNAP_KEY + _driveIdOf_(e.url)];
    try { snap = raw && raw !== '-' ? JSON.parse(raw) : null; } catch (x) { snap = null; }
    if (!snap || snap.fba !== true) e.answers = '';
  });
}
function _teacherPageGroups_(now) {
  var scan = _teacherLinksScan_(), raw = scan.rows;
  var records = [], cohorts = {}, order = [], loose = [], gone = [];
  /* a spreadsheet in the bin or deleted is not shown; the page names it, so its row can be removed (18 Oct 2026) */
  var dead = _goneFiles_(raw.map(function (l) { return _driveIdOf_(l.url); }));
  var removed = _dropGoneLinks_(dead);                 /* deleted for good: its row goes by itself */
  raw.forEach(function (l) {
    var did = _driveIdOf_(l.url);
    if (did && dead[did]) { gone.push({ row: l.row, name: l.name || l.assessment || 'a row', why: dead[did], removed: !!removed[did] }); return; }
    var isRecord = /^records?$/i.test(l.type) || (!l.grad && /tracker|student data|record/i.test(l.assessment + ' ' + l.name));
    var co = _cohortLabel_(l.grad, now);
    var entry = { name: l.name, url: l.url, dash: l.dash, form: l.form, review: l.review || '', answers: l.answers || '', type: l.type, assessment: l.assessment,
                  detail: (l.assessment && l.assessment !== l.name ? l.assessment : '') + (l.note ? (l.assessment && l.assessment !== l.name ? ' · ' : '') + l.note : '') };
    if (isRecord) { records.push(entry); return; }
    if (!co) { loose.push(entry); return; }
    if (!cohorts[co.grad]) { cohorts[co.grad] = { grad: co.grad, title: co.title, yearGroup: co.yearGroup, academic: co.academic, byType: {}, typeOrder: [] }; order.push(co.grad); }
    var c = cohorts[co.grad];
    if (!c.byType[l.type]) { c.byType[l.type] = []; c.typeOrder.push(l.type); }
    c.byType[l.type].push(entry);
  });
  /* Y9 first, then Y10, then Y11 — which is the FURTHEST graduation year first, because a younger
     cohort graduates later. Daniel reads his lists bottom-up through the school. */
  order.sort(function (a, b) { return b - a; });
  _fbaOnly_([].concat(records, loose, [].concat.apply([], order.map(function (g) { return [].concat.apply([], cohorts[g].typeOrder.map(function (t) { return cohorts[g].byType[t]; })); }))));
  /* the cohorts that are in school this year, so a teacher can read off "Y10 is Class of 2028" and,
     if they like, hide everyone who has left or is not here yet */
  var d = now || new Date();
  var startYear = d.getMonth() >= 7 ? d.getFullYear() : d.getFullYear() - 1;
  var archived = {}; try { _pastCohorts_().forEach(function (p) { archived[p.grad] = 1; }); } catch (eA) {}
  var out = { unreadable: scan.unreadable, typed: scan.typed, gone: gone, chipsOn: scan.chipsOn, chipTrouble: scan.chipTrouble, records: records, cohorts: order.map(function (g) {
    var c = cohorts[g];
    c.current = !!c.yearGroup;                            /* a year group only comes out for Y7–Y13 */
    if (archived[c.grad]) { c.current = false; c.archived = true; }   /* archived (20 Nov 2026): a past year, filtered with the others */
    c.typeOrder.sort(function (a, b) { return _typeRank_(a) - _typeRank_(b) || (a < b ? -1 : 1); });
    c.types = c.typeOrder.map(function (t) { return { type: t, links: c.byType[t] }; });
    return c;
  }), loose: loose,
  thisYear: { academic: startYear + '–' + String(startYear + 1).slice(-2),
              list: [{ yg: 'Y9', grad: startYear + 3 }, { yg: 'Y10', grad: startYear + 2 }, { yg: 'Y11', grad: startYear + 1 }] } };
  return out;
}
/* the order types read in: reflections, then the test itself, then surveys, then anything else */
function _typeRank_(t) {
  t = String(t).toLowerCase();
  if (/reflect/.test(t)) return 0;
  if (/test|exam|paper/.test(t)) return 1;
  if (/survey|encuesta|form|quiz|poll/.test(t)) return 2;
  return 3;
}


/* ── Lab progress, for teachers ─────────────────────────────────────────────
   The Lab progress tab of the one teacher page (?page=progress opens on it). It reads the marks in THIS spreadsheet — every
   built lab's tab — and shows a class how it is doing: who has done what, where they are
   struggling, and how hard they are working at it. It reads only; it changes nothing.

   What each lab tab holds per student (LAB_COLS): a best Score / Out of, complete-or-progress,
   Checks (how many times they pressed Check — the effort), Right first time (knew it vs worked it
   out), Saves (how many times their work arrived), and Per station ("mouth 8/8 in 11 · …" — the
   score and checks at each part of the lab). That last one is what tells you WHICH topics a class
   finds hard, so it is parsed out here. */
function _parseStations_(str) {
  var out = [];
  String(str == null ? '' : str).split(' · ').forEach(function (p) {
    var m = String(p).match(/^(.*?)\s+(\d+)\/(\d+)(?:\s+in\s+(\d+))?$/);
    if (m) out.push({ name: m[1].trim(), done: +m[2], total: +m[3], checks: m[4] ? +m[4] : 0 });
  });
  return out;
}
/* Classes in YEAR order, not alphabetical order. Sorted as plain text, "10A" and "11A" both come
   before "9A" because "1" precedes "9" — so every dropdown in the estate listed Y10 and Y11 ahead
   of Y9. Compare the year group as a NUMBER first, then the letter after it. */
function _byClass_(a, b) {
  var ma = String(a == null ? '' : a).match(/\d+/), mb = String(b == null ? '' : b).match(/\d+/);
  var na = ma ? +ma[0] : 999, nb = mb ? +mb[0] : 999;
  return na - nb || String(a == null ? '' : a).localeCompare(String(b == null ? '' : b));
}
/* The cohort a class belongs to, from the year group in its name (10A → Y10 → Class of 2028 in
   2026–27). Same rule as the teacher page, so a class and its assessment spreadsheets line up. */
function _classCohort_(cls, now) {
  var m = String(cls || '').match(/\d+/);
  if (!m) return null;
  var yg = +m[0];
  if (yg < 7 || yg > 13) return null;
  var d = now || new Date();
  var startYear = d.getMonth() >= 7 ? d.getFullYear() : d.getFullYear() - 1;
  var co = _cohortLabel_(startYear + (12 - yg), now);
  return co ? { grad: co.grad, title: co.title, yearGroup: co.yearGroup } : null;
}
function _labProgressData_(now) {
  var ss = _ss_();
  var labs = [];
  LABS.forEach(function (l) { if ((l.questions || 0) > 0 && ss.getSheetByName(l.name)) labs.push({ id: l.id, name: l.name, topic: l.topic, questions: l.questions }); });
  var byEmail = {}, students = [];
  var stu = ss.getSheetByName(T_STUDENTS);
  if (stu && stu.getLastRow() >= 2) {
    var ec = _emailCol_(stu), last = stu.getLastRow();
    stu.getRange(2, 1, last - 1, ec).getValues().forEach(function (r) {
      var email = _cleanEmail_(r[ec - 1]); if (!email) return;
      var cls = String(r[1] || '').trim().toUpperCase();
      if (_isLeftClass_(cls)) return;                 /* in none of the classes (7 Oct 2026): their marks stay on the lab tabs */
      var s = { name: String(r[0] || '').trim(), cls: cls, cohort: _classCohort_(cls, now), byLab: {} };
      byEmail[email] = s; students.push(s);
    });
  }
  /* The lab tabs record station IDS, so without this a teacher reads "ileum-villi" and
     "molecules-lab" instead of "Small intestine" and "Molecules and enzymes". Names come from the
     published manifest; with no manifest the page falls back to the ids rather than breaking.
     Its fingerprints (sigs) decide which stations' question letters are given (6 Oct 2026, below). */
  var man = _manifest_(), names = {}, sigs = {};
  if (man && man.labs) Object.keys(man.labs).forEach(function (k) {
    names[k] = {}; sigs[k] = {};
    (man.labs[k].stations || []).forEach(function (st) { names[k][st.id] = st.name; if (st.sig) sigs[k][st.id] = String(st.sig); });
  });
  labs.forEach(function (l) {
    var sh = ss.getSheetByName(l.name); if (!sh || sh.getLastRow() < 2) return;
    var n = sh.getLastRow() - 1;
    var v = sh.getRange(2, 1, n, Math.min(LAB_ROUNDS, sh.getMaxColumns())).getValues(), rok = _roundsColOk_(sh);
    for (var i = 0; i < n; i++) {
      var r = v[i], email = _cleanEmail_(r[LAB_EMAIL - 1]);
      if (!email || !byEmail[email]) continue;
      if (r[2] === '' || r[2] == null) continue;                 /* Score blank = nothing saved */
      var done = Number(r[2]) || 0, total = Number(r[3]) || l.questions || 0;
      var e = byEmail[email].byLab[l.id] = {
        done: done, total: total, pct: total ? Math.round(1000 * done / total) / 10 : 0,
        complete: String(r[5] || '') === 'complete',
        checks: Number(r[6]) || 0, firstTime: Number(r[7]) || 0, handIns: Number(r[9]) || 0,
        at: r[10] ? new Date(r[10]).toISOString() : null,
        stations: _parseStations_(r[13])
      };
      _questionLetters_(e, sigs[l.id], r[LAB_SNAP - 1], r[LAB_FIRST - 1], r[LAB_BEST - 1]);
      if (rok) _roundsForTeacher_(e, sigs[l.id], r[LAB_ROUNDS - 1]);
    }
  });
  var cset = {}; students.forEach(function (s) { if (s.cls) cset[s.cls] = 1; });
  return { generatedAt: new Date().toISOString(), labs: labs, students: students,
           classes: Object.keys(cset).sort(_byClass_), stationNames: names };
}

/* ── each question, as a square on the teacher page (6 Oct 2026, Daniel: "so that I know exactly where the students had
   to check multiple times") ──
   e.q[station] = the letters of their FIRST round (0 not tried · t tried, not right · 1 right after more checks · f right
   first time), the round "Right first time" counts; e.b[station] = the best ever, given only where it differs (right in
   a later round). Only for a station whose fingerprint in the sheet is the hub list's: a station rewritten since those
   letters were saved has other questions, so it gets no squares. A save from before rounds (Sept 2026) has no first
   round of its own: its letters are round 1 when they say so. */
function _questionLetters_(e, want, hereStr, firstStr, bestStr) {
  if (!want) return;
  var F = _snapParse_(firstStr), H = _snapParse_(hereStr), B = _snapParse_(bestStr), q = {}, b = {}, any = false, anyB = false;
  Object.keys(want).forEach(function (sid) {
    var sig = want[sid], n = parseInt(sig, 10) || 0;
    var f = F.by[sid], h = H.by[sid], bb = B.by[sid];
    var hq = h && h.sig === sig ? h.q : '';
    var first = f && f.sig === sig ? f.q : (h && h.sig === sig && h.go === 1 ? h.q : '');
    var best = _snapMax_(_snapMax_(bb && bb.sig === sig ? bb.q : '', hq), first);
    if (!first && !best) return;
    var fit = function (x) { x = String(x || ''); while (x.length < n) x += '0'; return x.slice(0, n); };
    q[sid] = fit(first); any = true;
    if (fit(best) !== q[sid]) { b[sid] = fit(best); anyB = true; }
  });
  if (any) e.q = q;
  if (anyB) e.b = b;
}

/* ── each round, for Lab progress (7 Oct 2026, Daniel: "a total checks per question, no matter the number of rounds,
   and per round … if they're failing the same questions despite the rounds") ──
   e.rd[station] = its rounds, oldest first and the round on the page last, as the Rounds column keeps them — only for a
   station whose fingerprint is the hub list's, as for e.q; e.rx[station] = its checks no question can be given (made
   before 7 Oct 2026, past 35, or on a version of the station rewritten since); e.rs = whole-lab resets; e.ag = how many
   stations they started again; e.c1 = their checks in ROUND 1 only — Stuck reads it, as practising again is not being
   stuck: every check of theirs (Checks) less the ones known to be in a later round, so a check the cell does not hold (a
   station with no letters, from before 27 Sep 2026) still counts, and never more than Checks (the second audit, 7 Oct
   2026: it was summed from the cell alone). */
function _roundsForTeacher_(e, want, cell) {
  var P = _rParse_(cell);
  if (!P.order.length && !P.resets) return;
  var S = _roundsSums_(P), rd = {}, rx = {}, inQ = Object.create(null), anyD = false, anyX = false, ag = Object.create(null), later = 0;
  P.order.forEach(function (key) {
    var v = P.by[key], mine = 0;
    if (v.list.length > 1) ag[v.id] = 1;
    v.list.forEach(function (x, j) { var c = _rSum_(_rTok_(x).c); mine += c; if (j) later += c; });
    if (!v.list.length || !want || want[v.id] !== v.sig) return;
    rd[v.id] = v.list.slice(); anyD = true;
    inQ[v.id] = mine;
  });
  Object.keys(S.by).forEach(function (id) { var x = S.by[id] - (inQ[id] || 0); if (x > 0) { rx[id] = x; anyX = true; } });
  if (anyD) e.rd = rd;
  if (anyX) e.rx = rx;
  if (P.resets) e.rs = P.resets;
  e.ag = Object.keys(ag).length;
  e.c1 = Math.max(0, (Number(e.checks) || 0) - later);
}

/* The words of each question in one lab, for those squares: from the lab's own published js/data/stations.js (the file
   pupils load; it holds no answers, only salted fingerprints), asked for only when a teacher opens a pupil's station
   or a lab's questions, and kept in the script cache under the lab's version.txt. A station's words are given only when
   its fingerprint, worked out here exactly as the lab's app.js does (_labSig_), is the hub list's: the same one the
   letters were checked against. */
function _labSig_(st) {
  var acts = (st && st.activities) || [];
  var body = acts.map(function (a) {
    var c = {};
    Object.keys(a).sort().forEach(function (k) { if (k !== 'k' && k !== 'anyOrder') c[k] = a[k]; });
    return JSON.stringify(c);
  }).join('|');
  var h = 0x811c9dc5;
  for (var i = 0; i < body.length; i++) {
    h ^= body.charCodeAt(i);
    h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
  }
  var sig = acts.length + ':' + h.toString(36);
  /* `keep` (7 Oct 2026), as in each lab's stationSig: a station reworded without changing what it asks keeps the
     fingerprint its records were saved under, while it reads exactly as declared */
  var kp = st && st.keep;
  return kp && kp.now === sig && typeof kp.sig === 'string' ? kp.sig : sig;
}
function _cutWords_(s, n) {
  s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
  if (s.length <= n) return s;
  var cut = s.slice(0, n), sp = cut.lastIndexOf(' ');
  return (sp > n * 0.6 ? cut.slice(0, sp) : cut).replace(/[\s,;:.]+$/, '') + '\u2026';
}
function _labQuestions_(labId) {
  var F = _labFile_(labId);
  if (!F) return null;
  var KEY = 'LABQ_' + F.lab.id + '_' + (F.ver || 'none') + '_' + (F.stamp || 'h');
  if (F.cache && F.ver) { var hit = F.cache.get(KEY); if (hit) { try { return JSON.parse(hit); } catch (e) {} } }
  var S = _labFileStations_(F), out = {};
  if (!S) return null;
  S.forEach(function (st) {
    if (!st || !st.id || !F.want[st.id] || F.want[st.id] !== _labSig_(st)) return;
    out[st.id] = (st.activities || []).map(function (q) { return _cutWords_(q.prompt || q.text || q.type, 170); });
  });
  if (F.cache && F.ver) { try { F.cache.put(KEY, JSON.stringify(out), 21600); } catch (e) {} }
  return out;
}

/* Every HTML page doGet serves goes out through here — the teacher page, and the page that says who it is
   for: its title, and the viewport tag (Apps Script ignores a page's own meta viewport, so without
   addMetaTag a phone shows the page zoomed out). */
function _htmlOut_(html, title) {
  return HtmlService.createHtmlOutput(html).setTitle(title)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}
function _studentDirectory_(now) {
  var ss = _ss_(), out = [], seenHouses = [];
  var stu = ss.getSheetByName(T_STUDENTS);
  if (stu && stu.getLastRow() >= 2) {
    var SC = _studentCols_(stu), ec = SC.email, last = stu.getLastRow();
    /* …and when each pupil was first imported (the import writes it two columns after the email), when the tab has it: the
       teacher's list says which pupils outside a homework came onto the tab after it was set (6 Oct 2026; _homeworkData_);
       and the teacher's accommodation (8 Oct 2026), for the Students view's switch */
    var width = Math.max(ec, Math.min(ec + 2, stu.getLastColumn()), SC.acc || 0, SC.board || 0), today = _todayYmd_(now);
    stu.getRange(2, 1, last - 1, width).getValues().forEach(function (r) {
      var email = _cleanEmail_(r[ec - 1]); if (!email) return;
      var cls = String(r[1] || '').trim().toUpperCase();
      var imp = width >= ec + 2 ? r[ec + 1] : '', since = (imp instanceof Date && !isNaN(imp.getTime())) ? imp.getTime() : 0;
      var row = { name: String(r[0] || '').trim(), cls: cls, email: email, cohort: _classCohort_(cls, now), since: since };
      if (SC.acc && _accOn_(r[SC.acc - 1])) row.acc = true;
      /* §boarders (25 Nov 2026): the house and the dates, and whether they board today */
      var bd = SC.board ? _boardOf_(r[SC.board - 1]) : null;
      if (bd) { row.board = { h: bd.house, from: bd.from, until: bd.until, on: _boardOn_(bd, today) }; seenHouses.push(bd.house); }
      out.push(row);
    });
  }
  out.sort(function (a, b) { return _byClass_(a.cls, b.cls) || (a.name || '').localeCompare(b.name || ''); });
  /* pupils in none of the classes (LEFT …) stay on the list, for the Students view; never as a class (7 Oct 2026) */
  var cset = {}; out.forEach(function (s) { if (s.cls && !_isLeftClass_(s.cls)) cset[s.cls] = 1; });
  return { generatedAt: new Date().toISOString(), students: out, classes: Object.keys(cset).sort(_byClass_), houses: _boardHouses_(seenHouses) };
}
/* ── Set homework, for teachers ─────────────────────────────────────────────
   The Set homework tab of the one teacher page (?page=homework opens on it). A teacher picks parts of labs — not whole labs —
   says who they are for and when they are due, and afterwards sees who has done them.

   WHY STATIONS RATHER THAN WHOLE LABS. The evidence on homework at secondary level is that SHORT,
   focused practice of something already taught is what works; quantity is not. A lab is 60–120
   questions, which is a fortnight's work, so setting one whole is the wrong unit. A station is 5–16
   questions, which is one evening. The picker therefore works in stations and shows the running
   question count, so the size of what is being set is visible before it is set.

   WHERE THE INFORMATION LIVES. One row per assignment in the "📚 Homework" tab — never one row per
   pupil, or a class of 25 across ten assignments would be 250 rows that immediately go stale.
   Completion is NEVER stored: it is recomputed from the lab tabs, which already hold every
   per-station score, each time the page or the summary asks. So the tab stays a summary a teacher
   can read by eye, and it can never disagree with the marks. One exception (19 Nov 2026, Daniel: a
   record of how they did the homework that work after the due date does not change): the hidden
   At due date column, written once at the due time (snapHomeworkAtDue), read only for "By the due date".

   THE ONE THING THIS CANNOT DO ALONE. The lab tabs record station IDS ("ileum-villi"), never names,
   and they only record a station a pupil actually reached. So the server cannot name a station, and
   cannot know how many questions a station a pupil skipped would have asked. Both come from the
   published station manifest (js/data/stations.json, built by tools/stations-manifest.mjs), fetched
   once and cached. Without it the page says so plainly rather than guessing. */

var T_HOMEWORK = '📚 Homework';
/* The reminder columns (1 Oct 2026) are at the END: Tidy up writes these headings by position and homeworkCreate appends
   a row by position, so a new column anywhere else would shift every column after it. */
var _HW_HEADERS_ = ['ID', 'Created', 'Teacher', 'Title', 'Who', 'What', 'Due', 'Spec', 'Course', 'CourseWork', 'Status', 'Reported', 'Group', 'Cohort',
                    'Remind', 'Reminder 1', 'Reminder 1 students', 'Reminder 2', 'Reminder 2 students',
                    'Starts',                  /* 2 Oct 2026: homework set for a later date; at the END, as the reminder columns are */
                    'Hidden',                  /* 7 Oct 2026: hidden from the Set homework list (homeworkHide); at the END too */
                    'At due date'];            /* 19 Nov 2026: what each pupil had done when it fell due (snapHomeworkAtDue); at the END */

function _hwColDefs_() {
  return [
    { h:'ID',         w:104, note:'The code for this homework. The page finds it by this, and a Bio English link in a Classroom post carries it. Do not change it.' },
    { h:'Created',    w:132, fmt:'dd MMM, HH:mm', note:'When it was set.' },
    { h:'Teacher',    w:210, note:'Who set it. The summary goes to them.' },
    { h:'Title',      w:230, edit:true, note:'What the students see.' },
    { h:'Who',        w:150, note:'The class it was set for, or how many students.' },
    { h:'What',       w:330, note:'The parts of the labs that were set. Written out so you can read this tab on its own.' },
    { h:'Due',        w:132, fmt:'dd MMM, HH:mm', edit:true, note:'When it is due. Change it here and the summary waits for the new date. Type a date: anything else counts as no date, and the page says so.' },
    { h:'Spec',       w:300, hide:true, note:'What the page reads: which labs and stations, and who for. Do not edit.' },
    { h:'Course',     w:150, hide:true, note:'The Google Classroom course, once it has been posted there.' },
    { h:'CourseWork', w:150, hide:true, note:'The Google Classroom assignment, once it has been posted there.' },
    { h:'Status',     w:100, align:'center', list:['set', 'reported'], note:'set — still waiting.\nreported — the summary has been emailed.' },
    { h:'Reported',   w:132, fmt:'dd MMM, HH:mm', note:'When the summary was emailed.' },
    { h:'Group',      w:110, hide:true, note:'The same code on several rows means they were set in one go — the same practice for more than one class, each with its own date.' },
    { h:'Cohort',     w:90, align:'center', fmt:'0', note:'The graduation year this was set for. Written once, so it still says who it belonged to long after they have left — so old homework can be tidied away safely later. Nothing removes a row on its own.' },
    { h:'Remind',     w:90, align:'center', edit:true, list:['on', 'off'], note:'on — the students who have not finished get two reminders in Google Classroom, which only they can see: when 70% and when 85% of the time from setting to due has passed (about 2 days and 1 day before a week’s homework). None between 22:00 and 07:00, none after the due time, and only for homework posted in Classroom.\noff (or empty) — no reminders.' },
    { h:'Reminder 1', w:132, fmt:'dd MMM, HH:mm', note:'When the first reminder went, or was tried or skipped. A reminder is never posted twice.' },
    { h:'Reminder 1 students', w:150, note:'How many students the first reminder went to (no names are kept), or why it was not posted.' },
    { h:'Reminder 2', w:132, fmt:'dd MMM, HH:mm', note:'When the second reminder went, or was tried or skipped.' },
    { h:'Reminder 2 students', w:150, note:'How many students the second reminder went to (no names are kept), or why it was not posted.' },
    { h:'Starts',     w:132, fmt:'dd MMM, HH:mm', note:'When the students get it, for homework set for a later date. Empty — they got it when it was set.\nBefore this time they see nothing: Google Classroom holds its post until then, and the labs do not show it. Do not change it here: the post in Google Classroom keeps the time it was given.' },
    { h:'Hidden',     w:132, fmt:'dd MMM, HH:mm', note:'When it was hidden from the Set homework list (its Archive, after the due date). Hidden homework still counts: it stays in ⏱️ Homework habits and in every student’s record, and students see it as before. Only a date here hides it. Empty — it is listed. Press “Show it again” on the list, or clear this cell, to list it again.' },
    { h:'At due date', w:150, hide:true, note:'What each student had done of this homework at its due time, written once, a minute after it (questions done, of how many). Their “By the due date” on My assessments and on Homework analysis reads it; work done after the due time never changes it. Changing the due date makes a new one at the new time. Not marks. Do not edit.' }
  ];
}
function _ensureHomeworkTab_() {
  var ss = _ss_(), sh = ss.getSheetByName(T_HOMEWORK);
  if (!sh) {
    sh = ss.insertSheet(T_HOMEWORK);
    sh.getRange(1, 1, 1, _HW_HEADERS_.length).setValues([_HW_HEADERS_]);
    _dress2_(sh, _hwColDefs_(), { tab:'#F59E0B' });
  }
  return sh;
}
/* A tab made before the reminder columns (1 Oct 2026) stops at Cohort, and Tidy up had cut its spare columns away, so a
   row of 19 values, or a reminder written in column 19, would fall outside the sheet. Widen it, and write each missing
   heading into its own EMPTY heading cell only (never over something typed there); the next Tidy up dresses them.
   One heading read; nothing moves. Called before every write that reaches the new columns. */
function _hwWiden_(sh) {
  var n = _HW_HEADERS_.length, defs = _hwColDefs_();
  if (sh.getMaxColumns() < n) sh.insertColumnsAfter(sh.getMaxColumns(), n - sh.getMaxColumns());
  var have = sh.getRange(1, 1, 1, n).getValues()[0]
               .map(function (x) { return String(x == null ? '' : x).replace(/^\u270e\s*/, '').trim(); });
  for (var i = 0; i < n; i++) {
    if (have.indexOf(_HW_HEADERS_[i]) >= 0 || have[i] !== '') continue;
    sh.getRange(1, i + 1).setValue((defs[i] && defs[i].edit ? '\u270e ' : '') + _HW_HEADERS_[i]);
  }
}

/* The hub's own address, kept the way the other addresses are. Only used to read the public
   station manifest — names and counts, nothing personal. */
function _hubUrl_() {
  var u = String(_keptSetting_(HUB_URL, 'HUB_URL') || '').trim().replace(/\/+$/, '');
  return /^https:\/\/[^\s"'<>]+$/i.test(u) ? u : '';
}
function _manifest_() {
  var hub = _hubUrl_(); if (!hub) return null;
  var cache = null;
  try { cache = CacheService.getScriptCache(); } catch (e) {}
  /* Key the cache on the site's own publish stamp. Publishing a rebuilt manifest changes the
     stamp, the key misses, and the new stations appear at once instead of up to six hours later —
     during which the page would have called a brand-new station "no longer in the lab". */
  var stamp = cache ? (cache.get('HUB_STAMP') || '') : '';
  if (!stamp) {
    try {
      var vr = UrlFetchApp.fetch(hub + '/version.txt', { muteHttpExceptions:true, followRedirects:true });
      if (vr.getResponseCode() === 200) stamp = String(vr.getContentText()).trim().slice(0, 20);
    } catch (e) {}
    if (cache && stamp) { try { cache.put('HUB_STAMP', stamp, 600); } catch (e) {} }
  }
  var KEY = 'STATIONS_MANIFEST_' + (stamp || 'none');
  if (cache) { var hit = cache.get(KEY); if (hit) { try { return JSON.parse(hit); } catch (e) {} } }
  var txt = '';
  try {
    var res = UrlFetchApp.fetch(hub + '/js/data/stations.json', { muteHttpExceptions:true, followRedirects:true });
    if (res.getResponseCode() !== 200) return null;
    txt = res.getContentText();
  } catch (e) { return null; }
  var m = null; try { m = JSON.parse(txt); } catch (e) { return null; }
  if (!m || !m.labs) return null;
  if (cache) { try { cache.put(KEY, txt, 21600); } catch (e) {} }   /* six hours, the cache's maximum */
  return m;
}

/* Who is asking: the active user, if they are a teacher on the list, else ''. On the school-only deployment
   Google has already proved who they are, and google.script.run calls from the page arrive with the same
   active user. Every read and write the teacher page makes checks this (uiData, homeworkCreate, homeworkDelete,
   homeworkTopics, homeworkRemind, homeworkChangeDue, homeworkAddPupils, homeworkHide, studentMove, studentAccommodation,
   studentRelease, cohortArchiveStart and cohortArchiveStop, which also ask for the analysis website's 👥 list). */
function _hwCaller_() {
  var email = '';
  try { email = _cleanEmail_(Session.getActiveUser().getEmail()); } catch (e) {}
  return email && _isTeacher_(email) ? email : '';
}

/* The school's clock. "Due the 25th" must mean the end of the 25th HERE — not in whatever zone the
   script project sits in, nor the teacher's browser. Before this, the page sent a naive
   "…T23:59:00", the server parsed it in the PROJECT's zone, and the browser rendered it back in its
   OWN: a date could show a day early or late and be called overdue on the wrong day. Now every
   decision about a due date is made in this one zone, and the page is sent the words and the
   verdict rather than a timestamp to re-interpret.
   Read ONCE per execution, like the handle it comes from (_ss_): ⏱️ Homework habits asked it about twice per
   pupil per homework, each a call to the spreadsheet (2 Oct 2026, Daniel: the teacher pages are slow to open).
   It is kept with the handle it was read from, so a new handle reads it again. */
var _TZ_MEMO = null;
function _tz_() {
  try {
    var ss = _ss_();
    if (_TZ_MEMO && _TZ_MEMO.ss === ss) return _TZ_MEMO.tz;
    var tz = ss.getSpreadsheetTimeZone() || Session.getScriptTimeZone();
    _TZ_MEMO = { ss: ss, tz: tz };
    return tz;
  }
  catch (e) { try { return Session.getScriptTimeZone(); } catch (e2) { return 'Etc/UTC'; } }
}
function _dueFrom_(v, t) {
  var d = String(v == null ? '' : v).trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return null;
  /* A time, when the teacher gave one (29 Sep 2026: "you cannot set the due time"), is that time on that day HERE.
     No time keeps the meaning it always had: the end of the day. */
  var hms = _hwTime_(t) || '23:59:59';
  try { return Utilities.parseDate(d + ' ' + hms, _tz_(), 'yyyy-MM-dd HH:mm:ss'); } catch (e) { return null; }
}
/* Homework set for a later date (Daniel, 2 Oct 2026: "when you set homework, you can schedule it for a specific date"):
   the start, a plain yyyy-mm-dd and a time when one was typed, read HERE as the due date is. No time = 08:00, the
   start of the school day (never the night: the reminders keep quiet from 22:00 to 07:00 for the same reason). */
var HW_START_TIME = '08:00:00';
function _startFrom_(v, t) {
  var d = String(v == null ? '' : v).trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return null;
  try { return Utilities.parseDate(d + ' ' + (_hwTime_(t) || HW_START_TIME), _tz_(), 'yyyy-MM-dd HH:mm:ss'); } catch (e) { return null; }
}
/* "8:05" or "08:05" (what a time box sends) as "08:05:00"; '' for anything else, blank included. */
function _hwTime_(t) {
  var m = String(t == null ? '' : t).trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m || +m[1] > 23 || +m[2] > 59) return '';
  return ('0' + m[1]).slice(-2) + ':' + m[2] + ':00';
}
/* A due date in words, in the school's zone: "3 Oct", or "3 Oct, 08:00" when a time was set. The end of the day
   (23:59, the meaning of a date with no time) is written as the day alone, as it always was. */
function _hwDueText_(ms) {
  var d = new Date(ms), tz = _tz_(), day = Utilities.formatDate(d, tz, 'd MMM'), hm = '';
  try { hm = String(Utilities.formatDate(d, tz, 'HH:mm')); } catch (e) { hm = ''; }
  return /^\d\d:\d\d$/.test(hm) && hm !== '23:59' ? day + ', ' + hm : day;
}
/* A cell's instant in ms, or 0 when it holds nothing that reads as a date. Due is the teacher's to edit in the tab,
   and text such as "next Friday" made new Date(…).toISOString() throw: one such cell broke the homework page, every
   rostered pupil's Bio English list and the morning email (labs-script-003, 30 Sep 2026). */
function _hwMs_(v) {
  if (v === null || v === undefined || v === '') return 0;
  var t = 0;
  try { t = new Date(v).getTime(); } catch (e) { t = 0; }
  return (t && !isNaN(t)) ? t : 0;
}
function _hwIso_(v) { var t = _hwMs_(v); return t ? new Date(t).toISOString() : null; }
/* A real date in a cell (the sheet hands one back as a Date), never words or a number that new Date() would also read. */
function _hwIsDate_(v) { return Object.prototype.toString.call(v) === '[object Date]' && !isNaN(v.getTime()); }
/* The cohort a piece of homework belongs to, decided when it is set and never recomputed: by the
   time it is old enough to tidy away, the pupils have left and the roster can no longer say. */
function _hwCohortOf_(cls, emails, roster, now) {
  if (cls) { var c = _classCohort_(cls, now); return c ? c.grad : ''; }
  var grads = {}, byEmail = {};
  roster.forEach(function (p) { byEmail[p.email] = p; });
  (emails || []).forEach(function (e) {
    var p = byEmail[e];
    if (p && p.cohort) grads[p.cohort.grad] = 1;
  });
  var ks = Object.keys(grads);
  return ks.length === 1 ? Number(ks[0]) : '';    /* mixed or unknown: left blank (nothing tidies old homework away yet) */
}
function _hwId_(taken) {
  var s = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';                  /* no I/O/0/1 — these get read aloud */
  var out = '';
  for (var t = 0; t < 40; t++) {
    out = 'HW-';
    for (var i = 0; i < 5; i++) out += s.charAt(Math.floor(Math.random() * s.length));
    if (!taken || !taken[out]) return out;                     /* five random letters collide eventually */
  }
  return out;
}

/* Every assignment, as objects. Read by header so a dressed "✎ Title" still matches. */
function _homeworkRows_() {
  var _nowMs_ = Date.now();
  var sh = _ensureHomeworkTab_();
  if (sh.getLastRow() < 2) return [];
  /* one header read, not one per column: _headerCol_ re-reads the whole row each time it is asked */
  var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0]
               .map(function (x) { return String(x == null ? '' : x).replace(/^\u270e\s*/, '').trim(); });
  var c = {}; _HW_HEADERS_.forEach(function (h, i) { var k = head.indexOf(h); c[h] = k >= 0 ? k + 1 : i + 1; });
  /* Hidden (7 Oct 2026) is read under its own heading only, never by position: on a tab from before it, that column may
     hold something a teacher typed, which must not hide homework */
  var hid = head.indexOf('Hidden');
  var adi = head.indexOf('At due date');                 /* 19 Nov 2026: by its heading only, as Hidden is */
  var v = sh.getRange(2, 1, sh.getLastRow() - 1, sh.getLastColumn()).getValues(), out = [];
  for (var i = 0; i < v.length; i++) {
    var r = v[i], id = String(r[c.ID - 1] || '').trim();
    if (!id) continue;
    var hv = hid >= 0 && hid < r.length ? r[hid] : '';
    var spec = {};
    try { spec = JSON.parse(String(r[c.Spec - 1] || '{}')) || {}; } catch (e) { spec = {}; }
    var due = r[c.Due - 1], dms = _hwMs_(due);
    /* set for a later date (2 Oct 2026): `from` is when the students got or get it (the start, else when it was set),
       which the reminders and Homework habits count from; `waiting` while that moment has not come: no student sees it */
    var cms = _hwMs_(r[c.Created - 1]), sms = c.Starts <= r.length ? _hwMs_(r[c.Starts - 1]) : 0;
    out.push({
      start: sms ? new Date(sms).toISOString() : null,
      startText: sms ? _hwWhen_(sms) : '',
      waiting: !!sms && sms > _nowMs_,
      from: (sms || cms) ? new Date(sms || cms).toISOString() : null,
      row: i + 2, id: id,
      group: String(r[c.Group - 1] || '').trim(),
      cohort: Number(r[c.Cohort - 1]) || '',
      setFor: spec.setFor || null,
      rule: spec.rule === HW_RULE80 ? HW_RULE80 : '',                  /* §hw80: the rule it was set with, for good */
      inCourse: Array.isArray(spec.inCourse) ? spec.inCourse : null,   /* who was in its Classroom course that day (6 Oct 2026) */
      created: _hwIso_(r[c.Created - 1]),
      teacher: _cleanEmail_(r[c.Teacher - 1]),
      title: String(r[c.Title - 1] || '').trim(),
      who: String(r[c.Who - 1] || '').trim(),
      what: String(r[c.What - 1] || '').trim(),
      due: dms ? new Date(dms).toISOString() : null,
      /* something typed in Due that is not a date: no date at all (never overdue, never emailed), and the page says so */
      dueBad: !dms && String(due == null ? '' : due).trim() !== '',
      /* worded and judged here, in the school's zone, so the browser never re-reads a timestamp */
      dueText: dms ? _hwDueText_(dms) : '',
      overdue: !!dms && dms < _nowMs_,
      soon: !!dms && dms >= _nowMs_ && (dms - _nowMs_) < 3 * 24 * 3600 * 1000,
      targets: spec.targets || {}, tasks: spec.tasks || [],
      course: String(r[c.Course - 1] || '').trim(),
      courseWork: String(r[c.CourseWork - 1] || '').trim(),
      status: String(r[c.Status - 1] || 'set').trim(),
      reported: _hwIso_(r[c.Reported - 1]),
      /* the reminders (1 Oct 2026): the switch, and what became of each one. Empty is off, so homework set before the
         reminders existed never starts posting on its own. */
      remindOn: String(r[c.Remind - 1] == null ? '' : r[c.Remind - 1]).trim().toLowerCase() === 'on',
      rem: [1, 2].map(function (k) {
        var said = r[c['Reminder ' + k + ' students'] - 1];
        return { at: _hwIso_(r[c['Reminder ' + k] - 1]), said: (said === '' || said == null) ? '' : String(said).trim() };
      }),
      /* hidden from the Set homework list (7 Oct 2026). Only that list reads it: everything else (the students' own list,
         ⏱️ Homework habits, the summary, the reminders) counts hidden homework as before. Only a date hides it, as
         homeworkHide writes one: words typed into that column (a tab from before it, tidied) never hide anything, so
         "Show it again", which empties the cell, is never offered for them. */
      hidden: _hwIsDate_(hv),
      hiddenAt: _hwIsDate_(hv) ? new Date(hv.getTime()).toISOString() : null,
      /* what each pupil had done at the due time (19 Nov 2026): { D the due time it was written for, T when, p { email: [done,
         of] } }, or null. Only "By the due date" reads it, and only while D is still the due time. */
      atDue: adi >= 0 && adi < r.length ? _hwAtDueParse_(r[adi]) : null
    });
  }
  return out;
}

/* Which pupils an assignment is for.
   Homework belongs to the pupils who were in the room the day it was set, wherever they go after (Daniel, 6 Oct 2026: a
   pupil who did it badly in class A and moves to class B keeps that result; "everything is ported"). They are `setFor`,
   the class on the Students tab that day, and, since 6 Oct 2026, `inCourse`: who was in its Google Classroom course that
   day, so a pupil the Students tab did not have yet (an import that stopped part way: Daniel's 11C) is in it once
   imported. A pupil who joins the class later, or moves into it, is NOT in it: "any previous homework should not be
   accounted for" (Daniel, 6 Oct 2026); only homework set after they came. The teacher can still count a pupil in
   (homeworkAddPupils) when they were in the class that day all along. Homework set for chosen pupils never gains anybody.
   Older rows, written before `setFor` was recorded, fall back to the live class. */
function _hwPupils_(hw, roster) {
  var want = {}, byEmail = {};
  roster.forEach(function (p) { byEmail[p.email] = p; });
  if (hw.setFor) {                      /* empty means nobody, not "work it out again" */
    var kept = [], seen = {};
    hw.setFor.forEach(function (e) { if (byEmail[e] && !seen[e]) { seen[e] = 1; kept.push(byEmail[e]); } });
    /* in its Classroom course that day AND in its class now: a pupil the Students tab puts in another class (moved, a course
       split into two classes, a TEST account in the course) is not taken in by the course (the audit, 7 Oct 2026) */
    var hcls = String((hw.targets && hw.targets.cls) || '').trim().toUpperCase();
    (hw.inCourse || []).forEach(function (e) { if (byEmail[e] && !seen[e] && hcls && byEmail[e].cls === hcls) { seen[e] = 1; kept.push(byEmail[e]); } });
    return kept.sort(function (a, b) {
      return _byClass_(a.cls, b.cls) || (a.name || '').localeCompare(b.name || '');
    });
  }
  (hw.targets.emails || []).forEach(function (e) { e = _cleanEmail_(e); if (byEmail[e]) want[e] = 1; });
  var cls = String(hw.targets.cls || '').trim().toUpperCase();
  if (cls) roster.forEach(function (p) { if (p.cls === cls && _hwSameCohort_(hw, cls)) want[p.email] = 1; });   /* not last year's 10A */
  return Object.keys(want).map(function (e) { return byEmail[e]; })
    .sort(function (a, b) { return _byClass_(a.cls, b.cls) || (a.name || '').localeCompare(b.name || ''); });
}

/* Read each lab tab ONCE, however many assignments reference it. Keyed by pupil email. */
function _hwLabIndex_(labIds, need) {
  var ss = _ss_(), out = {};
  labIds.forEach(function (id) {
    if (id in out) return;
    if (id === ENGLISH_ID) { out[id] = _englishIndex_(need); return; }
    if (id === WRITEUP_ID) { out[id] = _writeupIndex_(need); return; }
    var lab = null;
    LABS.forEach(function (l) { if (l.id === id) lab = l; });
    var sh = lab ? ss.getSheetByName(lab.name) : null;
    /* null = the lab or its tab has gone; {} = it is there and nobody has saved anything. The two must
       not look the same, or a vanished lab would score every pupil nought as though they idled. */
    if (!sh) { out[id] = null; return; }
    if (sh.getLastRow() < 2) { out[id] = {}; return; }
    var n = sh.getLastRow() - 1, map = {};
    /* §hw80: read on to Rounds, so the scorer can read each station's rounds and their moments (parsed only when asked) */
    /* (the headings ride along in the same read: Rounds is ours only under its own heading, as _roundsColOk_ asks) */
    var w = Math.max(LAB_EMAIL, Math.min(LAB_ROUNDS, sh.getMaxColumns()));
    var v = sh.getRange(1, 1, n + 1, w).getValues(), head = v.shift();
    var rok = w >= LAB_ROUNDS && String(head[LAB_ROUNDS - 1]).replace(/[^a-z]/gi, '').toLowerCase() === 'rounds';
    for (var i = 0; i < n; i++) {
      var r = v[i], em = _cleanEmail_(r[LAB_EMAIL - 1]);
      if (!em) continue;
      /* Only the pupils some homework actually names. Parsing every station string on a tab that
         has years of leavers on it is what would reach the six-minute limit first. */
      if (need && !need[em]) continue;
      /* _parseStations_ calls the first field "name", but the lab writes station IDS there. */
      var byId = {};
      _parseStations_(r[13]).forEach(function (s) { byId[s.name] = s; });
      map[em] = { byId: byId, at: r[10] ? new Date(r[10]).getTime() : 0,
                  raw: { here: w >= LAB_SNAP ? r[LAB_SNAP - 1] : '', first: w >= LAB_FIRST ? r[LAB_FIRST - 1] : '',
                         times: w >= LAB_TIMES ? r[LAB_TIMES - 1] : '', rounds: rok ? r[LAB_ROUNDS - 1] : '' } };
    }
    out[id] = map;
  });
  return out;
}

/* ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
   §hw80 — WHEN A LAB HOMEWORK COUNTS AS DONE (Daniel, 4 Dec 2026)
   His rule: a homework station is done when "every question [is] tried" and "at least 80% of the questions should be
   correct" at the FIRST check of a round. Under 80%: another round, which opens the NEXT day, not the same evening ("a
   lot of the students will complain, but I don't care"). At most three rounds: after a third round under 80% the teacher
   page says "needs help". Pupils are told the rule before they start and get a summary at the end of the station's
   Practise tab. It applies only to homework SET after the change; homework set before may only improve.
   How it is read here (put to him in the plan of 4 Dec 2026; none refused):
     • a ROUND is one time through a station's questions (labs-shared/engine/sync.js; the Rounds column). Its letters say,
       question by question, f right at the first check · 1 right after more checks · t tried · 0 not tried; "Start this
       station again" begins the next round, and the letters start again with it;
     • 80% is a number of questions, rounded up (_hw80Need_): 5 of 6, 8 of 9, 8 of 10;
     • "the next day" begins at 06:00, the school's zone (HW80_OPEN_MIN; _hw80Opens_): the end of his own night window
       (HW_NIGHT_TO) and of the boarders' window, so the rule never asks for work in either. This script's clock decides
       (when the save arrived), never the pupil's computer;
     • every round counts, and a round must be finished before the next begins: a round left with questions not tried
       counts as a round under 80% once the next one begins. A round begun before it was open does not count either way
       (the lab pages do not offer it; a page from before the change could);
     • rounds finished before the homework was set never count against the three, and a round that passed then makes the
       station done at once ("done before it was set", as before). A pass is never lost: rounds folded together
       (RND_KEPT) read as one round, a pass under an older version of the station counts, and where no rounds were
       kept the first round's letters are read;
     • a pass after the third round still makes the station done (decided 4 Dec 2026: it can only help a pupil); the
       next round opens the next day each time;
     • Bio English sets and Write-Up parts keep their rule (they keep no rounds).
   WHICH HOMEWORK. homeworkCreate writes rule: "r80" into the homework's Spec, so a homework is under the rule it was set
   with for good (never worked out from a date). Homework without it keeps the rule of 29 Sep 2026 (every question right,
   the best in any round), and may only IMPROVE: a station where a kept round passes counts as done (his words: "a past
   not done may become done … a past done never becomes not done"; memory never-penalise-finished-work).
   THE NUMBERS every reader shares (_hwScoreOne_): under the rule a station that passed counts all its questions; one
   that has not counts the questions right at the first check in its best round, never all of them. So "done" is still
   done ≥ total everywhere (the lists, By the due date, the reminders, My assessments), and r80 beside it says the rest.
   WHEN. Station times gains two things per station (_stNext_): the moment a round first passed, and for the newest
   HW80_TIMES_KEPT rounds when each was begun and finished (when the save that showed it arrived; negative = at or before
   that save, as the other times). Rounds from before this was kept have no moment: they are read as "before the
   homework was set", so they never count against a pupil.
   ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════ */
var HW_RULE80 = 'r80';
var HW80_ROUNDS = 3;                 /* rounds under 80% before the teacher page says "needs help" */
var HW80_OPEN_MIN = 6 * 60;          /* a new round opens at 06:00, the school's zone */
var HW80_TIMES_KEPT = 12;            /* each station keeps the moments of its newest rounds */
/* the questions that must be right at the first check: 80% of n, rounded up (whole numbers: 4n/5 is exact) */
function _hw80Need_(n) { n = Math.floor(Number(n) || 0); return n > 0 ? Math.ceil(n * 4 / 5) : 0; }
/* one round's letters against a station of n questions: { f right at the first check, tried, full: every question tried, pass }.
   §qk (5 Dec 2026, Daniel: the Quick check "is kind of its own thing … only if that one is marked as done … the practice
   section … is considered complete"): `g`, the places of the station's Quick checks (the hub list's `gate`), stay out of
   the count, so f, tried, full and the 80% are of the other m questions, and the answer adds m and g (every Quick check
   right in this round, at any check). Without `g` the answer is exactly as before. labs-shared/engine/homework.js read()
   is the same function. */
function _hw80Read_(l, n, g) {
  l = String(l || ''); n = Math.floor(Number(n) || 0); g = g && g.length ? g : null;
  var f = 0, tried = 0, m = 0, ok = true;
  for (var i = 0; i < n; i++) {
    var c = l.charAt(i);
    if (g && g.indexOf(i) >= 0) { if (c !== 'f' && c !== '1') ok = false; continue; }
    m++; if (c === 'f') f++; if (c === 'f' || c === '1' || c === 't') tried++;
  }
  var full = m > 0 && tried >= m, o = { f: f, tried: tried, full: full, pass: full && f >= _hw80Need_(m) };
  if (g) { o.m = m; o.g = ok; }
  return o;
}
/* §qk: the Quick checks of a lab's stations, from the hub list (tools/stations-manifest.mjs writes `gate`, the places of a
   station's questions of type 'quick'): { station id: { sig, g } }. They count only under that fingerprint: an older
   version of the station had none there. */
function _hw80Gates_(man, labId) {
  var lm = man && man.labs ? man.labs[labId] : null, out = {};
  ((lm && lm.stations) || []).forEach(function (s) {
    if (s && s.id && s.gate && s.gate.length) out[s.id] = { sig: String(s.sig || ''), g: s.gate.map(function (x) { return Math.floor(Number(x)); }) };
  });
  return out;
}
/* What one lab row's kept rounds say, station by station: { id: { by: { fingerprint: { n, span, rounds: [{ r (its
   number, from round 1), k (rounds folded into it), f, tried, full, pass }] } }, letters: its first round or the round on
   the page passes, by the letters alone } }. `P` is a parsed Rounds cell (_rParse_); a station's questions are counted
   from its fingerprint ("<count>:<hash>"). No prototype: a station may be called "constructor". */
function _hw80Rounds_(P, first, here, G) {
  G = G || {};
  var out = Object.create(null);
  var st = function (id) { return out[id] || (out[id] = { by: Object.create(null), letters: false, g: false }); };
  var gOf = function (id, sig) { var x = G[id]; return x && x.sig === String(sig) ? x.g : null; };
  (P ? P.order : []).forEach(function (key) {
    var v = P.by[key], n = parseInt(v.sig, 10) || 0, at = 1, rounds = [], g = gOf(v.id, v.sig), seen = false;
    if (!n || !v.list.length) return;
    v.list.forEach(function (t) {
      var x = _rTok_(t), r = _hw80Read_(x.l, n, g), ok = !g || r.g || seen;
      /* §qk: a round whose other questions pass waits, still open, for its Quick check: it is finished, and passes, once the
         Quick check is right, in it or in an earlier round; only the other questions can make a round fail (p80: they pass) */
      rounds.push({ r: at, k: x.k, f: r.f, tried: r.tried, full: r.full && (!r.pass || ok), pass: r.pass && ok, p80: r.pass });
      if (g && r.g) seen = true;
      at += x.k;
    });
    if (seen) st(v.id).g = true;
    st(v.id).by[v.sig] = { n: n, span: at - 1, rounds: rounds };
  });
  [first, here].forEach(function (snap) {
    var H = _snapParse_(snap);
    H.order.forEach(function (id) {
      var x = H.by[id], g = gOf(id, x.sig), r = _hw80Read_(x.q, parseInt(x.sig, 10) || 0, g);
      if (g && r.g) st(id).g = true;
      if (r.pass && (!g || r.g || st(id).g)) st(id).letters = true;
    });
  });
  return out;
}
/* a round that passes, under any version of the station (or by its letters): the lenient reading, for homework set
   before the rule and for "when did it first pass" */
function _hw80PassAny_(F) {
  if (!F) return false;
  if (F.letters) return true;
  for (var sig in F.by) { var a = F.by[sig].rounds; for (var i = 0; i < a.length; i++) if (a[i].pass) return true; }
  return false;
}
/* a pass the verdict cannot see: under another version of the station than `sig`, or, when no rounds are kept under
   `sig`, by the letters */
function _hw80PassOther_(F, sig) {
  if (!F) return false;
  if (F.letters && !F.by[sig]) return true;
  for (var s in F.by) { if (s === sig) continue; var a = F.by[s].rounds; for (var i = 0; i < a.length; i++) if (a[i].pass) return true; }
  return false;
}
/* 06:00 in the school's zone, the first one after `ms` (a round that ends at 23:40 opens the next at 06:00, six hours
   and twenty minutes on; one that ends at 07:00, the next morning). The day's own offset is read as _hwLocal_ reads it. */
var _HW80_Z_ = {};
function _hw80Opens_(ms) {
  _hwLocal_(ms, _HW80_Z_);
  var off = _HW80_Z_[Math.floor(ms / 864e5)] || 0, L = ms + off;
  var six = Math.floor(L / 864e5) * 864e5 + HW80_OPEN_MIN * 6e4;
  if (L >= six) six += 864e5;
  return six - off;
}
/* One station under the rule. `rounds`: its kept rounds under the hub list's fingerprint, oldest first, the last one the
   round on the page (_hw80Rounds_); `T`: { round number: [begun, finished] } (_hw80TimesOf_); `S`: the moment the homework
   was set. Returns { state, used, opens, help, f, best, need, n, tried, go, full }:
     state   done · round (a round that counts is being answered) · again (the next round has to be started: from `opens`,
             0 = now) · none (nothing of this homework answered yet)
     used    rounds of this homework finished under 80%;  help: used ≥ HW80_ROUNDS and not done
     f       right at the first check in the round being answered, else in the last round under 80% (null: none)
     best    the most right at the first check in any round that counts (what the count shows until it passes)
     go, full  the number of the round on the page as the records have it, and whether every question in it is tried
   It asks no clock: a reader compares `opens` with its own now. */
function _hw80Verdict_(n, rounds, T, S) {
  n = Math.floor(Number(n) || 0); rounds = rounds || []; T = T || {};
  var used = 0, opens = 0, best = 0, pass = false, live = null, lastF = null, tried = false;
  for (var i = 0; i < rounds.length && !pass; i++) {
    var x = rounds[i], isLast = i === rounds.length - 1;
    if (x.k > 1) { if (x.pass) pass = true; continue; }       /* rounds folded together: their moments are not kept */
    var tm = T[x.r] || [0, 0], b = Number(tm[0]) || 0, c = Number(tm[1]) || 0;
    var nx = isLast ? null : (T[rounds[i + 1].r] || [0, 0]);
    var end = x.full ? c : (nx ? Number(nx[0]) || 0 : 0);     /* a round left unfinished ended when the next one began */
    var early = !!opens && b > 0 && b < opens;                /* begun before it was open */
    if (isLast && !x.full) {                                  /* the round on the page, still being answered */
      live = { f: x.f, tried: x.tried > 0, counts: !early };
      if (!early) { best = Math.max(best, x.f); if (x.tried) tried = true; }
      break;
    }
    if (!(end > 0 && (!S || end >= S))) { if (x.pass) pass = true; continue; }   /* before it was set, or no moment kept */
    if (early) continue;
    if (x.pass) { pass = true; break; }
    if (!x.tried) continue;                                   /* left with nothing answered: no round at all */
    used++; opens = _hw80Opens_(end); best = Math.max(best, x.f); lastF = x.f; tried = true;
  }
  var lastR = rounds.length ? rounds[rounds.length - 1] : null, state;
  if (pass) state = 'done';
  else if (live && live.counts) state = (live.tried || used) ? 'round' : 'none';
  else if (live || used) state = 'again';
  else state = (lastR && lastR.tried) ? 'again' : 'none';     /* the page holds a round from before it was set */
  return { state: state, used: used, opens: state === 'again' ? opens : 0, help: !pass && used >= HW80_ROUNDS,
           f: pass ? null : (live && live.counts ? live.f : lastF), best: best, need: _hw80Need_(n), n: n, tried: tried,
           go: lastR ? lastR.r + lastR.k - 1 : 0, full: !!(lastR && lastR.full) };
}
/* a station's round moments under one fingerprint, from its Station times entry ([tried, done, passed, [fingerprint,
   [round, begun, finished] …]]): { round: [begun, finished] } */
function _hw80TimesOf_(entry, sig) {
  var R = entry && entry[3], out = {};
  if (R && R[0] === sig) R.slice(1).forEach(function (t) { out[t[0]] = [t[1], t[2]]; });
  return out;
}
/* the fourth part of a Station times entry, read back: null unless it is what this script writes */
function _hw80TimesIn_(v) {
  if (!Array.isArray(v) || typeof v[0] !== 'string' || !v[0] || v[0].length > 60) return null;
  var out = [v[0]];
  v.slice(1, 1 + 2 * HW80_TIMES_KEPT).forEach(function (t) {
    if (!Array.isArray(t)) return;
    var k = Math.floor(Number(t[0]) || 0), b = Number(t[1]) || 0, c = Number(t[2]) || 0;
    if (k >= 1 && k <= 99999 && isFinite(b) && isFinite(c)) out.push([k, b, c]);
  });
  return out;
}
/* the same part after a save: `m` is { sig, rounds: [{ r, full, was: it was there before this save, wasFull }] } (_hw80More_).
   A moment once written is never changed; a station under a new fingerprint starts its list again (other questions). */
function _hw80TimesNext_(R, m, now) {
  var by = {}, out = [m.sig];
  if (R && R[0] === m.sig) R.slice(1).forEach(function (t) { by[t[0]] = [t[0], t[1], t[2]]; });
  m.rounds.forEach(function (x) {
    var t = by[x.r] || (by[x.r] = [x.r, x.was ? -now : now, 0]);
    if (x.full && !t[2]) t[2] = x.wasFull ? -now : now;
  });
  Object.keys(by).map(Number).sort(function (a, b) { return a - b; }).slice(-HW80_TIMES_KEPT).forEach(function (k) { out.push(by[k]); });
  return out;
}
/* What a save changed, for the times: `B` the row's rounds before it and `A` after it (_hw80Rounds_), `current` the
   fingerprint of each station the save named. { id: { pass, passBefore, sig, rounds: [{ r, full, was, wasFull }] } } */
function _hw80More_(B, A, current) {
  var out = {};
  Object.keys(A).forEach(function (id) {
    var a = A[id], b = B[id] || null, sig = current ? current[id] : null;
    var o = { pass: _hw80PassAny_(a), passBefore: _hw80PassAny_(b), sig: '', rounds: [] };
    if (sig != null && a.by[sig]) {
      var wb = b && b.by[sig] ? b.by[sig] : null, was = {};
      if (wb) wb.rounds.forEach(function (x) { if (x.k === 1) was[x.r] = x; });
      o.sig = String(sig);
      a.by[sig].rounds.forEach(function (x) {
        if (x.k !== 1) return;
        o.rounds.push({ r: x.r, full: x.full, was: !!wb && x.r <= wb.span, wasFull: !!(was[x.r] && was[x.r].full) });
      });
    }
    out[id] = o;
  });
  return out;
}
/* a lab row of _hwLabIndex_, its rounds and times read once: { R: _hw80Rounds_, T: the times cell }. A row built by hand
   (the times' own "done", _stLabState_) carries no cells: nothing kept, so the older rule alone decides there. */
function _hw80Of_(rec, G) {
  if (rec.h80) return rec.h80;
  var raw = rec.raw || null;
  rec.h80 = raw ? { R: _hw80Rounds_(_rParse_(raw.rounds), raw.first, raw.here, G), T: _stParse_(raw.times) }
                : { R: Object.create(null), T: {} };
  return rec.h80;
}
/* one part of a homework as a homework of its own, under the same rule and set at the same moment: how each station is
   scored alone (the labs' colours, My assessments' parts, the times) */
function _hwPart_(hw, labId, sid) {
  return { tasks: [{ labId: labId, stationIds: [sid] }], rule: hw.rule || '', from: hw.from || null, created: hw.created || null };
}
/* a part's first try and its finish from its times entry, by the homework's rule: under the rule of 4 Dec 2026 a lab
   station is finished when a round first passed; before it, when every question was first right, or, where that never
   came, when a round first passed (such homework may only improve) */
function _hwPartTimes_(p, rule, labId) {
  p = p || [0, 0];
  var lab = labId !== ENGLISH_ID && labId !== WRITEUP_ID, pass = lab ? Number(p[2]) || 0 : 0;
  return [Number(p[0]) || 0, (rule === HW_RULE80 && lab) ? pass : ((Number(p[1]) || 0) || pass)];
}
/* a homework's stations under the rule, summed: { st: each one ({ lab, id, state, used, opens, help, f, need, n, go,
   full }), help: one of them needs help, wait: every station still to do waits for its next round: the first moment one
   opens (0: something can be answered now) } */
function _hw80Sum_(parts) {
  var help = false, wait = 0, can = false;
  parts.forEach(function (p) {
    if (p.state === 'done') return;
    if (p.help) help = true;
    if (p.state === 'again' && p.opens > 0) { if (!wait || p.opens < wait) wait = p.opens; }
    else can = true;
  });
  return { st: parts.map(function (p) { var o = { lab: p.lab, id: p.id, state: p.state, used: p.used, opens: p.opens, help: p.help,
                                                 f: p.f, need: p.need, n: p.n, go: p.go, full: p.full };
                                        if (p.g) { o.g = p.g; o.q = p.q; }                 /* §qk */
                                        return o; }),
           help: help, wait: can ? 0 : wait };
}
/* "Thu 5 Dec, 06:00": a round's opening, in the school's zone, for a teacher */
function _hw80When_(ms) { return ms ? HW_DAY3[_hwLocal_(ms, _HW80_Z_).dow] + ' ' + _hwWhen_(ms) : ''; }
/* a pupil's standing in one homework under the rule, for a teacher's list: help · wait (nothing can be answered until a
   round opens) · '' */
function _hw80Flag_(s, now) {
  if (!s || !s.r80 || s.state === 'done') return '';
  return s.r80.help ? 'help' : (s.r80.wait > now ? 'wait' : '');
}
/* the rule in the pupil's words, said once on My assessments' Homework tab (the lab pages say it in their own note) */
var HW80_PUPIL_RULE = 'A station is done when you have answered every question and at least 80% of your answers were right at your first try. If your score is under 80%, do another round: a new round opens at 06:00 on the next day. You have three rounds.';
/* One station under the rule, in the pupil's words, for My assessments (the lab pages word their own, in the pupil's own
   clock: labs-shared/engine/homework.js). '' when there is nothing to add: done, or not started. `v` is one entry of
   r80.st. Plain words for EAL readers; the opening time is the school's. */
function _hw80PupilSays_(v, now) {
  if (!v || v.state === 'done' || v.state === 'none') return '';
  var next = v.used + 1, qk = v.q === 'todo' ? ' Pass the Quick check too.' : '';
  if (v.state === 'round' && v.q === 'last') return 'Your answers are enough. Now pass the Quick check to finish this station.';
  if (v.state === 'round') return 'You are in round ' + next + '. Answer every question to finish the round.' + qk;
  if (!v.used) return 'You answered this station before your teacher set the homework. Start the station again: that is round 1.';
  var said = v.help ? 'You have used ' + v.used + ' rounds. Ask your teacher for help.'
                    : 'Round ' + v.used + ': ' + (v.f == null ? 'under 80%' : v.f + ' of ' + v.n) + ' right at the first try. You need ' + v.need + '.';
  return said + (v.opens > now ? ' Round ' + next + ' opens on ' + _hwDueWords_(v.opens) + '.'
                               : ' Round ' + next + ' is open: start the station again.') + qk;
}

/* One pupil, one assignment. The denominator comes from the MANIFEST, never from the pupil's own
   row: a station they never opened does not appear there at all, and would otherwise silently
   vanish instead of counting as nothing done. A station the lab no longer has is named, not
   scored — quietly counting it zero would accuse a pupil who did the work.
   §hw80 (4 Dec 2026): a homework whose Spec carries rule "r80" is scored by that rule at its lab stations (r80 beside the
   numbers says where the rounds stand); any other homework keeps the count of best-ever right answers, and may only
   improve: a station where a kept round passes counts whole. */
function _hwScoreOne_(hw, email, index, man) {
  var done = 0, total = 0, missing = [], last = 0, checks = 0;
  /* §hw80: the rule this homework was set with, and the moment it was set (rounds before it never count against a pupil) */
  var rule = hw.rule === HW_RULE80, S = rule ? _hwMs_(hw.from || hw.created) : 0, parts = [], began = false;
  hw.tasks.forEach(function (t) {
    var lm = man && man.labs ? man.labs[t.labId] : null;
    var known = {};
    if (lm) (lm.stations || []).forEach(function (s) { known[s.id] = s; });
    var idx = index[t.labId];
    if (idx === null || idx === undefined) {
      /* the lab's tab is gone: name what cannot be marked instead of scoring it nought */
      (t.stationIds || []).forEach(function (sid) { if (missing.indexOf(sid) < 0) missing.push(sid); });
      return;
    }
    var rec = idx[email] || null;
    if (rec && rec.at > last) last = rec.at;
    var isLab = t.labId !== ENGLISH_ID && t.labId !== WRITEUP_ID, G = isLab ? _hw80Gates_(man, t.labId) : {}, H = isLab && rec ? _hw80Of_(rec, G) : null;
    (t.stationIds || []).forEach(function (sid) {
      var k = known[sid];
      if (!k) { if (missing.indexOf(sid) < 0) missing.push(sid); return; }
      total += k.questions;
      var got = rec ? rec.byId[sid] : null, d0 = got ? Math.min(got.done, k.questions) : 0, F = H ? H.R[sid] : null;
      if (got) checks += Number(got.checks) || 0;
      if (rule && isLab) {
        /* the rule of 4 Dec 2026: the rounds under the hub list's fingerprint decide; a pass that cannot be placed in
           time (another version of the station, or letters with no rounds kept) counts as done before it was set */
        var sig = String(k.sig || ''), gi = G[sid] && G[sid].sig === sig ? G[sid].g : null, R = F && F.by[sig] ? F.by[sig].rounds : [];
        /* §qk: the 80% is of the questions that are not a Quick check; the Quick check must be passed as well (q: done · last,
           only the Quick check is left · todo) */
        var v = _hw80Verdict_(k.questions - (gi ? gi.length : 0), R, H ? _hw80TimesOf_(H.T[sid], sig) : {}, S);
        if (v.state !== 'done' && _hw80PassOther_(F, sig)) { v.state = 'done'; v.help = false; v.opens = 0; v.f = null; }
        if (gi) { var lr = R.length ? R[R.length - 1] : null; v.g = gi; v.q = (v.state === 'done' || (F && F.g)) ? 'done' : (lr && lr.p80 ? 'last' : 'todo'); }
        v.lab = t.labId; v.id = sid;
        parts.push(v);
        if (v.tried) began = true;
        done += v.state === 'done' ? k.questions : Math.min(Math.max(0, k.questions - 1), v.best);
        return;
      }
      /* homework set before the rule may only improve: a station where a kept round passes counts whole */
      done += (isLab && d0 < k.questions && _hw80PassAny_(F)) ? k.questions : d0;
    });
  });
  var out80 = rule ? _hw80Sum_(parts) : null;
  return {
    r80: out80,
    done: done, total: total,
    pct: total ? Math.round(1000 * done / total) / 10 : 0,
    state: (total && done >= total) ? 'done' : (done > 0 ? 'partly' : 'none'),
    /* tried (14 Oct 2026; Daniel, of a pupil shown "not started" who had answered: "a pupil who tried and got everything
       wrong also shows not started … I need to be able to differentiate this"): answers checked at a set station, none right
       yet. Beside the state, never in it: the state stays the rule the labs' own colours and the reminders share
       (labs-shared/engine/homework.test.js runs this function, from the whole script since 4 Dec 2026); only the homework list and its email say "tried". */
    tried: done === 0 && (rule ? (began || (checks > 0 && !parts.length)) : checks > 0),
    missing: missing,
    last: last ? new Date(last).toISOString() : null
  };
}

/* The page's whole payload: what can be set, what has been set, and how it is going. */
/* `who` (2 Oct 2026, Daniel: a colleague signed in saw the homework of every teacher, "that makes no sense"): the
   teacher the list is for. They get the homework THEY set, and nobody else's is read or scored for them. The owner
   gets every row, each marked `mine`, because only the owner can remove a colleague's homework: the page shows the
   owner their own and offers "All teachers". No `who` (the morning email, which writes to each homework's own
   teacher): every row, as before. */
function _homeworkData_(now, who) {
  var man = _hwManifest_();
  var dir = _studentDirectory_(now);
  var roster = dir.students;
  var list = _homeworkRows_(), nowMs = Date.now(), anyRemind = false;
  if (who) _hwSnapEnsure_(list);                       /* the due-date record's timer, after a paste (19 Nov 2026) */
  var seesAll = !who || who === _owner_();
  if (!seesAll) list = list.filter(function (hw) { return hw.teacher === who; });

  var ids = [];
  list.forEach(function (hw) { hw.tasks.forEach(function (t) { if (ids.indexOf(t.labId) < 0) ids.push(t.labId); }); });
  /* work out who is involved first: it lets the lab read skip everyone else */
  var pupilsFor = {}, need = {};
  list.forEach(function (hw) {
    var ps = _hwPupils_(hw, roster);
    pupilsFor[hw.id] = ps;
    ps.forEach(function (p) { need[p.email] = 1; });
  });
  var index = _hwLabIndex_(ids, need);

  var out = list.map(function (hw) {
    var pupils = pupilsFor[hw.id] || [];
    /* one pass: scoring twice per pupil per assignment was the whole cost of this page */
    var tally = { done:0, partly:0, tried:0, none:0, help:0, wait:0 }, miss = {};
    var rows = pupils.map(function (p) {
      var s = _hwScoreOne_(hw, p.email, index, man);
      var st = (s.state === 'none' && s.tried) ? 'tried' : s.state;   /* the list's own fourth word: tried, none right yet */
      tally[st]++;
      s.missing.forEach(function (m) { miss[m] = 1; });
      var o = { name: p.name, cls: p.cls, done: s.done, total: s.total, pct: s.pct, state: st, last: s.last };
      /* §hw80, beside the state (never in it): help = three rounds under 80% in a station; wait = nothing to answer until a round opens */
      var fl = _hw80Flag_(s, nowMs);
      if (fl) { o.v = fl; tally[fl]++; }
      return o;
    });
    /* what has changed under this assignment since it was set: who it was set for and is no longer on the Students tab, and
       who is in its class now but not in it (they joined or moved in after it was set, so it never counts against them;
       `late`: they came onto the Students tab after it was set, as the 11C pupils of an import that stopped part way did,
       whom the teacher can count in: homeworkAddPupils) */
    var setCount = (hw.setFor && hw.setFor.length) || pupils.length;
    var onRoster = {}; roster.forEach(function (p) { onRoster[p.email] = 1; });
    var gone = hw.setFor ? hw.setFor.filter(function (e) { return !onRoster[e]; }).length : 0;
    var outside = [], tcls = String((hw.targets || {}).cls || '').trim().toUpperCase();
    if (hw.setFor && tcls) {
      var inIt = {}, setMs = _hwMs_(hw.created);
      pupils.forEach(function (p) { inIt[p.email] = 1; });
      roster.forEach(function (p) {
        if (p.cls === tcls && !inIt[p.email]) outside.push({ name: p.name, email: p.email, late: !!(p.since && setMs && p.since >= setMs) });
      });
    }
    return {
      id: hw.id, group: hw.group, title: hw.title, who: hw.who, what: hw.what, teacher: hw.teacher,
      rule: hw.rule || '',                              /* §hw80: 'r80' = set under the rule of 4 Dec 2026 */
      mine: !!who && hw.teacher === who,
      setCount: setCount, gone: gone, cohort: hw.cohort || '', outside: outside,
      created: hw.created, due: hw.due, status: hw.status, reported: hw.reported,
      /* worded and judged by _homeworkRows_ in the school's zone; without them the list showed "— due" (labs-script-001) */
      dueText: hw.dueText, overdue: hw.overdue, soon: hw.soon, dueBad: hw.dueBad,
      /* the due as the page's date and time boxes want it, in the school's zone: Change the due date starts from it */
      dueDay: hw.due ? Utilities.formatDate(new Date(hw.due), _tz_(), 'yyyy-MM-dd') : '',
      dueHm: hw.due ? Utilities.formatDate(new Date(hw.due), _tz_(), 'HH:mm') : '',
      inClassroom: !!(hw.course && hw.courseWork),
      /* set for a later date (2 Oct 2026): when it starts, in words, and whether the students are still waiting for it */
      start: hw.start, startText: hw.startText, waiting: hw.waiting,
      tasks: hw.tasks, targets: hw.targets,
      pupils: rows, tally: tally, missing: Object.keys(miss),
      /* the reminders, worded here in the school's zone (1 Oct 2026) */
      remind: _hwRemindSays_(hw, nowMs),
      /* hidden from this list (7 Oct 2026): the page keeps it at the end of the Archive, where it can be shown again */
      hidden: !!hw.hidden, hiddenText: hw.hiddenAt ? _hwWhen_(_hwMs_(hw.hiddenAt)) : ''
    };
  });
  list.forEach(function (hw) { if (hw.remindOn && hw.course && hw.courseWork && _hwMs_(hw.due) > nowMs) anyRemind = true; });

  /* only labs that are live AND in the manifest can be set */
  var labs = [];
  if (man && man.labs) {
    LABS.forEach(function (l) {
      var m = man.labs[l.id];
      if (!m || !(l.questions > 0)) return;
      labs.push({ id: l.id, name: l.name, topic: l.topic, questions: m.questions, stations: m.stations });
    });
  }
  return {
    generatedAt: new Date().toISOString(),
    /* who can be picked: a pupil in none of the classes (LEFT …) cannot; homework set while they were here keeps them */
    labs: labs, students: roster.filter(function (p) { return !_isLeftClass_(p.cls); }), classes: dir.classes,
    homework: out,
    /* 'mine': only this teacher's homework is in the list; 'all': every teacher's (the owner), each marked `mine` */
    whose: !who ? '' : (seesAll ? 'all' : 'mine'),
    manifestOk: !!man.labsOk, hubSet: !!_hubUrl_(),
    english: man.en ? { years: man.en.years || [], units: man.en.units || {}, sets: man.en.sets || [] } : null,
    /* the Write-Up Lab's parts, in the order of a report (3 Oct 2026): what a teacher ticks in Set homework */
    writeup: man.wu ? { stages: man.wu.stages || [], parts: (man.wu.parts || []).map(function (p) {
      return { id: p.id, title: p.title, stage: p.stage, levels: p.levels, units: p.units, questions: p.questions,
               marks: (p.redpens || []).reduce(function (a, y) { return a + (Number(y.n) || 0); }, 0) }; }) } : null,
    classroomOk: typeof Classroom !== 'undefined' && !!Classroom && !!Classroom.Courses,
    /* false: some homework wants reminders and Google has not been allowed to post Classroom announcements */
    remindAllowed: anyRemind ? _hwAnnounceAllowed_() : null
  };
}

/* ── 📈 Homework analysis, for teachers (18 Nov 2026, Daniel: to check homework he scrolled to the Archive and opened one, and
   saw each pupil, but not "per question how they've done … which questions they struggle the most, what do they struggle
   the most"; Set homework only sets homework now) ──
   The teacher page's Homework analysis view (uiData('hwanalysis')). Read only. Every homework the teacher may see — their
   own; the owner everyone's, each marked `mine`, as on Set homework — with its parts in the order they were set, and for
   each pupil it counts:
     • who: _hwPupils_, the Set homework rule (a pupil who joined the class after it was set is not in it; a pupil who moved
       keeps it, under their new class);
     • done, total and state: _hwScoreOne_ itself, so the numbers are the same on both tabs and in the labs' own colours;
     • per part (`sec`, one cell per part, in `secs` order): d — its done count, as the scorer counts it (best in any round,
       never above the part's size); q — the letters of each question in their FIRST round (labs: _questionLetters_, the round
       Right first time counts; Bio English: the first go; Write-Up: the part's one record, where f is right at the first
       try): f right first time · 1 right after more checks · t tried, not right yet · s saw the answer · 0 not tried; '' when
       the letters were not kept, or the part was rewritten since (another fingerprint or version: other questions); b — the
       best in any round, only where it differs; k — labs: every check at each question, all rounds added up (one base-36
       character each, 35 at most; counted by question since 7 Oct 2026); a — labs: 1 at a question failed again (not right
       at the first check in round 1, and again not right at the first check in a later round); r — Write-Up: red-pen
       mistakes found; p — 1 when their first try at this part came before the homework was set (the times cell).
   The page does the counting (the questions most pupils did not get right at the first try, who to follow up), as Lab
   progress does. Homework set for a later date that has not started sends no pupils: nobody has seen it yet. */
function _hwAnalysisData_(now, who) {
  var man = _hwManifest_(), dir = _studentDirectory_(now), roster = dir.students;
  var list = _homeworkRows_(), nowMs = Number(now) || Date.now();
  if (who) _hwSnapEnsure_(list);
  var seesAll = !who || who === _owner_();
  if (!seesAll) list = list.filter(function (hw) { return hw.teacher === who; });
  var ids = [], pupilsFor = {}, need = {};
  list.forEach(function (hw) {
    hw.tasks.forEach(function (t) { if (ids.indexOf(t.labId) < 0) ids.push(t.labId); });
    var ps = hw.waiting ? [] : _hwPupils_(hw, roster);
    pupilsFor[hw.id] = ps;
    ps.forEach(function (p) { need[p.email] = 1; });
  });
  var index = _hwLabIndex_(ids, need), qx = _hwQIndex_(ids, need, man);
  var ex = null, exf = function () { return ex || (ex = _hwTimesIndex_(ids, need)); };   /* the times, only if the part rule needs them */
  var out = list.map(function (hw) {
    var S = _hwSections_(hw, man), fromMs = _hwMs_(hw.from), D = _hwMs_(hw.due);
    var pupils = (pupilsFor[hw.id] || []).map(function (p) {
      var s = _hwScoreOne_(hw, p.email, index, man);
      var o = { name: p.name, cls: p.cls, done: s.done, total: s.total,
                state: (s.state === 'none' && s.tried) ? 'tried' : s.state,
                sec: S.secs.map(function (x) { return _hwSecCell_(x, p.email, index, qx, fromMs, hw, man, nowMs); }) };
      var fl = _hw80Flag_(s, nowMs);                    /* §hw80: help · wait, beside the state */
      if (fl) o.v = fl;
      /* by the due date (19 Nov 2026): as their own Homework tab counts it, past its due time and when it can be told */
      var bd = D && nowMs > D ? _hwByDue_(hw, p.email, s, index, exf, man, nowMs) : null;
      if (bd && !bd.unknown) o.due = { d: bd.d, n: bd.n, state: bd.state };
      return o;
    });
    return {
      id: hw.id, title: hw.title, who: hw.who, teacher: hw.teacher, mine: !!who && hw.teacher === who,
      rule: hw.rule || '',
      cls: String((hw.targets || {}).cls || '').trim().toUpperCase(),
      due: hw.due, dueText: hw.dueText, dueBad: hw.dueBad, overdue: hw.overdue,
      dueDay: hw.due ? Utilities.formatDate(new Date(hw.due), _tz_(), 'yyyy-MM-dd') : '',
      created: hw.created, waiting: hw.waiting, startText: hw.startText,
      secs: S.secs.map(function (x) { var o = { lab: x.lab, id: x.id, kind: x.kind, name: x.name, n: x.n };
        if (x.sig) o.sig = x.sig;   /* the answers are used only under this fingerprint (18 Nov 2026) */
        if (x.qn != null) o.qn = x.qn; if (x.m != null) o.m = x.m; if (x.v) o.v = x.v; return o; }),
      missing: S.missing, pupils: pupils
    };
  });
  return { generatedAt: new Date().toISOString(), homework: out, classes: dir.classes,
           whose: !who ? '' : (seesAll ? 'all' : 'mine'), manifestOk: !!man.labsOk, hubSet: !!_hubUrl_(),
           answers: { key: !!_answersKey_(), owner: !!who && who === _owner_() } };
}
/* A homework's parts, each once, in the order they were set: { lab, id, kind lab|en|wu, name, n (what "done" counts: a
   station's or a set's questions, a Write-Up part's red-pen marks and questions), qn and m (Write-Up: its questions, its
   red-pen marks), sig (labs) or v (Bio English, Write-Up): the version its letters must have }. A part the site no longer
   has is in `missing`, never counted: the scorer leaves it out the same way. */
function _hwSections_(hw, man) {
  var secs = [], seen = {}, missing = [], wm = null;
  (hw.tasks || []).forEach(function (t) {
    var lm = man && man.labs ? man.labs[t.labId] : null, known = {};
    if (lm) (lm.stations || []).forEach(function (s) { known[s.id] = s; });
    (t.stationIds || []).forEach(function (sid) {
      var key = t.labId + '|' + sid;
      if (seen[key]) return;
      seen[key] = 1;
      var k = known[sid];
      if (!k) { if (missing.indexOf(sid) < 0) missing.push(sid); return; }
      var x = { lab: t.labId, id: sid, name: k.name, n: Number(k.questions) || 0,
                kind: t.labId === ENGLISH_ID ? 'en' : t.labId === WRITEUP_ID ? 'wu' : 'lab' };
      if (x.kind === 'lab') x.sig = String(k.sig || '');
      if (x.kind === 'en') (man.en && man.en.sets || []).forEach(function (s) { if (s.id === sid) x.v = String(s.v || ''); });
      if (x.kind === 'wu') {
        if (!wm) wm = _wuPartsById_(man.wu);
        var p = wm[sid];
        if (p) { x.v = String(p.v || ''); x.qn = Number(p.questions) || 0;
                 x.m = (p.redpens || []).reduce(function (a, y) { return a + (Number(y.n) || 0); }, 0); }
      }
      secs.push(x);
    });
  });
  return { secs: secs, missing: missing };
}
/* One pupil, one part: its done count exactly as _hwScoreOne_ adds it up, and its letters (see _hwAnalysisData_). */
function _hwSecCell_(x, email, index, qx, fromMs, hw, man, now) {
  var idx = index[x.lab], rec = idx ? idx[email] : null, got = rec ? rec.byId[x.id] : null;
  var c = { d: got ? Math.max(0, Math.min(Number(got.done) || 0, x.n)) : 0 };
  /* §hw80: the count is the scorer's own for this part under the homework's rule, and h says where its rounds stand:
     { s round|again, u rounds under 80%, f right at the first check in the round that counts (null: none), n the number
     needed, o when the next round opens (words; '' = it is open, or no round waits), x 1 = needs help } */
  if (hw) {
    var one = _hwScoreOne_(_hwPart_(hw, x.lab, x.id), email, index, man), v = one.r80 ? one.r80.st[0] : null;
    if (one.total) c.d = Math.max(0, Math.min(one.done, x.n));
    if (v && v.state !== 'none' && v.state !== 'done') {
      c.h = { s: v.state, u: v.used, f: v.f, n: v.need, o: v.opens > (now || 0) ? _hw80When_(v.opens) : '', x: v.help ? 1 : 0 };
    }
  }
  var L = qx[x.lab] && qx[x.lab][email] ? qx[x.lab][email] : null, y = L ? L.by[x.id] : null;
  if (y) {
    if (y.q) c.q = y.q;
    if (y.b && y.b !== y.q) c.b = y.b;
    if (y.k && /[^0]/.test(y.k)) c.k = y.k;
    if (y.a && /1/.test(y.a)) c.a = y.a;
    if (y.r != null) c.r = y.r;
  }
  var t0 = L && L.t[x.id] ? L.t[x.id][0] : 0;
  if (t0 && fromMs && Math.abs(t0) < fromMs) c.p = 1;   /* a negative time is "at or before": before only when that is */
  return c;
}
/* Each question's letters for the pupils some homework names, every tab read ONCE (as _hwLabIndex_ reads them):
   { lab: { email: { by: { part: { q, b, k, a, r } }, t: the times cell } } }. A lab station's letters only under the hub
   list's fingerprint, a Bio English set's and a Write-Up part's only under its version now. When a tab holds two rows for
   one pupil, the later row is read, as _hwLabIndex_ does, so the letters and the score come from the same row. */
function _hwQIndex_(labIds, need, man) {
  var ss = _ss_(), out = {};
  labIds.forEach(function (id) {
    if (id in out) return;
    out[id] = {};
    if (id === ENGLISH_ID) {
      var en = ss.getSheetByName(T_ENGLISH), vs = {}, ns = {};
      if (!en || en.getLastRow() < 2) return;
      (man.en && man.en.sets || []).forEach(function (s) { vs[s.id] = String(s.v || ''); ns[s.id] = Number(s.total) || 0; });
      en.getRange(2, 1, en.getLastRow() - 1, Math.min(EN_TIMES, en.getMaxColumns())).getValues().forEach(function (r) {
        var em = _cleanEmail_(r[EN_EMAIL - 1]); if (!em || !need[em]) return;
        var kept = _enParse_(r[EN_SNAP - 1]), by = {};
        Object.keys(kept).forEach(function (sid) {
          var x = kept[sid], n = ns[sid] || 0;
          if (!n || !vs[sid] || x.v !== vs[sid]) return;                 /* rebuilt since: other questions */
          var first = _enMax_(x.s1, x.g === 1 ? x.s : ''), best = _enMax_(_enMax_(x.b, x.s), first);
          if (!/[^0]/.test(first + best)) return;                        /* letters not kept (a full cell drops them) */
          /* a first go not kept (only a later one) is no first go: never "not tried" at every question (the audit, 18 Nov 2026) */
          by[sid] = { q: /[^0]/.test(first) ? _hwFit_(first, n) : '', b: _hwFit_(best, n) };
        });
        out[id][em] = { by: by, t: _stParse_(EN_TIMES <= r.length ? r[EN_TIMES - 1] : '') };
      });
      return;
    }
    if (id === WRITEUP_ID) {
      var wt = ss.getSheetByName(T_WRITEUP), byW = _wuPartsById_(man.wu);
      if (!wt || wt.getLastRow() < 2) return;
      wt.getRange(2, 1, wt.getLastRow() - 1, Math.min(WU_TIMES, wt.getMaxColumns())).getValues().forEach(function (r) {
        var em = _cleanEmail_(r[WU_EMAIL - 1]); if (!em || !need[em]) return;
        var kept = _wuParse_(r[WU_SNAP - 1]), by = {};
        Object.keys(kept).forEach(function (pid) {
          var p = byW[pid], fit = p ? _wuFit_(kept[pid], p) : null;
          if (!fit) return;                                               /* an older version of the part */
          var c = _wuCount_(fit, p);
          by[pid] = { q: /[^0]/.test(fit.q) ? fit.q : '', r: c.found };
        });
        out[id][em] = { by: by, t: _stParse_(WU_TIMES <= r.length ? r[WU_TIMES - 1] : '') };
      });
      return;
    }
    var lab = null, want = {};
    LABS.forEach(function (l) { if (l.id === id) lab = l; });
    var sh = lab ? ss.getSheetByName(lab.name) : null;
    if (!sh || sh.getLastRow() < 2) return;
    var lm = man && man.labs ? man.labs[id] : null;
    if (lm) (lm.stations || []).forEach(function (s) { if (s.sig) want[s.id] = String(s.sig); });
    var rok = _roundsColOk_(sh);
    sh.getRange(2, 1, sh.getLastRow() - 1, Math.min(LAB_ROUNDS, sh.getMaxColumns())).getValues().forEach(function (r) {
      var em = _cleanEmail_(r[LAB_EMAIL - 1]); if (!em || !need[em]) return;
      var e = {}, by = {};
      _questionLetters_(e, want, r[LAB_SNAP - 1], r[LAB_FIRST - 1], r[LAB_BEST - 1]);
      /* _questionLetters_ pads a first round it does not have with 0s: that is "not kept", never "not tried" (the audit, 18 Nov 2026) */
      Object.keys(e.q || {}).forEach(function (sid) { var q = /[^0]/.test(e.q[sid]) ? e.q[sid] : '';
        by[sid] = { q: q, b: (e.b && e.b[sid]) || q }; });
      if (rok && LAB_ROUNDS <= r.length) {
        var P = _rParse_(r[LAB_ROUNDS - 1]);
        P.order.forEach(function (key) {
          var v = P.by[key];
          if (!v.list.length || want[v.id] !== v.sig) return;             /* another version of the station */
          var n = parseInt(v.sig, 10) || 0, tot = [], ag = [], i, L = v.list.map(_rTok_);
          if (!n) return;
          var q = by[v.id] ? by[v.id].q : '';
          var r1 = (q && /[^0]/.test(q) && L[0].k === 1) ? q : L[0].l;     /* round 1's letters: the record Right first time reads */
          for (i = 0; i < n; i++) { tot.push(0); ag.push('0'); }
          L.forEach(function (x, j) {
            for (i = 0; i < n; i++) {
              tot[i] += _rN_(x.c.charAt(i));
              var c = x.l.charAt(i), f = r1.charAt(i);
              if (j && (c === 't' || c === '1') && (f === 't' || f === '1')) ag[i] = '1';
            }
          });
          if (!by[v.id]) by[v.id] = { q: '', b: '' };
          by[v.id].k = tot.map(_rC_).join('');
          by[v.id].a = ag.join('');
        });
      }
      out[id][em] = { by: by, t: _stParse_(LAB_TIMES <= r.length ? r[LAB_TIMES - 1] : '') };
    });
  });
  return out;
}
function _hwFit_(x, n) { x = String(x || '').slice(0, n); while (x.length < n) x += '0'; return x; }

/* ── each question whole, as pupils see it (18 Nov 2026, Daniel: "make sure that the question is easy to read. And if it's
   an activity … show the whole activity if they have to drag and drop") ──
   A lab's activities come from its own public js/data/stations.js, the file pupils load: it holds no answers, only salted
   fingerprints, and only these fields of it go to the page (never `k` or the hints). A station is given only when its
   fingerprint is the hub list's, the one its letters were checked against. Kept in the script cache a station at a time
   (a lab's whole list is more than one cache entry holds), under the lab's version and the hub list's stamp. */
/* The number of the shape _actLean_ sends. It is part of the cache key: raise it whenever _actLean_ sends another shape, so a
   paste shows at once and no copy kept under the older shape is served for six hours (2 on 21 Nov 2026: a picture's places
   carry their id; 3 on 5 Dec 2026: a quick check sends its groups, its rule and its questions). */
var ACT_SHAPE = 3;
var ACT_KEEP = { mcq: ['options', 'multi'], blank: ['text'], sort: ['bins', 'items'], order: ['items'], match: ['left', 'right'],
                 drag: ['tokens', 'distractors'], grid: [], hotspot: ['need'], ph: ['enzyme'],
                 quick: ['tags', 'pick', 'pass', 'secs', 'more', 'items'] };
function _actLean_(a, base) {
  var t = String((a && a.type) || ''), o = { type: t, prompt: String(a.prompt || a.text || '').slice(0, 3000) };
  (ACT_KEEP[t] || []).forEach(function (k) { if (a[k] != null) o[k] = a[k]; });
  if (t === 'blank') o.text = String(a.text || '').slice(0, 3000);
  if (t === 'drag') o.slots = (a.slots || []).map(function (s) { return String((s && s.label) || ''); });
  if (t === 'grid') { o.rows = (a.rows || []).map(function (r) { return { label: String((r && r.label) || ''), note: String((r && r.note) || '') }; });
                      o.cols = (a.cols || []).map(function (c) { return String((c && c.label) || ''); }); }
  /* each place with its id (public in the lab's stations.js): Show the answers ticks the right place by it (the audit, 21 Nov 2026) */
  if (t === 'hotspot') o.regions = (a.regions || []).map(function (r) { return { id: String(r.id || ''), x: Number(r.x) || 0, y: Number(r.y) || 0 }; });
  if (a.img && /^[\w.\/-]{1,120}$/.test(String(a.img)) && !/\.\./.test(String(a.img))) o.img = base + '/assets/photos/' + String(a.img);
  if (a.imgCap) o.cap = String(a.imgCap).slice(0, 300);
  if (a.table && Array.isArray(a.table.rows)) o.table = { head: (a.table.head || []).map(String), rows: a.table.rows.map(function (r) { return (r || []).map(String); }) };
  return o;
}
/* The lab, its site and the version of its station file, or null: shared by the question words (_labQuestions_) and the
   whole activities (_labActivities_), which are cached under these. */
function _labFile_(labId) {
  var lab = null;
  LABS.forEach(function (l) { if (l.id === labId) lab = l; });
  var site = String(_hubUrl_() || '').match(/^https:\/\/[^\/]+/);
  if (!lab || !site) return null;
  var base = site[0] + '/' + lab.id, cache = null, ver = '';
  try { cache = CacheService.getScriptCache(); } catch (e) {}
  ver = cache ? (cache.get('LABV_' + lab.id) || '') : '';
  if (!ver) {
    try {
      var vr = UrlFetchApp.fetch(base + '/version.txt', { muteHttpExceptions: true, followRedirects: true });
      if (vr.getResponseCode() === 200) ver = String(vr.getContentText()).trim().slice(0, 20);
    } catch (e) {}
    if (cache && ver) { try { cache.put('LABV_' + lab.id, ver, 600); } catch (e) {} }
  }
  /* which stations get words depends on the hub's station list too (its stamp): a station opened between the labs' push
     and the hub's was cached without words for six hours (the audit, 7 Oct 2026) */
  var hubStamp = '';
  try { _manifest_(); hubStamp = cache ? (cache.get('HUB_STAMP') || '') : ''; } catch (e) { hubStamp = ''; }
  var man = _manifest_(), want = {};
  if (man && man.labs && man.labs[lab.id]) (man.labs[lab.id].stations || []).forEach(function (x) { want[x.id] = String(x.sig || ''); });
  return { lab: lab, base: base, ver: ver, stamp: hubStamp, cache: cache, want: want };
}
/* The stations of that file (the array pupils' pages load), or null when it cannot be read. */
function _labFileStations_(F) {
  var txt = '';
  try {
    var res = UrlFetchApp.fetch(F.base + '/js/data/stations.js' + (F.ver ? '?v=' + encodeURIComponent(F.ver) : ''), { muteHttpExceptions: true, followRedirects: true });
    if (res.getResponseCode() !== 200) return null;
    txt = String(res.getContentText());
  } catch (e) { return null; }
  var a = txt.indexOf('window.STATIONS = '), z = a < 0 ? -1 : txt.indexOf('\n];', a);
  if (a < 0 || z < 0) return null;
  try { return JSON.parse(txt.slice(a + 'window.STATIONS = '.length, z + 2)) || []; } catch (e) { return null; }
}
function _labActivities_(labId) {
  var F = _labFile_(String(labId || '').slice(0, 40));
  if (!F) return null;
  var BASE = 'LABA_' + F.lab.id + '_' + (F.ver || 'none') + '_' + (F.stamp || 'h') + '_' + ACT_SHAPE + '_', sids = Object.keys(F.want), out = {};
  if (F.cache && F.ver) {
    var got = null;
    try { got = F.cache.getAll([BASE + '#'].concat(sids.map(function (s) { return BASE + s; }))); } catch (e) { got = null; }
    if (got && got[BASE + '#']) {
      var all = true;
      sids.forEach(function (s) { var v = got[BASE + s]; if (v == null) { all = false; return; } if (v !== '-') { try { out[s] = JSON.parse(v); } catch (e) { all = false; } } });
      if (all) return out;
      out = {};
    }
  }
  var S = _labFileStations_(F);
  if (!S) return null;
  var put = {};
  S.forEach(function (st) {
    if (!st || !st.id || !F.want[st.id] || F.want[st.id] !== _labSig_(st)) return;
    out[st.id] = (st.activities || []).map(function (a) { return _actLean_(a, F.base); });
  });
  if (F.cache && F.ver) {
    sids.forEach(function (s) { var j = out[s] ? JSON.stringify(out[s]) : '-'; if (j.length < 95000) put[BASE + s] = j; });
    put[BASE + '#'] = '1';
    try { F.cache.putAll(put, 21600); } catch (e) {}
  }
  return out;
}

/* The labs' answers for teachers (18 Nov 2026, Daniel: "both"): each lab's build writes js/data/answers.lock.json, its answers
   locked with AES-256-GCM (labs-shared/teacher-answers/lock.mjs); the one key is in this script's properties, pasted once by the
   owner on the teacher page (teacherAnswersKey), never in this file (it is public). uiData('answers', lab) gives a teacher the
   locked file and the key; the page opens it in the browser and keeps it in memory only. A station is used only where its
   fingerprint in the file is the hub list's (the page compares). Pupils never reach it: uiData is the teacher gate. */
var ANSWERS_KEY_PROP = 'TEACHER_ANSWERS_KEY', ANSWERS_KEY_RX = /^[A-Za-z0-9_-]{43}$/;
function _answersKey_() {
  try { var k = String(PropertiesService.getScriptProperties().getProperty(ANSWERS_KEY_PROP) || ''); return ANSWERS_KEY_RX.test(k) ? k : ''; } catch (e) { return ''; }
}
function _labAnswers_(labId) {
  var F = _labFile_(String(labId || '').slice(0, 40));
  if (!F) return null;
  var key = _answersKey_();
  if (!key) return { why: 'nokey' };
  var txt = '';
  try {
    var res = UrlFetchApp.fetch(F.base + '/js/data/answers.lock.json' + (F.ver ? '?v=' + encodeURIComponent(F.ver) : ''), { muteHttpExceptions: true, followRedirects: true });
    if (res.getResponseCode() !== 200) return { why: 'nofile' };
    txt = String(res.getContentText());
  } catch (e) { return { why: 'nofile' }; }
  var o = null;
  try { o = JSON.parse(txt); } catch (e) { o = null; }
  if (!o || o.v !== 1 || !o.iv || !o.data) return { why: 'nofile' };
  return { lock: { sigs: o.sigs || {}, iv: String(o.iv), data: String(o.data) }, key: key };
}
function teacherAnswersKey(d) {
  var who = _hwCaller_();
  if (!who) return { ok:false, why:'Not allowed.' };
  if (who !== _owner_()) return { ok:false, why:'Only the owner of this script can set the answers key.' };
  var key = String((d && d.key) || '').trim();
  if (!ANSWERS_KEY_RX.test(key)) return { ok:false, why:'That is not the answers key: it is 43 letters, numbers, - and _ (the file labs-shared/teacher-answers/answers.key).' };
  PropertiesService.getScriptProperties().setProperty(ANSWERS_KEY_PROP, key);
  return { ok:true, note:'The answers key is saved: every teacher can now show the labs’ answers.' };
}

/* Bio English's questions, the same way (18 Nov 2026). The site keeps every set scrambled in its public js/data/content.js
   with a key the file carries (so a pupil cannot read the answers in the page's source, not as a secret): the script opens
   a set exactly as the site's app.js does, and gives only what a pupil sees before answering — the command word, the
   marks, the question, the task, the choices (in alphabetical order, so the first is never the answer), a data table, a
   passage with its gaps empty. Never `ok`, `why`, `key`, `accept` or a gap's word. The questions in the order the site keeps
   the letters (its `keys`), with the set's version, which the page compares with the version the letters were saved under.
   Every set is kept in the script cache (six hours, under the site's publish stamp) the first time any is asked for: the
   file is about 3 MB. */
function _enActLean_(it) {
  var t = String((it && it.type) || ''), o = { type: t, cmd: String(it.cmd || '').slice(0, 30), marks: Math.max(0, Number(it.marks) || 0),
            q: String(it.q || it.prompt || '').slice(0, 3000), task: String(it.task || '').slice(0, 300) };
  var opts = it.options || it.opts;
  if ((t === 'pick' || t === 'kw') && Array.isArray(opts))
    o.options = opts.map(function (x) { return typeof x === 'string' ? x : String((x && x.t) || ''); })
                    .filter(function (x) { return !!x; }).sort(function (a, b) { return a.localeCompare(b); });
  var fg = it.figure && typeof it.figure === 'object' ? it.figure : null;
  if (fg && fg.table && Array.isArray(fg.table.rows)) {
    o.table = { head: (fg.table.head || []).map(String), rows: fg.table.rows.map(function (r) { return (r || []).map(String); }) };
    if (fg.cap) o.cap = String(fg.cap).slice(0, 300);
  }
  var srt = function (L) { return (L || []).map(function (x) { return String(typeof x === 'string' ? x : (x && x.t) || ''); }).filter(function (x) { return !!x; }).sort(function (a, b) { return a.localeCompare(b); }); };
  /* the pieces of the other kinds, as pupils see them before answering (18 Nov 2026): in alphabetical order, never the answer's */
  if (t === 'order' && Array.isArray(it.steps)) o.items = srt(it.steps);
  if (t === 'sort' && Array.isArray(it.bins)) { o.bins = it.bins.map(String); o.items = srt(it.items); }
  if (t === 'build') o.pieces = srt((it.chunks || []).concat(it.extra || []));
  if (t === 'trim' && Array.isArray(it.chunks)) o.chunks = it.chunks.map(function (c) { return String((c && c.t) || c || ''); });
  if (t === 'exam' && Array.isArray(it.ideas)) o.pieces = srt(it.ideas);
  if (t === 'mark') { o.answer = String(it.answer || '').slice(0, 3000); o.scheme = (it.scheme || []).map(function (x) { return String((x && x.t) || ''); }); }
  if (t === 'fix' && Array.isArray(it.flaws)) o.fixOpts = it.flaws.map(function (f) { return srt((f && f.opts) || []); });
  var tx = String(it.text || '').slice(0, 3000);
  if (t === 'choose') o.text = tx.replace(/\[\[([^\]]*)\]\]/g, function (_, x) {
    return '[[' + x.split('|').map(function (y) { return y.split('~')[0].trim(); }).filter(function (y) { return !!y; })
                 .sort(function (a, b) { return a.localeCompare(b); }).join('|') + ']]'; });
  if (t === 'gap') o.text = tx.replace(/\{\{[^}]*\}\}/g, '{{}}');
  if (t === 'fix') o.text = tx;            /* the underlined words pupils are asked to change; the right ones are not in it */
  return o;
}
/* a Bio English question's answer, for a TEACHER only (uiData('enans'); 18 Nov 2026, Daniel: "the answers should be a toggle"):
   the right choice(s) and why, the gap words, the corrections, the right order, each item's group, the pieces that build the
   answer, the parts to strike out, the scheme points the answer earned, the scoring ideas, and the model answer. Kept apart from
   _enActLean_ so the questions alone never carry an answer. */
function _enAnsOf_(it) {
  var t = String((it && it.type) || ''), o = { t: t }, S = function (x) { return String(x == null ? '' : x); };
  var opts = it.options || [];
  if (t === 'pick') { o.right = opts.filter(function (x) { return x && x.ok; }).map(function (x) { return S(x.t); });
                      o.why = S((opts.filter(function (x) { return x && x.ok; })[0] || {}).why); }
  if (t === 'kw') o.right = [S(it.key)];
  if (t === 'choose') o.right = (S(it.text).match(/\[\[([^\]]*)\]\]/g) || []).map(function (m) {
    var alts = m.slice(2, -2).split('|').map(function (y) { return y.trim(); }), ok = alts.filter(function (y) { return y.indexOf('~') < 0; });
    return (ok[0] || alts[0] || '').split('~')[0].trim(); });
  if (t === 'gap') o.g = (S(it.text).match(/\{\{[^}]*\}\}/g) || []).map(function (m) { return m.slice(2, -2).split('|').map(function (y) { return y.trim(); }); });
  if (t === 'fix') { o.f = (it.flaws || []).map(function (f) { return S(f && f.fix); }); o.why = (it.flaws || []).map(function (f) { return S(f && f.why); }); }
  if (t === 'order') o.o = (it.steps || []).map(S);
  if (t === 'sort') o.it = (it.items || []).map(function (x) { return [S(x && x.t), Number(x && x.b) || 0]; });
  if (t === 'build') { var ch = it.chunks || [], ord = (it.orders && it.orders[0]) || ch.map(function (x, i) { return i; }); o.o = ord.map(function (i) { return S(ch[i]); }); }
  if (t === 'trim') { o.x = []; o.why = []; (it.chunks || []).forEach(function (c, i) { if (c && c.x) { o.x.push(i); o.why.push(S(c.why)); } }); }
  if (t === 'mark') { o.got = (it.scheme || []).map(function (x) { return !!(x && x.got); }); o.why = (it.scheme || []).map(function (x) { return S(x && x.why); }); }
  if (t === 'exam') o.ok = (it.ideas || []).filter(function (x) { return x && x.ok; }).map(function (x) { return S(x.t); });
  if (Array.isArray(it.model)) o.model = it.model.map(S).slice(0, 12);
  return o;
}
function _enOpen_(raw, key) {
  var b = Utilities.base64Decode(String(raw || '')), k = String(key || ''), out = [];
  if (!k) return null;
  for (var i = 0; i < b.length; i++) { var v = ((b[i] & 255) ^ k.charCodeAt(i % k.length)) & 255; out.push(v > 127 ? v - 256 : v); }
  try { return JSON.parse(Utilities.newBlob(out).getDataAsString('UTF-8')); } catch (e) { return null; }
}
function _enActivities_(setId) { return _enRead_(setId, 'ENQ_'); }
function _enAnswers_(setId) { return _enRead_(setId, 'ENA_'); }
/* one Bio English set's questions (ENQ_) or answers (ENA_), from the script cache under the site's stamp; on a miss the whole
   content.js is read once and every set's two are kept (six hours) */
function _enRead_(setId, kind) {
  setId = String(setId || '').slice(0, 80);
  if (!EN_SID.test(setId)) return null;
  var base = ENGLISH_URL.replace(/\/+$/, ''), cache = null;
  try { cache = CacheService.getScriptCache(); } catch (e) {}
  var stamp = cache ? (cache.get('EN_STAMP') || '') : '';
  if (!stamp) { try { _englishManifest_(); stamp = cache ? (cache.get('EN_STAMP') || '') : ''; } catch (e) {} }
  var KEY = kind + (stamp || 'none') + '_';
  if (cache && stamp) { var hit = cache.get(KEY + setId); if (hit) { try { return hit === '-' ? null : JSON.parse(hit); } catch (e) {} } }
  var txt = '';
  try {
    var res = UrlFetchApp.fetch(base + '/js/data/content.js' + (stamp ? '?v=' + encodeURIComponent(stamp) : ''), { muteHttpExceptions: true, followRedirects: true });
    if (res.getResponseCode() !== 200) return null;
    txt = String(res.getContentText());
  } catch (e) { return null; }
  var a = txt.indexOf('window.AL = '), z = txt.lastIndexOf('}');
  if (a < 0 || z < a) return null;
  var AL = null;
  try { AL = JSON.parse(txt.slice(a + 'window.AL = '.length, z + 1)); } catch (e) { return null; }
  if (!AL || !AL.sets || !AL.meta || !AL.meta.sets) return null;
  var put = {}, mine = null;
  Object.keys(AL.meta.sets).forEach(function (sid) {
    var m = AL.meta.sets[sid], o = AL.sets[sid] ? _enOpen_(AL.sets[sid], AL.k) : null, q = null, ans = null;
    if (m && o && Array.isArray(o.items)) {
      var byId = {};
      o.items.forEach(function (it) { if (it && it.id) byId[it.id] = it; });
      var items = (m.keys || []).map(function (k) { return byId[String(k).split('@')[0]] || null; });
      q = { v: String(m.v || ''), acts: items.map(function (it) { return it ? _enActLean_(it) : null; }) };
      ans = { v: String(m.v || ''), ans: items.map(function (it) { return it ? _enAnsOf_(it) : null; }) };
    }
    if (sid === setId) mine = kind === 'ENA_' ? ans : q;
    var jq = q ? JSON.stringify(q) : '-', ja = ans ? JSON.stringify(ans) : '-';
    if (jq.length < 95000) put['ENQ_' + (stamp || 'none') + '_' + sid] = jq;
    if (ja.length < 95000) put['ENA_' + (stamp || 'none') + '_' + sid] = ja;
  });
  if (cache && stamp) { try { cache.putAll(put, 21600); } catch (e) {} }
  return mine;
}

/* ---- the two writes, both gated ---- */
/* Set the same practice for several classes at once, each with ITS OWN due date — the common
   case when the same lesson lands on different days. It writes ONE ROW PER CLASS rather than one
   clever row, because that is also the shape Google Classroom needs: a piece of coursework belongs
   to exactly one course, so three classes is three posts however it is stored. The rows share a
   Group code, so the 📚 Homework tab shows they were set in one go (the page lists each class on its own). */
function homeworkCreate(d) {
  var who = _hwCaller_();
  if (!who) return { ok:false, why:'Not allowed.' };
  d = d || {};
  var title = String(d.title || '').trim();
  if (!title) return { ok:false, why:'Give it a title.' };
  if (title.length > 120) title = title.slice(0, 120);

  var tasks = [];
  (d.tasks || []).forEach(function (t) {
    var labId = String(t.labId || '').trim();
    var sids = (t.stationIds || []).map(function (x) { return String(x || '').trim(); }).filter(function (x) { return !!x; });
    if (labId && sids.length) tasks.push({ labId: labId, stationIds: sids });
  });
  if (!tasks.length) return { ok:false, why:'Pick at least one part of a lab.' };

  /* one entry per class. The older single-class shape still works. */
  var want = d.classes && d.classes.length ? d.classes
           : [{ cls: (d.targets && d.targets.cls) || '', due: d.due, emails: (d.targets && d.targets.emails) || [] }];
  var jobs = [];
  for (var i = 0; i < want.length; i++) {
    var w = want[i] || {};
    var cls = String(w.cls || '').trim().toUpperCase();
    var emails = (w.emails || []).map(_cleanEmail_).filter(function (e) { return !!e; });
    if (!cls && !emails.length) return { ok:false, why:'Choose a class, or some students.' };
    if (_isLeftClass_(cls)) return { ok:false, why:cls + ' is not a class: its pupils are in none of your classes.' };
    /* the time is optional and comes on its own (a page from before sends none): no time = the end of that day */
    var time = String(w.time == null ? '' : w.time).trim();
    if (time && !_hwTime_(time)) return { ok:false, why: (cls ? cls + ': the' : 'The') + ' due time is not a time. Type it as hh:mm, or leave it empty.' };
    var due = null;
    if (w.due) due = _dueFrom_(w.due, time);    /* a plain yyyy-mm-dd, read in the school's zone */
    if (!due) return { ok:false, why: cls ? ('Give ' + cls + ' a due date.') : 'Give it a due date.' };
    /* a later start (2 Oct 2026): optional, per class. A start time needs its date; the start must still be to come, and
       before the due time. Refused in words rather than quietly set at once: a homework that pupils get NOW by mistake
       cannot be taken back. */
    var st = String(w.start == null ? '' : w.start).trim(), stt = String(w.startTime == null ? '' : w.startTime).trim(), start = null;
    var whoSays = cls ? cls + ': ' : '';
    if (stt && !_hwTime_(stt)) return { ok:false, why: whoSays + 'the start time is not a time. Type it as hh:mm, or leave it empty.' };
    if (stt && !st) return { ok:false, why: whoSays + 'a start time needs a start date. Give the date, or clear the start time.' };
    if (st) {
      start = _startFrom_(st, stt);
      if (!start) return { ok:false, why: whoSays + 'the start date cannot be read.' };
      if (start.getTime() <= Date.now()) return { ok:false, why: whoSays + 'the start (' + _hwWhen_(start.getTime()) + ') has passed. Choose a later time, or leave the start empty to set it now.' };
      if (start.getTime() >= due.getTime()) return { ok:false, why: whoSays + 'it must start before it is due (' + _hwWhen_(due.getTime()) + ').' };
    }
    jobs.push({ cls: cls, emails: emails, due: due, topic: w.topic, start: start });
  }
  /* the Classroom topic the post goes under: an existing one of the course's, or a new name, made there (_hwTopicId_).
     Since 2 Oct 2026 each class may bring its own (Daniel: "what happens if different classes have different section
     names?" — one name for all made a NEW topic of that name in every class that did not have it). A class that brings
     none (a page from before, or one class) takes the homework's one topic. */
  var cleanTopic = function (x) { return String(x == null ? '' : x).replace(/\s+/g, ' ').trim().slice(0, 100); };
  var topic = cleanTopic(d.topic);
  jobs.forEach(function (job) { job.topic = job.topic === undefined || job.topic === null ? topic : cleanTopic(job.topic); });
  /* reminders to the pupils who have not finished (1 Oct 2026): only with the Classroom post, and only when the page asks
     (a page from before sends nothing, so nothing is posted to pupils that the teacher did not choose) */
  var remind = d.remind === true && !!d.post;

  /* readable columns, so the tab means something opened on its own */
  var man = _hwManifest_();
  var whatBits = tasks.map(function (t) {
    var lm = man && man.labs ? man.labs[t.labId] : null;
    var nameOf = {};
    if (lm) (lm.stations || []).forEach(function (x) { nameOf[x.id] = x.name; });
    return (lm ? lm.name : t.labId) + ': ' + t.stationIds.map(function (x) { return nameOf[x] || x; }).join(', ');
  });
  var what = whatBits.join(' · ');
  var group = jobs.length > 1 ? _hwId_().replace('HW-', 'G-') : '';
  /* Resolve the pupils NOW and remember them. Homework belongs to the pupils who were in the room
     that day: re-deriving it from the class later would drag a pupil who has since moved 9A -> 10C
     into every 10C assignment ever set, and mark them "not started" for work nobody gave them.
     The cohort (graduation year) is stable across that move, which is what makes it safe to keep. */
  var roster = _studentDirectory_().students;
  jobs.forEach(function (job) {
    var all = _hwPupils_({ targets: { cls: job.cls, emails: job.emails }, setFor: null }, roster);
    var ps = all.filter(function (p) { return !_isLeftClass_(p.cls); });     /* in none of the classes (7 Oct 2026) */
    job.leftOnly = all.length > 0 && !ps.length;
    job.setFor = ps.map(function (p) { return p.email; });
    job.cohort = _hwCohortOf_(job.cls, job.setFor, roster);
  });
  /* homework for nobody because every pupil chosen is in none of the classes now (a page from before still showed them) is
     refused (the audit, 7 Oct 2026); a class with nobody on the Students tab yet may still be set, as before */
  var nobody = jobs.filter(function (job) { return job.leftOnly; })[0];
  if (nobody) return { ok:false, why:(nobody.cls ? nobody.cls + ': nobody' : 'Nobody') + ' to set it for: the pupils chosen are in none of your classes now. Reload the page and choose again.' };
  /* …and who is in each class's Google Classroom course at this moment (6 Oct 2026, Daniel's 11C: an import that stopped
     part way left 8 of 16 off the Students tab; they were in the class, and in Classroom, the day the homework was set).
     The course is the one most of the class were imported from. Read outside the lock; any failure only leaves it out. */
  var classroomOn = typeof Classroom !== 'undefined' && !!Classroom && !!Classroom.Courses, idsNow = null, rosMemo = {}, leftNow = {};
  roster.forEach(function (p) { if (_isLeftClass_(p.cls)) leftNow[p.email] = 1; });
  jobs.forEach(function (job) {
    job.inCourse = null;
    if (!job.cls || !classroomOn) return;
    try {
      idsNow = idsNow || _classroomIds_();
      var tally = {};
      job.setFor.forEach(function (e) { var c = idsNow[e] && idsNow[e].courseId; if (c) tally[c] = (tally[c] || 0) + 1; });
      var cids = Object.keys(tally);
      if (!cids.length) return;
      var ros = _courseRoster_(cids.sort(function (a, b) { return tally[b] - tally[a]; })[0], rosMemo);
      if (ros) job.inCourse = Object.keys(ros).filter(function (e) { return !leftNow[e]; }).sort();   /* never a pupil marked LEFT */
    } catch (e) { job.inCourse = null; }
  });

  /* The same press heard twice (the audit, 10 Oct 2026). When the page did not hear back (Classroom can take longer than
     Google lets the page wait) it said "Could not set it", and a second press set the homework and posted it in Classroom
     again. The page sends one request id per homework; a call with an id already used gets the first call's homework back,
     and nothing is set or posted twice. Looked up again under the lock, where the first call notes it. */
  var req = String(d.req || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40), reqKey = req ? 'hwreq:' + who + ':' + req : '', dup = null;
  var seenReq = function () { if (!reqKey) return null; try { var o = JSON.parse(CacheService.getScriptCache().get(reqKey) || 'null'); return o && o.made && o.made.length ? o : null; } catch (e) { return null; } };
  var againSaid = function (o) { return { ok:true, again:true, made: o.made, group: o.group || '', posted: [], later: [], notPosted: [], topic: '', topics: [], topicMissed: [], remind: 'off', remindWhy: '', data:_homeworkData_(undefined, who) }; };
  dup = seenReq();
  if (dup) return againSaid(dup);
  var made = [];
  var lock = null;
  /* bail rather than carry on unlocked: catching the timeout and continuing would leave two
     teachers appending at once while each believed it held the sheet */
  try { lock = LockService.getScriptLock(); lock.waitLock(20000); }
  catch (e) { return { ok:false, why:'Somebody else is setting homework just now — try again in a moment.' }; }
  try {
    dup = seenReq();
    if (dup) return againSaid(dup);
    var sh = _ensureHomeworkTab_();
    _hwWiden_(sh);                                            /* a tab from before the reminder columns */
    var taken = {}; _homeworkRows_().forEach(function (r) { taken[r.id] = 1; });
    for (var j = 0; j < jobs.length; j++) {
      var job = jobs[j], id = _hwId_(taken); taken[id] = 1;
      var whoTxt = job.cls ? job.cls : (job.emails.length + ' student' + (job.emails.length === 1 ? '' : 's'));
      sh.appendRow([
        id, new Date(), who, _plain_(title), _plain_(whoTxt), _plain_(what), job.due,
        JSON.stringify({ targets: { cls: job.cls || undefined, emails: job.emails.length ? job.emails : undefined },
                         setFor: job.setFor, tasks: tasks, inCourse: job.inCourse || undefined, rule: HW_RULE80 }),
        '', '', 'set', '', group, job.cohort || '',
        remind ? 'on' : 'off', '', '', '', '',
        job.start || ''
      ]);
      made.push(id);
      _dressRows_(sh, _hwColDefs_(), sh.getLastRow(), 1);   /* so a row set between tidy-ups still reads properly */
    }
    if (reqKey) { try { CacheService.getScriptCache().put(reqKey, JSON.stringify({ made: made, group: group }), 1800); } catch (eC) {} }
  } catch (err) {
    return { ok:false, why:'Could not save it: ' + err };
  } finally { if (lock) { try { lock.releaseLock(); } catch (e) {} } }
  /* Posted only once the rows are safely written and the lock is let go: Classroom can take
     seconds per class, and pupils saving their work must not queue behind it. The ids come back
     under the lock again, each row found by its homework id — never by a row number read earlier. */
  var posted = [], notPosted = [], topicMissed = [], topicsUsed = [], remindOk = false, inClassroom = {};
  if (d.post && made.length) {
    var cids = _classroomIds_(), res = [];
    jobs.forEach(function (job, j) {
      var p = _hwPost_(made[j], title, what, tasks, job, cids, { man: man, topic: job.topic });
      res.push(p);
      var whoP = job.cls || (job.setFor.length + ' student' + (job.setFor.length === 1 ? '' : 's'));
      if (p.ok && !job.start) posted.push(whoP);
      if (p.ok) inClassroom[j] = true;
      if (!p.ok) notPosted.push((job.cls || 'the students') + ': ' + p.why);
      /* posted, but not under the topic: said, never a failure (29 Sep 2026) */
      if (p.ok && job.topic && !p.topic) topicMissed.push((job.cls || 'the students') + ': ' + (p.topicWhy || 'the topic could not be used'));
      if (p.ok && p.topic) topicsUsed.push({ cls: job.cls || '', name: p.topic, made: !!p.topicMade });
    });
    if (res.some(function (p) { return p.ok; })) {
      var lk = null;
      try {
        lk = LockService.getScriptLock(); lk.waitLock(20000);
        var hs = _ensureHomeworkTab_(), hc = _hwHeadCols_(hs), rowOf = {};
        _homeworkRows_().forEach(function (r) { rowOf[r.id] = r.row; });
        res.forEach(function (p, j) {
          if (!p.ok || !rowOf[made[j]]) return;
          hs.getRange(rowOf[made[j]], hc.Course).setValue(p.courseId);
          hs.getRange(rowOf[made[j]], hc.CourseWork).setValue(p.courseWorkId);
        });
        /* the 15-minute check starts by itself, once, under the same lock (two teachers at once make one trigger) */
        if (remind) remindOk = _hwReminderTrigger_();
      } catch (e) {
      } finally { if (lk) { try { lk.releaseLock(); } catch (e) {} } }
    }
  }
  /* `topic`: the one name when every post went under the same one (as before); `topics`: each class's own, and whether
     it was made new there, for the page to say */
  var oneTopic = topicsUsed.length && topicsUsed.every(function (t) { return t.name.toLowerCase() === topicsUsed[0].name.toLowerCase(); }) ? topicsUsed[0].name : '';
  /* `later`: the classes that get it on a later date, in words, and whether Google Classroom holds a post for them
     (`posted` names only the classes whose post is out now) */
  var later = [];
  jobs.forEach(function (job, j) {
    if (job.start) later.push({ who: job.cls || (job.setFor.length + ' student' + (job.setFor.length === 1 ? '' : 's')), when: _hwWhen_(job.start.getTime()), classroom: !!inClassroom[j] });
  });
  var anyPost = posted.length || later.some(function (x) { return x.classroom; });
  _hwSnapTrigger_();                                   /* the due-date record's one timer, for the soonest due time (19 Nov 2026) */
  return { ok:true, made: made, group: group, posted: posted, later: later, notPosted: notPosted, topic: oneTopic || (topicsUsed.length ? '' : topic), topics: topicsUsed, topicMissed: topicMissed,
           remind: !remind ? 'off' : (anyPost ? 'on' : 'no post'),
           remindWhy: remind && anyPost && !remindOk ? 'The reminders could not be started: 🧪 Biology Labs ▸ 🩺 Check the set-up says why.' : '',
           data:_homeworkData_(undefined, who) };
}

function homeworkDelete(id) {
  var who = _hwCaller_();
  if (!who) return { ok:false, why:'Not allowed.' };
  id = String(id || '').trim();
  var lock = null;
  try { lock = LockService.getScriptLock(); lock.waitLock(20000); }
  catch (e) { return { ok:false, why:'Somebody else is changing the homework just now — try again in a moment.' }; }
  try {
    /* Find the row INSIDE the lock. A row number read before it can already have shifted up
       because somebody else deleted above it — and then deleteRow takes a stranger's row while
       the ownership check below, testing the stale read, happily says yes. */
    var sh = _ensureHomeworkTab_(), rows = _homeworkRows_(), hit = null;
    for (var i = 0; i < rows.length; i++) { if (rows[i].id === id) { hit = rows[i]; break; } }
    if (!hit) return { ok:false, why:'That homework is not there any more.' };
    /* a teacher may remove their own; the owner may remove anybody's */
    if (hit.teacher && hit.teacher !== who && who !== _owner_()) {
      return { ok:false, why:'That was set by ' + hit.teacher + '. Only they (or the owner) can remove it.' };
    }
    sh.deleteRow(hit.row);
  } catch (e) {
    return { ok:false, why:'Could not remove it.' };
  } finally { if (lock) { try { lock.releaseLock(); } catch (e) {} } }
  /* Removed before its start (2 Oct 2026): the post Google Classroom is holding must not come out later for homework that
     is no longer set. Outside the lock (Classroom can take seconds). A post already out is left, as before: students
     have seen it. If the held post cannot be removed, the page says so, and the teacher removes it in Classroom. */
  var note = '';
  if (hit.waiting && hit.course && hit.courseWork) {
    try { _needClassroom_(); Classroom.Courses.CourseWork.remove(hit.course, hit.courseWork); }
    catch (e) { note = 'Removed here. Its post in Google Classroom, set for ' + hit.startText + ', could not be removed: open Classroom ▸ Classwork and delete the scheduled post “' + hit.title + '” by hand.'; }
  }
  return { ok:true, note: note, data:_homeworkData_(undefined, who) };
}

/* Hide homework from the Set homework list, or list it again (Daniel, 7 Oct 2026: "deleting a homework should just hide
   it, not remove it from everywhere else … it's worth having the homework set for all of the students throughout their
   whole progress"; "remove before the due date and hide after the due date"). Only homework whose due date has passed can
   be hidden: before then students are still doing it, and Remove is there for homework set by mistake. Hidden homework
   still counts everywhere else (the students' own list, ⏱️ Homework habits, the summary): only the teacher's list leaves
   it out, at the end of its Archive. The time it was hidden goes into the Hidden column, found by its heading and never by
   position (a tab from before it may hold a teacher's own column there). Gated like Remove: a teacher their own, the owner
   anybody's. { ok, data } or { ok:false, why }. */
function homeworkHide(d) {
  var who = _hwCaller_();
  if (!who) return { ok:false, why:'Not allowed.' };
  d = d || {};
  var id = String(d.id || '').trim(), hide = d.hide !== false;
  var lock = null;
  try { lock = LockService.getScriptLock(); lock.waitLock(20000); }
  catch (e) { return { ok:false, why:'Somebody else is changing the homework just now — try again in a moment.' }; }
  try {
    /* the row is found INSIDE the lock, by its id, as Remove finds it */
    var sh = _ensureHomeworkTab_(), rows = _homeworkRows_(), hit = null;
    for (var i = 0; i < rows.length; i++) { if (rows[i].id === id) { hit = rows[i]; break; } }
    if (!hit) return { ok:false, why:'That homework is not there any more.' };
    if (hit.teacher && hit.teacher !== who && who !== _owner_()) {
      return { ok:false, why:'That was set by ' + hit.teacher + '. Only they (or the owner) can change it.' };
    }
    if (hide && !hit.overdue) {
      return { ok:false, why:'Only homework whose due date has passed can be hidden: students are still doing this one. If it was set by mistake, press Remove. If only the date is wrong, change the due date.' };
    }
    if (hide !== hit.hidden) {                         /* already so: nothing to write */
      _hwWiden_(sh);
      var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0]
                   .map(function (x) { return String(x == null ? '' : x).replace(/^✎\s*/, '').trim(); });
      var col = head.indexOf('Hidden') + 1;
      if (!col) {
        return { ok:false, why:'The 📚 Homework tab has no Hidden column: its column ' + String.fromCharCode(65 + _HW_HEADERS_.indexOf('Hidden')) +
                               ' holds something else. Move that to another column, then try again.' };
      }
      sh.getRange(hit.row, col).setValue(hide ? new Date() : '');
    }
  } catch (e) {
    return { ok:false, why:'Could not change it.' };
  } finally { if (lock) { try { lock.releaseLock(); } catch (e) {} } }
  return { ok:true, data:_homeworkData_(undefined, who) };
}

/* The 🔔 switch on the list (1 Oct 2026): reminders off, or on again, for homework already set. Gated like every teacher
   call; a teacher may change their own homework, the owner anybody's (as Remove). Switching on also starts the 15-minute
   check. A reminder already posted is never posted again. { ok, data } or { ok:false, why }. */
function homeworkRemind(d) {
  var who = _hwCaller_();
  if (!who) return { ok:false, why:'Not allowed.' };
  d = d || {};
  var id = String(d.id || '').trim(), on = d.on === true;
  var lock = null;
  try { lock = LockService.getScriptLock(); lock.waitLock(20000); }
  catch (e) { return { ok:false, why:'Somebody else is changing the homework just now — try again in a moment.' }; }
  try {
    /* the row is found INSIDE the lock, by its id, as Remove finds it */
    var sh = _ensureHomeworkTab_(), rows = _homeworkRows_(), hit = null;
    for (var i = 0; i < rows.length; i++) { if (rows[i].id === id) { hit = rows[i]; break; } }
    if (!hit) return { ok:false, why:'That homework is not there any more.' };
    if (hit.teacher && hit.teacher !== who && who !== _owner_()) {
      return { ok:false, why:'That was set by ' + hit.teacher + '. Only they (or the owner) can change it.' };
    }
    _hwWiden_(sh);
    sh.getRange(hit.row, _hwHeadCols_(sh).Remind).setValue(on ? 'on' : 'off');
  } catch (e) {
    return { ok:false, why:'Could not change it.' };
  } finally { if (lock) { try { lock.releaseLock(); } catch (e) {} } }
  if (on && !_hwReminderTrigger_()) {
    return { ok:false, why:'The reminders are on, but the 15-minute check could not be started. 🧪 Biology Labs ▸ 🩺 Check the set-up says why.' };
  }
  return { ok:true, data:_homeworkData_(undefined, who) };
}

/* Change the due date of homework already set (Daniel, 6 Oct 2026: "can the system change the due date … from the website
   and then automatically change it in Google Classroom?"). Gated like Remove and 🔔: a teacher changes their own, the
   owner anybody's. The date and time are read in the school's zone, as Set homework reads them (no time = the end of the
   day); the new due must be still to come, and after a later start. The 📚 Homework row is changed first, under the lock;
   then its Google Classroom assignment, outside it (Classroom can take seconds): CourseWork.patch of dueDate and dueTime
   only, which Classroom allows for an assignment this script posted. If Classroom refuses, the date is still changed here
   and the note says to change it in Classroom by hand. A summary already emailed for the old date goes again after the new
   one. Reminders already posted are not posted again; those still to come follow the new date. { ok, note, data } or
   { ok:false, why }. */
function homeworkChangeDue(d) {
  var who = _hwCaller_();
  if (!who) return { ok:false, why:'Not allowed.' };
  d = d || {};
  var id = String(d.id || '').trim(), time = String(d.time == null ? '' : d.time).trim();
  if (time && !_hwTime_(time)) return { ok:false, why:'The due time is not a time. Type it as hh:mm, or leave it empty for the end of the day.' };
  var due = _dueFrom_(d.due, time);
  if (!due) return { ok:false, why:'Give it a due date.' };
  if (due.getTime() <= Date.now()) return { ok:false, why:'The new due time (' + _hwWhen_(due.getTime()) + ') has passed. Choose a later one.' };
  var lock = null, hit = null, again = [];
  try { lock = LockService.getScriptLock(); lock.waitLock(20000); }
  catch (e) { return { ok:false, why:'Somebody else is changing the homework just now — try again in a moment.' }; }
  try {
    /* the row is found INSIDE the lock, by its id, as Remove finds it */
    var sh = _ensureHomeworkTab_(), rows = _homeworkRows_();
    for (var i = 0; i < rows.length; i++) { if (rows[i].id === id) { hit = rows[i]; break; } }
    if (!hit) return { ok:false, why:'That homework is not there any more.' };
    if (hit.teacher && hit.teacher !== who && who !== _owner_()) {
      return { ok:false, why:'That was set by ' + hit.teacher + '. Only they (or the owner) can change it.' };
    }
    var startMs = _hwMs_(hit.start);
    if (startMs && due.getTime() <= startMs) return { ok:false, why:'It must be due after it starts (' + hit.startText + '). Choose a later due time.' };
    if (_hwMs_(hit.due) === due.getTime()) return { ok:false, why:'That is already its due time.' };
    var hc = _hwHeadCols_(sh);
    sh.getRange(hit.row, hc.Due).setValue(due);
    if (hit.status === 'reported') { sh.getRange(hit.row, hc.Status).setValue('set'); sh.getRange(hit.row, hc.Reported).setValue(''); }
    /* due again later, so students are doing it again: back on the list (7 Oct 2026). Hidden is only ever read under its
       heading, so a row that reads as hidden has that heading, and hc.Hidden is its column. */
    if (hit.hidden) sh.getRange(hit.row, hc.Hidden).setValue('');
    /* a reminder skipped for the old due time (it had passed, or fell too near the night) can go at the new one (7 Oct
       2026). One that went is never posted again, nor one skipped because the reminder after it went. */
    var skipped = function (r) { return !!(r && r.at) && /^skipped:/.test(String(r.said || '')); }, rem = hit.rem || [];
    if (skipped(rem[1])) again.push(2);
    if (skipped(rem[0]) && (!(rem[1] && rem[1].at) || skipped(rem[1]))) again.push(1);
    again = again.filter(function (k) { return hc['Reminder ' + k] && hc['Reminder ' + k + ' students']; });
    again.forEach(function (k) { sh.getRange(hit.row, hc['Reminder ' + k]).setValue(''); sh.getRange(hit.row, hc['Reminder ' + k + ' students']).setValue(''); });
  } catch (e) {
    return { ok:false, why:'Could not change it.' };
  } finally { if (lock) { try { lock.releaseLock(); } catch (e) {} } }
  var when = _hwWhen_(due.getTime()), note;
  if (hit.course && hit.courseWork) {
    try {
      _needClassroom_();
      Classroom.Courses.CourseWork.patch({
        dueDate: { year: due.getUTCFullYear(), month: due.getUTCMonth() + 1, day: due.getUTCDate() },
        dueTime: { hours: due.getUTCHours(), minutes: due.getUTCMinutes() }
      }, hit.course, hit.courseWork, { updateMask: 'dueDate,dueTime' });
      note = 'It is now due ' + when + ', here and in Google Classroom.';
    } catch (e) {
      note = 'It is now due ' + when + ' here, but Google Classroom did not take it (' +
             String((e && e.message) || e).replace(/[A-Za-z0-9_-]{25,}/g, '…').slice(0, 140) +
             '). Change the due date in Classroom ▸ Classwork by hand.';
    }
  } else {
    note = 'It is now due ' + when + '. It was not posted to Google Classroom, so there is nothing to change there.';
  }
  if (hit.status === 'reported') note += ' The summary email goes again after the new due time.';
  if (again.length && hit.remindOn) note += ' A reminder skipped for the old due time can go before the new one.';
  if (hit.hidden) note += ' It was hidden: it is listed again, with the homework still to come.';
  _hwSnapTrigger_();                                   /* the record is written at the NEW due time (19 Nov 2026) */
  return { ok:true, note: note, data:_homeworkData_(undefined, who) };
}

/* Count pupils in a whole-class homework they are not in (Daniel, 6 Oct 2026: "the special case of these six students"):
   pupils who were in the class the day it was set, but came onto the Students tab later because the import had stopped part
   way. The teacher ticks them on the list (_homeworkData_ `outside`); only pupils in its class now and not in it already are
   added, to its Spec `setFor`, as if they had been on the tab that day. A pupil who joined or moved in later is left out
   unless ticked: homework set before they came never counts against them. Gated like Remove: a teacher their own homework,
   the owner anybody's. { ok, note, data } or { ok:false, why }. */
function homeworkAddPupils(d) {
  var who = _hwCaller_();
  if (!who) return { ok:false, why:'Not allowed.' };
  d = d || {};
  var id = String(d.id || '').trim(), want = [];
  (Array.isArray(d.emails) ? d.emails : []).slice(0, 200).forEach(function (e) { e = _cleanEmail_(e); if (e && want.indexOf(e) < 0) want.push(e); });
  if (!want.length) return { ok:false, why:'Tick the pupils to count in it.' };
  var lock = null, added = [], cls = '';
  try { lock = LockService.getScriptLock(); lock.waitLock(20000); }
  catch (e) { return { ok:false, why:'Somebody else is changing the homework just now — try again in a moment.' }; }
  try {
    /* the row is found INSIDE the lock, by its id, as Remove finds it */
    var sh = _ensureHomeworkTab_(), rows = _homeworkRows_(), hit = null;
    for (var i = 0; i < rows.length; i++) { if (rows[i].id === id) { hit = rows[i]; break; } }
    if (!hit) return { ok:false, why:'That homework is not there any more.' };
    if (hit.teacher && hit.teacher !== who && who !== _owner_()) {
      return { ok:false, why:'That was set by ' + hit.teacher + '. Only they (or the owner) can change it.' };
    }
    cls = String((hit.targets || {}).cls || '').trim().toUpperCase();
    if (!cls || !hit.setFor) return { ok:false, why:'Only homework set for a whole class can take pupils in.' };
    var roster = _studentDirectory_().students, have = {}, inClass = {};
    _hwPupils_(hit, roster).forEach(function (p) { have[p.email] = 1; });
    roster.forEach(function (p) { if (p.cls === cls) inClass[p.email] = 1; });
    want.forEach(function (e) { if (inClass[e] && !have[e]) added.push(e); });
    if (!added.length) return { ok:false, why:'Nobody to add: each ticked pupil is in it already, or no longer in ' + cls + '.' };
    var hc = _hwHeadCols_(sh), cell = sh.getRange(hit.row, hc.Spec), spec = {};
    try { spec = JSON.parse(String(cell.getValue() || '{}')) || {}; } catch (e) { spec = {}; }
    if (!Array.isArray(spec.setFor)) return { ok:false, why:'This homework’s list of pupils cannot be read.' };
    spec.setFor = spec.setFor.concat(added);
    cell.setValue(JSON.stringify(spec));
  } catch (e) {
    return { ok:false, why:'Could not change it.' };
  } finally { if (lock) { try { lock.releaseLock(); } catch (e) {} } }
  return { ok:true, note: added.length + ' pupil' + (added.length === 1 ? '' : 's') + ' of ' + cls + ' now count' + (added.length === 1 ? 's' : '') +
           ' in this homework.', data:_homeworkData_(undefined, who) };
}

/* Move a pupil to another class (Daniel, 6 Oct 2026: "there should be an option to move a student between classes … and then
   everything is ported"). A pupil's record is theirs, never the class's: homework set while they were in the old class
   still names them (its result stays theirs, and shows under their new class in ⏱️ Homework habits), their lab, Bio
   English and Write-Up work is theirs by their email, homework set for the new class from now on includes them, and the
   new class's earlier homework never counts against them. This writes the new class on the Students tab and on their row
   of every lab, Bio English and Write-Up tab, at once (Tidy up would also have put the lab rows right). Google Classroom
   is NOT changed: the teacher moves them there too (a script cannot put a pupil into a course without the pupil). Gated:
   a teacher on the list or the owner. { ok, note, data (the Students directory) } or { ok:false, why }.
   d.left (7 Oct 2026): into none of the classes, the class "LEFT <year>", for a pupil who leaves part way through the year
   (the import window finds the rest at the start of a new one). Moving them to a class brings them back. */
function studentMove(d) {
  var who = _hwCaller_();
  if (!who) return { ok:false, why:'Not allowed.' };
  d = d || {};
  var email = _cleanEmail_(d.email), to = String(d.cls == null ? '' : d.cls).replace(/\s+/g, ' ').trim().toUpperCase();
  if (!email) return { ok:false, why:'Which pupil?' };
  var left = d.left === true;
  if (left) to = _leftLabel_();
  else if (_isLeftClass_(to)) return { ok:false, why:'Choose a class. To take them out of every class, choose “Left: in no class”.' };
  if (!/^[A-Z0-9][A-Z0-9 .\-]{0,15}$/.test(to)) return { ok:false, why:'Choose the class to move them to.' };
  var lock = null, name = '', from = '';
  try { lock = LockService.getScriptLock(); lock.waitLock(20000); }
  catch (e) { return { ok:false, why:'The spreadsheet is busy just now (pupils saving). Try again in a moment.' }; }
  try {
    var stu = _sheet_(T_STUDENTS), n = stu.getLastRow() - 1;
    if (n < 1) return { ok:false, why:'There is nobody on the Students tab.' };
    var ec = _emailCol_(stu), v = stu.getRange(2, 1, n, ec).getValues(), at = -1;
    for (var i = 0; i < v.length; i++) { if (_cleanEmail_(v[i][ec - 1]) === email) { at = i; break; } }   /* the first row wins, as for a save */
    if (at < 0) return { ok:false, why:'That pupil is not on the Students tab.' };
    name = String(v[at][0] || '').trim(); from = String(v[at][1] || '').trim().toUpperCase();
    if (left && _isLeftClass_(from)) return { ok:false, why:(name || 'They') + ' is in none of the classes already.' };
    if (from === to) return { ok:false, why:(name || 'They') + ' is in ' + to + ' already.' };
    stu.getRange(at + 2, 2).setValue(to);
    /* their year group follows a class (20 Nov 2026, §cohort-archive); LEFT keeps it, so the year group can still be archived */
    if (!left) { var SCm = _studentCols_(stu), com = _classCohort_(to); if (SCm.cohort && com) stu.getRange(at + 2, SCm.cohort).setValue(com.grad); }
    /* their Course id follows them: the course most of their new class came from, or none (a class made by hand). Left with
       the old one, the next import of the old course listed them as "not in its Classroom course now" (the audit, 7 Oct 2026). */
    if (!left) {
      var cc = _headerCol_(stu, 'Course id', ec + 4);
      if (cc <= stu.getLastColumn()) {
        var cids = stu.getRange(2, cc, v.length, 1).getDisplayValues(), tally = {}, best = '';
        v.forEach(function (row, k) { var c = String(cids[k][0] || '').trim(); if (k !== at && c && String(row[1] || '').trim().toUpperCase() === to) tally[c] = (tally[c] || 0) + 1; });
        Object.keys(tally).forEach(function (c) { if (!best || tally[c] > tally[best]) best = c; });
        stu.getRange(at + 2, cc).setNumberFormat('@').setValue(best);
        /* and that course counts them in until its next import says otherwise (move them in Classroom too) */
        if (best) _noteListed_(best, email);
      }
    }
    /* their row on every tab that copies the class */
    var one = {}; one[email] = to;
    _classEverywhere_(one);
    _classesChanged_();
  } catch (e) {
    return { ok:false, why:'Could not move them.' };
  } finally { if (lock) { try { lock.releaseLock(); } catch (e) {} } }
  var note = left
    ? (name || 'They') + ' is in none of the classes now (' + to + '). Their records stay. If they are still in the class in Google Classroom, ' +
      'remove them there too: the next import puts them back.'
    : (name || 'They') + ' moved from ' + (from || 'no class') + ' to ' + to + '. Their homework and work go with them. Move them in Google Classroom too.';
  return { ok:true, note:note, data:_studentDirectory_(), trackerBase:_studentsTrackerBase_() };
}

/* Students ▸ a pupil's card ▸ Accommodation (Daniel, 8 Oct 2026): help for the pupils who need it, by the teacher's choice.
   On: after a SECOND, different wrong try at a question the page explains what the pupil got wrong, where an explanation is
   written: the labs' multiple-choice questions (their other types have none); Bio English's fix, trim, mark, keyword and exam
   cards (pick and choose explain every choice to everyone already, and so do the etymology cards' notes; order, build,
   gap and sort cards have no written explanation); every Write-Up test question. A keyword card's help never shows the
   answer in any form (labs/bio-english-lab/js/engine.js kwMeaning). Bio English also offers keyword meanings in Korean or Chinese (the pupil chooses: the switch at the top, and since 10 Nov 2026 under each flashcard). Off: as everyone else. It writes Yes or nothing into the pupil's
   Accommodation cell (the same cell a teacher can type in); a tab Tidy up has not given that column yet gets it inserted
   right after Course id.
   Each lab page reads it when it loads (the pupil's own answer: progress, english.mine, writeup.mine). Nothing else changes:
   no record, no mark. */
function studentAccommodation(d) {
  var who = _hwCaller_();
  if (!who) return { ok:false, why:'Not allowed.' };
  d = d || {};
  var email = _cleanEmail_(d.email), on = d.on === true;
  if (!email) return { ok:false, why:'Which pupil?' };
  var lock = null, name = '';
  try { lock = LockService.getScriptLock(); lock.waitLock(20000); }
  catch (e) { return { ok:false, why:'The spreadsheet is busy just now (pupils saving). Try again in a moment.' }; }
  try {
    var stu = _sheet_(T_STUDENTS), n = stu.getLastRow() - 1;
    if (n < 1) return { ok:false, why:'There is nobody on the Students tab.' };
    /* the column first: a tab without one gets it inserted right after Course id (never written over a column), then the rows */
    _studentTrailColumns_(stu);
    var C = _studentCols_(stu), ec = C.email, ac = C.acc, v = stu.getRange(2, 1, n, ec).getValues(), rows = [];
    if (!ac) return { ok:false, why:'The Students tab has no Accommodation column, and one could not be added. Press Tidy up, then try again.' };
    /* every row with that address: a save reads the first, and a second row (Tidy up names it) must not disagree */
    for (var i = 0; i < v.length; i++) { if (_cleanEmail_(v[i][ec - 1]) === email) rows.push(i); }
    if (!rows.length) return { ok:false, why:'That pupil is not on the Students tab.' };
    name = String(v[rows[0]][0] || '').trim();
    rows.forEach(function (r) { stu.getRange(r + 2, ac).setValue(on ? 'Yes' : ''); });
  } catch (e) {
    return { ok:false, why:'Could not change it.' };
  } finally { if (lock) { try { lock.releaseLock(); } catch (e) {} } }
  var note = on
    ? (name || 'This pupil') + ' has the accommodation now: after a second, different wrong try, their pages explain what they got ' +
      'wrong, where an explanation is written (the labs\' multiple-choice questions, most Bio English cards, the Write-Up tests); ' +
      'Bio English also offers keyword meanings in Korean or Chinese, on the flashcards and the keyword pages (they choose 한국어 or 中文). They see it the next time a page loads.'
    : (name || 'This pupil') + ' has no accommodation now: the pages work for them as for everyone else.';
  /* the cell is written: a directory that cannot be read now must not turn that into "could not be reached" */
  var dir = null, base = '';
  try { dir = _studentDirectory_(); base = _studentsTrackerBase_(); } catch (e) { dir = null; }
  return { ok:true, note: note + (dir ? '' : ' Press ↻ Refresh, at the top of the page, to see it on the card.'), data:dir, trackerBase:base };
}

/* ── §boarders (25 Nov 2026) ─────────────────────────────────────────────────────────────────────────────────────────────
   Daniel: boarders "should hand their devices at 9 o'clock. So any work submitted after, let's say, 9:45 means that they have
   a second device that they should not have … Up until 6 o'clock", and the status "should be easily editable from the student
   page … a little cross, so if they … leave the boarding houses, I click there". The Students tab's Boarder column holds the
   boarding house ("Iho"), or Yes; empty = a day pupil. The teacher page writes dates into it, in the school's zone:
     "Iho · from 2026-12-02"   made a boarder on their card: nights before that day do not count (a day pupil may use a device);
     "Iho · until 2026-11-25"  ✕: they stopped boarding that day; their nights as a boarder before it still count.
   The Boarders box marks a whole list at once with NO date (the school's list says they board, and the times already kept
   are read against it: Daniel, "make sure that you handle the data that already exists"). One period per pupil: a pupil who
   stops and starts again keeps the newer one. 📱 itself is worked out in ⏱️ Homework habits (§night). */
function _boardOf_(v) {
  var s = String(v == null ? '' : v).trim();
  if (!s) return null;
  var house = '', from = '', until = '';
  s.split(/\s*·\s*/).forEach(function (p) {
    var m = /^(from|until)\s+(\d{4}-\d\d-\d\d)$/i.exec(p);
    if (m) { if (m[1].toLowerCase() === 'from') from = m[2]; else until = m[2]; }
    else if (!house && p) house = p;
  });
  if (/^(no|n|x|false|[✗✘]️?)$/i.test(house)) return null;          /* in Korea X means no, as for Accommodation */
  if (/^(yes|y|true|boarder|[✓✔✅☑]️?)$/i.test(house)) house = '';
  return { house: house, from: from, until: until };
}
function _boardText_(b) {
  return [b.house || 'Yes'].concat(b.from ? ['from ' + b.from] : [], b.until ? ['until ' + b.until] : []).join(' · ');
}
/* a boarder on the night that begins on day ymd (yyyy-MM-dd, the school's zone) */
function _boardOn_(b, ymd) { return !!b && (!b.from || ymd >= b.from) && (!b.until || ymd < b.until); }
function _todayYmd_(now) { return Utilities.formatDate(new Date(now || Date.now()), _tz_(), 'yyyy-MM-dd'); }
/* the houses known: NLCS Jeju's four, then any other already written on the tab, each once (whatever its capitals) */
function _boardHouses_(seen) {
  var out = [], low = {};
  BOARD_HOUSES.concat(seen || []).forEach(function (h) { h = String(h || '').trim(); if (h && !low[h.toLowerCase()]) { low[h.toLowerCase()] = 1; out.push(h); } });
  return out;
}
/* a house as typed or pasted: one line, no "·" (it separates the dates), the list's separators off its ends, 40 characters */
function _boardHouse_(h) {
  h = String(h == null ? '' : h).replace(/[·\t\r\n]/g, ' ').replace(/\s+/g, ' ').replace(/^[\s,;:|\-–—]+|[\s,;:|\-–—]+$/g, '').slice(0, 40).trim();
  return /^(yes|y|true|boarder|no|n|x|false)$/i.test(h) ? '' : h;
}
/* The Boarder button and ✕ on a pupil's card. on: a boarder from today (or, already one, a new house); off: no longer one,
   from today. Every row with that address, as for Accommodation. */
function studentBoarder(d) {
  var who = _hwCaller_();
  if (!who) return { ok:false, why:'Not allowed.' };
  d = d || {};
  var email = _cleanEmail_(d.email), on = d.on === true, house = _boardHouse_(d.house);
  if (!email) return { ok:false, why:'Which pupil?' };
  var lock = null, name = '', note = '';
  try { lock = LockService.getScriptLock(); lock.waitLock(20000); }
  catch (e) { return { ok:false, why:'The spreadsheet is busy just now (pupils saving). Try again in a moment.' }; }
  try {
    var stu = _sheet_(T_STUDENTS), n = stu.getLastRow() - 1;
    if (n < 1) return { ok:false, why:'There is nobody on the Students tab.' };
    _studentTrailColumns_(stu);                    /* a tab from before gets the column, after Cohort, never over a column */
    var C = _studentCols_(stu), ec = C.email, bc = C.board;
    if (!bc) return { ok:false, why:'The Students tab has no Boarder column, and one could not be added. Press Tidy up, then try again.' };
    var v = stu.getRange(2, 1, n, Math.max(ec, bc)).getValues(), rows = [];
    for (var i = 0; i < v.length; i++) { if (_cleanEmail_(v[i][ec - 1]) === email) rows.push(i); }
    if (!rows.length) return { ok:false, why:'That pupil is not on the Students tab.' };
    name = String(v[rows[0]][0] || '').trim() || 'This pupil';
    var was = _boardOf_(v[rows[0]][bc - 1]), today = _todayYmd_(), now = _boardOn_(was, today), b;
    if (on) {
      if (now && (!house || house === was.house)) return { ok:false, why:name + ' is a boarder already.' };
      b = now ? { house: house, from: was.from, until: '' } : { house: house || (was ? was.house : ''), from: today, until: '' };
      note = now ? name + '’s boarding house is ' + house + ' now.'
                 : name + ' is a boarder' + (b.house ? ' (' + b.house + ')' : '') + ' from today. ⏱️ Homework habits marks 📱 when they work on homework ' +
                   'between 21:45 and 06:00 on a school night (Sunday to Thursday). Nights before today do not count.';
    } else {
      if (!now) return { ok:false, why:name + ' is not a boarder now.' };
      /* made a boarder today and taken off today: a mistake undone, no period at all */
      b = (was.from && was.from >= today) ? null : { house: was.house, from: was.from, until: today };
      note = b ? name + ' is no longer a boarder, from today. Their nights as a boarder before today still count in ⏱️ Homework habits.'
               : name + ' is not a boarder: today’s change is undone.';
    }
    var text = b ? _boardText_(b) : '';
    rows.forEach(function (r) { stu.getRange(r + 2, bc).setValue(text); });
  } catch (e) {
    return { ok:false, why:'Could not change it.' };
  } finally { if (lock) { try { lock.releaseLock(); } catch (e) {} } }
  var dir = null, base = '';
  try { dir = _studentDirectory_(); base = _studentsTrackerBase_(); } catch (e) { dir = null; }
  return { ok:true, note: note + (dir ? '' : ' Press ↻ Refresh, at the top of the page, to see it on the card.'), data:dir, trackerBase:base };
}
/* The Boarders box: a whole list at once, one pupil a line, their school email and their house (in any order: a copy of two
   columns of a spreadsheet, or "email, house"). Only pupils on the Students tab are marked, with no date; a boarder already
   keeps their dates (a new house is written); a pupil the teacher took off (✕, "until") is left as they are, by name, so a
   list from before never undoes it. Read and written in one go each. */
function studentBoardersFromList(d) {
  var who = _hwCaller_();
  if (!who) return { ok:false, why:'Not allowed.' };
  var text = String((d && d.text) || '');
  if (text.length > 200000) return { ok:false, why:'That is too long to read at once. Paste up to a few thousand lines at a time.' };
  var lines = [], order = [], noEmail = 0;
  text.split(/\r?\n/).forEach(function (line) {
    if (!line.trim()) return;
    var m = /[^\s,;<>"'()]+@[^\s,;<>"'()]+/.exec(line), em = m ? _cleanEmail_(m[0]) : '';
    if (!em) { noEmail++; return; }
    /* the house is a field that names a known house: a name or a class on the same line is never taken for one */
    lines.push({ em: em, fields: (line.slice(0, m.index) + '\t' + line.slice(m.index + m[0].length)).split(/[\t,;|]+/) });
    if (order.indexOf(em) < 0) order.push(em);
  });
  if (!order.length) return { ok:false, why:'There is no email address in what was pasted. Paste one pupil a line: their school email, then their boarding house.' };
  var lock = null, marked = 0, moved = 0, already = 0, kept = [], seen = {};
  try { lock = LockService.getScriptLock(); lock.waitLock(20000); }
  catch (e) { return { ok:false, why:'The spreadsheet is busy just now (pupils saving). Try again in a moment.' }; }
  try {
    var stu = _sheet_(T_STUDENTS), n = stu.getLastRow() - 1;
    if (n < 1) return { ok:false, why:'There is nobody on the Students tab.' };
    _studentTrailColumns_(stu);
    var C = _studentCols_(stu), ec = C.email, bc = C.board;
    if (!bc) return { ok:false, why:'The Students tab has no Boarder column, and one could not be added. Press Tidy up, then try again.' };
    var v = stu.getRange(2, 1, n, Math.max(ec, bc)).getValues(), col = v.map(function (r) { return [r[bc - 1]]; }), today = _todayYmd_(), changed = false;
    var known = {}, want = {};
    _boardHouses_(v.map(function (r) { var x = _boardOf_(r[bc - 1]); return x ? x.house : ''; })).forEach(function (h) { known[h.toLowerCase()] = h; });
    lines.forEach(function (L) {
      var h = '';
      L.fields.forEach(function (f) { f = String(f).trim().toLowerCase(); if (!h && known[f]) h = known[f]; });
      want[L.em] = h || want[L.em] || '';
    });
    v.forEach(function (r, i) {
      var em = _cleanEmail_(r[ec - 1]);
      if (!em || !(em in want)) return;
      var first = !seen[em]; seen[em] = 1;
      var was = _boardOf_(r[bc - 1]), house = want[em], b = null;
      if (_boardOn_(was, today)) {
        if (house && house !== was.house) { b = { house: house, from: was.from, until: '' }; if (first) moved++; }
        else if (first) already++;
      } else if (was && was.until) { if (first) kept.push(String(r[0] || '').trim() || em); }
      else { b = { house: house, from: '', until: '' }; if (first) marked++; }
      if (b) { col[i] = [_boardText_(b)]; changed = true; }
    });
    if (changed) stu.getRange(2, bc, n, 1).setValues(col);
  } catch (e) {
    return { ok:false, why:'Could not change it.' };
  } finally { if (lock) { try { lock.releaseLock(); } catch (e) {} } }
  var away = order.filter(function (em) { return !seen[em]; }).length, bits = [];
  bits.push(marked ? marked + ' pupil' + (marked === 1 ? ' is' : 's are') + ' boarders now' : 'Nobody new was marked');
  if (moved) bits.push(moved + ' boarder' + (moved === 1 ? '’s house was' : 's’ houses were') + ' changed');
  if (already) bits.push(already + ' ' + (already === 1 ? 'was a boarder' : 'were boarders') + ' already');
  if (kept.length) bits.push(kept.join(', ') + ' stopped boarding (you pressed ✕), so ' + (kept.length === 1 ? 'is' : 'are') + ' left as before: use the Boarder button on the card if that is wrong');
  if (away) bits.push(away + ' on the list ' + (away === 1 ? 'is' : 'are') + ' not on your Students tab (pupils you do not teach), and nothing was done for them');
  if (noEmail) bits.push(noEmail + ' line' + (noEmail === 1 ? ' has' : 's have') + ' no email address, and ' + (noEmail === 1 ? 'was' : 'were') + ' left out');
  var dir = null, base = '';
  try { dir = _studentDirectory_(); base = _studentsTrackerBase_(); } catch (e) { dir = null; }
  return { ok:true, marked: marked, moved: moved, already: already, kept: kept.length, away: away, noEmail: noEmail,
           note: bits.join('. ') + '.' + (dir ? '' : ' Press ↻ Refresh, at the top of the page, to see them.'), data:dir, trackerBase:base };
}

/* §held-results (reflection §40.206, 23 Oct 2026). Daniel: "whatever is there is still put in sync into the tracker, but it's
   not showing the student website … the teacher has to kind of have a conversation with that student and then click a button
   … in the NLCS biology … the student's tab". The reflection system's ✅ Sync teacher marks keeps the result of a pupil who
   did not finish the reflection, or never opened it, in the Student Progress Tracker's "🕓 Held results" tab, and the pupil
   sees nothing of it. The Students tab lists them ("Waiting for you"); 🔓 Release, after the teacher has talked with the
   pupil, appends one row to "🔓 Released results" (made on the first release; this script's only write to that tab, and it
   never writes the held tab), and the pupil's My assessments (the reflection's web app) shows the result at the next load.
   A held result whose pupil has a finished row of the same paper ("Class of …" or TEST) is not listed: that row is shown.
   Whose (reflection §40.248, Daniel, 10 Nov 2026: "only includes the ones from the spreadsheets where I am a teacher of
   their class or have been marked as ALL … or provide the option to hide them"): the reflection writes in each held row's
   HeldTeachers the emails that see it (the class's teachers and the ALL lines without Just my classes, from the
   👥 Classes and teachers tab of the spreadsheet that synced it). A teacher not named there does not see it and cannot
   release it. Since reflection §40.250 (Daniel, the same day: "this one really should only show the teacher that owns
   that class. And even if I'm in the all, that all teacher should not see that"): HeldTeachers holds the teachers typed
   beside the class ONLY, never the ALL line; an empty cell (no teacher named for the class, or a row synced by an older
   copy) is NOBODY's list: only this script's owner sees it, as one line per class and test under "No teacher named"
   (no names, no Release), so the tab can be filled and ✅ Sync teacher marks run again.
   🙈 Hide: a teacher's own list of results they do not want to see (a class that never does the reflection), kept per
   teacher in a script property (HELD_HIDE_KEY + email), folded under "Hidden by you"; nobody else's list changes. */
var HELD_TAB = '🕓 Held results', RELEASED_TAB = '🔓 Released results', HELD_HIDE_KEY = 'heldHidden:', HELD_HIDE_MAX = 8000;
var RELEASED_HEADERS = ['Email', 'AssessmentID', 'StudentName', 'Class', 'ReleasedBy', 'ReleasedAt'];
var HELD_RECENT_DAYS = 14;
function _heldKey_(email, aid) { var e = _cleanEmail_(email), a = String(aid == null ? '' : aid).trim(); return e && a ? e + '|' + a : ''; }
/* whether the held row's HeldTeachers lets this teacher see it: their email in it (§40.250: empty = nobody) */
function _heldSeenBy_(teachers, me) {
  var t = String(teachers == null ? '' : teachers).toLowerCase().trim();
  if (!t) return false;
  var m = _cleanEmail_(me);
  return !!m && t.split(/[,;\s]+/).some(function (e) { return _cleanEmail_(e) === m; });
}
/* this teacher's hidden results: ["<email>|<assessment id>", …] */
function _heldHidden_(me) {
  var m = _cleanEmail_(me);
  if (!m) return [];
  try { var v = JSON.parse(PropertiesService.getScriptProperties().getProperty(HELD_HIDE_KEY + m) || '[]'); return Array.isArray(v) ? v.map(String) : []; }
  catch (e) { return []; }
}
/* { list: [ waiting… ], recent: [ released in the last 14 days… ], hidden: [ waiting, hidden by this teacher… ],
     none: [ { cls, test, n } ], mine: true }
   each { email, name, cls, aid, test, what, since } (+ by, at); only the rows this teacher sees (§40.248, §40.250). `none`:
   for the script's owner only, the waiting results that name no teacher, counted per class and test (no names). */
function _heldResults_(me) {
  var out = { list: [], recent: [], hidden: [], none: [], mine: true }, id = _trackerId_();
  if (!id) return out;
  var wb = SpreadsheetApp.openById(id), held = wb.getSheetByName(HELD_TAB);
  if (!held || held.getLastRow() < 2) return out;
  var n = held.getLastRow() - 1, hd = held.getRange(1, 1, 1, held.getLastColumn()).getValues()[0], col = {};
  ['Email', 'StudentName', 'Class', 'AssessmentID', 'AssessmentName', 'HeldWhat', 'LastUpdated', 'HeldTeachers'].forEach(function (h) {
    var c = hd.indexOf(h); col[h] = c >= 0 ? held.getRange(2, c + 1, n, 1).getValues() : null;   /* the columns it shows only: a row's JSON cells are big */
  });
  if (!col.Email || !col.AssessmentID) return out;
  var rel = {}, rt = wb.getSheetByName(RELEASED_TAB);
  if (rt && rt.getLastRow() >= 2) {
    var rv = rt.getRange(1, 1, rt.getLastRow(), rt.getLastColumn()).getValues(), rh = rv[0];
    var re = rh.indexOf('Email'), ra = rh.indexOf('AssessmentID'), rb = rh.indexOf('ReleasedBy'), ry = rh.indexOf('ReleasedAt');
    for (var i = 1; i < rv.length; i++) { var k = re >= 0 && ra >= 0 ? _heldKey_(rv[i][re], rv[i][ra]) : ''; if (k) rel[k] = { by: rb >= 0 ? String(rv[i][rb] || '') : '', at: ry >= 0 ? rv[i][ry] : '' }; }
  }
  var fin = {};
  wb.getSheets().forEach(function (sh) {
    var nm = sh.getName(), last = sh.getLastRow();
    if ((!/^Class of \d{4}$/.test(nm) && nm !== 'TEST') || last < 2) return;
    var h2 = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0], e2 = h2.indexOf('Email'), a2 = h2.indexOf('AssessmentID');
    if (e2 < 0 || a2 < 0) return;
    var ev = sh.getRange(2, e2 + 1, last - 1, 1).getValues(), av = sh.getRange(2, a2 + 1, last - 1, 1).getValues();
    for (var j = 0; j < ev.length; j++) { var k2 = _heldKey_(ev[j][0], av[j][0]); if (k2) fin[k2] = true; }
  });
  var tz = _tz_(), now = Date.now(), hide = {}, owner = !!_cleanEmail_(me) && _cleanEmail_(me) === _owner_(), none = {};
  _heldHidden_(me).forEach(function (k) { hide[k] = true; });
  var day = function (v) { var t = v instanceof Date ? v.getTime() : Date.parse(String(v || '')); return isFinite(t) && t > 0 ? Utilities.formatDate(new Date(t), tz, 'd MMM') : ''; };
  var at = function (h, r) { return col[h] ? String(col[h][r][0] == null ? '' : col[h][r][0]).trim() : ''; };
  for (var r = 0; r < n; r++) {
    var key = _heldKey_(col.Email[r][0], col.AssessmentID[r][0]);
    if (!key || fin[key]) continue;
    if (!at('HeldTeachers', r)) {   /* §40.250: no teacher named for the class: nobody's list; the owner sees a count */
      if (owner && !rel[key]) {
        var nk = at('AssessmentName', r) + '|' + at('Class', r);
        (none[nk] = none[nk] || { cls: at('Class', r) || '—', test: at('AssessmentName', r) || String(col.AssessmentID[r][0]).trim(), n: 0 }).n++;
      }
      continue;
    }
    if (!_heldSeenBy_(at('HeldTeachers', r), me)) continue;   /* §40.248: another teacher's class */
    var it = { email: _cleanEmail_(col.Email[r][0]), name: at('StudentName', r), cls: at('Class', r), aid: String(col.AssessmentID[r][0]).trim(),
               test: at('AssessmentName', r) || String(col.AssessmentID[r][0]).trim(), what: at('HeldWhat', r), since: day(at('LastUpdated', r)) };
    if (!rel[key]) { (hide[key] ? out.hidden : out.list).push(it); continue; }
    var t = rel[key].at instanceof Date ? rel[key].at.getTime() : Date.parse(String(rel[key].at || ''));
    if (isFinite(t) && now - t <= HELD_RECENT_DAYS * 86400000) { it.by = rel[key].by; it.at = day(rel[key].at); it.ms = t; out.recent.push(it); }
  }
  var byCls = function (a, b) { return String(a.cls).localeCompare(String(b.cls)) || String(a.name).localeCompare(String(b.name)); };
  out.list.sort(byCls); out.hidden.sort(byCls);
  out.none = Object.keys(none).map(function (k) { return none[k]; }).sort(function (a, b) { return String(a.test).localeCompare(String(b.test)) || String(a.cls).localeCompare(String(b.cls)); });
  out.recent.sort(function (a, b) { return b.ms - a.ms; });
  out.recent = out.recent.slice(0, 40).map(function (x) { delete x.ms; return x; });
  return out;
}
/* the list for the page, or null when the tracker cannot be read just now (the page then says so, and nothing else breaks) */
function _heldResultsSafe_(me) { try { return _heldResults_(me); } catch (e) { Logger.log('_heldResults_: ' + e); return null; } }
/* 🙈 Hide / Show again: { keys: [ { email, aid }, … ], hide: true|false } — this teacher's own list only (§40.248). Kept
   to the results still waiting, and under the script property's size: the oldest hidden first out. */
function studentHeldHide(d) {
  var who = _hwCaller_();
  if (!who) return { ok:false, why:'Not allowed.' };
  d = d || {};
  var keys = (Array.isArray(d.keys) ? d.keys : []).slice(0, 300).map(function (k) { return _heldKey_(k && k.email, k && k.aid); }).filter(Boolean);
  if (!keys.length) return { ok:false, why:'Which results?' };
  var hide = d.hide !== false, cur = _heldHidden_(who), now = null;
  try { now = _heldResults_(who); } catch (e) { now = null; }
  if (now) {   /* only what still waits for this teacher stays on their list */
    var live = {};
    now.list.concat(now.hidden).forEach(function (x) { live[_heldKey_(x.email, x.aid)] = true; });
    cur = cur.filter(function (k) { return live[k]; });
  }
  keys.forEach(function (k) {
    var i = cur.indexOf(k);
    if (hide && i < 0) cur.push(k);
    if (!hide && i >= 0) cur.splice(i, 1);
  });
  while (cur.length && JSON.stringify(cur).length > HELD_HIDE_MAX) cur.shift();
  try {
    var sp = PropertiesService.getScriptProperties();
    if (cur.length) sp.setProperty(HELD_HIDE_KEY + who, JSON.stringify(cur)); else sp.deleteProperty(HELD_HIDE_KEY + who);
  } catch (e) { return { ok:false, why:'That could not be saved just now. Try again in a moment.' }; }
  var n = keys.length;
  return { ok:true, note: hide ? (n === 1 ? 'Hidden from your list. ' : n + ' results hidden from your list. ') + 'Their class\'s other teachers still see them; "Hidden by you" shows them again.'
                               : (n === 1 ? 'Back on your list.' : n + ' results back on your list.'),
           held: _heldResultsSafe_(who) };
}
/* 🔓 Release: { email, aid } — the teacher has talked with the pupil; their held result shows on My assessments */
function studentRelease(d) {
  var who = _hwCaller_();
  if (!who) return { ok:false, why:'Not allowed.' };
  d = d || {};
  var email = _cleanEmail_(d.email), aid = String(d.aid == null ? '' : d.aid).trim().slice(0, 120), key = _heldKey_(email, aid);
  if (!key) return { ok:false, why:'Which student and which test?' };
  var id = _trackerId_();
  if (!id) return { ok:false, why:'The Student Progress Tracker is not set yet (🧪 Biology Labs ▸ settings, TRACKER_ID).' };
  var lock = null, name = '', test = '', already = false;
  try { lock = LockService.getScriptLock(); lock.waitLock(20000); }
  catch (e) { return { ok:false, why:'The spreadsheet is busy just now (pupils saving). Try again in a moment.' }; }
  try {
    var wb = SpreadsheetApp.openById(id), held = wb.getSheetByName(HELD_TAB), found = -1, hv = null, hd = null;
    if (held && held.getLastRow() >= 2) {
      hd = held.getRange(1, 1, 1, held.getLastColumn()).getValues()[0];
      var e1 = hd.indexOf('Email'), a1 = hd.indexOf('AssessmentID');
      if (e1 >= 0 && a1 >= 0) {
        var ev = held.getRange(2, e1 + 1, held.getLastRow() - 1, 1).getValues(), av = held.getRange(2, a1 + 1, held.getLastRow() - 1, 1).getValues();
        for (var i = 0; i < ev.length; i++) if (_heldKey_(ev[i][0], av[i][0]) === key) { found = i + 2; break; }
      }
    }
    if (found < 0) return { ok:false, why:'That result is not held any more. If the student has finished the reflection, they can see it already.' };
    hv = held.getRange(found, 1, 1, hd.length).getValues()[0];
    var pick = function (h) { var c = hd.indexOf(h); return c >= 0 ? String(hv[c] == null ? '' : hv[c]).trim() : ''; };
    if (!pick('HeldTeachers'))   /* §40.250: no teacher named for the class: nobody releases it until the tab names one */
      return { ok:false, why:'No teacher is named for that student\'s class in 👥 Classes and teachers (in the spreadsheet of that test). Type the class\'s teacher there, then run ✅ Sync teacher marks.' };
    if (!_heldSeenBy_(pick('HeldTeachers'), who))   /* §40.248, §40.250: only the class's own teachers release it */
      return { ok:false, why:'That student is not in one of your classes (👥 Classes and teachers, in the spreadsheet of that test). Ask their teacher to release it.' };
    name = pick('StudentName'); test = pick('AssessmentName') || aid;
    var rt = wb.getSheetByName(RELEASED_TAB);
    if (!rt) {
      rt = wb.insertSheet(RELEASED_TAB);
      rt.getRange(1, 1, 1, RELEASED_HEADERS.length).setValues([RELEASED_HEADERS]).setFontWeight('bold');
      rt.setFrozenRows(1);
    } else if (rt.getLastRow() >= 2) {
      var rh = rt.getRange(1, 1, 1, rt.getLastColumn()).getValues()[0], re = rh.indexOf('Email'), ra = rh.indexOf('AssessmentID');
      if (re >= 0 && ra >= 0) {
        var rv = rt.getRange(2, 1, rt.getLastRow() - 1, rh.length).getValues();
        for (var j = 0; j < rv.length; j++) if (_heldKey_(rv[j][re], rv[j][ra]) === key) { already = true; break; }
      }
    }
    if (!already) rt.appendRow([email, aid, name, pick('Class'), who, new Date()]);
  } catch (e) {
    Logger.log('studentRelease: ' + e);
    return { ok:false, why:'Could not release it: the Student Progress Tracker could not be written just now. Try again in a moment.' };
  } finally { if (lock) { try { lock.releaseLock(); } catch (e) {} } }
  return { ok:true, note: (name || 'The student') + (already ? ' could already see ' : ' can now see ') + test + ' on My assessments (they may need to reload the page).',
           held: _heldResultsSafe_(who) };
}

/* ── 🗄️ Archive a finished year group (20 Nov 2026, §cohort-archive) ──
   Daniel, 20 Nov 2026: "have a tab that archives this information, not necessarily remove it … so it's very easy to create a
   copy later with just the archives … in the same spreadsheet … beautifully, nicely organize the information of archived
   students"; the archive tabs hidden ("so we don't have a lot of tabs"); archived pupils taken out of the live tabs; only the
   people with the analysis website (its 👥 list) may do it; "very delicate … so that you don't have blank rows, and then that
   it doesn't break the system". The same day: only THIS spreadsheet is archived (the test and reflection spreadsheets belong
   to one year group and are not touched); past years are shown filtered as past years, not hidden; the button belongs to the
   homework part of the teacher page.
   WHO IS ARCHIVED. A year group (its Cohort, the year it finishes Year 11) has finished from 1 August of that year. Its pupils
   are archived when they are in none of this year's classes: their class is LEFT …, or a class code that now belongs to
   another year group (last year's 11C). A pupil of that year group in a class of this year (12IB: most Y11s carry on into
   the IB with the same address) stays as they are. Its homework goes too: the 📚 Homework rows of that Cohort set before
   1 August of that year (Years 9–11); homework set for 12IB later stays. The button works only once a class has been
   imported this school year (_notThisYear_().imported), so pupils going into Year 12 are in their new class first.
   THE JOB (kind `arch` in the job engine, one piece at a time, carried on by trigger after Google's six minutes):
     1. summary: 🗄️ Past pupils (one line per pupil) and 🗄️ Past homework (one line per homework and pupil: by the due date,
        in the end), from the live tabs. Its Past pupils lines (column Run = the job's id) are the list every later step reads.
     2. copy:<tab>: every row of those pupils (📚 Homework: those rows), word for word, into 🗄️ Every row (Came from · Year
        group · Archived · Run · Line, then the tab's own cells; a 'headings' line first). A step run again first takes out
        the lines it wrote before, so nothing is copied twice.
     3. remove:Students: under the script lock, each row of the list that is still in none of this year's classes, after its
        copy is found (or written again: a save that arrived after the copy). Their saves are refused from then on.
     4. remove:<tab>: the rows of the pupils who left the Students tab in step 3, bottom up, a few seconds at a time under the
        lock pupils' saves take, each row checked against its copy first; then the 📚 Homework rows. No empty row is left.
     5. finish: the four 🗄️ tabs hidden, a line in 🗄️ Archive, the caches that name those pupils cleared.
   A job stopped part way (⏹ Stop, the day's brake, an error) is kept (ARCHIVE_PART): the next press carries on with the same
   run, so nothing is copied twice and nothing is removed without its copy. */
var T_ARC = '🗄️ Archive', T_ARC_PUPILS = '🗄️ Past pupils', T_ARC_HW = '🗄️ Past homework', T_ARC_ROWS = '🗄️ Every row';
var ARC_TABS = [T_ARC, T_ARC_PUPILS, T_ARC_HW, T_ARC_ROWS];
var ARC_JOB_KEY = 'ARCHIVE_JOB', ARC_LAST_KEY = 'ARCHIVE_LAST', ARC_PART_KEY = 'ARCHIVE_PART';
var ARC_STEP_BY_MS = 4 * 60 * 1000, ARC_FIRST_MS = 20 * 1000, ARC_LOCK_MS = 4000, ARC_LAST_DAYS = 7;
var ARC_PRE = ['Came from', 'Year group', 'Archived', 'Run', 'Line'];
var ARC_HEAD = ['Year group', 'Archived', 'By', 'Pupils', 'Homework', 'Rows copied', 'Where they came from', 'Stayed', 'Run'];
var ARC_HW_HEAD = ['Year group', 'Homework', 'Set by', 'Class', 'Year', 'Due', 'Pupil', 'Class then', 'By the due date', 'In the end',
                   'Done', 'Out of', 'Homework id', 'Archived', 'Run'];
var ARC_SAY = { done: 'done', partly: 'part done', none: 'not started', tried: 'tried, none right' };

/* 1 August of a graduation year, in the school's zone: the day that year group has left Year 11 */
function _arcFinishMs_(grad) {
  try { return Utilities.parseDate(grad + '-08-01 00:00:00', _tz_(), 'yyyy-MM-dd HH:mm:ss').getTime(); }
  catch (e) { return new Date(grad, 7, 1).getTime(); }
}
/* a class of this school year that still holds that year group (12IB for the Class of 2027 in 2027–28): the pupil stays */
function _arcCurrent_(cls, grad, now) {
  cls = String(cls || '').trim().toUpperCase();
  if (!cls || cls === 'TEST' || _isLeftClass_(cls)) return false;
  var co = _classCohort_(cls, now);
  return !!(co && co.grad === grad);
}
/* The year groups that have finished Year 11 and still have pupils or homework in the live tabs:
   { sy, ready (a class imported this school year), list: [{ grad, title, pupils:[{email,name,cls}], stay:[{name,cls}], hw:[id] }] } */
function _finishedCohorts_(now) {
  now = now || new Date();
  var sy = _schoolStartYear_(now), out = { sy: sy, ready: false, list: [], imported: [], noCohort: 0 }, by = {}, noCohort = 0;
  var mk = function (g) { return by[g] || (by[g] = { grad: g, title: 'Class of ' + g, pupils: [], stay: [], hw: [] }); };
  var sh = _ss_().getSheetByName(T_STUDENTS);
  if (sh && sh.getLastRow() >= 2) {
    var SC = _studentCols_(sh);
    if (SC.cohort) {
      var v = sh.getRange(2, 1, sh.getLastRow() - 1, Math.max(SC.email, SC.cohort)).getValues(), seen = {};
      for (var i = 0; i < v.length; i++) {
        var em = _cleanEmail_(v[i][SC.email - 1]), g = Number(v[i][SC.cohort - 1]) || 0;
        if (em && !g && _isLeftClass_(v[i][1])) noCohort++;   /* left before the Cohort column: no year group takes them */
        if (!em || seen[em] || !(g >= 2000 && g <= sy)) continue;
        seen[em] = 1;
        var cls = String(v[i][1] || '').trim().toUpperCase();
        if (cls === 'TEST') continue;
        var p = { email: em, name: String(v[i][0] || '').trim(), cls: cls };
        if (_arcCurrent_(cls, g, now)) mk(g).stay.push({ name: p.name, cls: cls }); else mk(g).pupils.push(p);
      }
    }
  }
  if (_ss_().getSheetByName(T_HOMEWORK)) {
    _homeworkRows_().forEach(function (hw) {
      var g = Number(hw.cohort) || 0, made = _hwMs_(hw.created);
      if (g >= 2000 && g <= sy && made && made < _arcFinishMs_(g)) mk(g).hw.push(hw.id);
    });
  }
  out.list = Object.keys(by).map(Number).sort(function (a, b) { return a - b; }).map(function (g) { return by[g]; })
    .filter(function (c) { return c.pupils.length || c.hw.length; });
  if (out.list.length) {
    try { out.ready = _notThisYear_().imported > 0; } catch (e) { out.ready = false; }
    out.imported = _arcImportedClasses_(sy);     /* the review, 20 Nov 2026: say WHICH classes, so a Year 12 not imported yet shows */
    out.noCohort = noCohort;
  }
  return out;
}
/* The classes imported this school year (the import's own record, read without writing it), for the confirm step */
function _arcImportedClasses_(sy) {
  var o = null, out = [];
  try { o = JSON.parse(PropertiesService.getScriptProperties().getProperty(IMPORTED_INDEX_KEY + sy) || 'null'); } catch (e) { o = null; }
  var at = (o && o.at) || {};
  if (!Object.keys(at).length) return out;
  var sh = _ss_().getSheetByName(T_STUDENTS);
  if (!sh || sh.getLastRow() < 2) return out;
  var ec = _emailCol_(sh), cc = _headerCol_(sh, 'Course id', ec + 4);
  if (cc > sh.getLastColumn()) return out;
  var n = sh.getLastRow() - 1, cls = sh.getRange(2, 2, n, 1).getValues(), cid = sh.getRange(2, cc, n, 1).getDisplayValues();
  for (var i = 0; i < n; i++) {
    var c = String(cls[i][0] || '').trim().toUpperCase(), k = String(cid[i][0] || '').trim();
    if (c && k && c !== 'TEST' && !_isLeftClass_(c) && Object.prototype.hasOwnProperty.call(at, k) && out.indexOf(c) < 0) out.push(c);
  }
  return out.sort(_byClass_);
}
/* The tabs that hold one row per pupil, with the column their address is in (Students: by its heading) */
function _arcSources_() {
  var out = [{ tab: T_STUDENTS, col: 0 }];
  LABS.forEach(function (l) { out.push({ tab: l.name, col: LAB_EMAIL }); });
  out.push({ tab: T_ENGLISH, col: EN_EMAIL }, { tab: T_WRITEUP, col: WU_EMAIL }, { tab: T_PRACT, col: PR_EMAIL }, { tab: T_MODEL_VISITS, col: -1 });
  return out.filter(function (s) { return !!_ss_().getSheetByName(s.tab); });
}
function _arcSourceOf_(tab) { var o = { tab: tab, col: 0 }; _arcSources_().forEach(function (s) { if (s.tab === tab) o = s; }); return o; }
function _arcEmailCol_(sh, src) {
  if (src.tab === T_STUDENTS) return _emailCol_(sh);
  if (src.col < 0) return _headerCol_(sh, 'School email', 2);
  return src.col;
}
/* A cell as the words a copy keeps: 🗄️ Every row is plain text (written as text, so Sheets never turns a 21-digit Classroom id
   into a rounded number, "8/8" into a date or "=…" into a formula); a date as its exact moment (ISO, UTC) */
function _arcText_(x) { return _hwIsDate_(x) ? x.toISOString() : String(x == null ? '' : x); }
/* A row as text, to compare a row with its copy: empty cells at the end dropped */
function _arcKey_(cells) {
  var a = (cells || []).map(_arcText_);
  while (a.length && a[a.length - 1] === '') a.pop();
  return JSON.stringify(a);
}
/* An archive tab, made the first time it is needed, with its headings and a light look; hidden with the others at the end */
function _arcTab_(name, head) {
  var ss = _ss_(), sh = ss.getSheetByName(name);
  if (sh) return sh;
  var was = null; try { was = ss.getActiveSheet(); } catch (e) { was = null; }
  sh = ss.insertSheet(name);
  if (sh.getMaxColumns() < head.length) sh.insertColumnsAfter(sh.getMaxColumns(), head.length - sh.getMaxColumns());
  sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold').setFontColor('#FFFFFF').setBackground('#1E3A4C');
  try { sh.setFrozenRows(1); sh.setTabColor('#5B707E'); } catch (e) {}
  /* hidden from the start (the review: from the menu a new tab came up in front of the teacher until the end) */
  try { if (was && was !== sh) ss.setActiveSheet(was); sh.hideSheet(); } catch (e) {}
  return sh;
}
/* Lines added under the last row, the tab widened first when a line is wider than it */
function _arcAppend_(sh, lines, asText) {
  if (!lines.length) return;
  var w = 0; lines.forEach(function (l) { if (l.length > w) w = l.length; });
  if (sh.getMaxColumns() < w) sh.insertColumnsAfter(sh.getMaxColumns(), w - sh.getMaxColumns());
  var at = sh.getLastRow() + 1;
  _room_(sh, at + lines.length - 1);
  var rg = sh.getRange(at, 1, lines.length, w);
  if (asText) rg.setNumberFormat('@');
  rg.setValues(lines.map(function (l) { var r = l.slice(); while (r.length < w) r.push(''); return r; }));
}
/* Google refuses to delete every row under the frozen ones: a spare row is added first when the rows going are all of them */
function _arcRoom_(sh, n) {
  var f = 0; try { f = sh.getFrozenRows() || 0; } catch (e) { f = 0; }
  if (n && sh.getMaxRows() - f <= n) sh.insertRowsAfter(sh.getMaxRows(), 1);
}
/* Rows (2-based numbers) removed bottom up, a run of neighbours at a time */
function _arcDeleteRows_(sh, rows) {
  _arcRoom_(sh, rows.length);
  rows = rows.slice().sort(function (a, b) { return b - a; });
  for (var k = 0; k < rows.length; ) {
    var j = k;
    while (j + 1 < rows.length && rows[j + 1] === rows[j] - 1) j++;
    sh.deleteRows(rows[j], j - k + 1);
    k = j + 1;
  }
}
/* The lines of one run (and one tab, when asked) in a tab whose column `runCol` holds the run: their row numbers */
function _arcLinesOf_(sh, runCol, run, tabCol, tab) {
  var out = [];
  if (!sh || sh.getLastRow() < 2) return out;
  var w = Math.max(runCol, tabCol || 0), v = sh.getRange(2, 1, sh.getLastRow() - 1, w).getValues();
  v.forEach(function (r, i) { if (String(r[runCol - 1]) === run && (!tabCol || String(r[tabCol - 1]) === tab)) out.push(i + 2); });
  return out;
}
/* The run's pupils: the addresses on its 🗄️ Past pupils lines */
function _arcPupils_(job) {
  var sh = _ss_().getSheetByName(T_ARC_PUPILS), out = {};
  if (!sh || sh.getLastRow() < 2) return out;
  var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  var ec = head.indexOf('School email') + 1, rc = head.indexOf('Run') + 1;
  if (!ec || !rc) return out;
  sh.getRange(2, 1, sh.getLastRow() - 1, Math.max(ec, rc)).getValues().forEach(function (r) {
    if (String(r[rc - 1]) === job.id) { var e = _cleanEmail_(r[ec - 1]); if (e) out[e] = 1; }
  });
  return out;
}
/* The copies already in 🗄️ Every row for one run and tab: their text, to check a row against before it is removed */
function _arcCopies_(job, tab) {
  var sh = _ss_().getSheetByName(T_ARC_ROWS), keys = {};
  if (!sh || sh.getLastRow() < 2) return keys;
  var rows = _arcLinesOf_(sh, 4, job.id, 1, tab), w = sh.getLastColumn();
  if (!rows.length || w <= ARC_PRE.length) return keys;
  var lo = rows[0], hi = rows[rows.length - 1];
  var v = sh.getRange(lo, 1, hi - lo + 1, w).getValues();
  rows.forEach(function (r) { var line = v[r - lo]; if (String(line[4]) !== 'headings') keys[_arcKey_(line.slice(ARC_PRE.length))] = 1; else keys.__head = true; });
  return keys;
}
function _arcLine_(job, tab, line, cells) {
  return [tab, 'Class of ' + job.grad, Utilities.formatDate(new Date(job.started || Date.now()), _tz_(), 'yyyy-MM-dd'), job.id, String(line)]
    .concat(cells.map(_arcText_));
}

/* ── the steps ── */
function _arcSteps_(job) {
  var src = (job.src || []);
  return ['summary'].concat(src.map(function (t) { return 'copy:' + t; }), ['copy:' + T_HOMEWORK],
    ['remove:' + T_STUDENTS], src.filter(function (t) { return t !== T_STUDENTS; }).map(function (t) { return 'remove:' + t; }),
    ['remove:' + T_HOMEWORK, 'sweep', 'finish']);
}
/* One step: true when it is done, false when it must carry on in the next piece (time, or pupils' saves holding the lock) */
function _arcStep_(job, name, deadline) {
  if (name === 'summary') return _arcSummary_(job);
  if (name.indexOf('copy:') === 0) return _arcCopy_(job, name.slice(5));
  if (name.indexOf('remove:') === 0) return _arcRemove_(job, name.slice(7), deadline);
  if (name === 'sweep') return _arcSweep_(job, deadline);
  if (name === 'finish') return _arcFinish_(job);
  return true;
}
/* Once more over every tab but Students (the review, 20 Nov 2026): a save that read the class list before the Students step
   and then waited for the lock may have made a new row for a pupil who has left; it is copied and taken out too */
function _arcSweep_(job, deadline) {
  job.swept = job.swept || {};
  var tabs = (job.src || []).filter(function (t) { return t !== T_STUDENTS; });
  for (var i = 0; i < tabs.length; i++) {
    if (job.swept[tabs[i]]) continue;
    if (!_arcRemove_(job, tabs[i], deadline)) return false;
    job.swept[tabs[i]] = 1;
  }
  return true;
}
/* 1. 🗄️ Past pupils and 🗄️ Past homework, from the live tabs, before anything moves */
function _arcSummary_(job) {
  var now = new Date(job.started || Date.now());
  var F = _finishedCohorts_(new Date()), C = null;
  F.list.forEach(function (c) { if (c.grad === job.grad) C = c; });
  var pupils = C ? C.pupils : [], want = {};
  pupils.forEach(function (p) { want[p.email] = p; });
  job.stayed = C ? C.stay.length : 0;
  job.stayCls = C ? C.stay.map(function (s) { return s.cls; }).filter(function (x, i, a) { return a.indexOf(x) === i; }).slice(0, 6) : [];
  if (!job.hw) job.hw = C ? C.hw.slice(0, 400) : [];
  /* homework: who it was for and how they did, by the same rules as Set homework and the pupil's own Homework tab */
  var man = _hwManifest_(), dir = _studentDirectory_(), roster = dir.students, nowMs = Date.now();
  var list = _homeworkRows_().filter(function (hw) { return job.hw.indexOf(hw.id) >= 0; });
  var ids = [], need = {}, pf = {};
  list.forEach(function (hw) {
    hw.tasks.forEach(function (t) { if (ids.indexOf(t.labId) < 0) ids.push(t.labId); });
    var ps = _hwPupils_(hw, roster); pf[hw.id] = ps; ps.forEach(function (p) { need[p.email] = 1; });
  });
  var index = ids.length ? _hwLabIndex_(ids, need) : {}, ex = null, exf = function () { return ex || (ex = _hwTimesIndex_(ids, need)); };
  var hwLines = [], tally = {};
  list.forEach(function (hw) {
    var D = _hwMs_(hw.due), cls = String((hw.targets || {}).cls || '').trim().toUpperCase() || hw.who;
    var yr = _hwYearOf_(hw, job.grad, D || _hwMs_(hw.created));
    (pf[hw.id] || []).forEach(function (p) {
      var s = _hwScoreOne_(hw, p.email, index, man), endSt = (s.state === 'none' && s.tried) ? 'tried' : s.state;
      var bd = D && nowMs > D ? _hwByDue_(hw, p.email, s, index, exf, man, nowMs) : null;
      var dueSt = bd && !bd.unknown ? bd.state : '';
      var t = tally[p.email] || (tally[p.email] = { set: 0, due: 0 });
      t.set++; if (dueSt === 'done') t.due++;
      hwLines.push(['Class of ' + job.grad, hw.title, hw.teacher, cls, yr ? 'Year ' + yr : '', D ? new Date(D) : '', p.name, p.cls,
                    dueSt ? (ARC_SAY[dueSt] || dueSt) : (D ? 'not known' : 'no due date'), ARC_SAY[endSt] || endSt,
                    s.done, s.total, hw.id, now, job.id]);
    });
  });
  /* the pupils: their Students row (each lab's best, Labs started, Average, Accommodation), and their other tabs in numbers */
  var stu = _ss_().getSheetByName(T_STUDENTS), SC = _studentCols_(stu), head = stu.getRange(1, 1, 1, stu.getLastColumn()).getValues()[0]
    .map(function (h) { return String(h || '').replace(/^✎\s*/, '').trim(); });
  var colOf = function (h) { return head.indexOf(h); };
  var rows = stu.getLastRow() > 1 ? stu.getRange(2, 1, stu.getLastRow() - 1, stu.getLastColumn()).getValues() : [];
  var countOf = function (tab, col, valCol) {
    var sh = _ss_().getSheetByName(tab), o = {};
    if (!sh || sh.getLastRow() < 2 || sh.getLastColumn() < col) return o;
    sh.getRange(2, 1, sh.getLastRow() - 1, Math.max(col, valCol || 0)).getValues().forEach(function (r) {
      var e = _cleanEmail_(r[col - 1]); if (!e || !want[e]) return;
      o[e] = valCol ? (Number(r[valCol - 1]) || 0) : (o[e] || 0) + 1;
    });
    return o;
  };
  var enDone = countOf(T_ENGLISH, EN_EMAIL, 7), wuDone = countOf(T_WRITEUP, WU_EMAIL, 3), prN = countOf(T_PRACT, PR_EMAIL, 0);
  var labNames = LABS.map(function (l) { return l.name; });
  var pHead = ['Year group', 'Name', 'Last class', 'School email'].concat(labNames,
    ['Labs started', 'Average', 'Bio English sets finished', 'Write-Up parts finished', 'Practicals', 'Homework set', 'Done by the due date',
     'Accommodation', 'Archived', 'Run']);
  var pLines = [], seen = {};
  rows.forEach(function (r) {
    var e = _cleanEmail_(r[SC.email - 1]); if (!e || !want[e] || seen[e]) return;
    seen[e] = 1;
    var t = tally[e] || { set: 0, due: 0 };
    pLines.push(['Class of ' + job.grad, String(r[0] || '').trim(), String(r[1] || '').trim(), e]
      .concat(labNames.map(function (n) { var c = colOf(n); return c >= 0 ? r[c] : ''; }),
        [colOf('Labs started') >= 0 ? r[colOf('Labs started')] : '', colOf('Average') >= 0 ? r[colOf('Average')] : '',
         enDone[e] || 0, wuDone[e] || 0, prN[e] || 0, t.set, t.due,
         SC.acc && _accOn_(r[SC.acc - 1]) ? 'Yes' : '', now, job.id]));
  });
  /* written: this run's earlier lines out first (a step run again writes nothing twice) */
  var ps = _arcTab_(T_ARC_PUPILS, pHead);
  var have = ps.getRange(1, 1, 1, ps.getLastColumn()).getValues()[0].map(String), pRun = have.indexOf('Run') + 1;
  if (pRun) _arcDeleteRows_(ps, _arcLinesOf_(ps, pRun, job.id));
  if (have.join('|') !== pHead.join('|')) {     /* a lab added since the tab was made: its own headings, the same order */
    pLines = pLines.map(function (l) { return have.map(function (h) { var k = pHead.indexOf(h); return k >= 0 ? l[k] : ''; }); });
  }
  _arcAppend_(ps, pLines);
  var hs = _arcTab_(T_ARC_HW, ARC_HW_HEAD);
  _arcDeleteRows_(hs, _arcLinesOf_(hs, ARC_HW_HEAD.length, job.id));
  _arcAppend_(hs, hwLines);
  job.counts = job.counts || {};
  job.counts.pupils = pLines.length; job.counts.homework = list.length;
  return true;
}
/* 2. One tab's rows of the run, word for word, into 🗄️ Every row */
function _arcCopy_(job, tab) {
  var sh = _ss_().getSheetByName(tab), out = _arcTab_(T_ARC_ROWS, ARC_PRE);
  _arcDeleteRows_(out, _arcLinesOf_(out, 4, job.id, 1, tab));
  job.counts = job.counts || {};
  if (!sh || sh.getLastRow() < 1) { job.counts[tab] = 0; return true; }
  var w = sh.getLastColumn(), lines = [], n = 0;
  var head = sh.getRange(1, 1, 1, w).getValues()[0];
  if (sh.getLastRow() >= 2) {
    var v = sh.getRange(2, 1, sh.getLastRow() - 1, w).getValues();
    var pick;
    if (tab === T_HOMEWORK) {
      var ic = head.map(function (h) { return String(h || '').replace(/^✎\s*/, '').trim(); }).indexOf('ID');
      var ids = {}; (job.hw || []).forEach(function (x) { ids[x] = 1; });
      pick = function (r) { return ic >= 0 && ids[String(r[ic])]; };
    } else {
      var want = _arcPupils_(job), ec = _arcEmailCol_(sh, _arcSourceOf_(tab));
      pick = function (r) { return !!want[_cleanEmail_(r[ec - 1])]; };
    }
    v.forEach(function (r, i) { if (pick(r)) { lines.push(_arcLine_(job, tab, i + 2, r)); n++; } });
  }
  if (lines.length) lines.unshift(_arcLine_(job, tab, 'headings', head));
  _arcAppend_(out, lines, true);
  job.counts[tab] = n;
  return true;
}
/* 3–4. Remove one tab's rows of the run: each row's copy found first (or written now, under the lock), bottom up, a few seconds
   at a time under the script lock pupils' saves take, each time read afresh. Students: only a pupil still in none of this year's
   classes; every other tab: only the pupils the Students step took out; 📚 Homework: the run's homework. */
function _arcRemove_(job, tab, deadline) {
  var sh = _ss_().getSheetByName(tab);
  if (!sh) return true;
  var who = null, ids = null;
  if (tab === T_HOMEWORK) { ids = {}; (job.hw || []).forEach(function (x) { ids[x] = 1; }); }
  else {
    who = _arcPupils_(job);
    if (tab !== T_STUDENTS) {             /* only those no longer on the Students tab */
      var stu = _ss_().getSheetByName(T_STUDENTS);
      if (stu && stu.getLastRow() > 1) {
        var ec0 = _emailCol_(stu);
        stu.getRange(2, ec0, stu.getLastRow() - 1, 1).getValues().forEach(function (r) { var e = _cleanEmail_(r[0]); if (e) delete who[e]; });
      }
    }
  }
  var copies = _arcCopies_(job, tab), kept = 0;
  for (;;) {
    if (Date.now() > deadline) return false;
    var lock = LockService.getScriptLock();
    try { lock.waitLock(20000); } catch (e) { job.busyStop = true; return false; }
    var left = 0;
    try {
      if (sh.getLastRow() < 2) return true;
      var w = sh.getLastColumn(), v = sh.getRange(2, 1, sh.getLastRow() - 1, w).getValues(), head = sh.getRange(1, 1, 1, w).getValues()[0];
      var match;
      if (ids) {
        var ic = head.map(function (h) { return String(h || '').replace(/^✎\s*/, '').trim(); }).indexOf('ID');
        match = function (r) { return ic >= 0 && ids[String(r[ic])]; };
      } else {
        var ec = _arcEmailCol_(sh, _arcSourceOf_(tab)), now = new Date(), grad = job.grad, coh = tab === T_STUDENTS ? _studentCols_(sh).cohort : 0;
        match = function (r) {
          var e = _cleanEmail_(r[ec - 1]);
          if (!e || !who[e]) return false;
          if (tab === T_STUDENTS && _arcCurrent_(r[1], grad, now)) return false;   /* put in a class of this year since: stays */
          if (coh && String(r[coh - 1]).trim() !== '' && Number(r[coh - 1]) !== grad) return false;   /* moved to another year group since (the review) */
          return true;
        };
      }
      var del = [], fresh = [];
      if (!copies.__head) { fresh.push(_arcLine_(job, tab, 'headings', head)); }   /* dropped below when nothing is written */
      for (var i = v.length - 1; i >= 0; i--) {
        if (!match(v[i])) continue;
        var k = _arcKey_(v[i]);
        if (!copies[k]) { fresh.push(_arcLine_(job, tab, i + 2, v[i])); copies[k] = 1; kept++; }   /* changed since its copy */
        del.push(i + 2);
      }
      if (!del.length) return true;
      if (!copies.__head && fresh.length === 1) fresh = [];                         /* only the headings: every row has its copy */
      if (fresh.length) { _arcAppend_(_arcTab_(T_ARC_ROWS, ARC_PRE), fresh, true); copies.__head = true; }
      var t0 = Date.now();
      _arcRoom_(sh, del.length);
      del.sort(function (a, b) { return b - a; });
      /* a few seconds of removing, then the lock goes back to the pupils' saves; the rest is read again */
      for (var j = 0; j < del.length; ) {
        var m = j; while (m + 1 < del.length && del[m + 1] === del[m] - 1) m++;
        sh.deleteRows(del[m], m - j + 1);
        j = m + 1;
        if (Date.now() - t0 > ARC_LOCK_MS && j < del.length) { left = del.length - j; break; }
      }
      if (tab === T_STUDENTS) _classesChanged_();
    } finally { try { lock.releaseLock(); } catch (eR) {} }
    job.counts = job.counts || {};
    job.counts['kept:' + tab] = (job.counts['kept:' + tab] || 0) + kept; kept = 0;
    if (!left) return true;
  }
}
/* 5. The archive tabs hidden, the front page's line, the caches naming those pupils cleared */
function _arcFinish_(job) {
  var c = job.counts || {}, from = [], total = 0;
  (job.src || []).concat([T_HOMEWORK]).forEach(function (t) { if (c[t]) { from.push(t + ' ' + c[t]); total += c[t]; } });
  var a = _arcTab_(T_ARC, ARC_HEAD);
  _arcDeleteRows_(a, _arcLinesOf_(a, ARC_HEAD.length, job.id));
  if (a.getLastRow() < 2) {
    _arcAppend_(a, [['How to read the archive', '', '', '', '', '', '🗄️ Past pupils: one line per pupil. 🗄️ Past homework: one line per homework and pupil. ' +
      '🗄️ Every row: every row exactly as it was, with the tab it came from. A spreadsheet of the archive alone: right-click each 🗄️ tab ▸ Copy to ▸ New spreadsheet.', '', '']]);
  }
  _arcAppend_(a, [['Class of ' + job.grad, new Date(), job.by || '', c.pupils || 0, (job.hw || []).length, total, from.join(' · '),
    job.stayed ? job.stayed + ' pupil' + (job.stayed === 1 ? '' : 's') + ' in ' + (job.stayCls || []).join(', ') : '', job.id]]);
  ARC_TABS.forEach(function (n) { var s = _ss_().getSheetByName(n); if (s) { try { if (!s.isSheetHidden()) s.hideSheet(); } catch (e) {} } });
  try {
    var cache = CacheService.getScriptCache(), who = Object.keys(_arcPupils_(job));
    who.forEach(function (e) { ['PRAC_', 'MWR1_', 'MWR2_'].forEach(function (p) { try { cache.remove(p + e); } catch (x) {} }); });
  } catch (e) {}
  _classesChanged_();
  return true;
}

/* ── the job, through the engine ── */
function _arcJob_() {
  try { var raw = PropertiesService.getScriptProperties().getProperty(ARC_JOB_KEY); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
}
function _arcSave_(job) { try { PropertiesService.getScriptProperties().setProperty(ARC_JOB_KEY, JSON.stringify(job)); return true; } catch (e) { return false; } }
function _arcLast_() {
  try { var o = JSON.parse(PropertiesService.getScriptProperties().getProperty(ARC_LAST_KEY) || 'null'); return o && typeof o === 'object' ? o : null; } catch (e) { return null; }
}
function _arcPart_() {
  try { var o = JSON.parse(PropertiesService.getScriptProperties().getProperty(ARC_PART_KEY) || 'null'); return o && typeof o === 'object' ? o : null; } catch (e) { return null; }
}
/* The job ends in words: kept for the teacher page (ARCHIVE_LAST, a week); a job not done is kept to carry on (ARCHIVE_PART) */
function _arcEnd_(job, words, ok) {
  var sp = PropertiesService.getScriptProperties();
  try { sp.setProperty(ARC_LAST_KEY, JSON.stringify({ grad: job.grad, ok: !!ok, words: String(words || ''), at: Date.now(), by: job.by || '',
                                                     pupils: (job.counts || {}).pupils || 0, homework: (job.hw || []).length })); } catch (e) {}
  try {
    if (ok) sp.deleteProperty(ARC_PART_KEY);
    else { var keep = JSON.parse(JSON.stringify(job)); delete keep.busyStop; sp.setProperty(ARC_PART_KEY, JSON.stringify(keep)); }
  } catch (e) {}
  try { sp.deleteProperty(ARC_JOB_KEY); } catch (e) {}
  _jeEnd_('arch');
  return String(words || '');
}
function _arcHow_(job) { return Math.min(job.i || 0, _arcSteps_(job).length) + ' of ' + _arcSteps_(job).length + ' steps done'; }
/* What a step is doing, in words for the teacher page */
function _arcNow_(job) {
  var s = _arcSteps_(job)[job.i || 0] || '';
  if (s === 'summary') return 'writing 🗄️ Past pupils and 🗄️ Past homework';
  if (s.indexOf('copy:') === 0) return 'copying ' + s.slice(5) + '. Nothing has been taken out yet: the copy comes first';
  if (s.indexOf('remove:') === 0) return 'taking ' + s.slice(7) + ' rows out, each after its copy is checked';
  if (s === 'sweep') return 'looking once more for a row a late save made';
  if (s === 'finish') return 'hiding the archive tabs';
  return '';
}
/* The trigger that carries the job on. Private: a trigger runs it, google.script.run cannot. */
function continueCohortArchive_() {
  if (!_arcJob_()) { _jeTriggersClear_('arch'); return; }
  _LABS_JOB_TRUSTED_ = true;
  try { _arcPiece_(ARC_STEP_BY_MS); } finally { _LABS_JOB_TRUSTED_ = false; }
}
function _arcPiece_(budgetMs) {
  var job = _arcJob_();
  if (!job) { _jeTriggersClear_('arch'); return ''; }
  var b = _jePieceBegin_('arch', job);
  if (b.gone) return '';
  if (b.busy || b.wait) {
    var tooLong = _jeBusyCount_('arch', b.wait || '');
    if (tooLong) return _arcEnd_(job, tooLong, false);
    if (!_jeHandOn_('arch')) return _arcEnd_(job, ARC_NO_TRIGGER, false);
    return 'waiting';
  }
  if (b.stop) return _arcEnd_(job, b.stop, false);
  try {
    var t0 = Date.now(), steps = _arcSteps_(job), deadline = t0 + budgetMs;
    while ((job.i || 0) < steps.length) {
      if (Date.now() > deadline) break;
      job.busyStop = false;
      var done = _arcStep_(job, steps[job.i || 0], deadline);
      job.tickAt = Date.now();
      if (!done) break;
      job.i = (job.i || 0) + 1;
      if (!_arcSave_(job)) return _arcEnd_(job, '⚠️ Stopped: Google would not keep where the job is (the script\'s storage is full). ' + _jeStoreLine_(_jeStore_()), false);
      _jeProgress_('arch');
    }
    if ((job.i || 0) >= steps.length) {
      var c = job.counts || {};
      return _arcEnd_(job, 'Class of ' + job.grad + ' is archived: ' + (c.pupils || 0) + ' pupil' + ((c.pupils || 0) === 1 ? '' : 's') + ' and ' +
        (job.hw || []).length + ' homework, copied, checked and taken out of the live tabs.', true);
    }
    var stopW = _jeStopWords_('arch', job);
    if (stopW) return _arcEnd_(job, stopW, false);
    if (job.busyStop) { var tooLongB = _jeBusyWait_('arch', 'pupils’ saves'); if (tooLongB) return _arcEnd_(job, tooLongB, false); }
    if (!_arcSave_(job) || !_jeHandOn_('arch')) return _arcEnd_(job, ARC_NO_TRIGGER, false);
    return 'going';
  } catch (e) {
    var w = _jeError_('arch', e), now = _arcJob_() || job;
    if (w) return _arcEnd_(now, w, false);
    if (!_jeHandOn_('arch')) return _arcEnd_(now, ARC_NO_TRIGGER, false);
    return 'again';
  } finally { _jePieceEnd_('arch'); }
}
var ARC_NO_TRIGGER = 'Google would not let the archive carry on by itself, so it stopped part way. Press Carry on: it does only what is still to do, and nothing twice.';

/* Who may archive: a teacher of the page on the analysis website's 👥 list, read afresh (never the five-minute copy) */
function _mayArchive_(email) {
  email = _cleanEmail_(email);
  return !!email && _isTeacher_(email) && _analysisViewers_(true).indexOf(email) >= 0;
}
/* Begins (or carries on) the archive of one year group: { ok, view } or { ok:false, why } */
function _arcStart_(grad, by) {
  grad = Number(grad) || 0;
  /* the review, 20 Nov 2026: two presses at once (two teachers, or the menu and the page) must not both begin a job */
  var lock = LockService.getScriptLock();
  try { lock.waitLock(20000); } catch (e) { return { ok: false, why: 'The spreadsheet is busy just now (pupils saving). Try again in a moment.' }; }
  try {
    var cur = _arcJob_(), job = null;
    if (cur) {
      var s0 = _jeStatus_('arch').state;
      if (s0 === 'running' || s0 === 'waiting') return { ok: false, why: 'The archive of Class of ' + cur.grad + ' is already running (' + _arcHow_(cur) + ').' };
      /* stopped: Google never started its next step. The same run carries on (a new one would copy twice and leave the rows of
         pupils already taken off Students behind: the review, 20 Nov 2026) */
      if (cur.grad !== grad) return { ok: false, why: 'The archive of Class of ' + cur.grad + ' stopped part way. Carry it on first.' };
      job = cur; job.tickAt = Date.now(); job.by = by || job.by; delete job.busyStop;
    }
    var can = _jeCanStart_('arch');
    if (can.refuse) return { ok: false, why: can.refuse };
    var part = _arcPart_();
    if (!job && part && part.grad === grad) {
      job = part; job.tickAt = Date.now(); job.by = by || job.by; delete job.busyStop;
    } else if (!job) {
      if (part && part.grad !== grad) return { ok: false, why: 'The archive of Class of ' + part.grad + ' stopped part way. Carry it on first.' };
      var F = _finishedCohorts_(), C = null;
      F.list.forEach(function (c) { if (c.grad === grad) C = c; });
      if (!C) return { ok: false, why: 'Class of ' + grad + ' has nothing left to archive, or has not finished Year 11 yet.' };
      if (!F.ready) return { ok: false, why: 'Import this year’s classes first (🧪 Biology Labs ▸ 🎓 Import students from Classroom), so pupils who carry on into Year 12 are in their new class. Then archive Class of ' + grad + '.' };
      var t0 = Date.now();
      job = _jeStamp_({ id: 'arch_' + grad + '_' + t0, grad: grad, i: 0, by: by || '', started: t0, tickAt: t0, counts: {}, hw: C.hw.slice(0, 400),
                        src: _arcSources_().map(function (s) { return s.tab; }) });
    }
    if (!_arcSave_(job)) return { ok: false, why: 'Google would not keep where the job is (the script\'s storage is full). ' + _jeStoreLine_(_jeStore_()) };
    try { PropertiesService.getScriptProperties().deleteProperty(ARC_PART_KEY); } catch (e) {}
  } finally { try { lock.releaseLock(); } catch (eR) {} }
  _arcPiece_(ARC_FIRST_MS);
  return { ok: true };
}
/* What the teacher page shows at the top of Set homework (only to the 👥 list; null when there is nothing to show) */
function _archiveView_(who, fresh) {
  if (!who || _analysisViewers_(!!fresh).indexOf(_cleanEmail_(who)) < 0) return null;
  var out = { finished: [], ready: true, job: null, last: null, part: null };
  var job = _arcJob_();
  if (job) {
    var st = _jeStatus_('arch');
    out.job = { grad: job.grad, state: st.state, how: _arcHow_(job), now: _arcNow_(job), by: job.by || '', began: job.began || 0,
                step: Math.min(job.i || 0, _arcSteps_(job).length), steps: _arcSteps_(job).length,
                at: st.at ? _jeHHMM_(st.at) : '', beganText: job.began ? _jeHHMM_(job.began) : '' };
  }
  var part = _arcPart_();
  if (part && !job) out.part = { grad: part.grad, how: _arcHow_(part) };
  var last = _arcLast_();
  if (last && Date.now() - (last.at || 0) < ARC_LAST_DAYS * 86400000) out.last = { grad: last.grad, ok: !!last.ok, words: last.words,
    at: Utilities.formatDate(new Date(last.at), _tz_(), 'd MMM yyyy') + ', ' + _jeHHMM_(last.at) };
  if (!job) {
    var F = _finishedCohorts_();
    out.ready = F.ready;
    out.imported = F.imported || [];
    out.noY12 = !out.imported.some(function (c) { var m = String(c).match(/\d+/); return m && +m[0] >= 12; });
    out.noCohort = F.noCohort || 0;
    var src = _arcSources_();
    out.finished = F.list.filter(function (c) { return !part || part.grad !== c.grad; }).map(function (c) {
      var want = {}; c.pupils.forEach(function (p) { want[p.email] = 1; });
      var counts = [], labs = 0, labRows = 0;
      src.forEach(function (s) {
        if (s.tab === T_STUDENTS) return;
        var sh = _ss_().getSheetByName(s.tab), n = 0;
        if (sh && sh.getLastRow() > 1) {
          var ec = _arcEmailCol_(sh, s);
          if (ec <= sh.getLastColumn()) sh.getRange(2, ec, sh.getLastRow() - 1, 1).getValues().forEach(function (r) { if (want[_cleanEmail_(r[0])]) n++; });
        }
        if (LABS.some(function (l) { return l.name === s.tab; })) { labs++; labRows += n; } else counts.push({ tab: s.tab, n: n });
      });
      var stayCls = c.stay.map(function (s) { return s.cls; }).filter(function (x, i, a) { return a.indexOf(x) === i; });
      return { grad: c.grad, title: c.title, pupils: c.pupils.length, stay: c.stay.length, stayCls: stayCls, homework: c.hw.length,
               labs: labs, labRows: labRows, counts: counts, finishText: '31 July ' + c.grad };
    });
  }
  if (!out.job && !out.part && !out.last && !out.finished.length) return null;
  return out;
}
/* The year groups in the archive, for Set homework's Past years (any teacher of the page): [{ grad, title, at, pupils, homework }] */
function _pastCohorts_() {
  var sh = _ss_().getSheetByName(T_ARC), out = [], seen = {};
  if (!sh || sh.getLastRow() < 2) return out;
  sh.getRange(2, 1, sh.getLastRow() - 1, Math.min(sh.getLastColumn(), ARC_HEAD.length)).getValues().forEach(function (r) {
    var m = String(r[0] || '').match(/^Class of (\d{4})$/); if (!m) return;
    var g = Number(m[1]), at = _hwIsDate_(r[1]) ? Utilities.formatDate(r[1], _tz_(), 'd MMM yyyy') : '';
    if (seen[g]) { seen[g].pupils += Number(r[3]) || 0; seen[g].homework += Number(r[4]) || 0; seen[g].at = at || seen[g].at; return; }
    seen[g] = { grad: g, title: 'Class of ' + g, at: at, pupils: Number(r[3]) || 0, homework: Number(r[4]) || 0 };
    out.push(seen[g]);
  });
  return out.sort(function (a, b) { return b.grad - a.grad; });
}
/* One archived year group's homework, read only: from 🗄️ Past homework, each homework's parts from its copy in 🗄️ Every row (for
   Set again). { grad, homework: [{ id, title, teacher, cls, year, due, dueText, n, byDue, inEnd, tasks, pupils:[{name, cls, due, end, done, total}] }] } */
function _pastHomework_(grad) {
  grad = Number(grad) || 0;
  var title = 'Class of ' + grad, out = { grad: grad, title: title, homework: [] }, by = {};
  var hs = _ss_().getSheetByName(T_ARC_HW);
  if (hs && hs.getLastRow() > 1) {
    var head = hs.getRange(1, 1, 1, hs.getLastColumn()).getValues()[0].map(String), c = function (h) { return head.indexOf(h); };
    hs.getRange(2, 1, hs.getLastRow() - 1, hs.getLastColumn()).getValues().forEach(function (r) {
      if (String(r[c('Year group')]) !== title) return;
      var id = String(r[c('Homework id')] || ''); if (!id) return;
      var h = by[id];
      if (!h) {
        var due = r[c('Due')];
        h = by[id] = { id: id, title: String(r[c('Homework')] || ''), teacher: String(r[c('Set by')] || ''), cls: String(r[c('Class')] || ''),
                       year: String(r[c('Year')] || ''), due: _hwIsDate_(due) ? due.toISOString() : '', dueText: _hwIsDate_(due) ? _hwDueText_(due.getTime()) : '',
                       n: 0, byDue: 0, inEnd: 0, tasks: [], pupils: [] };
        out.homework.push(h);
      }
      var dueSt = String(r[c('By the due date')] || ''), endSt = String(r[c('In the end')] || '');
      h.n++; if (dueSt === 'done') h.byDue++; if (endSt === 'done') h.inEnd++;
      h.pupils.push({ name: String(r[c('Pupil')] || ''), cls: String(r[c('Class then')] || ''), due: dueSt, end: endSt,
                      done: Number(r[c('Done')]) || 0, total: Number(r[c('Out of')]) || 0 });
    });
  }
  var rs = _ss_().getSheetByName(T_ARC_ROWS);
  if (rs && rs.getLastRow() > 1 && out.homework.length) {
    var v = rs.getRange(2, 1, rs.getLastRow() - 1, rs.getLastColumn()).getValues(), hd = null, idc = -1, spc = -1;
    v.forEach(function (r) {
      if (String(r[0]) !== T_HOMEWORK || String(r[1]) !== title) return;
      if (String(r[4]) === 'headings') { hd = r.slice(ARC_PRE.length).map(function (x) { return String(x || '').replace(/^✎\s*/, '').trim(); }); idc = hd.indexOf('ID'); spc = hd.indexOf('Spec'); return; }
      if (idc < 0 || spc < 0) return;
      var cells = r.slice(ARC_PRE.length), h = by[String(cells[idc])];
      if (!h) return;
      try { var spec = JSON.parse(String(cells[spc])); if (spec && Array.isArray(spec.tasks)) h.tasks = spec.tasks; } catch (e) {}
    });
  }
  out.homework.sort(function (a, b) { return String(b.due).localeCompare(String(a.due)); });
  return out;
}

/* google.script.run from the teacher page (Set homework): start or carry on; ⏹ Stop. Both only for the 👥 list. */
function cohortArchiveStart(grad) {
  var who = _hwCaller_();
  if (!who) return { ok: false, why: 'Not allowed.' };
  if (!_mayArchive_(who)) return { ok: false, why: 'Only the people on the analysis website’s 👥 list can archive a year group.' };
  var r;
  try { r = _arcStart_(grad, who); } catch (e) { r = { ok: false, why: 'Could not start: ' + String((e && e.message) || e).slice(0, 160) }; }
  r.archive = _archiveView_(who, false);
  return r;
}
function cohortArchiveStop() {
  var who = _hwCaller_();
  if (!who) return { ok: false, why: 'Not allowed.' };
  if (!_mayArchive_(who)) return { ok: false, why: 'Only the people on the analysis website’s 👥 list can do this.' };
  var s = _labsStop_('arch');
  return { ok: s !== 'fail' && s !== 'none', said: s, archive: _archiveView_(who, false) };
}
/* The same job from the spreadsheet's menu: the owner, or someone on the 👥 list */
function archiveCohortMENU_() {
  var ui = SpreadsheetApp.getUi(), act = '';
  try { act = _cleanEmail_(Session.getActiveUser().getEmail()); } catch (e) {}
  /* the 👥 list only (the review, 20 Nov 2026: in a menu run Google's "effective user" is whoever pressed it, so an owner
     shortcut let every editor through) */
  if (!act || !_mayArchive_(act)) { ui.alert('🗄️ Archive a finished year group', 'Only the people on the analysis website’s 👥 list can do this.', ui.ButtonSet.OK); return; }
  var job = _arcJob_(), js = job ? _jeStatus_('arch').state : '';
  if (job && (js === 'running' || js === 'waiting')) { ui.alert('🗄️ Archive a finished year group', 'The archive of Class of ' + job.grad + ' is running (' + _arcHow_(job) + '). The teacher page (Set homework) shows how far it is.', ui.ButtonSet.OK); return; }
  var part = job || _arcPart_(), F = _finishedCohorts_(), grad = part ? part.grad : (F.list[0] ? F.list[0].grad : 0);
  if (!grad) { ui.alert('🗄️ Archive a finished year group', 'No year group has finished Year 11 with pupils or homework still here. Nothing to archive.', ui.ButtonSet.OK); return; }
  var C = null; F.list.forEach(function (c) { if (c.grad === grad) C = c; });
  var q = part ? 'The archive of Class of ' + grad + ' stopped part way (' + _arcHow_(part) + '). Carry it on?'
               : 'Archive Class of ' + grad + '? ' + (C ? C.pupils.length : 0) + ' pupils in none of this year’s classes and ' + (C ? C.hw.length : 0) +
                 ' homework move to hidden 🗄️ tabs in this spreadsheet: copied first, checked, then taken out of the live tabs.' +
                 (C && C.stay.length ? ' ' + C.stay.length + ' pupils of that year in a class of this year stay.' : '');
  if (ui.alert('🗄️ Archive a finished year group', q, ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  var r = _arcStart_(grad, act);
  ui.alert('🗄️ Archive a finished year group', r.ok ? 'It has begun and carries on by itself. The teacher page (Set homework) shows how far it is.' : r.why, ui.ButtonSet.OK);
}
/* §cohort-archive end */

/* 📊 Analysis ↗ (Daniel, 1 Oct 2026): the teacher page links to the analysis website, for the people on that website's
   👥 list only. The list is kept by the tracker's own script (AppScript Master Tracker, _publishViewers_) as
   SPREADSHEET-level developer metadata on the Student Progress Tracker: key ANALYSIS_VIEWERS, visibility DOCUMENT, value
   {"v":1,"emails":[…]} (lowercase, cleaned, sorted). This reads it (about a second: the tracker opened, the key found),
   keeps the list in the script cache for five minutes, and gives the page the website's address or '' — never the
   list. A changed key or shape hides the link; the website keeps its own gate whatever this says. */
var ANALYSIS_KEY = 'ANALYSIS_VIEWERS', ANALYSIS_CACHE = 'analysis-viewers', ANALYSIS_CACHE_S = 300;
function _analysisLink_(email) {
  try {
    var hub = _hubUrl_(), me = _cleanEmail_(email);
    if (!hub || !me) return '';
    return _analysisViewers_(false).indexOf(me) >= 0 ? hub + '/analysis.html' : '';
  } catch (e) { return ''; }
}
/* The addresses on the analysis website's 👥 list ([] when it cannot be read). fresh: read from the tracker now, never the
   five-minute copy (🗄️ Archive a finished year group asks so, 20 Nov 2026: someone just taken off the list cannot archive). */
function _analysisViewers_(fresh) {
  try {
    var id = _trackerId_();
    if (!id) return [];
    var cache = null, list = null;
    try { cache = CacheService.getScriptCache(); } catch (e) { cache = null; }
    if (!fresh && cache) { var hit = cache.get(ANALYSIS_CACHE); if (hit) { try { list = JSON.parse(hit); } catch (e) { list = null; } } }
    if (!Array.isArray(list)) {
      list = [];
      var found = SpreadsheetApp.openById(id).createDeveloperMetadataFinder().withKey(ANALYSIS_KEY).find();
      if (found && found.length) {
        var o = JSON.parse(found[0].getValue());
        if (o && Array.isArray(o.emails)) list = o.emails.map(_cleanEmail_).filter(function (e) { return !!e; });
      }
      if (cache) { try { cache.put(ANALYSIS_CACHE, JSON.stringify(list), ANALYSIS_CACHE_S); } catch (e) {} }
    }
    return list;
  } catch (e) { return []; }
}

/* The one page, and the one endpoint behind it (uiData). The page is served with no data in it: the tab it opens
   on is fetched at once, then the others in the background, one at a time, each kept in the browser's
   sessionStorage for ten minutes (Teacher.html). Lab progress alone is half a megabyte, so baking them all into
   the page would make it slow to open. Nobody signed in, or somebody not on the list, gets only the page's name
   and who it is for (_teacherHtml_) — not a single link, name or mark. */
function _teacherAppPage_(startTab) {
  var email = '';
  try { email = _cleanEmail_(Session.getActiveUser().getEmail()); } catch (e) {}
  var dom = _schoolDomain_();
  if (!email) return _htmlOut_(_teacherHtml_({ state:'nobody', dom:dom }), 'Teachers');
  if (!_isTeacher_(email)) return _htmlOut_(_teacherHtml_({ state:'refused', email:email, dom:dom }), 'Teachers');
  var boot = {                           /* all the page reads from it (the views get theirs from uiData) */
    email: email,
    tab: startTab || 'teachers',
    analysis: _analysisLink_(email),     /* 📊 Analysis: the website's address for a viewer on its 👥 list, else '' */
    hub: _hubUrl_(),                     /* ← Biology Hub (2 Oct 2026): the hub opens this page in the same tab; HUB_URL, or '' */
    self: _teacherPageUrl_().replace(/\?.*$/, '')   /* this page's own /exec address (18 Nov 2026): the 📊 Analysis link carries it for the analysis page's ← Teacher page */
  };
  var json = JSON.stringify(boot).replace(/</g, '\\u003c');
  var html = HtmlService.createHtmlOutputFromFile('Teacher').getContent()
    .replace('__BOOT__', function () { return json; });
  return _htmlOut_(html, 'Biology teachers');
}

/* Everything the page asks for, in one gated door. */
function uiData(which, arg) {
  var who = _hwCaller_();
  if (!who) return { ok:false, why:'Not allowed.' };
  try {
    if (which === 'questions') return { ok:true, data:_labQuestions_(String(arg || '').slice(0, 40)) };   /* one lab's question words (6 Oct 2026) */
    if (which === 'acts')      return { ok:true, data:_labActivities_(String(arg || '').slice(0, 40)) };  /* one lab's activities, whole (18 Nov 2026) */
    if (which === 'enacts')    return { ok:true, data:_enActivities_(String(arg || '').slice(0, 80)) };   /* one Bio English set's questions, no answers */
    if (which === 'enans')     return { ok:true, data:_enAnswers_(String(arg || '').slice(0, 80)) };      /* its answers, for a teacher (18 Nov 2026) */
    if (which === 'answers')   return { ok:true, data:_labAnswers_(String(arg || '').slice(0, 40)) };     /* one lab's locked answers and the key */
    if (which === 'teachers')  return { ok:true, data:_teacherViewData_() };   /* + the 📘 model pages (14 Nov 2026) */
    if (which === 'progress')  return { ok:true, data:_labProgressData_() };
    if (which === 'students')  return { ok:true, data:_studentDirectory_(), trackerBase:_studentsTrackerBase_(), held:_heldResultsSafe_(who) };   /* + results held for this teacher to release (§held-results; only their classes, §40.248) */
    if (which === 'homework') {   /* their own homework (the owner: everyone's); + the archive banner (👥 list only) and Past years (20 Nov 2026) */
      var hd = _homeworkData_(undefined, who);
      try { hd.archive = _archiveView_(who, false); } catch (eA) { hd.archive = null; }
      try { hd.past = _pastCohorts_(); } catch (eP) { hd.past = []; }
      return { ok:true, data:hd };
    }
    if (which === 'archive')   return { ok:true, data:_archiveView_(who, false) };   /* how far the archive is (the banner asks while it runs) */
    if (which === 'past')      return { ok:true, data:_pastHomework_(arg) };          /* an archived year group's homework, read only */
    if (which === 'english')   return { ok:true, data:_englishProgressData_() };
    if (which === 'writeup')   return { ok:true, data:_writeupProgressData_() };   /* the Write-Up view (8 Oct 2026): read only */
    if (which === 'habits')    return { ok:true, data:_habitsData_() };      /* ⏱️ Homework habits (1 Oct 2026): read only */
    if (which === 'hwanalysis') return { ok:true, data:_hwAnalysisData_(undefined, who) };   /* 📈 Homework analysis (18 Nov 2026): their own homework, read only */
    if (which === 'practicals') return { ok:true, data:_practicalsData_() };  /* 🔬 Practicals (11 Oct 2026, §practicals): read only */
  } catch (err) { return { ok:false, why:String(err) }; }
  return { ok:false, why:'Unknown view.' };
}

function showTeacherPanel() {
  if (!_isAdminCaller_()) return;   /* reachable by anyone via google.script.run: these are expensive owner-privileged writes */
  _ensureTeacherTabs_();
  var html = HtmlService.createHtmlOutputFromFile('TeacherPage')
    .setWidth(680).setHeight(640);
  SpreadsheetApp.getUi().showModalDialog(html, 'Links on the teacher page');
}
/* The same window, opened at its teachers and the page's addresses (26 Sep 2026: the links used to sit last,
   under three address boxes, behind a menu item that did not say it was where links are added). */
function showTeacherSetup_() {
  if (!_isAdminCaller_()) return;
  _ensureTeacherTabs_();
  var html = HtmlService.createHtmlOutputFromFile('TeacherPage')
    .append('<script>window.TP_START = "setup";</script>')
    .setWidth(680).setHeight(640);
  SpreadsheetApp.getUi().showModalDialog(html, 'Teacher page: teachers and addresses');
}

function teacherPanelData() {
  if (!_isAdminCaller_()) return { ok: false };
  var _scan0_;
  _ensureTeacherTabs_();
  var teachers = [];
  try {
    var sh = _ss_().getSheetByName(T_TEACHERS);
    if (sh && sh.getLastRow() >= 2) {
      var nc = _headerCol_(sh, 'Name', 1), ec = _headerCol_(sh, 'Email', 2);
      sh.getRange(2, 1, sh.getLastRow() - 1, sh.getLastColumn()).getValues().forEach(function (r) {
        var em = _cleanEmail_(r[ec - 1]);
        if (em) teachers.push({ name: String(r[nc - 1] || '').trim(), email: em });
      });
    }
  } catch (e) {}
  return {
    ok: true,
    owner: _owner_(),
    domain: _schoolDomain_(),
    pageUrl: String(_keptSetting_(TEACHER_PAGE_URL, 'TEACHER_PAGE_URL') || '').replace(/\?.*$/, ''),
    pageLive: !!_teacherPageUrl_(),
    trackerUrl: String(_keptSetting_(TRACKER_APP_URL, 'TRACKER_APP_URL') || '').replace(/\?.*$/, ''),
    trackerLive: !!_trackerAppUrl_(),
    hubUrl: String(_keptSetting_(HUB_URL, 'HUB_URL') || '').trim(),
    hubLive: !!_hubUrl_(),
    teachers: teachers,
    unreadable: (_scan0_ = _teacherLinksScan_()).unreadable, typed: _scan0_.typed, chipsOn: _scan0_.chipsOn, chipTrouble: _scan0_.chipTrouble,
    links: _scan0_.rows.map(function (l) {         /* the same reading: one call to Google, not two */
      var co = _cohortLabel_(l.grad);
      l.cohort = co ? { title: co.title, yearGroup: co.yearGroup } : null;
      l.typeClass = _typeClass_(l.type);
      return l;
    }),
    types: ['Reflection', 'Test', 'Survey', 'Records'],
    findFolders: _findFolders_(),
    /* the graduation year of this school year's Y10 (a school year starts on 1 August), for the window's example */
    y10: (function (d) { return (d.getMonth() >= 7 ? d.getFullYear() : d.getFullYear() - 1) + 2; })(new Date())
  };
}

function teacherAddTeacher(name, email) {
  if (!_isAdminCaller_()) return { ok: false, why: 'Not allowed.' };
  email = _cleanEmail_(email);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, why: 'That is not an email address.' };
  var dom = _schoolDomain_();
  if (dom && email.split('@').pop() !== dom)
    return { ok: false, why: 'A teacher needs a staff address at ' + dom + ' (not a pupil address).' };
  var sh = _ensureTeacherTabs_() && _ss_().getSheetByName(T_TEACHERS);
  var ec = _headerCol_(sh, 'Email', 2);
  if (sh.getLastRow() >= 2) {
    var have = sh.getRange(2, ec, sh.getLastRow() - 1, 1).getValues();
    for (var i = 0; i < have.length; i++) if (_cleanEmail_(have[i][0]) === email)
      return { ok: false, why: 'That teacher is already on the list.' };
  }
  sh.appendRow([String(name || '').trim(), email, new Date()]);
  _dressRows_(sh, [{}, {}, { fmt:'dd MMM, HH:mm' }], sh.getLastRow(), 1);
  return teacherPanelData();
}

function teacherRemoveTeacher(email) {
  if (!_isAdminCaller_()) return { ok: false };
  email = _cleanEmail_(email);
  var sh = _ss_().getSheetByName(T_TEACHERS);
  if (sh && sh.getLastRow() >= 2) {
    var ec = _headerCol_(sh, 'Email', 2);
    var have = sh.getRange(2, ec, sh.getLastRow() - 1, 1).getValues();
    for (var i = have.length - 1; i >= 0; i--) if (_cleanEmail_(have[i][0]) === email) sh.deleteRow(i + 2);
  }
  return teacherPanelData();
}

function teacherAddLink(d) {
  if (!_isAdminCaller_()) return { ok: false, why: 'Not allowed.' };
  d = d || {};
  var url = String(d.url || '').trim();
  if (!/^https:\/\/[^\s"'<>]+$/i.test(url)) return { ok: false, why: 'The link must be a full https:// address.' };
  var dash = String(d.dash || '').trim();
  if (dash && !/^https:\/\/[^\s"'<>]+$/i.test(dash))
    return { ok: false, why: 'The dashboard address must be a full https:// address, or left empty.' };
  if (dash && dash === url)
    return { ok: false, why: 'The dashboard address is the same as the link. Leave it empty unless it is the separate /exec?page=dashboard address.' };
  var dm = dash.match(_EXEC_RE_);   /* a bare /exec opens the students' form: the Dashboard column keeps the dashboard's own address */
  if (dm && !dm[2]) dash = dm[1] + '?page=dashboard';
  var assessment = String(d.assessment || '').trim();
  var name = String(d.name || '').trim() || assessment;
  if (!name) return { ok: false, why: 'Give it an assessment name (or a name).' };
  var sh = _ensureTeacherTabs_() && _ss_().getSheetByName(T_LINKS);
  sh.appendRow([String(d.type || 'Reflection').trim() || 'Reflection', assessment,
                String(d.grad || '').trim(), name, url, String(d.note || '').trim(), dash]);
  return teacherPanelData();
}

function teacherRemoveLink(row) {
  if (!_isAdminCaller_()) return { ok: false };
  row = Number(row) || 0;
  var sh = _ss_().getSheetByName(T_LINKS);
  if (sh && row >= 2 && row <= sh.getLastRow()) {
    /* a spreadsheet you took off stays off: 🔎 Find leaves it out until "Add back" */
    try {
      var gone = _teacherLinksScan_().rows.filter(function (r) { return r.row === row; })[0], id = gone ? _sheetIdOf_(gone.url) : '';
      if (id) _setFindSkip_(_findSkip_().filter(function (x) { return x.id !== id; }).concat([{ id: id, name: gone.name }]));
    } catch (e) {}
    sh.deleteRow(row);
  }
  return teacherPanelData();
}

function teacherSetPageUrl(url) {
  if (!_isAdminCaller_()) return { ok: false, why: 'Not allowed.' };
  url = String(url || '').trim().replace(/\?.*$/, '');
  if (url && !_isExecUrl_(url)) return { ok: false, why: 'That is not a web-app address. It should end /exec.' };
  _setKept_('TEACHER_PAGE_URL', url);
  return teacherPanelData();
}
function teacherSetHubUrl(url) {
  if (!_isAdminCaller_()) return { ok: false, why: 'Not allowed.' };
  url = String(url || '').trim().replace(/\/+$/, '');
  if (url && !/^https:\/\/[^\s"'<>]+$/i.test(url)) return { ok: false, why: 'That should be your hub\u2019s https:// address.' };
  _setKept_('HUB_URL', url);
  return teacherPanelData();
}
function teacherSetTrackerUrl(url) {
  if (!_isAdminCaller_()) return { ok: false, why: 'Not allowed.' };
  url = String(url || '').trim().replace(/\?.*$/, '');
  if (url && !_isExecUrl_(url)) return { ok: false, why: 'That is not a web-app address. It should end /exec.' };
  _setKept_('TRACKER_APP_URL', url);
  return teacherPanelData();
}

/* Any reflection deployment's /exec, kept the way TEACHER_PAGE_URL is. The Students tab builds each pupil's link
   from it (Teacher.html link(): ?page=student&email=…; the reflection's serveDashboard shows a teacher that pupil's
   own page, and anybody else only their own). Empty: the Students tab still lists every pupil, but cannot open
   their trackers. */
function _trackerAppUrl_() {
  var u = String(_keptSetting_(TRACKER_APP_URL, 'TRACKER_APP_URL') || '').trim();
  return _isExecUrl_(u) ? u.replace(/\?.*$/, '') : '';
}
/* The Students tab's "Open tracker" (10 Dec 2026; Daniel: "when a click is performed by a teacher from that specific location,
   it loads as fast as it can"): the NEWEST reflection copy, the one the Student Progress Tracker's "🚪 My assessments address"
   tab names and the hub's My assessments door opens (§front-door). Only that copy keeps My assessments ready and runs the
   newest code: the address typed once as TRACKER_APP_URL goes on naming an older copy, where a teacher waited about 27 s (no
   ready data) or 57.7 s (older code), against the loading card at about 5 s and the marks at about 15 s on the newest copy
   (Biology Hub/docs/BRIEF-my-assessments-first-stage.md §1, §8). TRACKER_APP_URL is the fallback: no tracker, no tab, no
   address in it, or a read that fails. The answer is kept 10 minutes in the script cache (one item, no pupil's data; "-" for
   none), so the Students tab opens the tracker at most once in that time. Who may open a pupil's page is still each reflection
   copy's own decision (_serveDashboardPage_). */
function _studentsTrackerBase_() {
  var cache = null, CK = 'trk:door', got = null;
  try { cache = CacheService.getScriptCache(); got = cache.get(CK); } catch (e) { cache = null; got = null; }
  if (got == null) {
    got = '';
    try { var id = _trackerId_(); if (id) got = _frontDoorUrl_(SpreadsheetApp.openById(id)); } catch (e) { got = ''; }
    got = String(got || '').replace(/\?.*$/, '');
    if (!_isExecUrl_(got)) got = '';
    try { if (cache) cache.put(CK, got || '-', 600); } catch (e) {}
  }
  return (got && got !== '-') ? got : _trackerAppUrl_();
}

function _esc_(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
/* which of the four colours a type reads in — matched loosely so "Reflections", "End-of-topic
   test", "Encuesta"/"Survey" all land in the right family; everything else is neutral */
function _typeClass_(t) {
  t = String(t).toLowerCase();
  if (/reflect/.test(t)) return 'reflection';
  if (/test|exam|paper/.test(t)) return 'test';
  if (/survey|encuesta|form|quiz|poll/.test(t)) return 'survey';
  return 'other';
}

/* The page a visitor gets when the teacher page will not open for them: signed out ('nobody'), or signed in with an
   address that is not on the list ('refused'). It says who the page is for, and holds no link, name or mark. The
   teacher page itself is Teacher.html (_teacherAppPage_). Until 30 Sep 2026 this also held the old one-list page,
   which nothing had reached since Teacher.html replaced it on 17 Sep. */
function _teacherHtml_(o) {
  var e = _esc_, main;
  if (o.state === 'refused') {
    main = '<p class="say">This page is for Biology teachers. You are signed in as <b>' + e(o.email) +
           '</b>, which is not on its list.</p>' +
           '<p class="fine">If you teach Biology here, ask the teacher who runs this page to add your address.</p>';
  } else {
    main = '<p class="say">Open this page signed in with your school Google account' +
           (o.dom ? ' (…@' + e(o.dom) + ')' : '') + '.</p>';
  }
  var who = o.email
    ? '<span class="who"><svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">' +
      '<circle cx="12" cy="8.2" r="4" fill="currentColor"/><path d="M4.2 21c.8-4.2 4-6.6 7.8-6.6s7 2.4 7.8 6.6z" fill="currentColor"/></svg>' +
      'Signed in as <b>' + e(o.email) + '</b></span>'
    : '';
  return '<!doctype html><html lang="en-GB"><head><meta charset="utf-8">' +
    /* Apps Script serves this inside a sandbox iframe. Without this every link tries to load
       script.google.com INSIDE that frame, and Google refuses to be framed — the browser then says
       "refused to connect". An explicit target= on a link still wins over this. */
    '<base target="_top">' +
    '<link rel="preconnect" href="https://fonts.googleapis.com">' +
    '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>' +
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300..600;1,9..144,300..600&family=IBM+Plex+Mono:wght@400;500&family=Inter:wght@400;500&display=swap">' +
    '<style>' +
    ':root{--ink:#0A141C;--line2:rgba(150,190,215,.32);--chalk:#EDF4F8;--dim:#AFC2CE;--mute:#7E93A1;--cyan:#4FC3F7;--accent:#E879F9;' +
    '--serif:Fraunces,Georgia,serif;--sans:Inter,system-ui,-apple-system,"Segoe UI",sans-serif;--mono:"IBM Plex Mono",ui-monospace,Menlo,monospace}' +
    '*{box-sizing:border-box}' +
    'html,body{margin:0;background:radial-gradient(1100px 460px at 82% -12%,rgba(232,121,249,.07),transparent 62%),var(--ink);' +
    'color:var(--chalk);font:15px/1.55 var(--sans);-webkit-font-smoothing:antialiased}' +
    '.wrap{max-width:860px;margin:0 auto;padding:clamp(24px,5vw,52px) clamp(16px,4vw,32px) 56px}' +
    '.eye{font:600 10.5px/1.3 var(--mono);letter-spacing:.18em;text-transform:uppercase;color:var(--dim)}.eye b{color:var(--accent)}' +
    'h1{font:400 clamp(36px,5.4vw,56px)/1.02 var(--serif);letter-spacing:-.02em;margin:10px 0 12px}h1 em{font-style:italic;color:var(--accent)}' +
    '.lede{color:#C5D4DD;max-width:58ch;margin:0 0 18px;font-size:15.5px}' +
    '.topbar{display:flex;flex-wrap:wrap;align-items:center;gap:12px 16px;margin-top:4px}' +
    '.who{display:inline-flex;align-items:center;gap:9px;padding:7px 15px 7px 11px;border:1px solid var(--line2);border-radius:999px;' +
    'background:rgba(120,200,230,.06);font-size:13px;color:var(--dim)}.who svg{color:var(--cyan);opacity:.85;flex:none}' +
    '.who b{color:var(--chalk);font-weight:500}' +
    '.say{font:400 20px/1.45 var(--serif);max-width:52ch;margin:22px 0 10px}.say b{font-family:var(--sans);font-size:16px;font-weight:500;color:var(--chalk)}' +
    '.fine{color:var(--mute);font-size:13.5px;max-width:62ch}' +
    '</style></head><body><div class="wrap">' +
    '<p class="eye">Biology Hub · <b>Teachers only</b></p>' +
    '<h1>Assessment <em>system</em></h1>' +
    '<p class="lede">The teachers’ side of the Biology Hub: assessment spreadsheets, lab progress, Bio English, students and homework.</p>' +
    '<div class="topbar">' + who + '</div>' + main + '</div></body></html>';
}

/* Every setting typed at the top (TRACKER_ID, SCHOOL_DOMAIN, TEACHERS, TEACHER_PAGE_URL, TRACKER_APP_URL,
   HUB_URL), remembered the same way SHEET_ID is, so that pasting a fresh copy of this file over the top never
   wipes what was typed in. */
function _keptSetting_(literal, key) {
  var props;
  try { props = PropertiesService.getScriptProperties(); } catch (e) { return literal; }
  if (literal) {
    try { if (props.getProperty(key) !== literal) props.setProperty(key, literal); } catch (e) {}
    return literal;
  }
  return props.getProperty(key) || '';
}
function _trackerId_()     { return _keptSetting_(TRACKER_ID, 'TRACKER_ID'); }
function _schoolDomain_()  { return String(_keptSetting_(SCHOOL_DOMAIN, 'SCHOOL_DOMAIN')).toLowerCase().replace(/^@/, ''); }

function _json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o))
                       .setMimeType(ContentService.MimeType.JSON);
}

function _text_(m) { return ContentService.createTextOutput(m).setMimeType(ContentService.MimeType.TEXT); }

/* ═══════════════════════════════════════════════════════════════════════════
   BIO ENGLISH LAB — the writing site, recorded in THIS spreadsheet
   ═══════════════════════════════════════════════════════════════════════════
   nlcsbiology.com/bio-english-lab trains pupils to write short, exact exam answers — describe,
   explain, plan an investigation — and tests their keywords. Like the labs it saves quietly as a
   pupil works, set by set — nothing is handed in.

   It is recorded here rather than in a spreadsheet of its own so that a teacher has ONE roster,
   ONE teacher page and ONE homework list: a single piece of homework can hold lab stations and
   English sets together, with one due date and one Classroom post. (Daniel's decision, 19 Sep 2026.)

   What it adds — and nothing the labs already do changes:
     • the tab "✍️ Bio English": one row per pupil, like a lab's tab, made at their first save;
     • two POST actions, english.save and english.mine — the signed-in pupil's own row, no one else's;
     • homework: Bio English Lab is scored as one lab more, id 'bio-english-lab', whose "stations"
       are its sets, named and counted by the site's public data/sets.json;
     • the teacher page's "Bio English" view (?page=english);
   and, for every homework, labs included: posting to Google Classroom, and the due-date email.
   ═══════════════════════════════════════════════════════════════════════════ */

var T_ENGLISH   = '✍️ Bio English';
var ENGLISH_ID  = 'bio-english-lab';
var ENGLISH_URL = 'https://nlcsbiology.com/bio-english-lab';   /* read for set names and counts only */
var EN_TAB      = '#1E7A3E';
var ENGLISH_COLS = [
  { h:'Name', w:200, note:'From the Students tab. A student appears here the first time the site saves their work.' },
  { h:'Class', w:80, align:'center', note:'From the Students tab, as it was at their last save.' },
  { h:'Vocabulary', w:100, align:'center', fmt:'0', group:true, note:'Keyword questions answered, in every keyword set they have opened.' },
  { h:'Vocabulary right first time', w:184, align:'center', fmt:'0%', note:'Of those keyword questions, the share they got right at the first attempt.' },
  { h:'Answer writing', w:120, align:'center', fmt:'0', group:true, note:'Describe, explain, plan and "how to answer" questions answered.' },
  { h:'Writing right first time', w:166, align:'center', fmt:'0%', note:'Of those writing questions, the share they got right at the first attempt.' },
  { h:'Sets finished', w:106, align:'center', fmt:'0', group:true, note:'Sets with every question answered. A set rebuilt since counts what they did on its earlier version (marked [best from an earlier version] in Per set).' },
  { h:'Last saved', w:132, fmt:'dd MMM, HH:mm', note:'When the site last saved their work.' },
  { h:'Per set', w:460, note:'Every set they have opened: questions answered / questions in the set, and in brackets how many were right first time.' },
  { h:'School email', w:230, hide:true, note:'What ties this row to the student. Do not edit.' },
  { h:'Carried between devices', w:200, hide:true, note:'Which questions they have answered, set by set — the round they are on, their first round and their best — so signing in on another computer brings their work back. Written by the site. Do not edit.' },
  /* goes (September 2026): appended, so every column above keeps its position */
  { h:'Practised again', w:300, note:'Sets they started again (Start again), so they could try the questions again. Nothing is lost: the counts, Sets finished, Per set and homework keep their best, and right first time stays from their FIRST round.\n\n"T3 Keywords: meanings (round 2, 5/18)" — that set is on its 2nd round, with 5 of its 18 questions done so far in this round.' },
  /* ⏱️ Homework habits (1 Oct 2026): appended, so every column above keeps its position */
  { h:'Set times', w:200, hide:true,
    note:'When each set was first tried, and when it was first finished, as the site’s saves arrived. Kept from the first save after this column appeared; a first time is never changed. The teacher page’s ⏱️ Homework habits reads it. Not marks. Do not edit.' },
  /* 🆎 My words (9 Nov 2026): appended, so every column above keeps its position */
  { h:'My words', w:200, hide:true,
    note:'The keywords this student is learning, as Bio English Lab’s My words page saves them: each word, the list it is in (do not know yet, partly know, know) and when they last moved it. The words their assessment reflections rated are read from the Student Progress Tracker, not kept here. Written by the site. Do not edit.' }
];
var EN_LAST = 8, EN_EMAIL = 10, EN_SNAP = 11, EN_AGAIN = 12, EN_TIMES = 13, EN_WORDS = 14;
/* One letter per question, as the site writes it. Two computers disagreeing keep the better. */
var EN_RANK = { '0':0, 't':1, 's':2, '1':3, 'f':4 };   /* untouched < tried < answer shown < right < right first time */
var EN_SID  = /^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/;

function _englishSheet_() {
  var ss = _ss_(), sh = ss.getSheetByName(T_ENGLISH);
  if (!sh) {
    sh = ss.insertSheet(T_ENGLISH);
    sh.getRange(1, 1, 1, ENGLISH_COLS.length).setValues([ENGLISH_COLS.map(function (c) { return c.h; })]);
    _dress2_(sh, ENGLISH_COLS, { tab: EN_TAB, freezeCols: 2 });
  }
  return _enColsReady_(sh);
}
/* The same guard as _labColsReady_, for the Bio English tab: widened the moment it is used. */
function _enColsReady_(sh) { return _colsReady_(sh, ENGLISH_COLS, EN_SNAP, 'ENCOLS'); }

/* The site's own list of sets: ids, titles, question counts, topic and year. Public, nothing
   personal. Cached on the site's publish stamp, exactly as the labs' station list is. */
function _englishManifest_() {
  var base = ENGLISH_URL.replace(/\/+$/, ''), cache = null;
  try { cache = CacheService.getScriptCache(); } catch (e) {}
  var stamp = cache ? (cache.get('EN_STAMP') || '') : '';
  if (!stamp) {
    try {
      var vr = UrlFetchApp.fetch(base + '/version.txt', { muteHttpExceptions:true, followRedirects:true });
      if (vr.getResponseCode() === 200) stamp = String(vr.getContentText()).trim().slice(0, 20);
    } catch (e) {}
    if (cache && stamp) { try { cache.put('EN_STAMP', stamp, 600); } catch (e) {} }
  }
  var KEY = 'EN_SETS_' + (stamp || 'none');
  if (cache) { var hit = cache.get(KEY); if (hit) { try { return JSON.parse(hit); } catch (e) {} } }
  var txt = '';
  try {
    var res = UrlFetchApp.fetch(base + '/data/sets.json', { muteHttpExceptions:true, followRedirects:true });
    if (res.getResponseCode() !== 200) return null;
    txt = res.getContentText();
  } catch (e) { return null; }
  var m = null; try { m = JSON.parse(txt); } catch (e) { return null; }
  if (!m || !m.sets || !m.units) return null;
  if (cache && txt.length < 95000) { try { cache.put(KEY, txt, 21600); } catch (e) {} }
  return m;
}

/* What homework is scored against: the labs' stations, Bio English Lab's sets as one lab more, and the Write-Up
   Lab's parts as one more again (3 Oct 2026). Any of them can be missing without the others failing, and each says
   so for itself. */
function _hwManifest_() {
  var labs = _manifest_(), en = _englishManifest_(), wu = null;
  try { wu = _writeupManifest_(); } catch (e) { wu = null; }
  var out = { labs: {}, labsOk: !!labs, en: en, wu: wu };
  if (labs && labs.labs) Object.keys(labs.labs).forEach(function (k) { out.labs[k] = labs.labs[k]; });
  if (en) out.labs[ENGLISH_ID] = _englishAsLab_(en);
  if (wu) out.labs[WRITEUP_ID] = _writeupAsLab_(wu);
  return out;
}
function _englishAsLab_(en) {
  var q = 0;
  var st = (en.sets || []).map(function (s) {
    var u = s.unit && en.units[s.unit] ? en.units[s.unit] : null;
    q += Number(s.total) || 0;
    return { id: s.id, name: (u ? 'T' + u.n + ' ' : '') + s.title, questions: Number(s.total) || 0 };
  });
  return { name: 'Bio English Lab', questions: q, stations: st };
}

/* "{…}" in, an object out, and never a throw: a cell somebody typed in is not the site's JSON. */
function _enParse_(v) {
  var o = null, out = {};
  try { o = JSON.parse(String(v || '') || '{}'); } catch (e) { o = null; }
  if (!o || typeof o !== 'object' || Array.isArray(o)) return out;
  Object.keys(o).forEach(function (k) {
    var x = o[k];
    if (!EN_SID.test(k) || !x || typeof x !== 'object') return;
    out[k] = { d: Math.max(0, Number(x.d) || 0), f: Math.max(0, Number(x.f) || 0), t: Math.max(0, Number(x.t) || 0),
               s: String(x.s || '').replace(/[^01tfs]/g, ''), v: String(x.v || ''), k: String(x.k || ''),
               g: Math.max(1, Math.floor(Number(x.g) || 1)),                   /* goes, Sept 2026 */
               s1: String(x.s1 || '').replace(/[^01tfs]/g, ''), b: String(x.b || '').replace(/[^01tfs]/g, ''),
               x: Math.max(0, Math.floor(Number(x.x) || 0)),                   /* best of earlier versions (8 Oct 2026): */
               xt: Math.max(0, Math.floor(Number(x.xt) || 0)),                 /*   out of this many, */
               xf: Math.max(0, Math.floor(Number(x.xf) || 0)) };               /*   so many right first time */
    if (!out[k].x) { delete out[k].x; delete out[k].xt; delete out[k].xf; }  /* kept only when it holds something */
  });
  return out;
}
/* A cell holds 50,000 characters. If a pupil ever reached that, the detail of FINISHED sets goes
   first: their counts stay, and a finished set has nothing left to carry on with. */
function _enPack_(kept) {
  var txt = JSON.stringify(kept);
  if (txt.length > 45000) {
    Object.keys(kept).forEach(function (k) { if (kept[k].t && kept[k].d >= kept[k].t) { kept[k].s = ''; kept[k].s1 = ''; kept[k].b = ''; } });
    txt = JSON.stringify(kept);
  }
  if (txt.length > 45000) { Object.keys(kept).forEach(function (k) { kept[k].s = ''; kept[k].s1 = ''; kept[k].b = ''; }); txt = JSON.stringify(kept); }
  return txt;
}
/* Two computers, one pupil: keep the better answer to each question and never go backwards. A set
   rebuilt since (a new version) starts again, because its questions are not the same ones.
   Goes (September 2026) — Start again clears the page, never the record, by the labs' rules:
     s  this go (g)  the higher go wins; within a go, each question keeps its better state
     s1 first go     every go-1 record, each question its better state
     b  best ever    everything, each question its better state
   d (answered) comes from the best and f (right first time) from the FIRST go, never lower than before;
   a page from before goes sends go 1 only, so it adds to the best and never undoes a newer go; it adds to
   the first go only while the set is still on go 1. */
function _enMax_(a, b) {
  a = String(a || ''); b = String(b || '');
  var out = '', len = Math.max(a.length, b.length);
  for (var i = 0; i < len; i++) { var x = a.charAt(i) || '0', y = b.charAt(i) || '0'; out += (EN_RANK[y] || 0) > (EN_RANK[x] || 0) ? y : x; }
  return out;
}
/* The most of a set ever answered, in ANY version of it (8 Oct 2026; Daniel: "if students have answered questions before
   … and they had a score, then it'd be nice to have that score because that means that we can track their progress").
   A rebuilt set starts its letters again (they are other questions), but `x` keeps the best answered count of every
   earlier version, so homework, the Bio English tab, the teacher page and ⏱️ Homework habits never go backwards. Capped
   at the set's size now. The labs keep their Per station the same way. */
function _enBest_(x) { return _enBestOf_(x).d; }
/* { d, f, old }: the answered count homework reads, the right-first-time count that goes WITH it (never this version's f
   beside an earlier version's d: the audit of 8 Oct 2026), and 1 when both come from an earlier version. A carried best
   is a SHARE of the size it was made on (`xt`), scaled to the size now: a finished version stays finished, an
   unfinished one never becomes finished because the set shrank (12 of 18 is 6 of 10, never 10 of 10). */
function _enBestOf_(x) {
  var t = x.t || 0, d = t ? Math.min(x.d || 0, t) : (x.d || 0);
  if (x.x) {
    var sx = _bestScale_(x.x, x.xt, t), sf = Math.min(sx, _bestScale_(x.xf || 0, x.xt, t, true));
    if (sx > d) return { d: sx, f: sf, old: 1 };
  }
  return { d: d, f: Math.min(x.f || 0, d), old: 0 };
}
/* n done out of `from`, as a count out of `to`: all of it stays all of it; part of it is scaled down, never up to all. */
function _bestScale_(n, from, to, partOnly) {
  n = n || 0;
  if (!to) return n;
  if (!from) return Math.min(n, to);
  if (n >= from && !partOnly) return to;
  return Math.min(n >= from ? to : to - 1, Math.floor(n * to / from));
}
function _enMerge_(old, inc) {
  inc.g = inc.g > 1 ? inc.g : 1;
  /* a page from before goes, on a set already past round 1: its letters (perhaps a later round's, pulled and
     sent back) count for the best only, and its own first-time count is not the first round's */
  var stale = !!(inc.oldPage && old && old.v === inc.v && old.g > 1);
  if (stale) inc.f = 0;
  var iFirst = stale ? '' : _enMax_(inc.s1, inc.g === 1 ? inc.s : ''), iBest = _enMax_(_enMax_(inc.b, inc.s), iFirst);
  var out;
  if (!old || old.v !== inc.v) {
    out = { s: inc.s, g: inc.g, s1: iFirst, b: iBest, t: inc.t, v: inc.v, k: inc.k, d: inc.d, f: inc.f };
  } else {
    var og = old.g > 1 ? old.g : 1;
    var oFirst = _enMax_(old.s1, og === 1 ? old.s : ''), oBest = _enMax_(_enMax_(old.b, old.s), oFirst);
    var s = inc.g > og ? inc.s : inc.g < og ? old.s : _enMax_(old.s, inc.s), g = Math.max(inc.g, og);
    out = { s: s, g: g, s1: _enMax_(oFirst, iFirst), b: _enMax_(oBest, iBest), t: inc.t, v: inc.v, k: inc.k || old.k,
            d: Math.max(old.d, inc.d), f: Math.max(old.f, inc.f) };
  }
  if (out.b) {                                     /* letters: the counts come from them, never lower than before */
    var d = 0, f = 0;
    for (var i = 0; i < out.b.length; i++) { var c = out.b.charAt(i); if (c === 'f' || c === '1' || c === 's') d++; }
    for (var j = 0; j < out.s1.length; j++) if (out.s1.charAt(j) === 'f') f++;
    out.d = Math.max(old && old.v === inc.v ? old.d : 0, d);
    out.f = Math.max(old && old.v === inc.v ? old.f : 0, f);
  }
  if (out.t) { out.d = Math.min(out.d, out.t); out.f = Math.min(out.f, out.d); }
  /* the best of every version before this one, as { x, t, f } on the size it was made on (8 Oct 2026) */
  var c = old && old.x ? { x: old.x, t: old.xt || old.t || 0, f: old.xf || 0 } : null;
  if (old && old.v !== inc.v && old.d > 0) {
    var cand = { x: old.d, t: old.t || 0, f: old.f || 0 };
    if (!c || (cand.t ? cand.x / cand.t : 0) > (c.t ? c.x / c.t : 0)) c = cand;
  }
  if (c) {
    var T = out.t || c.t, sx = _bestScale_(c.x, c.t, T);
    if (sx > out.d) { out.x = sx; out.xt = T; out.xf = Math.min(sx, _bestScale_(c.f, c.t, T, true)); }
  }
  return out;
}
/* The columns a teacher reads, worked out from the stored sets. */
function _enSummary_(kept, en) {
  var bySet = {}, order = {}, vd = 0, vf = 0, wd = 0, wf = 0, fin = 0, again = [];
  if (en) (en.sets || []).forEach(function (s, i) { bySet[s.id] = s; order[s.id] = i; });
  function at(k) { return order[k] == null ? 1e6 : order[k]; }
  var bits = Object.keys(kept).sort(function (a, b) { return at(a) - at(b) || (a < b ? -1 : 1); }).map(function (sid) {
    var x = kept[sid], m = bySet[sid], kind = (m && m.kind) || x.k, bo = _enBestOf_(x), bd = bo.d;
    if (kind === 'kw') { vd += bd; vf += bo.f; } else { wd += bd; wf += bo.f; }
    if (x.t && bd >= x.t) fin++;
    var u = m && m.unit && en.units[m.unit] ? en.units[m.unit] : null;
    var name = (u ? 'T' + u.n + ' ' : '') + (m ? m.title : sid);
    if (x.g > 1) {
      var now = 0; for (var i = 0; i < x.s.length; i++) { var c = x.s.charAt(i); if (c === 'f' || c === '1' || c === 's') now++; }
      again.push(name + ' (round ' + x.g + ', ' + now + '/' + x.t + ')');
    }
    return name + ' ' + bd + '/' + x.t + ' (' + bo.f + ')' + (bo.old ? ' [best from an earlier version]' : '');
  });
  return { vocab: vd, vocabFirst: vd ? vf / vd : '', writing: wd, writingFirst: wd ? wf / wd : '',
           finished: fin, perSet: bits.join(' · ').slice(0, 45000), again: again.join(' · ').slice(0, 45000) };
}
function _enRowFor_(sh, email, student) {
  var last = sh.getLastRow();
  if (last > 1) {
    var col = sh.getRange(2, EN_EMAIL, last - 1, 1).getValues();
    for (var i = 0; i < col.length; i++) if (_cleanEmail_(col[i][0]) === email) return i + 2;
  }
  var row = new Array(ENGLISH_COLS.length).fill('');
  row[0] = student.name; row[1] = student.cls; row[EN_EMAIL - 1] = email; row[EN_SNAP - 1] = '{}';
  _room_(sh, last + 1);
  sh.getRange(last + 1, 1, 1, ENGLISH_COLS.length).setValues([row]);
  return last + 1;
}

/* english.save — { token, sets: { <setId>: { done, first, total, snap, v, go, snap1, best } }, at }, sent a few
   seconds after a pupil answers, and again as they leave the page. go, snap1 and best are the round, the first
   round and the best ever (goes, Sept 2026); a set that sends none of the three comes from a page from before
   them (oldPage). `at` is sent but not read. */
function _englishSave_(d) {
  if (!_clientId_()) return _json_({ ok:false, why:'sign-in is not set up' });
  var who = _whoSaving_(d);
  if (!who) return _json_({ ok:false, why:'not signed in' });
  var student = _studentOf_(who.email), readAt = Date.now();
  /* the rule every save follows: somebody not on the roster leaves no trace here at all */
  if (!student) return _json_({ ok:false, why:'not on your teacher’s class list (' + who.email + ')' });
  var sets = d.sets && typeof d.sets === 'object' && !Array.isArray(d.sets) ? d.sets : {};
  var ids = Object.keys(sets).filter(function (k) { return EN_SID.test(k); });
  if (!ids.length) return _json_({ ok:true, saved:0 });
  if (ids.length > 300) return _json_({ ok:false, why:'too much at once' });
  var en = _englishManifest_(), bySet = {};
  if (en) (en.sets || []).forEach(function (s) { bySet[s.id] = s; });
  /* ⏱️ Homework habits: the sets as the homework scorer counts them (_hwManifest_'s shape; no sheet is read) */
  var stMan = { labs: {} };
  try { if (en) stMan.labs[ENGLISH_ID] = _englishAsLab_(en); } catch (eM) {}

  var lock = LockService.getScriptLock();
  try { lock.waitLock(8000); } catch (e) { return _json_({ ok:false, why:'busy — it will try again' }); }
  try {
    student = _freshStudent_(who.email, student, readAt);   /* a Move or Left done while this save waited for the lock */
    var sh = _englishSheet_(), r = _enRowFor_(sh, who.email, student);
    /* the sets, Practised again and Set times in ONE read (the sets alone were one read before) */
    var cells = sh.getRange(r, EN_SNAP, 1, EN_TIMES - EN_SNAP + 1).getValues()[0];
    var kept = _enParse_(cells[0]), saved = 0, stBefore = null;
    try { stBefore = _stEnState_(kept, ids, who.email, stMan); } catch (eT) { stBefore = null; }
    ids.forEach(function (sid) {
      var s = sets[sid] || {}, m = bySet[sid] || null;
      if (en && !m) return;                                /* a set the site does not have */
      var total = m ? (Number(m.total) || 0) : Math.max(0, Math.min(500, Number(s.total) || 0));
      var inc = { d: Math.max(0, Math.min(total, Number(s.done) || 0)), f: 0, t: total,
                  s: String(s.snap || '').replace(/[^01tfs]/g, '').slice(0, total || 500),
                  v: String(s.v || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 20), k: m ? String(m.kind || '') : '',
                  g: Math.max(1, Math.min(9999, Math.floor(Number(s.go) || 1))),
                  s1: String(s.snap1 || '').replace(/[^01tfs]/g, '').slice(0, total || 500),
                  b: String(s.best || '').replace(/[^01tfs]/g, '').slice(0, total || 500),
                  oldPage: !('go' in s) && !('snap1' in s) && !('best' in s) };
      inc.f = Math.max(0, Math.min(inc.d, Number(s.first) || 0));
      /* a page left open from before the set was rebuilt must not overwrite work on the new one */
      if (m && kept[sid] && kept[sid].v === String(m.v) && inc.v !== String(m.v)) return;
      kept[sid] = _enMerge_(kept[sid], inc);
      saved++;
    });
    var sum = _enSummary_(kept, en), at = new Date(), times = cells[EN_TIMES - EN_SNAP];
    /* ⏱️ Homework habits: when each set was first tried and first finished, in this same write; never a reason to fail */
    try { if (stBefore) times = _stNext_(times, stBefore, _stEnState_(kept, ids, who.email, stMan), +at); } catch (eT) {}
    sh.getRange(r, 1, 1, EN_TIMES).setValues([[
      student.name, student.cls, sum.vocab, sum.vocabFirst, sum.writing, sum.writingFirst, sum.finished,
      at, _plain_(sum.perSet), who.email, _enPack_(kept), _plain_(sum.again), times
    ]]);
    _dressRows_(sh, ENGLISH_COLS, r, 1);      /* so a row written between tidy-ups still reads properly */
    SpreadsheetApp.flush();
    return _json_({ ok:true, saved:saved });
  } finally { lock.releaseLock(); }
}

/* english.mine — their own work back (another computer, a cleared browser), the homework set for
   them that has English in it, and, for a teacher, the way to the teacher page. Read only. */
function _englishMine_(d) {
  if (!_clientId_()) return _json_({ ok:false, why:'sign-in is not set up' });
  var who = _whoSaving_(d);
  if (!who) return _json_({ ok:false, why:'not signed in' });
  var out = { ok:true, name: who.name || '', onList:false, cls:'', sets:{}, homework:[] };
  /* the way to the teacher page only for Google's own sign-in, never for a pass */
  if (!who.viaPass && _isTeacher_(who.email)) { out.teacher = true; out.teacherPage = _englishTeacherUrl_(); }
  var student = _studentOf_(who.email);
  if (!student) return _json_(out);                    /* nothing, to anyone not on the roster */
  out.onList = true; out.cls = student.cls;
  if (student.acc) out.acc = 1;                       /* the teacher's accommodation: this pupil's own, never anyone else's */
  var sh = _ss_().getSheetByName(T_ENGLISH);
  if (sh && sh.getLastRow() >= 2) {
    var n = sh.getLastRow() - 1, v = sh.getRange(2, EN_EMAIL, n, 2).getValues();
    for (var i = 0; i < n; i++) {
      if (_cleanEmail_(v[i][0]) !== who.email) continue;
      var kept = _enParse_(v[i][1]);
      Object.keys(kept).forEach(function (sid) {
        var x = kept[sid];
        /* `snap` is all a page from before goes reads, and it sends it back as its round 1: on a later round it
           is the FIRST round's letters, never this round's. A page that knows goes reads `here`. */
        out.sets[sid] = { done: x.d, first: x.f, total: x.t, snap: x.g > 1 ? (x.s1 || '') : x.s, here: x.s, v: x.v, go: x.g, snap1: x.s1, best: x.b,
                          most: _enBest_(x) };   /* the answered count homework reads, of any version (8 Oct 2026): the page's homework colour */
      });
      break;
    }
  }
  var now = Date.now(), MONTH = 28 * 24 * 3600 * 1000;
  _homeworkRows_().forEach(function (hw) {
    var sets = [];
    hw.tasks.forEach(function (t) { if (t.labId === ENGLISH_ID) sets = sets.concat(t.stationIds || []); });
    if (!sets.length || hw.waiting || !_hwIsFor_(hw, who.email, student.cls)) return;   /* waiting: set for a later date */
    var dms = hw.due ? new Date(hw.due).getTime() : 0;
    if (dms && now - dms > MONTH) return;              /* a month past its date: off their list */
    out.homework.push({ id: hw.id, title: hw.title, due: hw.dueText, overdue: hw.overdue, dueAt: hw.due || '', sets: sets });
  });
  out.homework.sort(function (a, b) { return String(a.dueAt).localeCompare(String(b.dueAt)); });
  return _json_(out);
}
/* The same answer _hwPupils_ gives, asked the other way round: is this homework theirs? */
function _hwIsFor_(hw, email, cls) {
  if (hw.setFor) {
    if (hw.setFor.indexOf(email) >= 0) return true;              /* who was in the room that day */
    /* in its Classroom course that day, imported later, and in its class now (as _hwPupils_) */
    return !!hw.inCourse && hw.inCourse.indexOf(email) >= 0 && !!hw.targets.cls && String(hw.targets.cls).trim().toUpperCase() === String(cls || '').toUpperCase();
  }
  if ((hw.targets.emails || []).map(_cleanEmail_).indexOf(email) >= 0) return true;
  return !!hw.targets.cls && String(hw.targets.cls).toUpperCase() === cls && _hwSameCohort_(hw, cls);
}
/* A homework kept with no list of its pupils is matched by its class's NAME, and a name comes back each year (this year's 10A
   is not last year's): its Cohort (graduation year, written once) must be the class's now too (20 Nov 2026). No Cohort: as
   before. */
function _hwSameCohort_(hw, cls) {
  if (!hw.cohort) return true;
  var co = _classCohort_(cls);
  return !co || co.grad === Number(hw.cohort);
}
function _englishTeacherUrl_() {
  var u = _teacherPageUrl_();
  return u ? u.replace(/\?page=teachers$/, '?page=english') : '';
}

/* ═══════════════════════════════════════════════════════════════════════════
   🆎 MY WORDS (9 Nov 2026). Daniel: "the idea is to allow them to generate and personalise the lists of keyword/flashcards",
   from the words their reflections rated AND the words they choose while they study, not only when they reflect.
   Bio English Lab's page #/my shows the pupil's words in three lists (do not know yet · partly know · know) and practises
   them as flashcards; a topic's keyword list has a ＋ beside each word. Here:
     • words.save  { token, words: { <keyword id>: [list, when, from] } }: list n (do not know yet), r (partly), y (know) or
                   x (taken out of the list); when = seconds since 1970, the moment the pupil moved it; from = where the word
                   first came from ("w" a topic's keyword list, "r" a reflection, later a lab). The newest move of each word
                   wins, so two computers agree; a time in the future counts as now. Answer: the whole list.
     • words.mine  the list kept here, `moves`: the words they moved on My assessments (part 3, from the tracker's hidden tab
                   "🆎 Word moves", which the reflection writes), and `refl`: the words their reflections rated, [[word as written, n|r|y, when (ms)]],
                   read from the Student Progress Tracker (_mwReflections_). The page puts each word on its keyword card
                   with the reflection's own rule (a COPY of _vocabCardIndex_/_vocabCardsFor_, harness check_vocab_lists.mjs),
                   and the newest choice wins between a reflection and a move (Daniel, 8 Oct 2026, the tracker's word lists).
   Kept in the ✍️ Bio English tab's last column, My words (EN_WORDS), on the pupil's one row. A pupil not on the roster
   leaves no trace, as every save. Nothing here is a mark, and nothing reads it but the page.
   ═══════════════════════════════════════════════════════════════════════════ */
var MW_ID = /^[a-z0-9][a-z0-9_.:-]{0,59}$/, MW_FROM = /^[a-z0-9:._-]{0,40}$/, MW_KEEP = 1500, MW_AT_ONCE = 600;
/* part 3 (9 Nov 2026): the moves a pupil makes on My assessments, kept by the reflection in the tracker's own hidden tab (one
   row a pupil: Email · Words, the same [list, seconds, from] shape, from "a"); read here with the reflections' words */
var MW_MOVES_TAB = '🆎 Word moves';
/* one word as stored: [list, when (s), from], or null */
function _mwOne_(x) {
  if (!Array.isArray(x)) return null;
  var b = String(x[0] == null ? '' : x[0]), t = Math.floor(Number(x[1]) || 0), f = String(x[2] == null ? '' : x[2]);
  if (!/^[nryx]$/.test(b) || !(t > 1500000000) || !MW_FROM.test(f)) return null;
  return [b, t, f];
}
function _mwParse_(cell) {
  var o = null, out = {};
  try { o = JSON.parse(String(cell == null ? '' : cell) || '{}'); } catch (e) { o = null; }
  if (!o || typeof o !== 'object' || Array.isArray(o)) return out;
  Object.keys(o).forEach(function (id) { var x = MW_ID.test(id) ? _mwOne_(o[id]) : null; if (x) out[id] = x; });
  return out;
}
/* the newest move of each word wins; a tie keeps what is there. Returns how many changed. */
function _mwMerge_(kept, inc) {
  var n = 0;
  Object.keys(inc).forEach(function (id) { if (!kept[id] || inc[id][1] > kept[id][1]) { kept[id] = inc[id]; n++; } });
  return n;
}
/* never more than MW_KEEP words, and never a cell near Google's 50,000-character limit (MW_CELL; the audit of 9 Nov 2026: a
   list padded with made-up ids would otherwise stop every later save): the oldest words taken out of the list go first, then
   the oldest moves */
var MW_CELL = 45000;
function _mwTrim_(kept) {
  var ids = Object.keys(kept);
  ids.sort(function (a, b) { return ((kept[a][0] === 'x' ? 0 : 1) - (kept[b][0] === 'x' ? 0 : 1)) || (kept[a][1] - kept[b][1]); });
  var drop = Math.max(0, ids.length - MW_KEEP);
  ids.slice(0, drop).forEach(function (id) { delete kept[id]; });
  var len = _mwPack_(kept).length, i = drop;
  while (len > MW_CELL && i < ids.length) { len -= JSON.stringify(ids[i]).length + JSON.stringify(kept[ids[i]]).length + 2; delete kept[ids[i]]; i++; }
  return kept;
}
function _mwPack_(kept) {
  var o = {}; Object.keys(kept).sort().forEach(function (id) { o[id] = kept[id]; });
  return JSON.stringify(o);
}
/* Where each address's rows are on a sheet, { email: [row, …] }: the Email column read in one go (always the sheet as it
   is now: a kept copy could point at rows that have moved). */
function _mwRows_(sh, col) {
  var map = {}, last = sh.getLastRow();
  if (last >= 2) {
    var v = sh.getRange(2, col, last - 1, 1).getValues();
    for (var i = 0; i < v.length; i++) { var em = _cleanEmail_(v[i][0]); if (em) (map[em] = map[em] || []).push(i + 2); }
  }
  return map;
}
function _wordsSave_(d) {
  if (!_clientId_()) return _json_({ ok:false, why:'sign-in is not set up' });
  var who = _whoSaving_(d);
  if (!who) return _json_({ ok:false, why:'not signed in' });
  var student = _studentOf_(who.email), readAt = Date.now();
  if (!student) return _json_({ ok:false, why:'not on your teacher’s class list (' + who.email + ')' });
  var w = d.words && typeof d.words === 'object' && !Array.isArray(d.words) ? d.words : {};
  var ids = Object.keys(w).filter(function (k) { return MW_ID.test(k); });
  if (ids.length > MW_AT_ONCE) return _json_({ ok:false, why:'too much at once' });
  var inc = {}, nowS = Math.floor(Date.now() / 1000);
  ids.forEach(function (id) { var x = _mwOne_(w[id]); if (!x) return; if (x[1] > nowS + 300) x[1] = nowS; inc[id] = x; });
  var lock = LockService.getScriptLock();
  try { lock.waitLock(8000); } catch (e) { return _json_({ ok:false, why:'busy — it will try again' }); }
  try {
    student = _freshStudent_(who.email, student, readAt);
    var sh = _englishSheet_(), lastBefore = sh.getLastRow(), r = _enRowFor_(sh, who.email, student);
    var kept = _mwParse_(sh.getRange(r, EN_WORDS).getValue()), n = _mwMerge_(kept, inc);
    if (n) {
      sh.getRange(r, EN_WORDS).setValue(_mwPack_(_mwTrim_(kept)));
      if (r > lastBefore) _dressRows_(sh, ENGLISH_COLS, r, 1);   /* a row made just now is dressed once (not at every save: the audit) */
      SpreadsheetApp.flush();
    }
    return _json_({ ok:true, saved:n, words:kept, now: Math.floor(Date.now() / 1000) });
  } finally { lock.releaseLock(); }
}
function _wordsMine_(d) {
  if (!_clientId_()) return _json_({ ok:false, why:'sign-in is not set up' });
  var who = _whoSaving_(d);
  if (!who) return _json_({ ok:false, why:'not signed in' });
  var out = { ok:true, onList:false, words:{}, refl:[], reflOn:false, now: Math.floor(Date.now() / 1000) };
  if (!_studentOf_(who.email)) return _json_(out);      /* nothing, to anyone not on the roster */
  out.onList = true;
  var sh = _ss_().getSheetByName(T_ENGLISH);
  if (sh && sh.getLastRow() >= 2 && sh.getMaxColumns() >= EN_WORDS) {
    /* the Email column, then only the pupil's own row's My words cell (not the whole column of every pupil's lists) */
    (_mwRows_(sh, EN_EMAIL)[who.email] || []).forEach(function (r) { _mwMerge_(out.words, _mwParse_(sh.getRange(r, EN_WORDS).getValue())); });
  }
  var R = _mwReflections_(who.email);
  out.refl = R.refl; out.reflOn = R.on;
  out.moves = R.moves || {};   /* part 3: the moves made on My assessments; the page joins them, the newest of each word winning */
  return _json_(out);
}
/* The words this pupil's reflections rated, the newest rating of each: { on, refl: [[word as written, n|r|y, when (ms)]] }.
   The fold is My assessments' own (the reflection's 4_StudentDashboardHTML.gs _maWords_): every row of theirs in the
   Student Progress Tracker's tabs that hold pupils' rows (Class of NNNN and TEST, the reflection's _isTrackerDataTab_),
   oldest AssessmentDate first, so a later reflection's rating of a word replaces an earlier one, and inside one reflection
   "didn't know" is written over "partly", "partly" over "knew". Also `moves` (part 3, 9 Nov 2026): EVERY row of this pupil in
   the hidden tab MW_MOVES_TAB (two reflection copies can each have made one), joined, the newest move of each word winning.
   Read by heading; each tab's Email column in one go, then ONE read per row of this pupil's, from the date to the
   VocabDetailJSON column (the audit of 9 Nov 2026: before, two reads per row).
   Kept two minutes per pupil. on:false, and nothing kept, when there is no tracker (TRACKER_ID) or it cannot be read. */
function _mwReflections_(email) {
  var out = { on:false, refl:[], moves:{} }, cache = null, key = 'MWR2_' + email, id = '';
  try { cache = CacheService.getScriptCache(); } catch (e) {}
  if (cache) { try { var hit = cache.get(key); if (hit) return JSON.parse(hit); } catch (e) {} }
  try { id = _trackerId_(); } catch (e) { id = ''; }
  if (!id) return out;
  var rows = [], moves = {};
  try {
    SpreadsheetApp.openById(id).getSheets().forEach(function (sh) {
      var name = sh.getName();
      if (name === MW_MOVES_TAB) {
        (_mwRows_(sh, 1)[email] || []).forEach(function (r) { _mwMerge_(moves, _mwParse_(sh.getRange(r, 2).getValue())); });
        return;
      }
      if (!/^Class of \d{4}$/.test(name) && name !== 'TEST') return;
      var last = sh.getLastRow(), lc = sh.getLastColumn();
      if (last < 2 || lc < 1) return;
      var head = sh.getRange(1, 1, 1, lc).getValues()[0].map(function (h) { return String(h == null ? '' : h).trim(); });
      var cE = head.indexOf('Email'), cD = head.indexOf('AssessmentDate'), cV = head.indexOf('VocabDetailJSON');
      if (cE < 0 || cV < 0) return;
      var mine = _mwRows_(sh, cE + 1)[email] || [];
      var c0 = Math.min(cE, cV, cD >= 0 ? cD : cV), c1 = Math.max(cE, cV, cD >= 0 ? cD : cV);
      mine.forEach(function (r) {
        var v = sh.getRange(r, c0 + 1, 1, c1 - c0 + 1).getValues()[0];
        var vd = null, raw = v[cV - c0];
        try { vd = raw ? JSON.parse(String(raw)) : null; } catch (eJ) { vd = null; }
        if (!vd || typeof vd !== 'object') return;
        var dt = cD >= 0 ? v[cD - c0] : '';
        rows.push({ vd: vd, ts: dt instanceof Date ? dt.getTime() : (Date.parse(String(dt)) || 0) });
      });
    });
  } catch (e) { return out; }
  var byTerm = {};
  rows.sort(function (x, y) { return x.ts - y.ts; }).forEach(function (a) {
    [['knew', 'y'], ['partial', 'r'], ['didntKnow', 'n']].forEach(function (pair) {
      (Array.isArray(a.vd[pair[0]]) ? a.vd[pair[0]] : []).forEach(function (t) {
        var k = String(t == null ? '' : t).toLowerCase().trim();
        if (k) byTerm[k] = [String(t).trim().slice(0, 80), pair[1], a.ts];
      });
    });
  });
  out = { on:true, refl: Object.keys(byTerm).slice(0, 2000).map(function (k) { return byTerm[k]; }), moves: moves };
  if (cache) { try { cache.put(key, JSON.stringify(out), 120); } catch (e) {} }
  return out;
}

/* The English tab read once, in the shape _hwScoreOne_ reads a lab's tab. No tab yet is NOT a
   vanished lab — nobody has saved anything — so it is {} (nothing done), never null (unmarkable). */
function _englishIndex_(need) {
  var sh = _ss_().getSheetByName(T_ENGLISH), out = {};
  if (!sh || sh.getLastRow() < 2) return out;
  var n = sh.getLastRow() - 1, v = sh.getRange(2, 1, n, EN_SNAP).getValues();
  for (var i = 0; i < n; i++) {
    var em = _cleanEmail_(v[i][EN_EMAIL - 1]);
    if (!em || (need && !need[em])) continue;
    var kept = _enParse_(v[i][EN_SNAP - 1]), byId = {};
    Object.keys(kept).forEach(function (sid) {   /* best of any version; checks: a question tried ("t"), for "tried" (14 Oct 2026) */
      byId[sid] = { done: _enBest_(kept[sid]), checks: /t/.test((kept[sid].s || '') + (kept[sid].b || '')) ? 1 : 0 };
    });
    out[em] = { byId: byId, at: v[i][EN_LAST - 1] ? new Date(v[i][EN_LAST - 1]).getTime() : 0 };
  }
  return out;
}

/* The teacher page's "Bio English" view: every pupil on the roster and, per set they have opened,
   two numbers — answered, right first time. The page does the arithmetic. */
function _englishProgressData_(now) {
  var en = _englishManifest_(), dir = _studentDirectory_(now), prog = {};
  var sh = _ss_().getSheetByName(T_ENGLISH);
  if (sh && sh.getLastRow() >= 2) {
    var n = sh.getLastRow() - 1, v = sh.getRange(2, 1, n, EN_SNAP).getValues();
    for (var i = 0; i < n; i++) {
      var em = _cleanEmail_(v[i][EN_EMAIL - 1]);
      if (!em) continue;
      var kept = _enParse_(v[i][EN_SNAP - 1]), slim = {};
      /* [answered (best of any version), right first time, 1 when the answered count comes from an earlier version] */
      Object.keys(kept).forEach(function (sid) { var b = _enBestOf_(kept[sid]); slim[sid] = b.old ? [b.d, b.f, 1] : [b.d, b.f]; });
      prog[em] = { sets: slim, at: v[i][EN_LAST - 1] ? new Date(v[i][EN_LAST - 1]).toISOString() : null };
    }
  }
  return {
    generatedAt: new Date().toISOString(), manifestOk: !!en,
    english: en ? { years: en.years || [], units: en.units || {}, sets: en.sets || [] } : null,
    students: dir.students.filter(function (s) { return !_isLeftClass_(s.cls); })      /* in none of the classes: off this view */
                .map(function (s) { return { name: s.name, cls: s.cls, email: s.email }; }),
    classes: dir.classes, progress: prog
  };
}

/* ═══════════════════════════════════════════════════════════════════════════
   WRITE-UP LAB (3 Oct 2026, Daniel: "when I set homework, this is also something I can set and that is
   tracked in the spreadsheet")
   ═══════════════════════════════════════════════════════════════════════════
   nlcsbiology.com/write-up-lab teaches a lab report one part at a time (Variables, Hypothesis, Apparatus…). Each
   part has Learn steps, a Red pen (one per level that has its own: IGCSE, IB IA, IB EE), Mistakes to avoid, Test
   yourself, Keywords and Go further. It is recorded here, beside Bio English, for the same reason: one roster, one
   teacher page, one homework list.

   Daniel's rules for it: homework is WHOLE parts; one standard for everyone, with no level to choose ("they have to
   do all of the questions, even the IB"). A part is finished when every red-pen mistake of every version is found
   and every question is answered: the "questions" the homework scorer counts for a part are its red-pen marks
   plus its questions (`units` in the site's data/parts.json). Learn steps, Mistakes to avoid and Go further are
   kept and shown, never needed. Keyword cards are not kept at all ("swapping the cards might be very misguiding").
   No time is measured.

   What it adds — and nothing the labs or Bio English do changes:
     • the tab "📝 Write-Up Lab": one row per pupil, made at their first save;
     • two POST actions, writeup.save and writeup.mine — the signed-in pupil's own row, no one else's;
     • homework: the Write-Up Lab is scored as one lab more, id 'write-up-lab', whose "stations" are its parts,
       named and counted by the site's public data/parts.json (written by its tools/check.mjs --stamp);
     • the teacher page's "Write-Up" view (?page=writeup, 8 Oct 2026).
   A part rewritten since (a new v) restarts its letters, never the most a pupil finished of it (`x`, _wuBestOf_).
   ═══════════════════════════════════════════════════════════════════════════ */

var T_WRITEUP   = '📝 Write-Up Lab';
var WRITEUP_ID  = 'write-up-lab';
var WRITEUP_URL = 'https://nlcsbiology.com/write-up-lab';   /* read for part names and counts only */
var WU_TAB      = '#1E4FA8';
var WRITEUP_COLS = [
  { h:'Name', w:200, note:'From the Students tab. A student appears here the first time the site saves their work.' },
  { h:'Class', w:80, align:'center', note:'From the Students tab, as it was at their last save.' },
  { h:'Parts finished', w:116, align:'center', fmt:'0', group:true, note:'Parts with every red-pen mistake found (in every version the part has: IGCSE, IB IA, IB EE) and every Test yourself question answered, IB ones too. That is what homework counts. A part rewritten since counts what they did on its earlier version (marked [best … from an earlier version] in Per part).' },
  { h:'Red-pen mistakes found', w:170, align:'center', fmt:'0', group:true, note:'Mistakes found in the red pens, in every part they have opened.' },
  { h:'Questions answered', w:150, align:'center', fmt:'0', group:true, note:'Test yourself questions answered, in every part they have opened. An answer shown after three tries counts as answered.' },
  { h:'Right first time', w:130, align:'center', fmt:'0%', note:'Of those questions, the share they got right at their first attempt.' },
  { h:'Learn steps opened', w:150, align:'center', fmt:'0', group:true, note:'Learn steps they opened, in every part. Opening a step does not show that it was read. Not needed to finish a part.' },
  { h:'Last saved', w:132, fmt:'dd MMM, HH:mm', note:'When the site last saved their work.' },
  { h:'Per part', w:560, note:'Every part they have opened, in the order of a report: red-pen mistakes found / mistakes in all its red pens; questions answered / questions, and how many were right first time; Learn steps opened; whether Mistakes to avoid and Go further were opened. ✓ = the part is finished.' },
  { h:'School email', w:230, hide:true, note:'What ties this row to the student. Do not edit.' },
  { h:'Carried between devices', w:200, hide:true, note:'What they have done, part by part, so signing in on another computer brings their work back. Written by the site. Do not edit.' },
  { h:'Part times', w:200, hide:true,
    note:'When each part was first tried, and when it was first finished, as the site’s saves arrived. A first time is never changed. The teacher page’s ⏱️ Homework habits reads it. Not marks. Do not edit.' }
];
var WU_LAST = 8, WU_EMAIL = 10, WU_SNAP = 11, WU_TIMES = 12;
var WU_SID = /^[a-z0-9-]{1,40}$/;

function _writeupSheet_() {
  var ss = _ss_(), sh = ss.getSheetByName(T_WRITEUP);
  if (!sh) {
    sh = ss.insertSheet(T_WRITEUP);
    sh.getRange(1, 1, 1, WRITEUP_COLS.length).setValues([WRITEUP_COLS.map(function (c) { return c.h; })]);
    _dress2_(sh, WRITEUP_COLS, { tab: WU_TAB, freezeCols: 2 });
  }
  return _colsReady_(sh, WRITEUP_COLS, WU_TIMES, 'WUCOLS');
}

/* The site's own list of parts: ids, titles, and what finishing each takes. Public, nothing personal. Cached on the
   site's publish stamp, as the labs' station list and Bio English's sets are. */
function _writeupManifest_() {
  var base = WRITEUP_URL.replace(/\/+$/, ''), cache = null;
  try { cache = CacheService.getScriptCache(); } catch (e) {}
  var stamp = cache ? (cache.get('WU_STAMP') || '') : '';
  if (!stamp) {
    try {
      var vr = UrlFetchApp.fetch(base + '/version.txt', { muteHttpExceptions:true, followRedirects:true });
      if (vr.getResponseCode() === 200) stamp = String(vr.getContentText()).trim().slice(0, 20);
    } catch (e) {}
    if (cache && stamp) { try { cache.put('WU_STAMP', stamp, 600); } catch (e) {} }
  }
  var KEY = 'WU_PARTS_' + (stamp || 'none');
  if (cache) { var hit = cache.get(KEY); if (hit) { try { return JSON.parse(hit); } catch (e) {} } }
  var txt = '';
  try {
    var res = UrlFetchApp.fetch(base + '/data/parts.json', { muteHttpExceptions:true, followRedirects:true });
    if (res.getResponseCode() !== 200) return null;
    txt = res.getContentText();
  } catch (e) { return null; }
  var m = null; try { m = JSON.parse(txt); } catch (e) { return null; }
  if (!m || !m.parts || !m.parts.length) return null;
  if (cache && txt.length < 95000) { try { cache.put(KEY, txt, 21600); } catch (e) {} }
  return m;
}
/* The parts as the homework scorer counts them: a part's "questions" are its red-pen marks and its questions. */
function _writeupAsLab_(wm) {
  var q = 0;
  var st = (wm.parts || []).map(function (p) { q += Number(p.units) || 0; return { id: p.id, name: p.title, questions: Number(p.units) || 0 }; });
  return { name: 'Write-Up Lab', questions: q, stations: st };
}
function _wuPartsById_(wm) { var by = {}; if (wm) (wm.parts || []).forEach(function (p) { by[p.id] = p; }); return by; }

/* "{…}" in, an object out, and never a throw. One record per part: { v, l, r: { g, i, e }, m, q, f } — the site's
   track.js says what each letter means (l Learn steps, r red-pen marks found per version, m Mistakes to avoid
   opened, q one letter per question 0 t s 1 f, f Go further panels). */
function _wuClean_(x) {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return null;
  var r = {}, out;
  if (x.r && typeof x.r === 'object' && !Array.isArray(x.r)) ['g', 'i', 'e'].forEach(function (l) { if (l in x.r) r[l] = String(x.r[l] || '').replace(/[^01]/g, '').slice(0, 100); });
  out = { v: String(x.v || '').replace(/[^a-z0-9]/g, '').slice(0, 20),
           l: String(x.l || '').replace(/[^01]/g, '').slice(0, 200), r: r, m: x.m ? 1 : 0,
           q: String(x.q || '').replace(/[^0tsf1]/g, '').slice(0, 200),
           f: String(x.f || '').replace(/[^01]/g, '').slice(0, 50),
           x: Math.max(0, Math.min(2000, Math.floor(Number(x.x) || 0))),     /* best of earlier versions (8 Oct 2026): */
           xt: Math.max(0, Math.min(2000, Math.floor(Number(x.xt) || 0))),   /*   out of this many units, */
           xf: Math.max(0, Math.min(2000, Math.floor(Number(x.xf) || 0))) }; /*   so many right first time */
  if (!out.x) { delete out.x; delete out.xt; delete out.xf; }               /* kept only when it holds something */
  return out;
}
function _wuParse_(v) {
  var o = null, out = {};
  try { o = JSON.parse(String(v || '') || '{}'); } catch (e) { o = null; }
  if (!o || typeof o !== 'object' || Array.isArray(o)) return out;
  Object.keys(o).forEach(function (k) { var c = WU_SID.test(k) ? _wuClean_(o[k]) : null; if (c) out[k] = c; });
  return out;
}
/* A record cut or padded to the part's shape in the site's list (p), or null when it belongs to an older version of
   the part (a page left open from before the part was rewritten). No list: kept as it came. */
function _wuFit_(x, p) {
  if (!x) return null;
  if (!p) return x;
  if (x.v !== String(p.v)) return null;
  function pad(s, n) { s = String(s || '').slice(0, n); while (s.length < n) s += '0'; return s; }
  var r = {};
  (p.redpens || []).forEach(function (y) { r[y.l] = pad((x.r || {})[y.l], Number(y.n) || 0); });
  return { v: x.v, l: pad(x.l, Number(p.steps) || 0), r: r, m: x.m ? 1 : 0, q: pad(x.q, Number(p.questions) || 0), f: pad(x.f, Number(p.further) || 0), x: x.x || 0, xt: x.xt || 0, xf: x.xf || 0 };
}
/* Two computers, one pupil: letter by letter, the better (EN_RANK: 0 < t < s < 1 < f, and 0 < 1 for the rest). A part
   rewritten since (a new v) starts again: the newer version's record wins outright. */
function _wuMerge_(old, inc) {
  if (!old || old.v !== inc.v) return inc;
  var r = {};
  Object.keys(inc.r).forEach(function (l) { r[l] = _enMax_(old.r[l], inc.r[l]); });
  Object.keys(old.r).forEach(function (l) { if (!(l in r)) r[l] = old.r[l]; });
  return { v: inc.v, l: _enMax_(old.l, inc.l), r: r, m: old.m || inc.m ? 1 : 0, q: _enMax_(old.q, inc.q), f: _enMax_(old.f, inc.f) };
}
/* What one part's record adds up to, against the site's list when it can be read (else the record's own lengths). */
function _wuCount_(x, p) {
  function n(s, re) { return (String(s || '').match(re) || []).length; }
  var marks = 0, found = 0;
  if (p) (p.redpens || []).forEach(function (y) { marks += Number(y.n) || 0; found += Math.min(n(String((x.r || {})[y.l] || '').slice(0, Number(y.n) || 0), /1/g), Number(y.n) || 0); });
  else Object.keys(x.r || {}).forEach(function (l) { marks += x.r[l].length; found += n(x.r[l], /1/g); });
  var total = p ? Number(p.questions) || 0 : x.q.length, q = String(x.q || '').slice(0, total);
  var answered = n(q, /[s1f]/g), first = n(q, /f/g);
  var units = p ? Number(p.units) || (marks + total) : marks + total;
  return { marks: marks, found: found, total: total, answered: answered, first: first, units: units, done: Math.min(units, found + answered),
           learn: n(x.l, /1/g), steps: p ? Number(p.steps) || 0 : String(x.l || '').length, traps: !!x.m,
           further: n(x.f, /1/g), panels: p ? Number(p.further) || 0 : String(x.f || '').length };
}
/* The most of a part ever finished (red-pen marks found + questions answered), in ANY version of it (8 Oct 2026, as Bio
   English's _enBest_): a rewritten part starts its letters again, but the count never drops. A record of an older version
   still counts by its own lengths; `x` keeps that count once a save replaces it. Capped at what the part takes now. */
function _wuBest_(rec, p) { return _wuBestOf_(rec, p).done; }
/* { done, first, old }, as _enBestOf_: the carried best is a share of the units it was made on, scaled to the part now,
   and its right-first-time count goes with it. */
function _wuBestOf_(rec, p) {
  if (!rec) return { done: 0, first: 0, old: 0 };
  var fit = p ? _wuFit_(rec, p) : rec, c = fit ? _wuCount_(fit, p) : null;
  var units = p ? (Number(p.units) || 0) : (c ? c.units : 0), now = c ? c.done : 0, first = c ? c.first : 0;
  var cx = rec.x ? { x: rec.x, t: rec.xt || 0, f: rec.xf || 0 } : null;
  if (!fit) {                                          /* a record of an older version: its own count, on its own size */
    var raw = _wuCount_(rec, null);
    if (raw.done && (!cx || (raw.units ? raw.done / raw.units : 0) > (cx.t ? cx.x / cx.t : 0))) cx = { x: raw.done, t: raw.units, f: raw.first };
  }
  if (cx) {
    var sx = _bestScale_(cx.x, cx.t, units), sf = Math.min(sx, _bestScale_(cx.f, cx.t, units, true));
    if (sx > now) return { done: sx, first: sf, old: 1 };
  }
  return { done: now, first: first, old: 0 };
}
/* The columns a teacher reads, worked out from the stored parts. */
function _wuSummary_(kept, wm) {
  var by = _wuPartsById_(wm), order = {}, fin = 0, found = 0, answered = 0, first = 0, learn = 0;
  if (wm) (wm.parts || []).forEach(function (p, i) { order[p.id] = i; });
  function at(k) { return order[k] == null ? 1e6 : order[k]; }
  var bits = Object.keys(kept).sort(function (a, b) { return at(a) - at(b) || (a < b ? -1 : 1); }).map(function (id) {
    var p = by[id] || null, fit = p ? _wuFit_(kept[id], p) : kept[id];
    var c = _wuCount_(fit || { v: '', l: '', r: {}, m: 0, q: '', f: '' }, p), best = _wuBest_(kept[id], p), done = c.units && best >= c.units;
    if (done) fin++;
    found += c.found; answered += c.answered; first += c.first; learn += c.learn;
    return (p ? p.title : id) + (done ? ' ✓' : '') + (best > c.done ? ' [best ' + best + '/' + c.units + ' from an earlier version]' : '') + ' (red pen ' + c.found + '/' + c.marks + ', questions ' + c.answered + '/' + c.total +
      ', ' + c.first + ' first time, Learn ' + c.learn + '/' + c.steps + ', Mistakes to avoid ' + (c.traps ? 'opened' : 'not opened') +
      (c.panels ? ', Go further ' + c.further + '/' + c.panels : '') + ')';
  });
  return { finished: fin, found: found, answered: answered, firstShare: answered ? first / answered : '', learn: learn,
           perPart: bits.join(' · ').slice(0, 45000) };
}
function _wuRowFor_(sh, email, student) {
  var last = sh.getLastRow();
  if (last > 1) {
    var col = sh.getRange(2, WU_EMAIL, last - 1, 1).getValues();
    for (var i = 0; i < col.length; i++) if (_cleanEmail_(col[i][0]) === email) return i + 2;
  }
  var row = new Array(WRITEUP_COLS.length).fill('');
  row[0] = student.name; row[1] = student.cls; row[WU_EMAIL - 1] = email; row[WU_SNAP - 1] = '{}';
  _room_(sh, last + 1);
  sh.getRange(last + 1, 1, 1, WRITEUP_COLS.length).setValues([row]);
  return last + 1;
}

/* writeup.save — { token, parts: { <partId>: { v, l, r, m, q, f } } }, sent two minutes after a change, at once when a
   homework part is finished, at sign-in, and as the pupil leaves the page. */
function _writeupSave_(d) {
  if (!_clientId_()) return _json_({ ok:false, why:'sign-in is not set up' });
  var who = _whoSaving_(d);
  if (!who) return _json_({ ok:false, why:'not signed in' });
  var student = _studentOf_(who.email), readAt = Date.now();
  /* the rule every save follows: somebody not on the roster leaves no trace here at all */
  if (!student) return _json_({ ok:false, why:'not on your teacher’s class list (' + who.email + ')' });
  var parts = d.parts && typeof d.parts === 'object' && !Array.isArray(d.parts) ? d.parts : {};
  var ids = Object.keys(parts).filter(function (k) { return WU_SID.test(k); });
  if (!ids.length) return _json_({ ok:true, saved:0 });
  if (ids.length > 60) return _json_({ ok:false, why:'too much at once' });
  var wm = _writeupManifest_(), by = _wuPartsById_(wm);
  /* ⏱️ Homework habits: the parts as the homework scorer counts them (_hwManifest_'s shape; no sheet is read) */
  var stMan = { labs: {} };
  try { if (wm) stMan.labs[WRITEUP_ID] = _writeupAsLab_(wm); } catch (eM) {}

  var lock = LockService.getScriptLock();
  try { lock.waitLock(8000); } catch (e) { return _json_({ ok:false, why:'busy — it will try again' }); }
  try {
    student = _freshStudent_(who.email, student, readAt);   /* a Move or Left done while this save waited for the lock */
    var sh = _writeupSheet_(), r = _wuRowFor_(sh, who.email, student);
    /* the parts and Part times in ONE read */
    var cells = sh.getRange(r, WU_SNAP, 1, WU_TIMES - WU_SNAP + 1).getValues()[0];
    var kept = _wuParse_(cells[0]), saved = 0, stBefore = null;
    try { stBefore = _stWuState_(kept, ids, who.email, stMan, wm); } catch (eT) { stBefore = null; }
    ids.forEach(function (id) {
      var p = by[id] || null;
      if (wm && !p) return;                                /* a part the site does not have */
      var inc = _wuFit_(_wuClean_(parts[id]), p);
      if (!inc) return;                                    /* a page from before the part was rewritten */
      delete inc.x; delete inc.xt; delete inc.xf;          /* the best is the script's own: never taken from a page */
      var was = _wuBestOf_(kept[id], p);                   /* the best so far, in any version, on this part's size (8 Oct 2026) */
      kept[id] = _wuMerge_(p ? _wuFit_(kept[id], p) : kept[id], inc);
      delete kept[id].x; delete kept[id].xt; delete kept[id].xf;
      if (was.done > _wuCount_(kept[id], p).done) { kept[id].x = was.done; kept[id].xt = p ? (Number(p.units) || 0) : 0; kept[id].xf = was.first; }
      saved++;
    });
    var sum = _wuSummary_(kept, wm), at = new Date(), times = cells[WU_TIMES - WU_SNAP];
    /* ⏱️ Homework habits: when each part was first tried and first finished, in this same write; never a reason to fail */
    try { if (stBefore) times = _stNext_(times, stBefore, _stWuState_(kept, ids, who.email, stMan, wm), +at); } catch (eT) {}
    var txt = JSON.stringify(kept);
    if (txt.length > 45000) return _json_({ ok:false, why:'too much at once' });
    sh.getRange(r, 1, 1, WU_TIMES).setValues([[
      student.name, student.cls, sum.finished, sum.found, sum.answered, sum.firstShare, sum.learn,
      at, _plain_(sum.perPart), who.email, txt, times
    ]]);
    _dressRows_(sh, WRITEUP_COLS, r, 1);      /* so a row written between tidy-ups still reads properly */
    SpreadsheetApp.flush();
    return _json_({ ok:true, saved:saved });
  } finally { lock.releaseLock(); }
}

/* writeup.mine — their own work back (another computer, a cleared browser), the homework set for them that has
   Write-Up parts in it, and, for a teacher, the way to the teacher page. Read only. */
function _writeupMine_(d) {
  if (!_clientId_()) return _json_({ ok:false, why:'sign-in is not set up' });
  var who = _whoSaving_(d);
  if (!who) return _json_({ ok:false, why:'not signed in' });
  var out = { ok:true, name: who.name || '', onList:false, cls:'', parts:{}, homework:[] };
  /* the way to the teacher page only for Google's own sign-in, never for a pass */
  if (!who.viaPass && _isTeacher_(who.email)) { out.teacher = true; out.teacherPage = _writeupTeacherUrl_(); }
  var student = _studentOf_(who.email);
  if (!student) return _json_(out);                    /* nothing, to anyone not on the roster */
  out.onList = true; out.cls = student.cls;
  if (student.acc) out.acc = 1;                       /* the teacher's accommodation: this pupil's own, never anyone else's */
  var sh = _ss_().getSheetByName(T_WRITEUP);
  if (sh && sh.getLastRow() >= 2) {
    var n = sh.getLastRow() - 1, v = sh.getRange(2, WU_EMAIL, n, 2).getValues();
    for (var i = 0; i < n; i++) {
      if (_cleanEmail_(v[i][0]) !== who.email) continue;
      out.parts = _wuParse_(v[i][1]);
      /* what homework counts for each part, of any version (8 Oct 2026): the page's homework colour */
      var byM = _wuPartsById_(_writeupManifest_()); out.most = {};
      Object.keys(out.parts).forEach(function (id) { out.most[id] = _wuBest_(out.parts[id], byM[id] || null); });
      break;
    }
  }
  var now = Date.now(), MONTH = 28 * 24 * 3600 * 1000;
  if (_ss_().getSheetByName(T_HOMEWORK)) _homeworkRows_().forEach(function (hw) {
    var ps = [];
    hw.tasks.forEach(function (t) { if (t.labId === WRITEUP_ID) ps = ps.concat(t.stationIds || []); });
    if (!ps.length || hw.waiting || !_hwIsFor_(hw, who.email, student.cls)) return;   /* waiting: set for a later date */
    var dms = hw.due ? new Date(hw.due).getTime() : 0;
    if (dms && now - dms > MONTH) return;              /* a month past its date: off their list */
    out.homework.push({ id: hw.id, title: hw.title, due: hw.dueText, overdue: hw.overdue, dueAt: hw.due || '', parts: ps });
  });
  out.homework.sort(function (a, b) { return String(a.dueAt).localeCompare(String(b.dueAt)); });
  return _json_(out);
}
function _writeupTeacherUrl_() {
  var u = _teacherPageUrl_();
  return u ? u.replace(/\?page=teachers$/, '?page=writeup') : '';   /* its own view since 8 Oct 2026 (was Set homework) */
}

/* The teacher page's "Write-Up" view (8 Oct 2026, Daniel: Bio English has a view and the Write-Up Lab had none): every
   pupil on the roster and, per part they have opened, [finished units at their best in any version, red-pen mistakes
   found, questions answered, right first time, 1 when the best comes from an earlier version]. The page does the sums. */
function _writeupProgressData_(now) {
  var wm = null; try { wm = _writeupManifest_(); } catch (e) { wm = null; }
  var by = _wuPartsById_(wm), dir = _studentDirectory_(now), prog = {};
  var sh = _ss_().getSheetByName(T_WRITEUP);
  if (sh && sh.getLastRow() >= 2) {
    var n = sh.getLastRow() - 1, v = sh.getRange(2, 1, n, WU_SNAP).getValues();
    for (var i = 0; i < n; i++) {
      var em = _cleanEmail_(v[i][WU_EMAIL - 1]);
      if (!em) continue;
      var kept = _wuParse_(v[i][WU_SNAP - 1]), slim = {};
      Object.keys(kept).forEach(function (id) {
        var p = by[id] || null, fit = p ? _wuFit_(kept[id], p) : kept[id], c = fit ? _wuCount_(fit, p) : null, b = _wuBestOf_(kept[id], p);
        /* found and answered are this version's; first goes with the best (an earlier version's when the best is) */
        slim[id] = [b.done, c ? c.found : 0, c ? c.answered : 0, b.old ? b.first : (c ? c.first : 0), b.old];
      });
      prog[em] = { parts: slim, at: v[i][WU_LAST - 1] ? new Date(v[i][WU_LAST - 1]).toISOString() : null };
    }
  }
  return {
    generatedAt: new Date().toISOString(), manifestOk: !!wm,
    writeup: wm ? { stages: wm.stages || [], parts: (wm.parts || []).map(function (p) {
      var marks = 0; (p.redpens || []).forEach(function (y) { marks += Number(y.n) || 0; });
      return { id: p.id, title: p.title, stage: p.stage, units: Number(p.units) || 0, marks: marks, questions: Number(p.questions) || 0 };
    }) } : null,
    students: dir.students.filter(function (s) { return !_isLeftClass_(s.cls); })
                .map(function (s) { return { name: s.name, cls: s.cls, email: s.email }; }),
    classes: dir.classes, progress: prog
  };
}

/* The Write-Up tab read once, in the shape _hwScoreOne_ reads a lab's tab: per part, the units done (red-pen marks
   found + questions answered) against the site's list. No tab yet is NOT a vanished lab — nobody has saved
   anything — so it is {} (nothing done), never null (unmarkable). */
function _writeupIndex_(need) {
  var sh = _ss_().getSheetByName(T_WRITEUP), out = {};
  if (!sh || sh.getLastRow() < 2) return out;
  var by = _wuPartsById_(_writeupManifest_());
  var n = sh.getLastRow() - 1, v = sh.getRange(2, 1, n, WU_SNAP).getValues();
  for (var i = 0; i < n; i++) {
    var em = _cleanEmail_(v[i][WU_EMAIL - 1]);
    if (!em || (need && !need[em])) continue;
    var kept = _wuParse_(v[i][WU_SNAP - 1]), byId = {};
    Object.keys(kept).forEach(function (id) {
      byId[id] = { done: _wuBest_(kept[id], by[id] || null) };   /* the best of any version of the part (8 Oct 2026) */
    });
    out[em] = { byId: byId, at: v[i][WU_LAST - 1] ? new Date(v[i][WU_LAST - 1]).getTime() : 0 };
  }
  return out;
}
/* ⏱️ Homework habits, for the parts a save names (`ids`): tried = a red-pen mistake found or any answer at all
   (Learn steps opened are not a try); done = _hwScoreOne_ on the part, as the homework scorer counts it. */
function _stWuState_(kept, ids, email, man, wm) {
  var by = _wuPartsById_(wm), byId = {}, idx = {}, out = {};
  Object.keys(kept).forEach(function (id) { byId[id] = { done: _wuBest_(kept[id], by[id] || null) }; });   /* as _writeupIndex_ */
  idx[WRITEUP_ID] = {}; idx[WRITEUP_ID][email] = { byId: byId, at: 0 };
  (ids || []).forEach(function (id) {
    var x = kept[id]; if (!x) return;
    var rs = Object.keys(x.r || {}).map(function (l) { return x.r[l]; }).join('');
    out[id] = { tried: /1/.test(rs) || /[tsf1]/.test(x.q || ''),
                done: _hwScoreOne_({ tasks: [{ labId: WRITEUP_ID, stationIds: [id] }] }, email, idx, man).state === 'done' };
  });
  return out;
}

/* ── Posting homework to Google Classroom ───────────────────────────────────
   One post per class, to the course the class was imported from (the course most of its pupils
   came from). Homework for chosen pupils goes to them alone, when they share one course. The due
   date is the same instant the page shows — the end of that day in the school's zone — written in
   UTC, as Classroom wants it. */
function _classroomIds_() {
  var sh = _ss_().getSheetByName(T_STUDENTS), out = {};
  if (!sh || sh.getLastRow() < 2) return out;
  var ec = _emailCol_(sh);
  var uc = _headerCol_(sh, 'Classroom user id', ec + 3), cc = _headerCol_(sh, 'Course id', ec + 4);
  var v = sh.getRange(2, 1, sh.getLastRow() - 1, Math.max(ec, uc, cc)).getValues();
  v.forEach(function (r) {
    var e = _cleanEmail_(r[ec - 1]);
    if (e) out[e] = { userId: String(r[uc - 1] || '').trim(), courseId: String(r[cc - 1] || '').trim() };
  });
  return out;
}
/* A course's pupils as Classroom itself knows them: { email: userId }, or null when it cannot be read. 5 Oct 2026: every
   reminder failed ("Precondition check failed") because the Students tab's ids were wrong. A Classroom user id has about
   21 digits; the import wrote it as a value, Sheets kept it as a number, and a number keeps only 15 digits, so the rest
   came back as zeros and named nobody in the course. Anything that names pupils to Classroom (the reminders, homework for
   chosen pupils) now takes their ids from the course's own list at that moment; `memo` keeps one read per course per run. */
function _courseRoster_(courseId, memo) {
  if (memo && (courseId in memo)) return memo[courseId];
  var out = {}, uids = {}, page = null, ok = true;   /* uids: every pupil it lists, an address or not (_freshIds_) */
  try {
    do {
      var r = Classroom.Courses.Students.list(courseId, { pageSize: 100, pageToken: page }) || {};
      (r.students || []).forEach(function (st) {
        var e = _cleanEmail_(st.profile && st.profile.emailAddress);
        if (e && st.userId) out[e] = String(st.userId);
        if (st.userId) uids[String(st.userId)] = 1;
      });
      page = r.nextPageToken;
    } while (page);
  } catch (e) { ok = false; }
  if (memo) { memo[courseId] = ok ? out : null; memo['uids ' + courseId] = ok ? uids : null; }
  return ok ? out : null;
}
/* The Students tab's ids (_classroomIds_), with every pupil of this course given the id Classroom has for them. */
function _freshIds_(ids, courseId, memo) {
  memo = memo || {};
  var ros = courseId ? _courseRoster_(courseId, memo) : null, uids = memo['uids ' + courseId] || {};
  if (ros) {
    /* a pupil the Students tab still puts in this course, whom Classroom no longer lists there (they left it, or moved and
       are not imported again yet), is not named to it: one id the course does not have fails the whole post (7 Oct 2026) */
    Object.keys(ids).forEach(function (e) { if (ids[e] && ids[e].courseId === String(courseId) && !ros[e] && !uids[String(ids[e].userId)]) ids[e] = { userId: '', courseId: '' }; });
    Object.keys(ros).forEach(function (e) { ids[e] = { userId: ros[e], courseId: String(courseId) }; });
  }
  return ids;
}
function _hwPost_(id, title, what, tasks, job, ids, opt) {
  opt = opt || {};
  try { _needClassroom_(); } catch (e) { return { ok:false, why:'Google Classroom is not switched on in the script' }; }
  var courses = {};
  (job.setFor || []).forEach(function (e) { var c = ids[e] && ids[e].courseId; if (c) courses[c] = (courses[c] || 0) + 1; });
  var cids = Object.keys(courses);
  if (!cids.length) return { ok:false, why:'nobody in it was imported from Classroom, so there is no course to post to' };
  if (cids.length > 1 && !job.cls) return { ok:false, why:'those students are in different Classroom courses — set it for each class instead' };
  var courseId = cids.sort(function (a, b) { return courses[b] - courses[a]; })[0];
  /* ONE link per lab (Daniel, 1 Oct 2026: "just one link … that's more than enough"): the lab opened at the first of its
     homework stations, and the words name every station. On 29 Sep each station had its own link, because the lab's
     front page did not show which parts were homework; the labs now colour the homework stations. Bio English Lab keeps
     its one homework link, which lists its sets. Classroom takes 20 links at most. */
  var links = _hwLinks_(id, tasks, opt.man).map(function (x) { return { link: { url: x.url } }; });
  var due = job.due, body = {
    title: title,
    description: opt.man ? _hwPostText_(id, tasks, opt.man) : what + '\n\n' + HW_SIGNIN_LINE,
    materials: links.slice(0, 20), workType: 'ASSIGNMENT', state: 'PUBLISHED',
    dueDate: { year: due.getUTCFullYear(), month: due.getUTCMonth() + 1, day: due.getUTCDate() },
    dueTime: { hours: due.getUTCHours(), minutes: due.getUTCMinutes() }
  };
  /* set for a later date: Classroom keeps the post as a draft and publishes it itself at that time (scheduledTime).
     Until then only the course's teachers see it, under Classwork, as "Scheduled". */
  if (job.start && job.start.getTime() > Date.now()) { body.state = 'DRAFT'; body.scheduledTime = job.start.toISOString(); }
  if (!job.cls) {
    var ros = _courseRoster_(courseId) || {};          /* the course's own ids: the Students tab's can be rounded */
    var uids = (job.setFor || []).map(function (e) { return ros[e] || (ids[e] && ids[e].userId); }).filter(function (x) { return !!x; });
    if (!uids.length) return { ok:false, why:'those students have no Classroom id — import them from Classroom first' };
    body.assigneeMode = 'INDIVIDUAL_STUDENTS';
    body.individualStudentsOptions = { studentIds: uids };
  }
  /* the topic, when one was asked for: found or made in this course. If that fails the post still goes, without it. */
  var topicName = '', topicWhy = '', topicMade = false;
  if (opt.topic) {
    var tp = _hwTopicId_(courseId, opt.topic);
    if (tp.id) { body.topicId = tp.id; topicName = tp.name; topicMade = !!tp.made; } else topicWhy = tp.why;
  }
  try {
    var w = Classroom.Courses.CourseWork.create(body, courseId);
    return { ok:true, courseId: courseId, courseWorkId: String(w.id), topic: topicName, topicMade: topicMade, topicWhy: topicWhy };
  } catch (e) {
    return { ok:false, why: String((e && e.message) || e).replace(/[A-Za-z0-9_-]{25,}/g, '…').slice(0, 160) };
  }
}
/* A station's own address: the lab opens the station named after its # (each lab's fromHash). */
function _hwStationUrl_(labId, sid) { return 'https://nlcsbiology.com/' + labId + '/#' + encodeURIComponent(sid); }
/* The homework's links, ONE per lab (Daniel, 1 Oct 2026): a lab opened at the FIRST of its homework stations, and Bio
   English Lab's one homework link, which lists its sets. [{ labId, name, url }], in the order the homework names the
   labs. The Classroom post and both reminders use these, so a pupil always meets the same links. */
function _hwLinks_(id, tasks, man) {
  var out = [];
  (tasks || []).forEach(function (t) {
    var lm = man && man.labs ? man.labs[t.labId] : null, sids = t.stationIds || [];
    if (t.labId === ENGLISH_ID) out.push({ labId: t.labId, name: 'Bio English Lab', url: ENGLISH_URL + '/#/hw/' + encodeURIComponent(id) });
    else if (t.labId === WRITEUP_ID) out.push({ labId: t.labId, name: 'Write-Up Lab', url: WRITEUP_URL + '/#/hw/' + encodeURIComponent(id) });
    else if (/^[a-z0-9-]+$/.test(t.labId) && sids.length) {
      out.push({ labId: t.labId, name: lm && lm.name ? String(lm.name) : t.labId, url: _hwStationUrl_(t.labId, sids[0]) });
    }
  });
  return out;
}
/* The line every homework message carries (Daniel, 2 Oct 2026: "bold sign in, Google account"). A post the script sends
   is plain text: Classroom's bold exists only for words typed in Classroom itself. So the things a pupil must not miss
   are in CAPITALS, and the post is a short heading, a numbered list of stations and numbered steps. No letters made to
   look bold (they break translation and screen readers, and many of these pupils read with a translator). */
var HW_SIGNIN_LINE = 'SIGN IN with your school GOOGLE ACCOUNT. If you do not sign in, your work is not recorded.';
/* What "finished" means, in the pupils' own words for the lab (its tabs are Learn and Practise; _hwScoreOne_ counts a
   station done when every question in it is answered). Daniel, 2 Oct 2026: the post did not say the practice questions
   must be completed, "otherwise they're not going to complete them". { labs, eng }: how many of each the homework has. */
function _hwKinds_(tasks) {
  var k = { labs: 0, eng: 0, wu: 0 };
  (tasks || []).forEach(function (t) { if (t.labId === ENGLISH_ID) k.eng++; else if (t.labId === WRITEUP_ID) k.wu++; else k.labs++; });
  return k;
}
/* What "finished" means in the Write-Up Lab (Daniel, 3 Oct 2026: every red pen and every question, IB ones too) */
var HW_WU_LINE = 'In each Write-Up Lab part, find EVERY mistake in the Red pen (each version: IGCSE, IB IA, IB EE) and answer EVERY question in Test yourself, the IB ones too. A part is done only then.';
/* The words of the Classroom post (Daniel, 1 Oct 2026): every station by the name the pupils see in the lab, and NO web
   address in the text (the post's one link per lab carries it). Since 2 Oct 2026 (Daniel: "make that message a bit more
   easy to read"): the heading, each lab's stations as a numbered list, then WHAT TO DO as numbered steps: open the link,
   sign in, answer every question in the Practise tab, and what the colours mean. A lab or station the manifest cannot
   name is written by its id, as "What" is. */
/* §hw80 (4 Dec 2026): what "done" means in a lab station, said before the pupil starts. The post is written once, when a
   homework is set, and every homework is now set under the rule, so these are its only words. */
var HW80_POST_STEPS = [
  'In each homework station, open the Practise tab and answer EVERY question. This is one round.',
  'A station is DONE when you have answered every question and at least 80% of your answers were right at your FIRST try.',
  'If your score is under 80%, do another round. A new round opens at 06:00 on the NEXT DAY. You have three rounds, so start early.'
];
/* §qk (5 Dec 2026): said in the post and the reminders when one of the homework's stations has a Quick check */
var HW80_QK_LINE = 'A station with a Quick check is done only when you have also passed its Quick check. Practise it first, then do the timed check.';
function _hwHasQuick_(tasks, man) {
  return (tasks || []).some(function (t) { var G = _hw80Gates_(man, t.labId); return (t.stationIds || []).some(function (sid) { return !!G[sid]; }); });
}
var HW80_POST_COLOURS = 'Your homework stations are coloured: red = not started, orange = not done yet, green = done. You have finished when every homework station is green.';
function _hwPostText_(id, tasks, man) {
  var blocks = [], k = _hwKinds_(tasks), links = _hwLinks_(id, tasks, man).length;
  tasks.forEach(function (t) {
    var lm = man && man.labs ? man.labs[t.labId] : null, nameOf = {}, en = t.labId === ENGLISH_ID, wu = t.labId === WRITEUP_ID;
    if (lm) (lm.stations || []).forEach(function (x) { nameOf[x.id] = x.name; });
    blocks.push({ name: en ? 'Bio English Lab' : wu ? 'Write-Up Lab' : (lm && lm.name ? String(lm.name) : t.labId),
                  list: ['Complete these ' + (en ? 'sets' : wu ? 'parts' : 'stations') + ':']
                    .concat((t.stationIds || []).map(function (sid, i) { return (i + 1) + '. ' + (nameOf[sid] || sid); })).join('\n') });
  });
  var out = blocks.length === 1 ? ['YOUR HOMEWORK: ' + blocks[0].name, blocks[0].list]
          : ['YOUR HOMEWORK'].concat(blocks.map(function (b) { return b.name + '\n' + b.list; }));
  var steps = [];
  if (links) steps.push(links > 1 ? 'Open the links below. There is one link for each lab. Each link opens your homework in that lab.'
                      : k.labs ? 'Open the link below. It opens the lab at your first homework station.'
                      : k.wu ? 'Open the link below. It opens your homework parts in the Write-Up Lab.'
                      : 'Open the link below. It opens your homework sets in Bio English Lab.');
  steps.push(HW_SIGNIN_LINE);
  if (k.labs) steps = steps.concat(HW80_POST_STEPS);
  if (k.labs && _hwHasQuick_(tasks, man)) steps.push(HW80_QK_LINE);
  if (k.eng) steps.push(k.labs || k.wu ? 'In Bio English Lab, answer EVERY question in each set.'
                               : 'Answer EVERY question in each set. A set is done only when every question is answered.');
  if (k.wu) steps.push(HW_WU_LINE);
  if (k.labs) steps.push(HW80_POST_COLOURS);
  else if (k.wu) steps.push('Your homework parts are coloured: red = not started, orange = part done, green = done. You have finished when every homework part is green.');
  out.push('WHAT TO DO\n' + steps.map(function (x, i) { return (i + 1) + '. ' + x; }).join('\n'));
  return out.join('\n\n');
}
/* The Classroom topic called `name` in this course, made there if it is not there yet: { id, name } or { why }. Never
   throws. A topic that cannot be listed or made (the classroom.topics permission not yet allowed after a paste, or
   Classroom not answering) never stops the homework: it is posted without the topic, and the page says so. */
function _hwTopicId_(courseId, name) {
  var clean = String(name == null ? '' : name).replace(/\s+/g, ' ').trim().slice(0, 100), want = clean.toLowerCase();
  if (!want) return { why: 'no topic was given' };
  try {
    var tok = '';
    for (var page = 0; page < 5; page++) {
      var r = Classroom.Courses.Topics.list(courseId, tok ? { pageSize: 100, pageToken: tok } : { pageSize: 100 }) || {}, hit = null;
      (r.topic || []).forEach(function (t) { if (!hit && String(t.name || '').replace(/\s+/g, ' ').trim().toLowerCase() === want) hit = t; });
      if (hit) return { id: String(hit.topicId), name: String(hit.name) };
      tok = r.nextPageToken || '';
      if (!tok) break;
    }
    var made = Classroom.Courses.Topics.create({ name: clean }, courseId);
    return { id: String(made.topicId), name: String(made.name || clean), made: true };
  } catch (e) {
    return { why: 'the topic could not be used (' + String((e && e.message) || e).replace(/[A-Za-z0-9_-]{25,}/g, '…').slice(0, 120) + ')' };
  }
}
/* The Set homework page's topic box: the topics already in the Classroom course(s) the homework would go to, newest
   first, so a teacher can pick one or type a new one (homeworkCreate makes it). Gated like every teacher call; read only;
   asked only when the box is used. { ok, topics, courses, byClass } or { ok:false, why }. `byClass` (2 Oct 2026) has one
   entry per class asked, in the same order: that class's own course's topics, so the page can give each class its own
   box and say when a typed name is new there. */
function homeworkTopics(d) {
  if (!_hwCaller_()) return { ok:false, why:'Not allowed.' };
  try { _needClassroom_(); } catch (e) { return { ok:false, why:'Google Classroom is not switched on in the script.' }; }
  d = d || {};
  var roster = _studentDirectory_().students, ids = _classroomIds_(), courses = {}, names = [], seen = {}, byClass = [];
  (d.classes && d.classes.length ? d.classes : []).forEach(function (w) {
    w = w || {};
    var cls = String(w.cls || '').trim().toUpperCase(), emails = (w.emails || []).map(_cleanEmail_).filter(function (e) { return !!e; });
    var mine = { cls: cls, course: '', topics: [] };
    byClass.push(mine);
    if (!cls && !emails.length) return;
    var count = {};
    _hwPupils_({ targets: { cls: cls, emails: emails }, setFor: null }, roster).forEach(function (p) {
      var c = ids[p.email] && ids[p.email].courseId; if (c) count[c] = (count[c] || 0) + 1;
    });
    var top = Object.keys(count).sort(function (a, b) { return count[b] - count[a]; })[0];   /* the course _hwPost_ picks */
    if (top) { courses[top] = 1; mine.course = top; }
  });
  var cids = Object.keys(courses);
  if (!cids.length) return { ok:false, why:'Nobody in it was imported from Google Classroom, so there is no course to ask.' };
  try {
    var ofCourse = {};
    cids.forEach(function (cid) {
      var r = Classroom.Courses.Topics.list(cid, { pageSize: 100 }) || {};
      ofCourse[cid] = [];
      (r.topic || []).forEach(function (t) {
        var n = String(t.name || '').replace(/\s+/g, ' ').trim(), k = n.toLowerCase();
        if (n) ofCourse[cid].push(n);
        if (n && !seen[k]) { seen[k] = 1; names.push(n); }
      });
    });
    byClass.forEach(function (c) { c.topics = c.course ? (ofCourse[c.course] || []) : []; });
  } catch (e) {
    return { ok:false, why:'The Classroom topics could not be read (' + String((e && e.message) || e).replace(/[A-Za-z0-9_-]{25,}/g, '…').slice(0, 120) + '). You can still type a topic: if it cannot be used, the homework is posted without it.' };
  }
  return { ok:true, topics: names, courses: cids.length,
           byClass: byClass.map(function (c) { return { cls: c.cls, known: !!c.course, topics: c.topics }; }) };
}
/* The homework tab's columns by heading, as _homeworkRows_ finds them. */
function _hwHeadCols_(sh) {
  var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0]
               .map(function (x) { return String(x == null ? '' : x).replace(/^✎\s*/, '').trim(); });
  var c = {};
  _HW_HEADERS_.forEach(function (h, i) { var k = head.indexOf(h); c[h] = k >= 0 ? k + 1 : i + 1; });
  return c;
}

/* ── By the due date (Daniel, 19 Nov 2026) ─────────────────────────────────────────────────────────────────────────
   "If the deadline was due, they didn't finish, but then they practice again and they do it … one percentage that shows
   actually how you're doing the homework, and then another … that encourages you to finish that homework in the labs …
   the percentage can go to 100, but then you will see the one done, one half done, not started, missed, and that counter
   still is there." The labs keep each part's first try and finish (the times cells), never each question's moment, so:
     • kept: a minute after each due time, snapHomeworkAtDue writes down what each pupil had done (At due date). A part
       first tried or finished after the due time (its exact moment) counts nought in it: it was not done by then.
     • same: nothing of theirs has reached these labs since the due time (each lab row's Last saved), so today's count IS
       the count at the due time.
     • parts: otherwise each part finished by the due time counts whole and the rest nought; "half done" when a part was
       begun by then. A part finished but with no moment (work from before 1 Oct 2026) cannot be told: { unknown }.
   One timer (HW_SNAP_FN), set for the soonest due time by homeworkCreate, homeworkChangeDue, 🩺 and the teacher pages;
   a record later than HW_SNAP_LATE after the due time is never written (the rules above stand in). */
var HW_SNAP_FN = 'snapHomeworkAtDue', HW_SNAP_AFTER = 60 * 1000, HW_SNAP_LATE = 30 * 60 * 1000;
function _hwAtDueParse_(v) {
  var o = null;
  try { o = JSON.parse(String(v == null ? '' : v) || 'null'); } catch (e) { o = null; }
  if (!o || typeof o !== 'object' || Array.isArray(o) || !(Number(o.D) > 0) || !o.p || typeof o.p !== 'object' || Array.isArray(o.p)) return null;
  return { D: Number(o.D), T: Number(o.T) || 0, p: o.p };
}
/* What one pupil had done of one homework at its due time: { d, n, state done|partly|none, how kept|same|parts }; null while it
   is open (no due date, or not due yet); { unknown: true } when it cannot be told. `s` is the scorer's answer for them now;
   `extra` the times index, or a function that reads it (only the part rule needs it). */
function _hwByDue_(hw, email, s, index, extra, man, now) {
  var D = _hwMs_(hw.due);
  if (!D || !(now > D)) return null;
  var st = function (d, n, began) { return (n && d >= n) ? 'done' : (d > 0 || began) ? 'partly' : 'none'; };
  var k = hw.atDue && hw.atDue.D === D ? hw.atDue.p[email] : null;
  if (Array.isArray(k) && Number(k[1]) > 0) {
    var kn = Number(k[1]), kd = Math.max(0, Math.min(Number(k[0]) || 0, kn));
    return { d: kd, n: kn, state: st(kd, kn), how: 'kept' };
  }
  var same = hw.tasks.every(function (t) {
    var idx = index[t.labId], rec = idx ? idx[email] : null;
    return !rec || (rec.at ? rec.at <= D : !Object.keys(rec.byId || {}).length);
  });
  if (same) return { d: s.done, n: s.total, state: st(s.done, s.total), how: 'same' };
  var X = typeof extra === 'function' ? extra() : (extra || {});
  var d = 0, n = 0, began = false, unknown = false;
  hw.tasks.forEach(function (t) {
    var x = (X[t.labId] || {})[email] || { t: {} };
    (t.stationIds || []).forEach(function (sid) {
      var one = _hwScoreOne_(_hwPart_(hw, t.labId, sid), email, index, man);
      if (one.missing.length || !one.total) return;                     /* not scored by the list either */
      n += one.total;
      var p = _hwPartTimes_(x.t[sid], hw.rule, t.labId), T0 = p[0], F = p[1];
      if (T0 && Math.abs(T0) <= D) began = true;
      if (one.state !== 'done') return;                                 /* not finished: nought (what of it was done by then is not kept) */
      if (F && Math.abs(F) <= D) { d += one.total; began = true; }
      else if (!(F > D)) unknown = true;                                /* no moment, or only "at or before" a moment after the due time */
    });
  });
  if (unknown || !n) return { unknown: true };
  return { d: d, n: n, state: st(d, n, began), how: 'parts' };
}
/* [done, of] for the record, at the due time D: the scorer's count, part by part, without a part first tried or finished after D */
function _hwAtDueOne_(hw, email, index, extra, man, D) {
  var d = 0, n = 0;
  hw.tasks.forEach(function (t) {
    var x = (extra[t.labId] || {})[email] || { t: {} };
    (t.stationIds || []).forEach(function (sid) {
      var one = _hwScoreOne_(_hwPart_(hw, t.labId, sid), email, index, man);
      if (one.missing.length || !one.total) return;
      n += one.total;
      var p = _hwPartTimes_(x.t[sid], hw.rule, t.labId);
      if (Number(p[1]) > D || Number(p[0]) > D) return;
      d += one.done;
    });
  });
  return [d, n];
}
/* The timer's work (a trigger, so not private): for each homework that fell due in the last HW_SNAP_LATE and has no record for
   its due time, write one. It never writes over a record of the same due time, so running it again changes nothing. */
function snapHomeworkAtDue() {
  var now = Date.now(), lock = null, rows = null, wrote = 0;
  try { lock = LockService.getScriptLock(); lock.waitLock(20000); } catch (e) { lock = null; }
  if (lock) {
    try { var r = _hwSnapNow_(now); rows = r.rows; wrote = r.wrote; }
    catch (e) { rows = null; }
    finally { try { lock.releaseLock(); } catch (e2) {} }
  }
  _hwSnapTrigger_(now, rows);
  return wrote;
}
function _hwSnapNow_(now) {
  var sh = _ss_().getSheetByName(T_HOMEWORK);
  if (!sh || sh.getLastRow() < 2) return { rows: [], wrote: 0 };
  var rows = _homeworkRows_();
  var due = rows.filter(function (hw) {
    var D = _hwMs_(hw.due);
    return D && D <= now && now - D <= HW_SNAP_LATE && !(hw.atDue && hw.atDue.D === D);
  });
  if (!due.length) return { rows: rows, wrote: 0 };
  _hwWiden_(sh);
  var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0]
               .map(function (x) { return String(x == null ? '' : x).replace(/^✎\s*/, '').trim(); });
  var col = head.indexOf('At due date') + 1;
  /* its column holds something a teacher typed: nothing is written, and the rules stand in (never asked again for these) */
  if (!col) { due.forEach(function (hw) { hw.atDue = { D: _hwMs_(hw.due), T: now, p: {} }; }); return { rows: rows, wrote: 0 }; }
  var man = _hwManifest_(), roster = _studentDirectory_(new Date(now)).students, ids = [], need = {}, who = {};
  due.forEach(function (hw) {
    hw.tasks.forEach(function (t) { if (ids.indexOf(t.labId) < 0) ids.push(t.labId); });
    who[hw.id] = _hwPupils_(hw, roster);
    who[hw.id].forEach(function (p) { need[p.email] = 1; });
  });
  var index = _hwLabIndex_(ids, need), extra = _hwTimesIndex_(ids, need), wrote = 0;
  due.forEach(function (hw) {
    var D = _hwMs_(hw.due), p = {};
    who[hw.id].forEach(function (x) { var k = _hwAtDueOne_(hw, x.email, index, extra, man, D); if (k[1]) p[x.email] = k; });
    var rec = { D: D, T: now, p: p }, txt = JSON.stringify(rec);
    hw.atDue = rec;
    if (txt.length > 45000) return;                                     /* past what a cell holds: the rules stand in */
    sh.getRange(hw.row, col).setValue(txt);
    wrote++;
  });
  return { rows: rows, wrote: wrote };
}
/* The one timer: removed and made again for the soonest due time still to come (or at once, for one that fell due in the last
   HW_SNAP_LATE with no record yet), a minute after it. Returns that moment (ms), 0 when nothing waits, -1 when it failed. */
function _hwSnapTrigger_(now, rows) {
  now = now || Date.now();
  try {
    var next = 0;
    (rows || _homeworkRows_()).forEach(function (hw) {
      var D = _hwMs_(hw.due);
      if (!D) return;
      var want = D > now ? D : (now - D <= HW_SNAP_LATE && !(hw.atDue && hw.atDue.D === D)) ? now : 0;
      if (want && (!next || want < next)) next = want;
    });
    ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === HW_SNAP_FN) ScriptApp.deleteTrigger(t); });
    if (next) ScriptApp.newTrigger(HW_SNAP_FN).timeBased().at(new Date(next + HW_SNAP_AFTER)).create();
    return next;
  } catch (e) { return -1; }
}
/* the teacher pages: make sure the timer is there, at most once in 6 hours (one cache read otherwise) */
function _hwSnapEnsure_(rows) {
  try {
    var c = CacheService.getScriptCache();
    if (c.get('HWSNAP1')) return;
    c.put('HWSNAP1', '1', 21600);
    if (!ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === HW_SNAP_FN; })) _hwSnapTrigger_(Date.now(), rows);
  } catch (e) {}
}

/* ── The due-date email ─────────────────────────────────────────────────────
   Every morning (📬 in the menu switches it on), each teacher is emailed a summary of their
   homework that has just fallen due: who finished, who started, who did not. Once per homework —
   the row is marked "reported" — and never for homework more than a week past its date, so
   switching it on late does not fill anybody's inbox with the whole year.
   It stays callable, as a trigger must be: it can only ever write to the teacher who set each
   homework, once, and it hands back a count. */
function sendDueSummaries() {
  var data = _homeworkData_(), sh = _ensureHomeworkTab_(), hc = _hwHeadCols_(sh), rows = {}, sent = 0;
  _homeworkRows_().forEach(function (r) { rows[r.id] = r; });
  var WEEK = 7 * 24 * 3600 * 1000, now = Date.now(), page = _teacherPageUrl_();
  data.homework.forEach(function (h) {
    var r = rows[h.id];
    if (!r || !r.overdue || r.status === 'reported' || !r.teacher) return;
    if (r.due && now - new Date(r.due).getTime() > WEEK) return;
    var lines = h.pupils.map(function (p) {
      return (p.state === 'done' ? '✓ ' : p.state === 'partly' ? '~ ' : p.state === 'tried' ? '○ ' : '✗ ') +
             (p.name || '') + ' (' + (p.cls || '') + ')   ' + p.done + '/' + p.total +
             (p.v === 'help' ? '   NEEDS HELP: three rounds under 80% in a station' : '');   /* §hw80 */
    });
    var body = h.title + ' — ' + h.who + ', due ' + r.dueText + '\n' + h.what + '\n\n' +
      'Finished: ' + h.tally.done + '    Part way: ' + h.tally.partly + '    Tried, none right yet: ' + (h.tally.tried || 0) +
      '    Not started: ' + h.tally.none + (h.rule ? '    Needs help: ' + (h.tally.help || 0) : '') + '\n' +
      (h.rule ? 'A station is done when every question was tried and at least 80% were right at the first try of a round. Needs help: three rounds under 80% in a station.\n' : '') + '\n' +
      (lines.join('\n') || 'Nobody on the roster matches this any more.') +
      (page ? '\n\nThe teacher page has the detail: ' + page.replace(/\?page=teachers$/, '?page=homework') : '');
    try {
      MailApp.sendEmail(r.teacher, 'Homework due: ' + h.title + ' (' + h.who + ')', body);
      _hwMarkReported_(sh, hc, h.id);   /* found by its id now: 🗄️ the archive (or Remove) may have taken rows out meanwhile */
      sent++;
    } catch (e) {}
  });
  return sent;
}
/* A homework's Status and Reported, its row found by its ID under the script lock at the moment of writing (20 Nov 2026) */
function _hwMarkReported_(sh, hc, id) {
  var lock = null;
  try { lock = LockService.getScriptLock(); lock.waitLock(10000); } catch (e) { lock = null; }
  try {
    if (sh.getLastRow() < 2) return false;
    var v = sh.getRange(2, hc.ID, sh.getLastRow() - 1, 1).getValues();
    for (var i = 0; i < v.length; i++) if (String(v[i][0]) === String(id)) {
      sh.getRange(i + 2, hc.Status).setValue('reported');
      sh.getRange(i + 2, hc.Reported).setValue(new Date());
      return true;
    }
    return false;
  } finally { if (lock) { try { lock.releaseLock(); } catch (e2) {} } }
}
function installDailySummary() {
  if (!_isAdminCaller_()) return;   /* reachable by anyone via google.script.run: it changes the project's triggers */
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'sendDueSummaries') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('sendDueSummaries').timeBased().everyDays(1).atHour(7).create();
  try {
    SpreadsheetApp.getUi().alert('Every morning at about 7:00, each teacher is emailed a summary of their homework that has just fallen due.');
  } catch (e) {}
}

/* ── Reminders to the pupils who have not finished (Daniel, 1 Oct 2026) ─────────────────────────────────────
   "the system should be able to calculate when the deadline is approaching and [post] an individual stream
   announcement to the specific students … to the students that have not completed it."
   Two reminders, by ONE rule for any length of homework, measured from the time it was set to its due time:
     reminder 1 when 70% of that time has passed, reminder 2 at 85%. A week's homework: about 2 days and 1 day before
     the due time; a six-hour one: about 1 h 50 and 55 minutes before.
   None is posted between 22:00 and 07:00 in the school's zone (_tz_): one that falls there goes at 07:00, if the due
   time is still more than 30 minutes away, and is skipped otherwise. None after the due time, none twice, and when both
   are due at once (the check was off, or both fell in one night) only reminder 2 goes.
   Each reminder is ONE Google Classroom announcement in the homework's own course, addressed (INDIVIDUAL_STUDENTS) to
   every student it was set for who is not "done" at that moment — worked out again by _hwScoreOne_, the rule of the
   teacher's list and of the labs' colours — and who has a Classroom user id in that course. Only they see it (and the
   course's teachers, who see every post); it names nobody. One per reminder, never one per student, so a teacher's
   stream is not flooded. What became of each reminder is written in the homework's own row: when, and to how many
   students — never a name. A failure breaks nothing: it is logged, written in the row, and the list shows it.
   The project's manifest names no scopes, so Google adds classroom.announcements because of the create call below;
   the owner allows it once (🩺 Check the set-up says when it is missing, and how). */
var HW_REMIND_AT = [0.70, 0.85];                 /* the share of the time from setting to due, for reminders 1 and 2 */
var HW_QUIET_FROM = 22, HW_QUIET_TO = 7;         /* no reminder from 22:00 until 07:00, school time */
var HW_QUIET_GAP_MS = 30 * 60 * 1000;            /* a reminder moved to 07:00 goes only if the due time is further away than this */
var HW_ANNOUNCE_SCOPE = 'https://www.googleapis.com/auth/classroom.announcements';
var HW_SENDING = 'sending…';                     /* the claim written just before the post, so two runs never post one reminder twice */
var HW_REMIND_BY_MS = 4 * 60 * 1000;             /* 9 Oct 2026: no reminder begun after this from the run's start; the next run (15 minutes on) posts the rest */
var HW_SENDING_STALE_MS = 10 * 60 * 1000;        /* a claim older than this was left by a run Google stopped: Classroom is asked (_hwRemindSettle_) */
var HW_NO_PERMISSION = 'Google has not been allowed to post Classroom announcements for this script yet (🩺 Check the set-up says what to do)';
var HW_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
var HW_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/* 0 when `ms` is outside the quiet hours, else the 07:00 (school time) that ends them. */
function _hwQuietEnd_(ms) {
  var tz = _tz_(), h = +Utilities.formatDate(new Date(ms), tz, 'HH');
  if (h >= HW_QUIET_TO && h < HW_QUIET_FROM) return 0;
  var day = Utilities.formatDate(new Date(h >= HW_QUIET_FROM ? ms + 12 * 3600 * 1000 : ms), tz, 'yyyy-MM-dd');
  return Utilities.parseDate(day + ' ' + ('0' + HW_QUIET_TO).slice(-2) + ':00:00', tz, 'yyyy-MM-dd HH:mm:ss').getTime();
}
/* When reminder k (1 or 2) of a homework set at setMs and due at dueMs goes: { at } in ms, never in the quiet hours, or
   { skip: why }. The clock is the caller's. */
function _hwRemindTime_(setMs, dueMs, k) {
  if (!setMs || !dueMs || dueMs <= setMs) return { skip: 'the time it was set, or its due time, cannot be read' };
  var at = setMs + Math.round(HW_REMIND_AT[k - 1] * (dueMs - setMs)), moved = _hwQuietEnd_(at);
  if (!moved) return { at: at };
  if (dueMs - moved <= HW_QUIET_GAP_MS) return { skip: 'its time fell between 22:00 and 07:00, and 07:00 was too close to the due time' };
  return { at: moved, moved: true };
}
/* What to do for this homework at `now`: { k: the reminder to post now (0: none), skip: [{ k, why }] to write down }, or
   null. A skip is written only once its moment has come, so a Due changed in the tab before then still counts. */
function _hwRemindDue_(hw, now) {
  /* from when the students got it: its start, for homework set for a later date (so nothing goes before the start) */
  var setMs = _hwMs_(hw.from || hw.created), dueMs = _hwMs_(hw.due), go = 0, skip = [];
  if (!setMs || !dueMs || dueMs <= setMs) return null;
  for (var k = 1; k <= 2; k++) {
    if (hw.rem[k - 1].at) continue;                                            /* written already: never twice */
    if (now < setMs + Math.round(HW_REMIND_AT[k - 1] * (dueMs - setMs))) continue;   /* its moment has not come */
    if (now >= dueMs) { skip.push({ k: k, why: 'skipped: the due time had passed' }); continue; }
    var p = _hwRemindTime_(setMs, dueMs, k);
    if (p.skip) { skip.push({ k: k, why: 'skipped: ' + p.skip }); continue; }
    if (now < p.at) continue;                                                  /* moved to 07:00, and it is not 07:00 yet */
    var q = _hwQuietEnd_(now);                                                 /* a late run that has reached the night */
    if (q) { if (dueMs - q <= HW_QUIET_GAP_MS) skip.push({ k: k, why: 'skipped: it was night, and 07:00 was too close to the due time' }); continue; }
    go = k;
  }
  if (go === 2 && !hw.rem[0].at && !skip.some(function (s) { return s.k === 1; })) {
    skip.push({ k: 1, why: 'skipped: reminder 2 was due at the same time' });   /* two at once would only repeat each other */
  }
  return (go || skip.length) ? { k: go, skip: skip } : null;
}
/* Who reminder k goes to: { wait } when who has finished cannot be told just now (the station list could not be read:
   the next run tries again), else { ids } (Classroom user ids, none: nothing to post) and { said } for the row. */
function _hwRemindWho_(hw, pupils, ids, man, index) {
  for (var i = 0; i < hw.tasks.length; i++) {
    if (!man || !man.labs || !man.labs[hw.tasks[i].labId]) return { wait: true };
  }
  var late = 0, out = [], help = 0;
  (pupils || []).forEach(function (p) {
    var s = _hwScoreOne_(hw, p.email, index, man);
    if (!s.total || s.state === 'done') return;                  /* finished, or nothing left that can be scored */
    late++;
    var c = ids[p.email];
    if (!(c && c.userId && c.courseId === hw.course && out.indexOf(c.userId) < 0)) return;   /* in the course it was posted to; each id once */
    out.push(c.userId);
    /* §hw80 (Daniel, 4 Dec 2026: "reminders should go to pupils who need help, since they need to complete the labs they
       could not complete … but maybe phrase it differently"): they are reminded like the others, and the reminder
       carries a sentence for them (_hwRemindBody_) */
    if (s.r80 && s.r80.help) help++;
  });
  if (!late) return { ids: [], said: 'not needed: everyone had finished' };
  if (!out.length) return { ids: [], said: 'not sent: the students who have not finished are not in this Google Classroom course' };
  return { ids: out, help: help };
}
/* "Friday 3 October at 17:00": the due time in the school's zone, in English whatever the account's language. */
function _hwDueWords_(ms) {
  var d = new Date(ms), tz = _tz_(), ymd = String(Utilities.formatDate(d, tz, 'yyyy-MM-dd')).split('-');
  var wd = new Date(Date.UTC(+ymd[0], +ymd[1] - 1, +ymd[2])).getUTCDay();
  return HW_DAYS[wd] + ' ' + (+ymd[2]) + ' ' + HW_MONTHS[+ymd[1] - 1] + ' at ' + Utilities.formatDate(d, tz, 'HH:mm');
}
/* The announcement. Plain words for EAL readers, the same for both reminders; every link on its own line with nothing
   after it (a full stop glued to an address can break the station it opens), and the same links as materials. */
var HW80_REMIND_LINE = 'In each homework station, answer EVERY question in the Practise tab. A station is done when at least 80% of your answers were right at your first try. If your score was under 80%, do another round: a new round opens at 06:00 on the next day.';
var HW80_REMIND_HELP = 'If you have used three rounds in a station and the station is not done: ask your teacher for help. Then do another round.';
/* `help` (§hw80): how many of these pupils have used three rounds in a station that is not done: the sentence for them is
   added then (one announcement goes to them all, so it is worded as "If you have …") */
function _hwRemindBody_(hw, studentIds, man, help) {
  var links = _hwLinks_(hw.id, hw.tasks, man);
  var text = ['Reminder: your homework "' + hw.title + '" is due on ' + _hwDueWords_(_hwMs_(hw.due)) + '. You have not finished it yet.'];
  if (links.length === 1) text.push('Open it here: ' + links[0].url);
  else if (links.length) text = text.concat(['Open it here:'], links.map(function (x) { return '• ' + x.name + ': ' + x.url; }));
  /* what "finished" means, as the post says it (2 Oct 2026) */
  var k = _hwKinds_(hw.tasks);
  if (k.labs && hw.rule === HW_RULE80) { text.push(HW80_REMIND_LINE); if (_hwHasQuick_(hw.tasks, man)) text.push(HW80_QK_LINE); if (help > 0) text.push(HW80_REMIND_HELP); }
  else if (k.labs) text.push('Answer EVERY question in the Practise tab of each homework station. You have finished when every homework station is green.');
  if (k.eng) text.push((k.labs || k.wu ? 'In Bio English Lab, answer' : 'Answer') + ' EVERY question in each homework set.');
  if (k.wu) text.push(HW_WU_LINE);
  text.push(HW_SIGNIN_LINE);
  return {
    text: text.join('\n'),
    materials: links.slice(0, 20).map(function (x) { return { link: { url: x.url } }; }),
    state: 'PUBLISHED',
    assigneeMode: 'INDIVIDUAL_STUDENTS',
    individualStudentsOptions: { studentIds: studentIds }
  };
}
/* Has the script's owner allowed it to post Classroom announcements? true, false, or null when it cannot be told. */
function _hwAnnounceAllowed_() {
  try {
    var got = ScriptApp.getAuthorizationInfo(ScriptApp.AuthMode.FULL, [HW_ANNOUNCE_SCOPE]).getAuthorizedScopes();
    return got ? got.indexOf(HW_ANNOUNCE_SCOPE) >= 0 : null;
  } catch (e) { return null; }
}
/* A failed post in words for the row and the list: plain for a missing permission, and never a long id. */
function _hwWhyNot_(e) {
  var m = String((e && e.message) || e);
  if (/insufficient authentication scopes/i.test(m)) return HW_NO_PERMISSION;
  return m.replace(/[A-Za-z0-9_-]{25,}/g, '…').replace(/\d{12,}/g, '…').slice(0, 160);
}
/* Write what became of reminder k of homework `id`: the time, and the count or the reason. Under the script lock for a
   moment only (never across a Classroom call, so pupils' saves never queue behind one); the row found by its id. With
   `fresh`, nothing is written over a reminder already written — the guard that makes a reminder go once. The result of
   a post waits longer for the lock than a claim does: a reminder that went must not be left reading "sending…". */
function _hwRemindMark_(id, k, now, said, fresh) {
  var lock = null;
  try { lock = LockService.getScriptLock(); lock.waitLock(fresh ? 10000 : 30000); } catch (e) { return false; }
  try {
    var sh = _ss_().getSheetByName(T_HOMEWORK);
    if (!sh || sh.getLastRow() < 2) return false;
    _hwWiden_(sh);
    var hc = _hwHeadCols_(sh), row = 0, v = sh.getRange(2, hc.ID, sh.getLastRow() - 1, 1).getValues();
    for (var i = 0; i < v.length; i++) { if (String(v[i][0] || '').trim() === id) { row = i + 2; break; } }
    if (!row) return false;                                                    /* removed meanwhile */
    var atCol = hc['Reminder ' + k], toCol = hc['Reminder ' + k + ' students'];
    if (fresh && _hwMs_(sh.getRange(row, atCol).getValue())) return false;     /* another run has it */
    sh.getRange(row, atCol).setValue(new Date(now));
    sh.getRange(row, toCol).setValue(said);
    return true;
  } catch (e) {
    return false;
  } finally { try { lock.releaseLock(); } catch (e) {} }
}
/* The trigger's work at `now` (ms). Cheap when nothing is due: one read of the Homework tab and nothing else. Only when a
   reminder is due are the roster, the station list and the lab tabs read, once for all of them. Returns how many
   announcements it posted. */
function _hwRemindRun_(now) {
  var t0 = Date.now();                                         /* 9 Oct 2026: Google stops a run after 6 minutes */
  var sh = _ss_().getSheetByName(T_HOMEWORK);
  if (!sh || sh.getLastRow() < 2) return 0;                    /* nothing set (and the tab is never made here) */
  var jobs = [], rows = _homeworkRows_();
  /* a "sending…" left by a run Google stopped between the claim and the result: settled first (it may be due again) */
  var settled = 0;
  rows.forEach(function (hw) {
    if (!hw.course) return;
    for (var k = 1; k <= 2; k++) {
      var r = hw.rem[k - 1], at = _hwMs_(r.at);
      if (r.said === HW_SENDING && at && now - at > HW_SENDING_STALE_MS && _hwRemindSettle_(hw, k)) settled++;
    }
  });
  if (settled) rows = _homeworkRows_();
  rows.forEach(function (hw) {
    if (!hw.remindOn || !hw.course || !hw.courseWork) return;  /* switched off, or never posted in Classroom */
    var d = _hwRemindDue_(hw, now);
    if (d) jobs.push({ hw: hw, k: d.k, skip: d.skip });
  });
  if (!jobs.length) return 0;
  var sends = jobs.filter(function (j) { return j.k; }), posted = 0, ids = {}, man = null, index = {}, allowed = null;
  if (sends.length) {
    var roster = _studentDirectory_().students, need = {}, labIds = [];
    sends.forEach(function (j) {
      j.pupils = _hwPupils_(j.hw, roster);                     /* who it was SET for, as the list counts them */
      j.pupils.forEach(function (p) { need[p.email] = 1; });
      j.hw.tasks.forEach(function (t) { if (labIds.indexOf(t.labId) < 0) labIds.push(t.labId); });
    });
    ids = _classroomIds_(); man = _hwManifest_(); index = _hwLabIndex_(labIds, need); allowed = _hwAnnounceAllowed_();
    var memo = {};
    sends.forEach(function (j) { _freshIds_(ids, j.hw.course, memo); });   /* Classroom's own ids (5 Oct 2026) */
  }
  jobs.forEach(function (j) {
    j.skip.forEach(function (s) { _hwRemindMark_(j.hw.id, s.k, now, s.why, true); });
    if (!j.k) return;
    var who = _hwRemindWho_(j.hw, j.pupils, ids, man, index);
    if (who.wait) return;
    if (!who.ids.length) { _hwRemindMark_(j.hw.id, j.k, now, who.said, true); return; }
    var why = '';
    try { _needClassroom_(); } catch (e) { why = 'Google Classroom is not switched on in the script'; }
    if (!why && allowed === false) why = HW_NO_PERMISSION;
    if (why) {
      if (_hwRemindMark_(j.hw.id, j.k, now, 'not sent: ' + why, true)) {
        try { Logger.log('Homework reminder ' + j.k + ' for ' + j.hw.id + ' not sent: ' + why); } catch (e) {}
      }
      return;
    }
    if (Date.now() - t0 > HW_REMIND_BY_MS) return;                             /* the next run posts it (it is still due then) */
    if (!_hwRemindMark_(j.hw.id, j.k, now, HW_SENDING, true)) return;         /* another run has it: never twice */
    _hwClaimKeep_(j.hw.id, j.k, { t: j.hw.title, h: _hwIdsHash_(who.ids), n: who.ids.length, at: now });   /* what this post will be, for _hwRemindSettle_ */
    var said;
    try {
      Classroom.Courses.Announcements.create(_hwRemindBody_(j.hw, who.ids, man, who.help), j.hw.course);
      said = who.ids.length; posted++;
    } catch (e) {
      said = 'not sent: ' + _hwWhyNot_(e);
      try { Logger.log('Homework reminder ' + j.k + ' for ' + j.hw.id + ' ' + said); } catch (e2) {}
    }
    if (_hwRemindMark_(j.hw.id, j.k, now, said, false)) _hwClaimDrop_(j.hw.id, j.k);
  });
  return posted;
}
/* 9 Oct 2026 (Daniel's rule for long runs: nothing left half done): reminder k of `hw` still reads "sending…" from a
   claim more than 10 minutes old — a run Google stopped between the claim and the result. Classroom is asked: the
   announcement is there (made after the claim, its words this homework's) → the row says it went, to how many pupils; it
   is not there → the claim is taken back, so the reminder goes in this run or the next while it is still due; Classroom
   cannot be asked → it is left as it is (the list says "⚠ not sure it was sent"). Never two posts: a claim is changed
   only if it still holds the same claim. true when the row was changed. */
function _hwRemindSettle_(hw, k) {
  /* matched by the claim's own fingerprint, kept just before the post (the title as posted, and its pupils' ids): the
     title as it is NOW (the teacher may have corrected it) or another homework of the same title would mislead (the
     audit of 9 Oct: a second post, or a reminder marked sent that never went); a claim with none is left as it is */
  var at = _hwMs_(hw.rem[k - 1].at), fp = _hwClaimGet_(hw.id, k), found = null;
  if (!fp || Math.abs((fp.at || 0) - at) > 1000 || !fp.t) return false;   /* 10 Oct 2026: as _hwRemindFix_ (Sheets keeps a time to the second) */
  var head = 'Reminder: your homework "' + fp.t + '"';
  try {
    _needClassroom_();
    var page = Classroom.Courses.Announcements.list(hw.course, { pageSize: 50, orderBy: 'updateTime desc' }) || {};
    (page.announcements || []).some(function (a) {
      var made = Date.parse(a.creationTime || a.updateTime || '') || 0;
      var ids = (a.individualStudentsOptions && a.individualStudentsOptions.studentIds) || [];
      if (made && made >= at - 60 * 1000 && String(a.text || '').indexOf(head) === 0 && _hwIdsHash_(ids) === fp.h) { found = a; return true; }
      return false;
    });
  } catch (e) { return false; }
  var done = _hwRemindFix_(hw.id, k, at, found ? String(fp.n || 1) : null);
  if (done) _hwClaimDrop_(hw.id, k);
  return done;
}
/* The claim's fingerprint (a Script Property for the minutes a post takes): { t, h, n, at }. */
function _hwClaimKey_(id, k) { return 'HW_CLAIM_' + String(id).replace(/[^\w-]/g, '') + '_' + k; }
function _hwClaimKeep_(id, k, fp) { try { PropertiesService.getScriptProperties().setProperty(_hwClaimKey_(id, k), JSON.stringify(fp)); } catch (e) {} }
function _hwClaimGet_(id, k) { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(_hwClaimKey_(id, k)) || 'null'); } catch (e) { return null; } }
function _hwClaimDrop_(id, k) { try { PropertiesService.getScriptProperties().deleteProperty(_hwClaimKey_(id, k)); } catch (e) {} }
/* A short mark of a set of Classroom ids, whatever their order. */
function _hwIdsHash_(ids) {
  var t = (ids || []).map(String).sort().join(','), h = 5381;
  for (var i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0;
  return h.toString(36) + '.' + (ids || []).length;
}
/* Under the script lock: if reminder k of homework `id` still holds the claim made at claimAt, write `said` beside it
   (the time kept), or with said null take the claim back (both cells emptied). */
function _hwRemindFix_(id, k, claimAt, said) {
  var lock = null;
  try { lock = LockService.getScriptLock(); lock.waitLock(10000); } catch (e) { return false; }
  try {
    var sh = _ss_().getSheetByName(T_HOMEWORK);
    if (!sh || sh.getLastRow() < 2) return false;
    var hc = _hwHeadCols_(sh), row = 0, v = sh.getRange(2, hc.ID, sh.getLastRow() - 1, 1).getValues();
    for (var i = 0; i < v.length; i++) { if (String(v[i][0] || '').trim() === id) { row = i + 2; break; } }
    if (!row) return false;
    var atCol = hc['Reminder ' + k], toCol = hc['Reminder ' + k + ' students'];
    var nowAt = _hwMs_(sh.getRange(row, atCol).getValue()), nowSaid = String(sh.getRange(row, toCol).getValue() || '').trim();
    if (nowSaid !== HW_SENDING || Math.abs(nowAt - claimAt) > 1000) return false;   /* changed meanwhile: left alone */
    if (said === null) { sh.getRange(row, atCol).setValue(''); sh.getRange(row, toCol).setValue(''); }
    else sh.getRange(row, toCol).setValue(said);
    return true;
  } catch (e) {
    return false;
  } finally { try { lock.releaseLock(); } catch (e) {} }
}
/* The trigger, every 15 minutes (_hwReminderTrigger_ makes it). It stays callable, as a trigger must: it takes NOTHING
   from its caller (a trigger's event, or anything a page sends, is ignored), posts only the reminders due at this
   moment, each once, to the students who have not finished, and hands back how many it posted. */
function sendHomeworkReminders() {
  var now = Date.now(), n = _hwRemindRun_(now);
  _hwReminderIdleOff_(now);
  return n;
}
/* 10 Oct 2026 (Daniel: "if it's checking something related to homework, then it makes sense"): the 15-minute check removes
   itself when no reminder is still to come (it ran 96 times a day, all from the account's daily trigger time). Set homework
   with reminders, the 🔔 switch and 🩺 start it again. Decided under the script lock, where those write their rows before
   they start it, so a homework set at that moment never loses its check. */
function _hwReminderIdleOff_(now) {
  var lock = null;
  try { lock = LockService.getScriptLock(); lock.waitLock(5000); } catch (e) { return false; }   /* busy: kept, asked again next time */
  try {
    if (_hwRemindLeft_(now)) return false;
    ScriptApp.getProjectTriggers().forEach(function (t) {
      if (t.getHandlerFunction() === 'sendHomeworkReminders') { try { ScriptApp.deleteTrigger(t); } catch (e) {} }
    });
    return true;
  } catch (e) { return false; }
  finally { try { lock.releaseLock(); } catch (e) {} }
}
/* A reminder is still to come: homework posted in Classroom with reminders on, not yet due, with a reminder not yet sent
   or passed over (or one being sent just now). */
function _hwRemindLeft_(now) {
  var sh = _ss_().getSheetByName(T_HOMEWORK);
  if (!sh || sh.getLastRow() < 2) return false;
  return _homeworkRows_().some(function (hw) {
    if (!hw.remindOn || !hw.course || !hw.courseWork) return false;
    if (hw.rem.some(function (r) { return r.said === HW_SENDING; })) return true;
    if (!(_hwMs_(hw.due) > now)) return false;
    return [1, 2].some(function (k) { return !_hwMs_(hw.rem[k - 1].at); });
  });
}
/* The 15-minute check, made once: when homework with reminders is set or switched on, and by 🩺 when some homework wants
   it. One is kept and any extra is removed, so calling this again never makes two. true when it runs. */
function _hwReminderTrigger_() {
  try {
    var have = ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'sendHomeworkReminders'; });
    for (var i = 1; i < have.length; i++) ScriptApp.deleteTrigger(have[i]);
    if (!have.length) ScriptApp.newTrigger('sendHomeworkReminders').timeBased().everyMinutes(15).create();
    return true;
  } catch (e) { return false; }
}
/* "d MMM, HH:mm" in the school's zone, for the teacher's list. */
function _hwWhen_(ms) {
  var d = new Date(ms), tz = _tz_();
  return Utilities.formatDate(d, tz, 'd MMM') + ', ' + Utilities.formatDate(d, tz, 'HH:mm');
}
/* The 🔔 of the teacher's list, worded here so the page does no clock arithmetic: { on, can (the switch may be offered:
   posted in Classroom and not yet due), says (the short line), bad (something went wrong), plan (the longer words shown
   when the homework is opened) }. "says" is '' for homework never posted and never switched on: nothing to show. */
function _hwRemindSays_(hw, now) {
  var posted = !!(hw.course && hw.courseWork), setMs = _hwMs_(hw.from || hw.created), dueMs = _hwMs_(hw.due);
  var out = { on: !!hw.remindOn, can: posted && dueMs > now, says: '', bad: false, plan: '' };
  var word = function (k) {
    var r = hw.rem[k - 1], at = _hwMs_(r.at), said = r.said;
    if (at) {
      if (/^\d+$/.test(said)) return 'sent to ' + said;
      if (said === HW_SENDING) { if (now - at > 10 * 60 * 1000) { out.bad = true; return '⚠ not sure it was sent'; } return 'sending'; }
      if (/^not sent/.test(said)) { out.bad = true; return '⚠ ' + said; }
      return said || 'done';
    }
    return dueMs && now >= dueMs ? 'not sent' : 'waiting';
  };
  var long = function (k) {
    var r = hw.rem[k - 1], at = _hwMs_(r.at);
    if (at) return 'Reminder ' + k + ': ' + (/^\d+$/.test(r.said) ? 'sent on ' + _hwWhen_(at) + ' to ' + r.said + ' pupil' + (r.said === '1' ? '' : 's')
                                                           : word(k).replace(/^⚠ /, '') + ' (' + _hwWhen_(at) + ')') + '.';
    if (dueMs && now >= dueMs) return 'Reminder ' + k + ': not sent, because the due time passed first.';
    var p = _hwRemindTime_(setMs, dueMs, k);
    return 'Reminder ' + k + ': ' + (p.skip ? 'it will be skipped: ' + p.skip
                                            : 'about ' + _hwWhen_(p.at) + ', to the pupils who have not finished then') + '.';
  };
  var done = [1, 2].filter(function (k) { return !!_hwMs_(hw.rem[k - 1].at); });
  if (!posted) {
    if (out.on) { out.says = 'no reminders: not posted in Google Classroom'; out.plan = 'No reminders: this homework was not posted in Google Classroom, and the reminders go there.'; }
    return out;
  }
  if (!out.on) {
    out.says = 'off' + (done.length ? ' (' + done.map(function (k) { return k + ': ' + word(k); }).join(' · ') + ')' : '');
    out.plan = 'Reminders are off for this homework.' + (done.length ? ' ' + done.map(long).join(' ') : '');
    return out;
  }
  out.says = '1: ' + word(1) + ' · 2: ' + word(2);
  out.plan = long(1) + ' ' + long(2);
  return out;
}

/* ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
   ⏱️ HOMEWORK HABITS (Daniel, 1 Oct 2026, night)
   "to see when the students are completing the homework and their completion pattern … track the pattern of individual
   students over time as I set the homework … identify those students that are really not completing the homework, that
   are waiting until the last minute … if a student that usually gets very bad scores does it very fast, that raises the
   alarm." He chose part 1 only ("let's just not build the measure of the time"): NO lab is changed, and nothing here
   measures time spent working.
   1. RECORDING. Every save notes, per station (each lab tab's hidden "Station times") and per set (✍️ Bio English's
      hidden "Set times"), the FIRST time it was tried and the FIRST time it was done, inside the row's own read and
      write: not one sheet call more. "Done" is the homework scorer's own verdict (_hwScoreOne_, one station at a time,
      as the pupils' coloured stations are scored), never worked out again here. A time is when the save arrived: a lab
      saves about two minutes after the last answer, and at once when a lab or a set is finished or left. A first time
      is never changed. Something already tried or done before the times began to be kept is written as a NEGATIVE
      time: "at or before this save", the moment itself not known.
   2. THE VIEW, ⏱️ Homework habits on the teacher page (uiData('habits'), behind the same gate as every view): per
      homework and per pupil it was set for, when they finished against the time it was set and its due time; ⏰ when
      they finished after a reminder had gone to them; checks and right first time on its stations; the span "from
      first try to finish" (between two saves, never time spent working); a habit line from their last 6 homework; and
      neutral "worth a look" flags. Read only: it writes nothing, anywhere, and the page is sent no address.
   ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════ */
var ST_CAP = 45000;                            /* a cell holds 50,000 characters: a times cell never grows past this */

/* A Station times (or Set times) cell as { id: [tried, done] }, never a throw: a cell somebody typed in reads as empty.
   Each time is ms: positive = when the save that showed it arrived; negative = it was already so at that save, so it
   happened at or before then; 0 = not yet. */
function _stParse_(v) {
  var o = null, out = {};
  try { o = JSON.parse(String(v == null ? '' : v) || '{}'); } catch (e) { o = null; }
  if (!o || typeof o !== 'object' || Array.isArray(o)) return out;
  Object.keys(o).forEach(function (k) {
    var x = o[k];
    if (!EN_SID.test(k) || !Array.isArray(x)) return;
    var t = Number(x[0]) || 0, d = Number(x[1]) || 0;
    if (!(isFinite(t) && isFinite(d))) return;
    /* §hw80 (lab stations only): [2] the moment a round first passed, [3] its newest rounds' moments. Kept only when there. */
    var ps = Number(x[2]) || 0, R = _hw80TimesIn_(x[3]);
    if (!isFinite(ps)) ps = 0;
    out[k] = R ? [t, d, ps, R] : ps ? [t, d, ps] : [t, d];
  });
  return out;
}
/* The next times cell: from the cell as it was, each station's state BEFORE this save and AFTER it ({ id: { tried,
   done } }) and the moment the save arrived. A first time is never changed. Something tried (or done) before this save
   that the cell does not have yet is given the save's time as a NEGATIVE number ("at or before this save"). The cell
   comes back as it was when nothing changed, or when the new one would not fit (ST_CAP): then nothing new is kept, and
   nothing kept is lost. */
function _stNext_(cell, before, after, now, more) {
  var map = _stParse_(cell), changed = false, ids = Object.keys(after || {});
  if (more) Object.keys(more).forEach(function (id) { if (ids.indexOf(id) < 0) ids.push(id); });
  ids.forEach(function (id) {
    if (!EN_SID.test(id)) return;
    var a = (after && after[id]) || {}, b = (before && before[id]) || {}, had = map[id] || [0, 0];
    var x = [had[0], had[1], Number(had[2]) || 0, had[3] || null];
    if (!x[0] && (a.tried || a.done)) x[0] = (b.tried || b.done) ? -now : now;
    if (!x[1] && a.done) x[1] = b.done ? -now : now;
    /* §hw80: `more` (_hw80More_, lab saves only): when a round first passed, and when each round was begun and finished */
    var m = more ? more[id] : null;
    if (m) {
      if (!x[2] && m.pass) x[2] = m.passBefore ? -now : now;
      if (m.sig && m.rounds.length) x[3] = _hw80TimesNext_(x[3], m, now);
    }
    var nx = x[3] ? x : x[2] ? [x[0], x[1], x[2]] : [x[0], x[1]];
    if (JSON.stringify(nx) !== JSON.stringify(had)) { map[id] = nx; changed = true; }
  });
  var was = String(cell == null ? '' : cell);
  if (!changed) return was;
  var txt = JSON.stringify(map);
  return txt.length <= ST_CAP ? txt : was;
}
/* Each station of a lab row as the homework scorer sees it. tried: a check or a right answer there (its Per station
   entry, "mouth 5/8 in 6"); done: _hwScoreOne_ says "done" for that station alone, on the station list `man` — the rule
   of the teacher's list, the reminders and the labs' colours. */
function _stLabState_(labId, email, perStation, man) {
  var byId = {}, idx = {}, out = {};
  _parseStations_(perStation).forEach(function (s) { byId[s.name] = s; });   /* as _hwLabIndex_ reads the tab */
  idx[labId] = {}; idx[labId][email] = { byId: byId, at: 0 };
  Object.keys(byId).forEach(function (sid) {
    var s = byId[sid];
    out[sid] = { tried: s.done > 0 || s.checks > 0,
                 done: _hwScoreOne_({ tasks: [{ labId: labId, stationIds: [sid] }] }, email, idx, man).state === 'done' };
  });
  return out;
}
/* The same for the Bio English sets a save names (`sids`), from the row's sets ({ id: { d, s, s1, b, … } }). tried: any
   answer at all (as _hasPractice_ asks); done: _hwScoreOne_ on the sets as the homework scorer counts them. */
function _stEnState_(kept, sids, email, man) {
  var byId = {}, idx = {}, out = {};
  Object.keys(kept).forEach(function (sid) { byId[sid] = { done: _enBest_(kept[sid]) }; });   /* as _englishIndex_ reads the tab */
  idx[ENGLISH_ID] = {}; idx[ENGLISH_ID][email] = { byId: byId, at: 0 };
  (sids || []).forEach(function (sid) {
    var x = kept[sid]; if (!x) return;
    out[sid] = { tried: x.d > 0 || /[1tfs]/.test(x.s + x.s1 + x.b),
                 done: _hwScoreOne_({ tasks: [{ labId: ENGLISH_ID, stationIds: [sid] }] }, email, idx, man).state === 'done' };
  });
  return out;
}

/* ── the view ─────────────────────────────────────────────────────────────────────────────────────────────────────
   The bands, measured from the time a homework was set (S) to its due time (D), in ONE place. 85% is the moment
   reminder 2 is due (HW_REMIND_AT), so "in good time" means "before the last reminder"; reminder 1 (70%) falls inside
   "in good time". */
var HW_BAND_EARLY = 0.50;                      /* early: finished by half the time */
var HW_BAND_GOOD = HW_REMIND_AT[1];            /* in good time: by 85% */
var HW_CAT_WORDS = { before: 'done before it was set', early: 'early', good: 'in good time', last: 'last minute', late: 'late',
                     none: 'not done', open: 'still open', unknown: 'finished, but when is not known' };
var HW_CAT_PLACE = { before: 0, early: 1, good: 2, last: 3, late: 4, none: 5 };   /* the key's order */
var HW_HABIT_LAST = 6, HW_HABIT_MIN = 3;       /* the habit line reads the last 6 homework with a band; fewer than 3: none */
var HW_HABIT_DAYS = 365;                        /* the view: homework due in the last year, and all that is still to come */
/* "Worth a look": under a third of the median span (at least 3 pupils with times), 90% or more right first time, and a
   low baseline: tests under 50%, or (no paper) the median right first time of at least 2 earlier finished homework. */
var HW_FLAG_SPAN = 3, HW_FLAG_PEERS = 3, HW_FLAG_RFT = 90, HW_FLAG_BASE = 50, HW_FLAG_EARLIER = 2;   /* span × 3 < median */

/* When a share of the time from S to D has passed, in ms: the same sum as the reminder times. */
function _hwBandAt_(S, D, share) { return S + Math.round(share * (D - S)); }
/* One pupil's homework in one word, at `now` (ms). S set, D due (S < D); `fin` is { at } finished then, { hi } finished
   at or before hi (the times began after it), or null (not finished). Finished before S: "done before it was set"; up
   to and including 50% of the time: "early"; up to and including 85%: "in good time"; up to and including D: "last
   minute"; after D: "late". Not finished: "not done" once D has passed, else "still open". */
function _hwHabitCat_(S, D, fin, now) {
  if (!fin) return now > D ? 'none' : 'open';
  if (fin.at === undefined) return fin.hi < S ? 'before' : 'unknown';
  var F = fin.at;
  if (F < S) return 'before';
  if (F > D) return 'late';
  if (F <= _hwBandAt_(S, D, HW_BAND_EARLY)) return 'early';
  if (F <= _hwBandAt_(S, D, HW_BAND_GOOD)) return 'good';
  return 'last';
}
/* "2 days 3 h", "5 h 10 min", "9 min", "under a minute": the span from a first try to a finish (never time spent). */
function _hwSpanWords_(ms) {
  var m = Math.round(Math.max(0, ms) / 60000);
  if (m < 1) return 'under a minute';
  if (m < 60) return m + ' min';
  var h = Math.floor(m / 60), mm = m % 60;
  if (h < 24) return h + ' h' + (mm ? ' ' + mm + ' min' : '');
  var d = Math.floor(h / 24), hh = h % 24;
  return d + ' day' + (d === 1 ? '' : 's') + (hh ? ' ' + hh + ' h' : '');
}
/* A recorded moment in words, in the school's zone: "3 Oct, 16:20"; "by 3 Oct, 16:20" when only a bound is known. */
function _hwMomentWords_(ms) {
  if (!ms) return '';
  return (ms < 0 ? 'by ' : '') + _hwWhen_(Math.abs(ms));
}
function _hwMedian_(a) {
  var s = a.slice().sort(function (x, y) { return x - y; }), n = s.length;
  return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : null;
}

/* The habit line: ONE phrase from a pupil's last HW_HABIT_LAST homework that have a band (still open ones, and ones
   finished before the times were kept, are left out), oldest first. The first rule that holds wins; `o` is its place
   when the view is sorted by habit (most worth a look first). "Usually the last minute" is asked before "Only after a
   reminder": a finish after 85% always comes after reminder 2 when reminders are on, so the other order would hide every
   last-minute habit. h.n: how many; h.k: how many in each band; h.r: how many
   finished after a reminder (⏰); h.older / h.newer: the mean place on the key (0 done before it was set … 5 not done)
   of the older half and the newer half. */
var HW_HABIT_RULES = [
  { say: 'Getting better', o: 5, when: 'the newer half is at least 1.5 places earlier on the key than the older half (4 or more homework)',
    test: function (h) { return h.n >= 4 && h.newer - h.older <= -1.5; } },
  { say: 'Getting worse', o: 1, when: 'the newer half is at least 1.5 places later on the key than the older half (4 or more homework)',
    test: function (h) { return h.n >= 4 && h.newer - h.older >= 1.5; } },
  { say: 'Often late or not done', o: 0, when: 'late or not done in at least half of them',
    test: function (h) { return (h.k.late + h.k.none) * 2 >= h.n; } },
  { say: 'Usually the last minute', o: 3, when: 'at the last minute in at least half of them',
    test: function (h) { return h.k.last * 2 >= h.n; } },
  { say: 'Only after a reminder', o: 2, when: 'finished after a reminder (⏰) in at least half of them, and at least twice',
    test: function (h) { return h.r >= 2 && h.r * 2 >= h.n; } },
  { say: 'Usually early', o: 7, when: 'early, or done before it was set, in at least two thirds of them',
    test: function (h) { return (h.k.before + h.k.early) * 3 >= h.n * 2; } },
  { say: 'Usually in good time', o: 6, when: 'in good time or earlier in at least two thirds of them',
    test: function (h) { return (h.k.before + h.k.early + h.k.good) * 3 >= h.n * 2; } },
  { say: 'Mixed', o: 4, when: 'none of the other patterns holds', test: function () { return true; } }
];
/* `cats`: [{ c (band), r (⏰ reminder, 0 none) }] oldest first. null with fewer than HW_HABIT_MIN. */
function _hwHabitOf_(cats) {
  var use = (cats || []).filter(function (x) { return HW_CAT_PLACE[x.c] !== undefined; }).slice(-HW_HABIT_LAST);
  if (use.length < HW_HABIT_MIN) return null;
  var h = { n: use.length, k: { before: 0, early: 0, good: 0, last: 0, late: 0, none: 0 }, r: 0, older: 0, newer: 0 };
  use.forEach(function (x) { h.k[x.c]++; if (x.r) h.r++; });
  var half = Math.floor(use.length / 2);
  var mean = function (a) { return a.reduce(function (s, x) { return s + HW_CAT_PLACE[x.c]; }, 0) / a.length; };
  h.older = mean(use.slice(0, half)); h.newer = mean(use.slice(use.length - half));
  for (var i = 0; i < HW_HABIT_RULES.length; i++) {
    var R = HW_HABIT_RULES[i];
    if (R.test(h)) {
      var said = ['before', 'early', 'good', 'last', 'late', 'none'].filter(function (c) { return h.k[c]; })
        .map(function (c) { return h.k[c] + ' ' + HW_CAT_WORDS[c]; });
      if (h.r) said.push(h.r + ' after a reminder');
      return { say: R.say, o: R.o, why: R.when + '. Their last ' + h.n + ' homework: ' + said.join(', ') + '.' };
    }
  }
  return null;
}

/* A tracker row's kind of score, from its ScoreSource: a COPY of the reflection's _scoreKind_ (its Code.gs §score-kinds,
   §40.101; Daniel's rule, three kinds of score, 1 Oct 2026). "teacher" (teacher marked) and "partly" (the teacher's
   totals, the pupil's own per-question marks) count; "self" (only the pupil's own marks) never does. Keep the two the same. */
function _scoreKind_(src) {
  var o = src;
  if (typeof o === 'string') {
    var t = o.trim();
    if (!t) return 'teacher';
    if (t.charAt(0) !== '{') return (t === 'self' || t === 'none') ? 'self' : 'teacher';
    try { o = JSON.parse(t); } catch (e) { return 'teacher'; }
  }
  if (!o || typeof o !== 'object' || !o.overall) return 'teacher';
  if (o.overall !== 'teacher') return 'self';
  return o.questions === 'self' ? 'partly' : 'teacher';
}
/* Each pupil's teacher-marked test average in the Student Progress Tracker, for the pupils in `need`: { email: { pct, n } }.
   Read by heading from the cohort tabs ("Class of NNNN"; never TEST, never Unfinished reflections), each paper once per
   pupil (the first row, as the analysis website reads it); a row with no AssessmentID is a stub and is skipped; a paper
   with no score, or whose score is the pupil's own (_scoreKind_ "self"), is left out. Three narrow reads per tab: the
   headings, Email … MaxScore, and ScoreSource. {} when there is no tracker or it cannot be read. Read only. */
function _hwBaselines_(need) {
  var out = {}, id = '', got = {}, seen = {};
  try { id = _trackerId_(); } catch (e) { id = ''; }
  if (!id || !Object.keys(need || {}).length) return out;
  try {
    var wb = SpreadsheetApp.openById(id);
    wb.getSheets().forEach(function (sh) {
      if (!/^Class of \d{4}$/.test(sh.getName())) return;
      var last = sh.getLastRow(), lc = sh.getLastColumn();
      if (last < 2 || lc < 1) return;
      var head = sh.getRange(1, 1, 1, lc).getValues()[0].map(function (h) { return String(h == null ? '' : h).trim(); });
      var cE = head.indexOf('Email'), cA = head.indexOf('AssessmentID'), cT = head.indexOf('TotalScore'),
          cM = head.indexOf('MaxScore'), cS = head.indexOf('ScoreSource');
      if (cE < 0 || cA < 0 || cT < 0 || cM < 0) return;
      var v = sh.getRange(2, 1, last - 1, Math.max(cE, cA, cT, cM) + 1).getValues();
      var src = cS >= 0 ? sh.getRange(2, cS + 1, last - 1, 1).getValues() : null;
      for (var i = 0; i < v.length; i++) {
        var em = _cleanEmail_(v[i][cE]);
        if (!em || !need[em]) continue;
        var aid = String(v[i][cA] == null ? '' : v[i][cA]).trim();
        if (!aid || seen[em + '|' + aid]) continue;
        seen[em + '|' + aid] = 1;
        if (_scoreKind_(src ? src[i][0] : '') === 'self') continue;
        var sc = v[i][cT], mx = parseFloat(v[i][cM]);
        if (sc === '' || sc === null || isNaN(parseFloat(sc)) || !(mx > 0)) continue;
        (got[em] = got[em] || []).push(100 * parseFloat(sc) / mx);
      }
    });
  } catch (e) { /* no tracker reading: every pupil falls back to their homework */ }
  Object.keys(got).forEach(function (em) {
    var a = got[em];
    out[em] = { pct: Math.round(a.reduce(function (s, x) { return s + x; }, 0) / a.length), n: a.length };
  });
  return out;
}
/* The times cells and the first round's letters, read once per tab, for the pupils some homework names:
   { labId: { email: { t: { id: [tried, done] }, f: { id: right first time } } } }. A lab tab is read from School email to
   Station times (its first round in between), ✍️ Bio English from School email to Set times; a tab no save has widened
   yet reads as no times. */
function _hwTimesIndex_(labIds, need) {
  var ss = _ss_(), out = {};
  labIds.forEach(function (id) {
    if (id in out) return;
    out[id] = {};
    if (id === ENGLISH_ID) {
      var en = ss.getSheetByName(T_ENGLISH);
      if (!en || en.getLastRow() < 2) return;
      en.getRange(2, EN_EMAIL, en.getLastRow() - 1, Math.min(EN_TIMES, en.getMaxColumns()) - EN_EMAIL + 1).getValues().forEach(function (r) {
        var em = _cleanEmail_(r[0]); if (!em || !need[em]) return;
        var kept = _enParse_(r[EN_SNAP - EN_EMAIL]), f = {};
        Object.keys(kept).forEach(function (sid) { f[sid] = _enBestOf_(kept[sid]).f; });   /* with the count homework reads */
        out[id][em] = { t: _stParse_(r[EN_TIMES - EN_EMAIL]), f: f };
      });
      return;
    }
    if (id === WRITEUP_ID) {                                /* 3 Oct 2026: School email to Part times */
      var wt = ss.getSheetByName(T_WRITEUP);
      if (!wt || wt.getLastRow() < 2) return;
      var byW = {}; try { byW = _wuPartsById_(_writeupManifest_()); } catch (eW) { byW = {}; }
      wt.getRange(2, WU_EMAIL, wt.getLastRow() - 1, Math.min(WU_TIMES, wt.getMaxColumns()) - WU_EMAIL + 1).getValues().forEach(function (r) {
        var em = _cleanEmail_(r[0]); if (!em || !need[em]) return;
        var kept = _wuParse_(r[WU_SNAP - WU_EMAIL]), f = {};
        Object.keys(kept).forEach(function (pid) { f[pid] = _wuBestOf_(kept[pid], byW[pid] || null).first; });   /* with the count homework reads */
        out[id][em] = { t: _stParse_(r[WU_TIMES - WU_EMAIL]), f: f };
      });
      return;
    }
    var lab = null;
    LABS.forEach(function (l) { if (l.id === id) lab = l; });
    var sh = lab ? ss.getSheetByName(lab.name) : null;
    if (!sh || sh.getLastRow() < 2) return;
    sh.getRange(2, LAB_EMAIL, sh.getLastRow() - 1, Math.min(LAB_TIMES, sh.getMaxColumns()) - LAB_EMAIL + 1).getValues().forEach(function (r) {
      var em = _cleanEmail_(r[0]); if (!em || !need[em]) return;
      var first = _snapParse_(r[LAB_FIRST - LAB_EMAIL]), f = {};
      first.order.forEach(function (sid) { f[sid] = (first.by[sid].q.match(/f/g) || []).length; });
      out[id][em] = { t: _stParse_(r[LAB_TIMES - LAB_EMAIL]), f: f };
    });
  });
  return out;
}
/* One pupil and one homework, or null when nothing in it can be scored. The stations counted, the "done" verdict and the
   question count are the scorer's (_hwScoreOne_, each station on its own as _ownHomework_ does); the moments come from
   the times cells. { c band, r (⏰: the latest reminder that went before they finished, 0 none), k checks (null for Bio
   English only), f right first time, q questions, n lab stations, m Bio English sets, sm span ms or null, t first try,
   e finish (ms; negative = at or before; 0 = none), tm every exact moment from when it was set, oldest first }. */
function _hwHabitCell_(hw, email, index, extra, man, ids, now) {
  var live = _hwScoreOne_(hw, email, index, man);
  if (!live.total) return null;
  var parts = [], k = null, f = 0, q = 0, nLab = 0, nEn = 0, nWu = 0;
  /* a Write-Up part counts red-pen marks AND questions towards done; right first time is of its questions alone */
  var wuQ = {};
  if (man && man.wu) (man.wu.parts || []).forEach(function (p) { wuQ[p.id] = Number(p.questions) || 0; });
  hw.tasks.forEach(function (t) {
    var x = (extra[t.labId] || {})[email] || { t: {}, f: {} }, idx = index[t.labId], rec = idx ? idx[email] : null;
    (t.stationIds || []).forEach(function (sid) {
      var one = _hwScoreOne_(_hwPart_(hw, t.labId, sid), email, index, man);
      if (one.missing.length || !one.total) return;                       /* not scored by the list either */
      parts.push(_hwPartTimes_(x.t[sid], hw.rule, t.labId));             /* §hw80: finished = the rule's own moment */
      var qn = t.labId === WRITEUP_ID ? (wuQ[sid] || 0) : one.total;
      q += qn;
      f += Math.min(Number(x.f[sid]) || 0, qn);
      if (t.labId === ENGLISH_ID) { nEn++; return; }
      if (t.labId === WRITEUP_ID) { nWu++; return; }
      nLab++;
      var g = rec && rec.byId ? rec.byId[sid] : null;
      k = (k || 0) + (g ? Number(g.checks) || 0 : 0);
    });
  });
  if (!parts.length) return null;
  /* the first try: the earliest; only "at or before" when any station's own first try is */
  var tt = 0, tBound = 0, tExact = true;
  parts.forEach(function (p) {
    if (!p[0]) return;
    if (p[0] < 0) tExact = false;
    var a = Math.abs(p[0]);
    if (p[0] > 0 && (!tt || p[0] < tt)) tt = p[0];
    if (!tBound || a < tBound) tBound = a;
  });
  var first = tExact ? tt : (tBound ? -tBound : 0);
  /* the finish: only when the scorer says done; exact when the latest station's moment is */
  var fin = null, e = 0;
  if (live.state === 'done') {
    var lo = 0, hi = 0, all = true;
    parts.forEach(function (p) {
      if (!p[1]) { all = false; return; }
      if (p[1] > 0) lo = Math.max(lo, p[1]);
      hi = Math.max(hi, Math.abs(p[1]));
    });
    if (!all) { fin = { hi: now }; e = -now; }                             /* done, but not every moment was kept */
    else if (hi === lo) { fin = { at: lo }; e = lo; }
    else { fin = { hi: hi }; e = -hi; }
  }
  var c = _hwHabitCat_(hw.S, hw.D, fin, now);
  /* every exact moment of its stations and sets from the moment it was set (§night: 🌙 and 📱); an "at or before" never counts */
  var tm = [];
  parts.forEach(function (p) { [p[0], p[1]].forEach(function (x) { if (x > 0 && x >= hw.S && x <= now && tm.indexOf(x) < 0) tm.push(x); }); });
  tm.sort(function (a, b) { return a - b; });
  /* ⏰: they finished after a reminder had gone to them — it went (its row says how many it went to), they were not done
     then, and they have a Classroom user id in the course it was posted to (the reminders' own rule). Never a name. */
  var r = 0, cid = ids[email];
  if (fin && fin.at !== undefined && cid && cid.userId && hw.course && cid.courseId === hw.course) {
    for (var j = 2; j >= 1 && !r; j--) {
      var R = _hwMs_(hw.rem[j - 1].at);
      if (R && /^\d+$/.test(String(hw.rem[j - 1].said)) && R < fin.at) r = j;
    }
  }
  return { c: c, r: r, k: k, f: f, q: q, n: nLab, m: nEn, w: nWu,
           sm: (tExact && tt && fin && fin.at !== undefined) ? Math.max(0, fin.at - tt) : null, t: first, e: e, tm: tm };
}
/* "12 stations", "3 Bio English sets", "12 stations and 3 Bio English sets", "2 Write-Up parts" */
function _hwPartsWords_(n, m, w) {
  var a = [];
  if (n) a.push(n + ' station' + (n === 1 ? '' : 's'));
  if (m) a.push(m + ' Bio English set' + (m === 1 ? '' : 's'));
  if (w) a.push(w + ' Write-Up part' + (w === 1 ? '' : 's'));
  return a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a.join('');
}

/* "Worth a look", in neutral words, or '' (Daniel: "if a student that usually gets very bad scores does it very fast,
   that raises the alarm"). A reason to talk with the pupil, never a finding. All three must hold:
     · from first try to finish under a third of the median for the same homework (`med`, from at least 3 pupils with
       times; null: no flag);
     · right first time 90% or more on its stations and sets;
     · a low baseline: `base`, their teacher-marked tests average in the Student Progress Tracker (_hwBaselines_), under
       50%; with no marked paper at all, the median right first time of their EARLIER homework that they finished
       (`earlier`, at least 2), under 50%. The words say which baseline was used. */
function _hwHabitFlag_(cell, med, base, earlier) {
  if (med === null || med === undefined || cell.sm === null || cell.sm === undefined || !(cell.sm * HW_FLAG_SPAN < med)) return '';
  var rft = cell.q ? 100 * cell.f / cell.q : 0;
  if (rft < HW_FLAG_RFT) return '';
  var why = '';
  if (base) {
    if (!(base.pct < HW_FLAG_BASE)) return '';
    why = 'teacher-marked tests average ' + base.pct + '% (' + base.n + ' paper' + (base.n === 1 ? '' : 's') + ')';
  } else {
    var e = (earlier || []).filter(function (x) { return x.q && x.e; }).map(function (x) { return 100 * x.f / x.q; });
    if (e.length < HW_FLAG_EARLIER) return '';
    var m = Math.round(_hwMedian_(e));
    if (!(m < HW_FLAG_BASE)) return '';
    why = 'right first time on their earlier homework: median ' + m + '% (' + e.length + ' homework)';
  }
  return 'Finished ' + _hwPartsWords_(cell.n, cell.m, cell.w) + ' within ' + _hwSpanWords_(cell.sm) + ' of the first try (median for this homework: ' +
    _hwSpanWords_(med) + '), ' + (cell.f >= cell.q ? 'all right first time' : Math.round(rft) + '% right first time') + '; ' + why + '.';
}

/* §night (25 Nov 2026): 🌙 and 📱 in ⏱️ Homework habits. Daniel: "students that submit after 11 o'clock and before 6 a.m. …
   they're not sleeping. So I need to have a warning for those students. Make sure that you handle the data that already
   exists"; and for boarders (§boarders), work "after … 9:45 means that they have a second device that they should not have …
   Up until 6 o'clock". Read from every exact moment kept for a homework's stations and sets since it was set (each one's first
   try and first finish: the times cells kept since 1 Oct 2026, so homework done before this change is read the same way), in
   the school's zone:
     🌙  between 23:00 and 06:00, any night;
     📱  a boarder on that night, between 21:45 and 06:00 on a school night: one that begins Sunday to Thursday (Daniel's
         choice, 25 Nov 2026: the boarding rules may differ at weekends).
   Words only, a reason to talk: "worked … at 23:41", never more than the moments say. A moment known only as "at or before" is
   never counted, nor work on a station after its first finish (only first tries and finishes are kept). */
var HW_NIGHT_FROM = 23 * 60, HW_NIGHT_TO = 6 * 60, HW_BOARD_FROM = 21 * 60 + 45;   /* minutes after midnight, the school's zone */
var HW_BOARD_NIGHTS = [0, 1, 2, 3, 4];                                               /* the nights that begin Sunday (0) to Thursday (4) */
var HW_DAY3 = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
/* a moment in the school's zone: minutes after midnight, day of the week (0 Sunday), yyyy-MM-dd. Z keeps each day's offset
   (one formatDate a day; Korea keeps one offset all year) */
function _hwLocal_(ms, Z) {
  var day = Math.floor(ms / 864e5);
  if (!(day in Z)) {
    var m = /^([+-])(\d\d):?(\d\d)$/.exec(String(Utilities.formatDate(new Date(ms), Z.tz || (Z.tz = _tz_()), 'Z')));
    Z[day] = m ? (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3])) * 6e4 : 0;
  }
  var L = new Date(ms + Z[day]);
  return { min: L.getUTCHours() * 60 + L.getUTCMinutes(), dow: L.getUTCDay(), ymd: L.toISOString().slice(0, 10) };
}
/* one cell's moments: n 🌙, d 📱 (board: the pupil's Boarder entry, or null), each oldest first */
function _hwNightOf_(tm, board, Z) {
  var n = [], d = [];
  (tm || []).forEach(function (ms) {
    var L = _hwLocal_(ms, Z);
    if (L.min >= HW_NIGHT_FROM || L.min < HW_NIGHT_TO) n.push(ms);
    if (board && (L.min >= HW_BOARD_FROM || L.min < HW_NIGHT_TO)) {
      var eve = L.min >= HW_BOARD_FROM, night = eve ? L : _hwLocal_(ms - 864e5, Z);   /* after midnight: the night began the day before */
      if (HW_BOARD_NIGHTS.indexOf(night.dow) >= 0 && _boardOn_(board, night.ymd)) d.push(ms);
    }
  });
  return { n: n, d: d };
}
/* "Tue 18 Nov, 23:41", the first three, and how many more */
function _hwNightWords_(list, Z) {
  if (!list.length) return '';
  return list.slice(0, 3).map(function (ms) { return HW_DAY3[_hwLocal_(ms, Z).dow] + ' ' + _hwWhen_(ms); }).join('; ') +
    (list.length > 3 ? ' and ' + (list.length - 3) + ' more' : '');
}

/* The view's whole payload (uiData('habits')), at `now` (ms; the tests pass a fake clock). Read only. Pupils come as
   name and class: no address, no id. */
function _habitsData_(now) {
  now = now || Date.now();
  var man = _hwManifest_(), roster = _studentDirectory_().students, since = now - HW_HABIT_DAYS * 864e5, left = 0, list = [];
  /* no Homework tab: nothing set yet (and none is made here: this view only reads) */
  (_ss_().getSheetByName(T_HOMEWORK) ? _homeworkRows_() : []).forEach(function (hw) {
    if (hw.start && _hwMs_(hw.start) > now) return;                        /* set for a later date: no student has it yet */
    var S = _hwMs_(hw.from || hw.created), D = _hwMs_(hw.due);
    if (!S || !D || D <= S) { left++; return; }                            /* no due time to measure against */
    if (D < since) return;
    hw.S = S; hw.D = D; list.push(hw);
  });
  list.sort(function (a, b) { return a.D - b.D || a.S - b.S; });
  var pupilsFor = {}, need = {}, labIds = [];
  list.forEach(function (hw) {
    var ps = _hwPupils_(hw, roster);
    pupilsFor[hw.id] = ps;
    ps.forEach(function (p) { need[p.email] = 1; });
    hw.tasks.forEach(function (t) { if (labIds.indexOf(t.labId) < 0) labIds.push(t.labId); });
  });
  var index = _hwLabIndex_(labIds, need), extra = _hwTimesIndex_(labIds, need);
  var recorded = Object.keys(extra).some(function (l) {
    return Object.keys(extra[l]).some(function (em) { return Object.keys(extra[l][em].t).length > 0; });
  });
  var ids = _classroomIds_(), base = _hwBaselines_(need), who = {}, order = [], Z = {}, boarders = 0;
  var hwOut = list.map(function (hw, i) {
    var spans = [];
    (pupilsFor[hw.id] || []).forEach(function (p) {
      var cell = _hwHabitCell_(hw, p.email, index, extra, man, ids, now);
      if (!cell) return;
      cell.h = i;
      var nd = _hwNightOf_(cell.tm, p.board || null, Z);   /* the roster's entry has the dates _boardOn_ reads */
      cell.nw = _hwNightWords_(nd.n, Z); cell.dw = _hwNightWords_(nd.d, Z);
      if (!who[p.email]) { who[p.email] = { p: p, cells: [] }; order.push(p.email); if (p.board) boarders++; }
      who[p.email].cells.push(cell);
      if (cell.sm !== null) spans.push(cell.sm);
    });
    hw.med = spans.length >= HW_FLAG_PEERS ? _hwMedian_(spans) : null;
    return { id: hw.id, title: hw.title, who: hw.who, set: _hwWhen_(hw.S), due: _hwWhen_(hw.D), day: _hwDueText_(hw.D),
             med: hw.med === null ? '' : _hwSpanWords_(hw.med), withTimes: spans.length };
  });
  var pupils = order.filter(function (em) { return !_isLeftClass_(who[em].p.cls); }).map(function (em) {   /* LEFT: in no class now */
    var P = who[em], cells = P.cells, b = base[em] || null, flags = [];
    cells.forEach(function (cell, j) {
      var says = _hwHabitFlag_(cell, list[cell.h].med, b, cells.slice(0, j));
      if (says) flags.push({ h: cell.h, says: says });
    });
    return {
      name: P.p.name, cls: P.p.cls,
      base: b ? 'Teacher-marked tests average ' + b.pct + '% (' + b.n + ' paper' + (b.n === 1 ? '' : 's') + ')' : '',
      habit: _hwHabitOf_(cells.filter(function (x) { return x.c !== 'open'; })),
      /* [homework, band, ⏰, checks, right first time, questions, stations, sets, span words, first try, finish, 🌙 words, 📱 words] */
      cells: cells.map(function (x) {
        return [x.h, x.c, x.r, x.k, x.f, x.q, x.n, x.m, x.sm === null ? '' : _hwSpanWords_(x.sm), _hwMomentWords_(x.t), _hwMomentWords_(x.e), x.nw, x.dw];
      }),
      flags: flags
    };
  });
  return {
    generatedAt: new Date(now).toISOString(), recorded: recorded, left: left, manifestOk: !!man.labsOk,
    bands: { early: Math.round(HW_BAND_EARLY * 100), good: Math.round(HW_BAND_GOOD * 100) },
    words: HW_CAT_WORDS,
    habits: HW_HABIT_RULES.map(function (R) { return { say: R.say, when: R.when }; }),
    flagWords: 'Worth a look: a homework finished in under a third of the median time from first try to finish for it, with ' +
      HW_FLAG_RFT + '% or more right first time, by a pupil whose teacher-marked tests average under ' + HW_FLAG_BASE + '% (with no ' +
      'marked test: the median right first time of their earlier homework). A reason to talk with them, never proof of anything.',
    /* §night: the key's words, and how many pupils here are (or were) boarders */
    nightWords: '🌙 worked on this homework between 23:00 and 06:00',
    boardWords: '📱 a boarder worked on this homework between 21:45 and 06:00 on a school night (Sunday to Thursday); boarders hand in their devices at 21:00',
    boarders: boarders,
    homework: hwOut, pupils: pupils
  };
}

/* ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
   §practicals — IB PRACTICALS: HOW EACH PUPIL IS DOING, QUESTION BY QUESTION (11 Oct 2026)

   Daniel: "a live board for IB practicals … I want to do more of these interactive lessons where they practise … at the
   end, if I haven't been able to pay attention to one of the students, at least I see overall how they've been doing …
   how many times they press, the different options, when they get the right answer the first time, what are the
   questions that they are struggling with". Not homework and not a mark: what a pupil did in the lesson.

   An IB practical page on nlcsbiology.com runs labs-shared/practical/lesson.js. Every Check, every choice and every
   ↺ Start again is kept per question, in rounds (round 1 is their first go; Start again opens the next), with the
   number of checks, how the round went (f right at the first check, 1 right after more checks, t tried and not right
   yet, d a written answer done) and the wrong answers given. The page sends it as the labs do (lesson.save: a minute
   after the last change, at once when it is left, and at sign-in; memory labs-save-on-their-own), and only for pupils
   on the Students tab: anyone else leaves no trace. lesson.mine gives a pupil their own record back on another computer.

   One row per pupil per practical in 🔬 Practicals. Records are MERGED, never replaced: within a round the most checks,
   the better result and every wrong answer; rounds by their number. The teacher page's 🔬 Practicals view
   (uiData('practicals') → _practicalsData_) draws a square per question, coloured by the pupil's first round, and the
   questions the class finds hardest with the wrong answers given; its ● Live switch reads again every 30 s while on.
   Each practical publishes data/questions.json (its questions' ids, parts and titles): read here only to name and
   group them, cached on the site's version.txt. The register of practicals is labs-shared/practicals.json:
   PRACTICALS must hold the same ids (tools/status.mjs checks).
   ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════ */
var T_PRACT   = '🔬 Practicals';
var PRACT_TAB = '#0E7490';
var PRACTICALS = [
  /* 29 Oct 2026: the site took the standard name B41-… (Daniel); its id stays, so every pupil's row and record keeps its place */
  { id:'rocky-shore-fieldwork-pract', title:'IB Biology practical: rocky shore fieldwork (B4.1)', url:'https://nlcsbiology.com/B41-rocky-shore-fieldwork-pract' },
  /* 18 Oct 2026: 15 minutes of microscopy skills before the A2.2 microscopy assessment */
  { id:'A22-microscopy-skills-pract', title:'IB Biology practical: microscopy skills (A2.2.2)', url:'https://nlcsbiology.com/A22-microscopy-skills-pract' },
  /* 15 Oct 2026: the first KS3 practical (Year 7). Daniel: "for now, I don't want to mix IGCSE and IB": KS3 practicals live here,
     beside the IB ones, until they get a home of their own. */
  { id:'ks3-separating-mixtures-pract', title:'Y7 Chemistry practical: separating mixtures', url:'https://nlcsbiology.com/ks3-separating-mixtures-pract' },
  /* 25 Oct 2026: the Year 7 Chemistry revision page (a revision booklet with checks), on the
     same board as the KS3 practicals. Every title: year (or IB), subject and kind first, then the topics (Daniel, 25 Oct 2026). */
  { id:'ks3-y7-chemistry-revision', title:'Y7 Chemistry revision: states of matter, atoms and mixtures', url:'https://nlcsbiology.com/ks3-y7-chemistry-revision' },
  /* 4 Nov 2026: the Year 7 cell game (make amylase and release it); its finished places are squares of kind task, as the
     separating-mixtures benches are */
  { id:'ks3-y7-cell-organelles', title:'Y7 Biology practical: cell structures and organelles', url:'https://nlcsbiology.com/ks3-y7-cell-organelles',
    /* 16 Nov 2026: its final check (squares fc-…) shows each pupil the right answers once a teacher releases them (§review) */
    review:'fc-', reviewTitle:'Final check' }
];
var PRACT_COLS = [
  { h:'Name', w:200, note:'From the Students tab. A student appears here the first time a practical page saves their work.' },
  { h:'Class', w:80, align:'center', note:'From the Students tab, as it was at their last save.' },
  { h:'Practical', w:190, note:'The practical (IB or KS3) this row is for: one row per student per practical.' },
  { h:'Questions tried', w:130, align:'center', fmt:'0', group:true, note:'Questions they have checked at least once, in any round. Quadrats and other data entries are not counted here: the teacher page shows them.' },
  { h:'Right first time', w:130, align:'center', fmt:'0', group:true, note:'Of those, the questions right at the first check of their first round.' },
  { h:'Checks', w:90, align:'center', fmt:'0', group:true, note:'Every press of Check and every choice made, in every round. ↺ Start again keeps them.' },
  { h:'Struggled with', w:380, note:'Up to three questions they found hardest: not right at the first check of their first round, most checks first.' },
  { h:'Last saved', w:132, fmt:'dd MMM, HH:mm', note:'When the practical page last saved their work.' },
  { h:'Saves', w:70, align:'center', fmt:'0', note:'How many saves have arrived from the page.' },
  { h:'School email', w:230, hide:true, note:'What ties this row to the student. Do not edit.' },
  { h:'Practical id', w:200, hide:true, note:'The practical page this row belongs to. Do not edit.' },
  { h:'Record', w:200, hide:true,
    note:'Every question they have checked, round by round: checks, how the round went and the wrong answers they gave. Written by the page; the teacher page reads it. Do not edit.' }
];
var PR_LAST = 8, PR_SAVES = 9, PR_EMAIL = 10, PR_ID = 11, PR_REC = 12;
var PR_QID = /^[a-z0-9][a-z0-9-]{0,47}$/;
var PR_ROUNDS = 6;            /* rounds kept per question: the first and the newest five; older ones only add their checks */
var PR_WRONG = 6;             /* wrong answers kept per round, the most given first */

function _practicalById_(id) {
  for (var i = 0; i < PRACTICALS.length; i++) if (PRACTICALS[i].id === id) return PRACTICALS[i];
  return null;
}
function _practicalsSheet_() {
  var ss = _ss_(), sh = ss.getSheetByName(T_PRACT);
  if (!sh) {
    sh = ss.insertSheet(T_PRACT);
    sh.getRange(1, 1, 1, PRACT_COLS.length).setValues([PRACT_COLS.map(function (c) { return c.h; })]);
    _dress2_(sh, PRACT_COLS, { tab: PRACT_TAB, freezeCols: 2 });
  }
  return _colsReady_(sh, PRACT_COLS, PR_REC, 'PRCOLS');
}

/* A practical's own list of questions (public, nothing personal): { v, parts:[{n,title}], questions:[{id, part, title,
   kind, group?, gaps?, opts?}] }. Cached on the site's publish stamp, as the Write-Up Lab's parts are. */
function _practicalManifest_(p) {
  var base = String(p.url).replace(/\/+$/, ''), cache = null, tag = 'PR_' + p.id.replace(/[^a-z0-9]/g, '').slice(0, 40);
  try { cache = CacheService.getScriptCache(); } catch (e) {}
  var stamp = cache ? (cache.get(tag + '_STAMP') || '') : '';
  if (!stamp) {
    try {
      var vr = UrlFetchApp.fetch(base + '/version.txt', { muteHttpExceptions:true, followRedirects:true });
      if (vr.getResponseCode() === 200) stamp = String(vr.getContentText()).trim().slice(0, 20);
    } catch (e) {}
    if (cache && stamp) { try { cache.put(tag + '_STAMP', stamp, 600); } catch (e) {} }
  }
  var KEY = tag + '_Q_' + (stamp || 'none');
  if (cache) { var hit = cache.get(KEY); if (hit) { try { return JSON.parse(hit); } catch (e) {} } }
  var txt = '';
  try {
    var res = UrlFetchApp.fetch(base + '/data/questions.json', { muteHttpExceptions:true, followRedirects:true });
    if (res.getResponseCode() !== 200) return null;
    txt = res.getContentText();
  } catch (e) { return null; }
  var m = null; try { m = JSON.parse(txt); } catch (e) { return null; }
  if (!m || !m.questions || !m.questions.length) return null;
  if (cache && txt.length < 95000) { try { cache.put(KEY, txt, 21600); } catch (e) {} }
  return m;
}

/* ── one question's record: { r: [ { n, c, s, w, a, z, e? } … ], f, mc } ─────────────────────────────────────────────
   n the round (1 = their first go), c its checks, s how it went (f · 1 · t · d, or '' with nothing checked), w the wrong
   answers given { answer: times }, a and z its first and last moments (seconds), e the round was closed by Start again.
   f and mc: the last round folded away (rounds older than the newest five, round 1 apart) and the checks they held. */
var PR_RANK = { '': 0, t: 1, '1': 2, f: 3, d: 3 };
function _prRound_(x) {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return null;
  var n = Math.floor(Number(x.n) || 0);
  if (n < 1 || n > 9999) return null;
  var s = String(x.s == null ? '' : x.s); if (!/^[ft1d]$/.test(s)) s = '';
  var w = {};
  if (x.w && typeof x.w === 'object' && !Array.isArray(x.w)) {
    Object.keys(x.w).slice(0, 40).forEach(function (k) {
      var kk = String(k).replace(/[\u0000-\u001f\u2028\u2029]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 48);
      if (!kk) return;
      w[kk] = Math.max(w[kk] || 0, Math.max(1, Math.min(999, Math.floor(Number(x.w[k]) || 1))));
    });
  }
  var r = { n: n, c: Math.max(0, Math.min(9999, Math.floor(Number(x.c) || 0))), s: s, w: _prTopWrong_(w),
            a: Math.max(0, Math.floor(Number(x.a) || 0)), z: Math.max(0, Math.floor(Number(x.z) || 0)) };
  if (x.e) r.e = 1;
  return r;
}
function _prTopWrong_(w) {
  var keys = Object.keys(w).sort(function (a, b) { return w[b] - w[a] || (a < b ? -1 : 1); }).slice(0, PR_WRONG), out = {};
  keys.forEach(function (k) { out[k] = w[k]; });
  return out;
}
function _prQ_(x) {
  if (!x || typeof x !== 'object' || Array.isArray(x) || !Array.isArray(x.r)) return null;
  var by = {};
  x.r.slice(0, 40).forEach(function (y) { var r = _prRound_(y); if (r) by[r.n] = by[r.n] ? _prMergeRound_(by[r.n], r) : r; });
  var q = { r: _prSorted_(by), f: Math.max(0, Math.min(9999, Math.floor(Number(x.f) || 0))),
            mc: Math.max(0, Math.min(99999, Math.floor(Number(x.mc) || 0))) };
  q.r = q.r.filter(function (r) { return r.n === 1 || r.n > q.f; });
  return q.r.length ? _prFold_(q) : null;
}
function _prSorted_(by) { return Object.keys(by).map(Number).sort(function (a, b) { return a - b; }).map(function (n) { return by[n]; }); }
function _prMergeRound_(a, b) {
  var w = {}, k;
  for (k in a.w) w[k] = a.w[k];
  for (k in b.w) w[k] = Math.max(w[k] || 0, b.w[k]);
  var r = { n: a.n, c: Math.max(a.c, b.c), s: PR_RANK[b.s] > PR_RANK[a.s] ? b.s : a.s, w: _prTopWrong_(w),
            a: a.a && b.a ? Math.min(a.a, b.a) : (a.a || b.a), z: Math.max(a.z, b.z) };
  if (a.e || b.e) r.e = 1;
  return r;
}
/* Rounds past the newest five (round 1 always stays) are folded away: f is the last round folded, mc their checks. */
function _prFold_(q) {
  var first = q.r.length && q.r[0].n === 1 ? 1 : 0, keep = PR_ROUNDS - first;
  while (q.r.length - first > keep) { var gone = q.r.splice(first, 1)[0]; q.f = Math.max(q.f, gone.n); q.mc += gone.c; }
  return q;
}
/* Two copies of one question's record: every round by its number, the better of each, nothing ever goes down. A round
   one copy has folded away stays folded (its checks are in mc). */
function _prMergeQ_(a, b) {
  if (!a) return b; if (!b) return a;
  var by = {};
  a.r.concat(b.r).forEach(function (r) { by[r.n] = by[r.n] ? _prMergeRound_(by[r.n], r) : r; });
  var q = { r: _prSorted_(by), f: Math.max(a.f, b.f), mc: Math.max(a.mc, b.mc) };
  q.r = q.r.filter(function (r) { return r.n === 1 || r.n > q.f; });
  return _prFold_(q);
}
/* A record from a page or from the sheet: { <question id>: question record }, cleaned. */
function _prParse_(v) {
  var o = v;
  if (typeof v === 'string' || v == null) { try { o = JSON.parse(String(v || '') || '{}'); } catch (e) { o = null; } }
  var out = {};
  if (!o || typeof o !== 'object' || Array.isArray(o)) return out;
  Object.keys(o).slice(0, 400).forEach(function (k) { if (!PR_QID.test(k)) return; var q = _prQ_(o[k]); if (q) out[k] = q; });
  return out;
}
/* What goes in the Record cell. A cell holds 50,000 characters: when a record grows near that, the wrong answers of
   the oldest rounds go first, then those of round 1 (the counts and results always stay). */
function _prText_(rec) {
  var txt = JSON.stringify(rec);
  if (txt.length <= 45000) return txt;
  Object.keys(rec).forEach(function (k) { rec[k].r.forEach(function (r, i) { if (i < rec[k].r.length - 1) r.w = {}; }); });
  txt = JSON.stringify(rec);
  if (txt.length <= 45000) return txt;
  Object.keys(rec).forEach(function (k) { rec[k].r.forEach(function (r) { r.w = {}; }); });
  return JSON.stringify(rec);
}
/* The columns a teacher reads, worked out from the record (quadrats and other data entries, `group` in the practical's
   list, are left out of the counts: the teacher page shows them as a group). */
function _prSummary_(rec, man) {
  var meta = {};
  if (man && man.questions) man.questions.forEach(function (q) { if (q && q.id) meta[q.id] = q; });
  var tried = 0, first = 0, checks = 0, hard = [];
  Object.keys(rec).forEach(function (id) {
    var q = rec[id], c = q.mc || 0, any = false;
    q.r.forEach(function (r) { c += r.c; if (r.c > 0 || r.s) any = true; });
    checks += c;
    if (!any || (meta[id] && meta[id].group)) return;
    tried++;
    var r1 = q.r[0] && q.r[0].n === 1 ? q.r[0] : null;
    if (r1 && r1.s === 'f') first++;
    else if (r1 && r1.s !== 'd' && r1.c > 0) hard.push([id, c]);
  });
  hard.sort(function (a, b) { return b[1] - a[1] || (a[0] < b[0] ? -1 : 1); });
  return { tried: tried, first: first, checks: checks,
           hard: hard.slice(0, 3).map(function (h) { return ((meta[h[0]] && meta[h[0]].title) || h[0]) + ' (' + h[1] + ' check' + (h[1] === 1 ? '' : 's') + ')'; }).join('; ') };
}
function _prRowFor_(sh, email, p, student) {
  var last = sh.getLastRow();
  if (last > 1) {
    var col = sh.getRange(2, PR_EMAIL, last - 1, 2).getValues();
    for (var i = 0; i < col.length; i++) if (_cleanEmail_(col[i][0]) === email && String(col[i][1]) === p.id) return i + 2;
  }
  var row = new Array(PRACT_COLS.length).fill('');
  row[0] = student.name; row[1] = student.cls; row[2] = p.title; row[PR_EMAIL - 1] = email; row[PR_ID - 1] = p.id; row[PR_REC - 1] = '{}';
  _room_(sh, last + 1);
  sh.getRange(last + 1, 1, 1, PRACT_COLS.length).setValues([row]);
  return last + 1;
}

/* lesson.save — { token | pass, id: <practical>, q: { <question id>: record } }. */
function _lessonSave_(d) {
  if (!_clientId_()) return _json_({ ok:false, why:'sign-in is not set up' });
  var p = _practicalById_(String(d.id || ''));
  if (!p) return _json_({ ok:false, why:'unknown practical' });
  var who = _whoSaving_(d);
  if (!who) return _json_({ ok:false, why:'not signed in' });
  var student = _studentOf_(who.email), readAt = Date.now();
  /* the rule every save follows: somebody not on the roster leaves no trace here at all */
  if (!student) return _json_({ ok:false, why:'not on your teacher’s class list (' + who.email + ')' });
  if (d.q && typeof d.q === 'object' && Object.keys(d.q).length > 400) return _json_({ ok:false, why:'too much at once' });
  var inc = _prParse_(d.q), man = null;
  try { man = _practicalManifest_(p); } catch (eM) { man = null; }
  if (man) {                                          /* a question the practical does not have is not kept */
    var known = {}; man.questions.forEach(function (q) { if (q && q.id) known[q.id] = 1; });
    Object.keys(inc).forEach(function (id) { if (!known[id]) delete inc[id]; });
  }
  var ids = Object.keys(inc);
  if (!ids.length) return _json_({ ok:true, saved:0 });
  var lock = LockService.getScriptLock();
  try { lock.waitLock(8000); } catch (e) { return _json_({ ok:false, why:'busy — it will try again' }); }
  try {
    student = _freshStudent_(who.email, student, readAt);   /* a Move or Left done while this save waited for the lock */
    var sh = _practicalsSheet_(), r = _prRowFor_(sh, who.email, p, student);
    var row = sh.getRange(r, 1, 1, PRACT_COLS.length).getValues()[0];
    var kept = _prParse_(row[PR_REC - 1]);
    ids.forEach(function (id) { kept[id] = _prMergeQ_(kept[id] || null, inc[id]); });
    var txt = _prText_(kept), sum = _prSummary_(kept, man);
    sh.getRange(r, 1, 1, PRACT_COLS.length).setValues([[
      student.name, student.cls, p.title, sum.tried, sum.first, sum.checks, _plain_(sum.hard),
      new Date(), (Number(row[PR_SAVES - 1]) || 0) + 1, who.email, p.id, txt
    ]]);
    _dressRows_(sh, PRACT_COLS, r, 1);                 /* so a row written between tidy-ups still reads properly */
    SpreadsheetApp.flush();
    return _json_({ ok:true, saved: ids.length });
  } finally { lock.releaseLock(); }
}

/* lesson.mine — their own record of one practical back (another computer, a cleared browser), and, for a teacher,
   the way to the board. Read only. */
function _lessonMine_(d) {
  if (!_clientId_()) return _json_({ ok:false, why:'sign-in is not set up' });
  var p = _practicalById_(String(d.id || ''));
  if (!p) return _json_({ ok:false, why:'unknown practical' });
  var who = _whoSaving_(d);
  if (!who) return _json_({ ok:false, why:'not signed in' });
  var out = { ok:true, name: who.name || '', onList:false, cls:'', q:{} };
  /* the way to the teacher page only for Google's own sign-in, never for a pass */
  if (!who.viaPass && _isTeacher_(who.email)) { out.teacher = true; out.teacherPage = _practicalsTeacherUrl_(); }
  /* a teacher (Google's own sign-in) may open the answers of a test part at any time, to go through them with a class */
  if (out.teacher) { var tk = _reviewKeyFor_(p, null, null); if (tk) out.review = tk; }
  var student = _studentOf_(who.email);
  if (!student) return _json_(out);                    /* nothing, to anyone not on the roster */
  out.onList = true; out.cls = student.cls;
  var sh = _ss_().getSheetByName(T_PRACT);
  if (sh && sh.getLastRow() >= 2) {
    var n = sh.getLastRow() - 1, v = sh.getRange(2, PR_EMAIL, n, PR_REC - PR_EMAIL + 1).getValues();
    for (var i = 0; i < n; i++) {
      if (_cleanEmail_(v[i][0]) === who.email && String(v[i][1]) === p.id) { out.q = _prParse_(v[i][PR_REC - PR_EMAIL]); break; }
    }
  }
  if (!out.review) { var rk = _reviewKeyFor_(p, { email: who.email, cls: student.cls }, out.q); if (rk) out.review = rk; }
  return _json_(out);
}

/* ══ §review — A TEST'S ANSWERS, SHOWN WHEN THE TEACHER RELEASES THEM (16 Nov 2026) ══
   Daniel, 16 Nov 2026, of the Y7 cell game's final check: after it a pupil sees the score and which questions were not
   right, and "I like that … Until … everyone is not done, or I individually press release feedback, they cannot actually
   see which one was right … because then it allows me to have time to go through all of the questions as a class … it
   should be done as a release, whole release of the class, but I could also release it one by one". Then each pupil
   sees every question with their answer, the right answer, why, and where the game teaches it.
   The answers are in the practical's page, locked (AES-256-GCM: its js/final-review.js, written by its
   tools/make-final.mjs). This script keeps the key (Script Property REVIEW_KEYS, { <practical>: key }, typed once on
   the teacher page by the owner; never in this file, which is public) and who is released (REVIEW_REL_<practical>:
   { cls:[…], em:[…] }). lesson.mine gives the key (`review`) to:
     - a teacher signed in with Google's own sign-in (to go through the questions with a class), at any time;
     - a pupil on the class list whose class, or who, is released, and who has FINISHED (their record has a square of the
       test, `review` its prefix, other than <prefix>begin): never to one who has not sat it yet.
   A practical opts in with `review` (and `reviewTitle`) in PRACTICALS. Proof: gastest "— 🔬 a test's answers —",
   tools/teacher-practicals.mjs (the buttons), the game's tools/review-check.mjs (what a pupil sees). */
var REVIEW_KEYS = 'REVIEW_KEYS', REVIEW_REL = 'REVIEW_REL_', REVIEW_KEY_RX = /^[A-Za-z0-9_-]{43}$/;
function _reviewKeys_() {
  try { var k = JSON.parse(PropertiesService.getScriptProperties().getProperty(REVIEW_KEYS) || '{}'); return k && typeof k === 'object' ? k : {}; }
  catch (e) { return {}; }
}
function _reviewRel_(id) {
  var r = null;
  try { r = JSON.parse(PropertiesService.getScriptProperties().getProperty(REVIEW_REL + id) || 'null'); } catch (e) { r = null; }
  r = r && typeof r === 'object' ? r : {};
  return { cls: Array.isArray(r.cls) ? r.cls.map(String) : [], em: Array.isArray(r.em) ? r.em.map(_cleanEmail_) : [] };
}
/* finished: a square of the test in their record with at least one round (the test's start square does not count) */
function _reviewFinished_(p, q) {
  var pre = p.review;
  return Object.keys(q || {}).some(function (id) {
    return id.indexOf(pre) === 0 && id !== pre + 'begin' && q[id] && Array.isArray(q[id].r) && q[id].r.length > 0;
  });
}
/* the key for this caller, or '': pupil null = a teacher */
function _reviewKeyFor_(p, pupil, q) {
  if (!p || !p.review) return '';
  var key = _reviewKeys_()[p.id];
  if (!key || !REVIEW_KEY_RX.test(key)) return '';
  if (!pupil) return key;
  var rel = _reviewRel_(p.id);
  var on = (pupil.cls && rel.cls.indexOf(String(pupil.cls)) >= 0) || rel.em.indexOf(_cleanEmail_(pupil.email)) >= 0;
  return on && _reviewFinished_(p, q) ? key : '';
}
/* for the teacher page: per practical with a test, whether its key is set, and who is released */
function _reviewState_() {
  var keys = _reviewKeys_(), out = {};
  PRACTICALS.forEach(function (p) {
    if (!p.review) return;
    var r = _reviewRel_(p.id);
    out[p.id] = { title: p.reviewTitle || 'The test', key: !!(keys[p.id] && REVIEW_KEY_RX.test(keys[p.id])), cls: r.cls, em: r.em };
  });
  return out;
}
/* the teacher page: show the answers to a class or one pupil (on), or stop showing them (on false) */
function practicalReview(d) {
  var who = _hwCaller_();
  if (!who) return { ok:false, why:'Not allowed.' };
  d = d || {};
  var p = _practicalById_(String(d.id || ''));
  if (!p || !p.review) return { ok:false, why:'This practical has no test answers to show.' };
  var cls = String(d.cls || '').trim().slice(0, 40), em = _cleanEmail_(d.email || ''), on = d.on !== false;
  if (!cls && !em) return { ok:false, why:'Choose a class or a pupil.' };
  if (em && !/@/.test(em)) return { ok:false, why:'That is not a school email.' };
  var lock = LockService.getScriptLock();
  try { lock.waitLock(10000); } catch (e) { return { ok:false, why:'Busy — try again in a moment.' }; }
  try {
    var r = _reviewRel_(p.id);
    var put = function (list, x) { var i = list.indexOf(x); if (on && i < 0) list.push(x); if (!on && i >= 0) list.splice(i, 1); };
    if (cls) put(r.cls, cls);
    if (em) put(r.em, em);
    PropertiesService.getScriptProperties().setProperty(REVIEW_REL + p.id, JSON.stringify(r));
  } finally { lock.releaseLock(); }
  return { ok:true, review: _reviewState_() };
}
/* the teacher page: the key, once (the owner only: it opens every answer of the test) */
function practicalReviewKey(d) {
  var who = _hwCaller_();
  if (!who) return { ok:false, why:'Not allowed.' };
  if (who !== _owner_()) return { ok:false, why:'Only the owner of this script can set the key.' };
  d = d || {};
  var p = _practicalById_(String(d.id || ''));
  if (!p || !p.review) return { ok:false, why:'This practical has no test answers to show.' };
  var key = String(d.key || '').trim();
  if (!REVIEW_KEY_RX.test(key)) return { ok:false, why:'That is not the key: it is 43 letters, numbers, - and _ (the file tools/final-review.key).' };
  var keys = _reviewKeys_(); keys[p.id] = key;
  PropertiesService.getScriptProperties().setProperty(REVIEW_KEYS, JSON.stringify(keys));
  return { ok:true, review: _reviewState_() };
}
function _practicalsTeacherUrl_() {
  var u = _teacherPageUrl_();
  return u ? String(u).replace(/[?#].*$/, '') + '?page=practicals' : '';
}

/* The teacher page's 🔬 Practicals view: every practical with its question list, the roster (not the pupils who have
   left), and every pupil's record. Read only. */
function _practicalsData_(now) {
  var dir = _studentDirectory_(now), rec = {};
  var sh = _ss_().getSheetByName(T_PRACT);
  if (sh && sh.getLastRow() >= 2) {
    var n = sh.getLastRow() - 1, v = sh.getRange(2, 1, n, Math.min(PR_REC, sh.getMaxColumns())).getValues();
    for (var i = 0; i < n; i++) {
      var em = _cleanEmail_(v[i][PR_EMAIL - 1]), id = String(v[i][PR_ID - 1] || '');
      if (!em || !_practicalById_(id)) continue;
      (rec[id] = rec[id] || {})[em] = { at: v[i][PR_LAST - 1] ? new Date(v[i][PR_LAST - 1]).toISOString() : null,
                                        saves: Number(v[i][PR_SAVES - 1]) || 0, q: _prParse_(v[i][PR_REC - 1]) };
    }
  }
  return {
    generatedAt: new Date().toISOString(),
    practicals: PRACTICALS.map(function (p) {
      var m = null; try { m = _practicalManifest_(p); } catch (e) { m = null; }
      return { id: p.id, title: p.title, url: p.url, ok: !!m, parts: m && m.parts ? m.parts : [], groups: m && m.groups ? m.groups : [],
               questions: m ? m.questions.filter(function (q) { return q && q.id && PR_QID.test(q.id); }) : [], review: p.review || '' };
    }),
    review: _reviewState_(),                           /* §review: the test answers' key set, and who sees them */
    students: dir.students.filter(function (s) { return !_isLeftClass_(s.cls); })
                .map(function (s) { return { name: s.name, cls: s.cls, email: s.email }; }),
    classes: dir.classes, rec: rec
  };
}

/* ═══════════════════════════════════════════════════════════════════════════
   🔐 MODEL PAGES (14 Nov 2026, Daniel: once a pupil opens the link, "they have a period of 24 hours to explore
   everything, take notes … They cannot come back"; no extra cost, with the system he has). A private teaching page
   (today: the ecology model mini IA, which uses the class's own shore data) opens at
   nlcsbiology.com/biology-hub/model.html?p=<page>, a page that holds nothing itself. After a Google sign-in it asks
   here (`model.open`). This script checks the account, notes the pupil's first visit, and sends the page only inside
   their hours. The page's content is a gzip file in Daniel's own Drive (made by the model's _build/gate.py), never in
   this script or on GitHub, which are both public; its link goes in the 🔐 Model pages tab.
     - A pupil gets in if the tab's Who cell names their class (as the Students tab writes it) or their school email.
     - Their hours start only when they press Start (`start` in the request): a pupil already signed in on the site who
       opens the link just to look is told the rules and starts nothing (`not started`).
     - From that first visit they have Hours per pupil (24), plus any Extra hours a teacher types on their row of
       🔐 Model page visits. Then the page tells them their time is over; it never opens for them again.
     - Closes for everyone: 21 days after the page was last opened for a class or given more time on the teacher page
       (or, opened by hand in the tab, 21 days after the first pupil's Start). A teacher may change the
       date, or type never.
     - A teacher (_isTeacher_) always gets in, with no clock, and leaves no row.
   Only Google's own sign-in opens it (_whoIs_), never this script's 30-day pass. The page sends `model.flag` now and
   then with the keys and actions it blocked (copy, paste, print, Shift and Command together…): added up on the pupil's
   row for the teacher, never a reason to refuse. Proof: gastest "— 🔐 model pages —". */
var T_MODEL = '🔐 Model pages', T_MODEL_VISITS = '🔐 Model page visits';
var MODEL_PAGES = { 'eco-mini-ia': 'Ecology mini IA, step by step' };   /* the page's name on the hub card and the teacher page (14 Nov 2026: not "in R"; it teaches the analysis and the write-up) */
var MODEL_HOURS = 24, MODEL_CLOSE_DAYS = 21, MODEL_MAX_HOURS = 720, MODEL_MAX_DAYS = 120;   /* the defaults a teacher can change per class on the teacher page */
var MODEL_FLAGS = ['screen-keys', 'copy', 'paste', 'print', 'save', 'dev-tools', 'right-click'];
var MODEL_HEAD = [
  ['Page', 'The page’s name in its address: nlcsbiology.com/biology-hub/model.html?p=<this name>. Do not edit.'],
  ['Title', 'What the page is.'],
  ['Drive file (paste its link)', 'The Drive link of the page’s file (eco-mini-ia.model.gz), made by _build/gate.py in the model’s folder. Keep the file private: this script reads it as you. Replace the file in Drive (Manage versions) to update the page; the link stays the same.'],
  ['Who (classes or school emails)', 'Who may open it: classes as the Students tab writes them (for example 12IB) and/or school emails, separated by commas. Teachers on the 👩‍🏫 Teachers tab can always open it, with no time limit. Empty: only teachers. Easier: the teacher page, 📘 Mini IA models for students (Open for a class, Close, Another 24 hours). If you type here instead, open the teacher page once so the pupils’ hub cards follow (within 2 minutes).'],
  ['Hours per pupil', 'How long each pupil can read the page, counted from their first visit. 24 = one day.'],
  ['Closes for everyone', 'After this, nobody but a teacher can open the page. Written by the script: 21 days after the page was last opened for a class or given more time on the teacher page (📘 Mini IA models for students). Change the date to close it sooner or later, or type never.'],
  ['First pupil opened', 'When the first pupil opened the page. Written by the script.'],
  ['Classes: hours and open until', 'Written by the teacher page (📘 Mini IA models for students) for each class it opened: the hours each pupil of that class gets, and when the class can no longer start. Change them there, not here.']
];
var MODEL_VISIT_HEAD = [
  ['Page', 'The page (its name in 🔐 Model pages). Do not edit.'],
  ['School email', 'What ties this row to the pupil. Do not edit.'],
  ['Name', 'From the Students tab.'],
  ['Class', 'From the Students tab.'],
  ['First opened', 'Their hours count from here. Delete the row to give the pupil a fresh start.'],
  ['Last opened', 'The last time the page was sent to them.'],
  ['Opens', 'How many times the page was sent to them.'],
  ['Extra hours', 'Type a number to give this pupil more time (for example 2), or a negative number for less.'],
  ['Blocked', 'What the page blocked while they read it. screen-keys = the keys that take a picture of the screen (Shift and Command (⌘) held together on a Mac, the Windows key with Shift, or Print Screen); the page hides itself while they are pressed. copy; paste; print; save; dev-tools = the keys that open the developer tools; right-click.']
];
function _modelNotes_(sh, head) {
  try { sh.getRange(1, 1, 1, head.length).setValues([head.map(function (h) { return h[0]; })]).setNotes([head.map(function (h) { return h[1]; })]); } catch (e) {}
}
/* each open class's own hours and closing date (14 Nov 2026, Daniel: "Each teacher could decide how long … easy to edit"):
   the 8th column, JSON { CLASSKEY: { cls, h, until } }; a pupil of that class reads h hours from Start and cannot start
   after until (their hours also end there). A pupil named by email, or a class typed in Who by hand, has the page's own
   Hours per pupil and Closes for everyone. */
function _modelCfg_(cell) { try { var o = JSON.parse(String(cell || '') || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } }
function _modelFor_(set, cls) {
  var never = /never/i.test(String(set[5] || '')), closes = never ? 0 : _hwMs_(set[5]);
  var hours = Number(set[4]) > 0 ? Number(set[4]) : MODEL_HOURS, c = cls ? _modelCfg_(set[7])[_modelKey_(cls)] : null;
  if (c) {
    if (Number(c.h) > 0) hours = Number(c.h);
    if (Number(c.until) > 0) { closes = closes ? Math.min(closes, Number(c.until)) : Number(c.until); never = false; }
  }
  return { hours: hours, closes: closes, never: never };
}
function _modelTab_(name, head) {
  var sh = _ss_().getSheetByName(name);
  if (sh) return sh;
  sh = _ss_().insertSheet(name);
  sh.getRange(1, 1, 1, head.length).setValues([head.map(function (h) { return h[0]; })])
    .setNotes([head.map(function (h) { return h[1]; })]);
  try { sh.setFrozenRows(1); } catch (e) {}
  return sh;
}
/* the page's row of 🔐 Model pages, made with its defaults the first time the page is asked for (under the lock) */
function _modelSettings_(page) {
  var sh = _modelTab_(T_MODEL, MODEL_HEAD), n = MODEL_HEAD.length, last = sh.getLastRow();
  var rows = last >= 2 ? sh.getRange(2, 1, last - 1, n).getValues() : [];
  for (var i = 0; i < rows.length; i++) if (String(rows[i][0]).trim() === page) return { sh: sh, row: i + 2, v: rows[i] };
  var v = [page, MODEL_PAGES[page], '', '', MODEL_HOURS, '', '', ''];
  sh.appendRow(v);
  return { sh: sh, row: sh.getLastRow(), v: v };
}
/* the Who cell: classes (spaces and case ignored) and school emails, separated by commas, semicolons or new lines */
function _modelWhoOk_(who, email, student) {
  var parts = String(who || '').split(/[,;\n]+/);
  for (var i = 0; i < parts.length; i++) {
    var p = parts[i].trim();
    if (!p) continue;
    if (p.indexOf('@') > 0) {
      if (p.split(/\s+/).some(function (x) { return _cleanEmail_(x) === email; })) return true;
    } else if (student && student.cls && p.replace(/\s+/g, '').toUpperCase() === String(student.cls).replace(/\s+/g, '').toUpperCase()) return true;
  }
  return false;
}
function _modelFileId_(ref) { var m = String(ref || '').match(/[-\w]{25,}/); return m ? m[0] : ''; }
/* the page's file from Drive, as it is (already gzip: the page unpacks it), checked to be a gzip */
function _modelFile_(ref) {
  var id = _modelFileId_(ref), bytes = null;
  if (!id) return { ok:false, why:'not set up' };
  try { bytes = DriveApp.getFileById(id).getBlob().getBytes(); }
  catch (e) { return { ok:false, why:'not set up: the Drive file cannot be read' }; }
  if (!bytes || bytes.length < 20 || (bytes[0] & 255) !== 31 || (bytes[1] & 255) !== 139)
    return { ok:false, why:'not set up: the Drive file is not a built page' };
  return { ok:true, b64: Utilities.base64Encode(bytes) };
}
function _modelRowOf_(V, page, email) {
  var last = V.getLastRow();
  if (last < 2) return { at: 0, v: null };
  var all = V.getRange(2, 1, last - 1, MODEL_VISIT_HEAD.length).getValues();
  for (var i = 0; i < all.length; i++) if (String(all[i][0]).trim() === page && _cleanEmail_(all[i][1]) === email) return { at: i + 2, v: all[i] };
  return { at: 0, v: null };
}
function _modelOpen_(d) {
  var page = String(d.page || '');
  if (!Object.prototype.hasOwnProperty.call(MODEL_PAGES, page)) return _json_({ ok:false, why:'no such page' });
  if (!_clientId_()) return _json_({ ok:false, why:'sign-in is not set up' });
  var who = _whoIs_(String(d.token || ''));
  if (!who || !who.email) return _json_({ ok:false, why:'not signed in' });
  var email = who.email, teacher = _isTeacher_(email), student = teacher ? null : _studentOf_(email);
  var name = (student && student.name) || who.name || email, now = Date.now(), ends = 0, first = 0, ref = '';
  var lock = LockService.getScriptLock();
  try { lock.waitLock(20000); } catch (e) { return _json_({ ok:false, why:'busy' }); }
  try {
    var S = _modelSettings_(page), set = S.v;
    ref = String(set[2] || '');
    if (!teacher) {
      if (!_modelWhoOk_(set[3], email, student)) return _json_({ ok:false, why:'not on the list', email: email });
      if (!_modelFileId_(ref)) return _json_({ ok:false, why:'not set up' });
      var F = _modelFor_(set, student && _modelWhoParse_(set[3]).classes.some(function (c) { return _modelKey_(c) === _modelKey_(student.cls); }) ? student.cls : '');
      var never = F.never, closes = F.closes, hours = F.hours;
      var V = _modelTab_(T_MODEL_VISITS, MODEL_VISIT_HEAD), R = _modelRowOf_(V, page, email);
      if (!R.v) {
        if (closes && now >= closes) return _json_({ ok:false, why:'closed', closes: closes });
        if (d.start !== true) return _json_({ ok:false, why:'not started', hours: hours, closes: closes, now: now, email: email });
        if (!closes && !never) { closes = now + MODEL_CLOSE_DAYS * 864e5; S.sh.getRange(S.row, 6, 1, 2).setValues([[new Date(closes), set[6] || new Date(now)]]); }
        V.appendRow([page, email, name, student ? student.cls : '', new Date(now), new Date(now), 0, '', '']);
        R = _modelRowOf_(V, page, email);
        _modelStateDrop_();                                  /* the hub's card now says their hours */
      }
      first = _hwMs_(R.v[4]) || now;
      var extra = Number(R.v[7]) || 0;
      ends = first + (hours + extra) * 3600e3;
      if (closes && closes < ends) ends = closes;
      if (now >= ends) return _json_({ ok:false, why: (closes && now >= closes) ? 'closed' : 'time is up', ends: ends, first: first, now: now });
      V.getRange(R.at, 6, 1, 2).setValues([[new Date(now), (Number(R.v[6]) || 0) + 1]]);
    } else if (!_modelFileId_(ref)) return _json_({ ok:false, why:'not set up', teacher:true });
  } finally { lock.releaseLock(); }
  var got = _modelFile_(ref);                                /* outside the lock: Drive can be slow */
  if (!got.ok) return _json_({ ok:false, why: got.why, teacher: teacher });
  return _json_({ ok:true, page: page, data: got.b64, teacher: teacher, name: name, email: email, now: now, first: first, ends: ends, hours: teacher ? 0 : hours });
}
/* the blocked keys and actions, added to the pupil's row (a teacher has none, so nothing is kept) */
function _modelFlagParse_(s) {
  var o = {}, m, re = /([a-z-]+) (\d+)/g;
  while ((m = re.exec(String(s || '')))) o[m[1]] = Number(m[2]);
  return o;
}
function _modelFlag_(d) {
  var page = String(d.page || '');
  if (!Object.prototype.hasOwnProperty.call(MODEL_PAGES, page)) return _json_({ ok:false, why:'no such page' });
  var who = _whoIs_(String(d.token || ''));
  if (!who || !who.email) return _json_({ ok:false, why:'not signed in' });
  var add = {}, any = false, n = d.n || {};
  MODEL_FLAGS.forEach(function (k) { var x = Math.floor(Number(n[k]) || 0); if (x > 0 && x < 1000) { add[k] = x; any = true; } });
  if (!any) return _json_({ ok:true, kept:false });
  var lock = LockService.getScriptLock();
  try { lock.waitLock(20000); } catch (e) { return _json_({ ok:false, why:'busy' }); }
  try {
    var V = _ss_().getSheetByName(T_MODEL_VISITS), R = V ? _modelRowOf_(V, page, who.email) : { v: null };
    if (!R.v) return _json_({ ok:true, kept:false });
    var had = _modelFlagParse_(R.v[8]);
    Object.keys(add).forEach(function (k) { had[k] = (had[k] || 0) + add[k]; });
    var text = MODEL_FLAGS.filter(function (k) { return had[k]; }).map(function (k) { return k + ' ' + had[k]; }).join(' · ');
    V.getRange(R.at, 9).setValue(text);
    return _json_({ ok:true, kept:true });
  } finally { lock.releaseLock(); }
}

/* 🔐 The teacher window's Check ("Missing one?", TeacherPage.html) knows a model page's file (14 Nov 2026): a Drive link
   to the file gate.py made is recognised by its contents (a gzip whose JSON names a page in MODEL_PAGES), and
   "Use it for this model page" (teacherUseModelFile) writes its link into the Drive file cell of 🔐 Model pages, so
   nobody needs to find that tab. Proof: gastest "— 🔐 model pages —". */
function _modelAddress_(page) { return 'https://nlcsbiology.com/biology-hub/model.html?p=' + page; }
function _modelWhoLine_(who) {
  return who ? 'Who may open it now: ' + who + '.'
             : 'Nobody but teachers can open it yet: type a class (as the Students tab writes it) or pupils’ school emails in the Who column of 🔐 Model pages.';
}
function _modelCheck_(id) {
  var f, bytes, name = '';
  try { f = DriveApp.getFileById(id); name = String(f.getName() || ''); bytes = f.getBlob().getBytes(); }
  catch (e) {
    return { id: id, verdict: 'unreadable', say: ['This script cannot open that Drive file (' + String(e && e.message || e).slice(0, 120) + ').',
             'If it is a colleague’s, ask them to share it with the account that owns Student data (Viewer is enough).'] };
  }
  var P = null;
  if (bytes && bytes.length > 20 && (bytes[0] & 255) === 31 && (bytes[1] & 255) === 139) {
    try { P = JSON.parse(Utilities.ungzip(Utilities.newBlob(bytes, 'application/x-gzip', name || 'model.gz')).getDataAsString('UTF-8')); }
    catch (e) { P = null; }
  }
  if (!P || !P.page || !Object.prototype.hasOwnProperty.call(MODEL_PAGES, String(P.page)))
    return { id: id, verdict: 'bad', say: ['That is a Drive file' + (name ? ' (“' + name + '”)' : '') + ', not a Google Sheets address, and not a model page’s file either.',
             'This box recognises reflection and test spreadsheets, and the model pages’ files (….model.gz, made by gate.py).'] };
  var page = String(P.page), title = MODEL_PAGES[page], built = String(P.built || ''), cur = '', who = '';
  var sh = _ss_().getSheetByName(T_MODEL);
  if (sh && sh.getLastRow() >= 2) {
    var v = sh.getRange(2, 1, sh.getLastRow() - 1, MODEL_HEAD.length).getValues();
    for (var i = 0; i < v.length; i++) if (String(v[i][0]).trim() === page) { cur = _modelFileId_(v[i][2]); who = String(v[i][3] || '').trim(); }
  }
  var model = { page: page, title: title, built: built, name: name };
  if (cur === id) return { id: id, verdict: 'modelset', model: model, say: ['This is the file of the model page “' + title + '”' + (built ? ' (made ' + built + ')' : '') + ', and the page already sends it.',
                           _modelWhoLine_(who), 'The page: ' + _modelAddress_(page)] };
  return { id: id, verdict: 'model', model: model, say: ['Recognised: this is the file of the model page “' + title + '”' + (built ? ' (made ' + built + ')' : '') + '.',
           cur ? 'The page sends another file now: “Use it for this model page” puts this one in its place.' : 'Press “Use it for this model page”, and the page will send this file to the pupils on its list.'] };
}
function teacherUseModelFile(id) {
  if (!_isAdminCaller_()) return { ok: false, why: 'Not allowed.' };
  var c = _modelCheck_(String(id || ''));
  if (c.verdict !== 'model' && c.verdict !== 'modelset') { var d0 = teacherPanelData(); d0.check = c; return d0; }
  var lock = LockService.getScriptLock(), who = '';
  try { lock.waitLock(20000); } catch (e) { var d1 = teacherPanelData(); d1.check = { verdict: 'bad', say: ['Busy: press it again in a few seconds.'] }; return d1; }
  try {
    var S = _modelSettings_(c.model.page);
    S.sh.getRange(S.row, 3).setValue('https://drive.google.com/file/d/' + c.id + '/view');
    who = String(S.v[3] || '').trim();
  } finally { lock.releaseLock(); }
  _modelState_(true);                                       /* MODEL_ON: the hub's check now looks for model cards */
  var d = teacherPanelData();
  d.check = { id: c.id, verdict: 'modeladded', say: ['Done: the model page “' + c.model.title + '” now sends this file (tab 🔐 Model pages, column Drive file).',
              _modelWhoLine_(who), 'Open it yourself (no time limit for teachers): ' + _modelAddress_(c.model.page)] };
  return d;
}

/* ═══ 🔐 MODEL PAGES on the teacher page and the hub (14 Nov 2026, Daniel: "they will be able to access it via the hub card
   and only via the hub card"; "within the teacher page … Mini IA models for students … if they decide to post for 24 hours
   or repost for another extra 24 hours, it's easily done from there"; and clear words for a teacher whose class is not on
   the list). The teacher page's first view carries `models` (_modelTeacherData_: each page, the classes it is open for,
   every pupil's hours); its buttons call modelTeacherAction (open or close it for a class, or give a class or one pupil
   another full spell of hours from now). The hub's `test` answer carries `models` (_modelCards_): the pages open for this
   pupil now, so the card shows only while they can read it. That answer reads a cached state (_modelState_, 2 minutes,
   dropped by every write), and nothing at all while no model page has its file (Script Property MODEL_ON): a pupil's
   check still asks Google nothing then (§hub-ready). Proof: gastest "— 🔐 model pages —"; tools/hub-checking.mjs. */
var MODEL_STATE_KEY = 'mdl1', MODEL_STATE_S = 120, MODEL_ON_PROP = 'MODEL_ON';
function _modelKey_(c) { return String(c || '').replace(/\s+/g, '').toUpperCase(); }
function _modelWhoParse_(cell) {
  var classes = [], emails = [], keys = {};
  String(cell || '').split(/[,;\n]+/).forEach(function (part) {
    var p = part.trim();
    if (!p) return;
    if (p.indexOf('@') > 0) p.split(/\s+/).forEach(function (x) { var e = _cleanEmail_(x); if (e && emails.indexOf(e) < 0) emails.push(e); });
    else if (!keys[_modelKey_(p)]) { keys[_modelKey_(p)] = 1; classes.push(p); }
  });
  return { classes: classes, emails: emails };
}
function _modelWhoText_(w) { return w.classes.concat(w.emails).join(', '); }
function _modelOn_() { try { return PropertiesService.getScriptProperties().getProperty(MODEL_ON_PROP) === '1'; } catch (e) { return false; } }
function _modelStateDrop_() { try { CacheService.getScriptCache().remove(MODEL_STATE_KEY); } catch (e) {} }
/* who may open each page now, each pupil's class (for its hours and date) and each pupil's start: read from the two tabs
   (and the Students tab for the classes) */
function _modelState_(fresh) {
  var cache = null;
  try { cache = CacheService.getScriptCache(); } catch (e) {}
  if (!fresh && cache) { var hit = cache.get(MODEL_STATE_KEY); if (hit) { try { return JSON.parse(hit); } catch (e) {} } }
  var st = { pages: {} }, ss = _ss_(), sh = ss.getSheetByName(T_MODEL), any = false;
  if (sh && sh.getLastRow() >= 2) {
    var need = false;
    sh.getRange(2, 1, sh.getLastRow() - 1, MODEL_HEAD.length).getValues().forEach(function (r) {
      var page = String(r[0]).trim();
      if (!Object.prototype.hasOwnProperty.call(MODEL_PAGES, page)) return;
      var w = _modelWhoParse_(r[3]);
      var p = st.pages[page] = { file: !!_modelFileId_(r[2]), set: r.slice(0, 8).map(function (x) { return x instanceof Date ? x.getTime() : x; }),
                                 classes: w.classes, allowed: {}, rows: {} };
      w.emails.forEach(function (e) { p.allowed[e] = ''; });
      if (w.classes.length) need = true;
      if (p.file) any = true;
    });
    if (need) _studentDirectory_().students.forEach(function (s) {
      var e = _cleanEmail_(s.email), k = _modelKey_(s.cls);
      if (!e || !s.cls || _isLeftClass_(s.cls)) return;
      Object.keys(st.pages).forEach(function (page) {
        var p = st.pages[page];
        if (p.classes.some(function (c) { return _modelKey_(c) === k; })) p.allowed[e] = s.cls;
      });
    });
    var V = ss.getSheetByName(T_MODEL_VISITS);
    if (V && V.getLastRow() >= 2) V.getRange(2, 1, V.getLastRow() - 1, MODEL_VISIT_HEAD.length).getValues().forEach(function (r) {
      var p = st.pages[String(r[0]).trim()];
      if (p) p.rows[_cleanEmail_(r[1])] = [_hwMs_(r[4]), Number(r[7]) || 0];
    });
  }
  try { PropertiesService.getScriptProperties().setProperty(MODEL_ON_PROP, any ? '1' : ''); } catch (e) {}
  if (cache) { try { cache.put(MODEL_STATE_KEY, JSON.stringify(st), MODEL_STATE_S); } catch (e) {} }
  return st;
}
/* the hub's card: the pages this person can read now, with their own class's hours and closing date (a teacher: every page
   with its file, for test mode, with each open class's hours and date) */
function _modelCards_(email, teacher, now) {
  var st = _modelState_(), out = [];
  Object.keys(MODEL_PAGES).forEach(function (page) {
    var p = st.pages[page];
    if (!p || !p.file) return;
    var card = { page: page, title: MODEL_PAGES[page], url: _modelAddress_(page) };
    if (teacher) {
      var cfg = _modelCfg_(p.set[7]);
      card.state = 'teacher'; card.classes = p.classes;
      card.open = p.classes.map(function (c) { var F = _modelFor_(p.set, c); return { cls: c, h: F.hours, until: F.closes }; });
      out.push(card); return;
    }
    if (!Object.prototype.hasOwnProperty.call(p.allowed, email)) return;
    var F = _modelFor_(p.set, p.allowed[email]), r = p.rows[email];
    card.hours = F.hours;
    if (!r) {
      if (F.closes && now >= F.closes) return;
      card.state = 'ready'; if (F.closes) card.closes = F.closes;
      out.push(card); return;
    }
    var ends = r[0] + (F.hours + r[1]) * 3600e3;
    if (F.closes && F.closes < ends) ends = F.closes;
    if (!r[0] || now >= ends) return;
    card.state = 'open'; card.ends = ends;
    out.push(card);
  });
  return out;
}
/* the teacher page's 📘 section: each page, its classes and every pupil's hours */
function _modelTeacherData_() {
  var now = Date.now(), ss = _ss_();
  var studs = _studentDirectory_().students.filter(function (s) { return s.email && s.cls && !_isLeftClass_(s.cls); });
  var byEmail = {}, roster = {};
  studs.forEach(function (s) { byEmail[_cleanEmail_(s.email)] = s; roster[s.cls] = (roster[s.cls] || 0) + 1; });
  var sh = ss.getSheetByName(T_MODEL), V = ss.getSheetByName(T_MODEL_VISITS);
  var setRows = sh && sh.getLastRow() >= 2 ? sh.getRange(2, 1, sh.getLastRow() - 1, MODEL_HEAD.length).getValues() : [];
  var vis = V && V.getLastRow() >= 2 ? V.getRange(2, 1, V.getLastRow() - 1, MODEL_VISIT_HEAD.length).getValues() : [];
  var pages = Object.keys(MODEL_PAGES).map(function (page) {
    var r = setRows.filter(function (x) { return String(x[0]).trim() === page; })[0] || [page, MODEL_PAGES[page], '', '', MODEL_HOURS, '', ''];
    var w = _modelWhoParse_(r[3]), never = /never/i.test(String(r[5] || '')), closes = never ? 0 : _hwMs_(r[5]);
    var hours = Number(r[4]) > 0 ? Number(r[4]) : MODEL_HOURS, keys = w.classes.map(_modelKey_), rows = {}, pupils = [], seen = {};
    var forCls = function (c) { return _modelFor_(r, keys.indexOf(_modelKey_(c)) >= 0 ? c : ''); };
    vis.forEach(function (v) { if (String(v[0]).trim() === page) rows[_cleanEmail_(v[1])] = v; });
    function add(email, s) {
      if (!email || seen[email]) return;
      seen[email] = 1;
      var v = rows[email], first = v ? _hwMs_(v[4]) : 0, extra = v ? Number(v[7]) || 0 : 0;
      var cls = s ? s.cls : (v ? String(v[3] || '') : ''), F = forCls(cls);
      var ends = first ? first + (F.hours + extra) * 3600e3 : 0;
      if (ends && F.closes && F.closes < ends) ends = F.closes;
      pupils.push({ name: s ? s.name : (v ? String(v[2] || '') : '') || email, cls: cls, email: email,
                    open: keys.indexOf(_modelKey_(cls)) >= 0 || w.emails.indexOf(email) >= 0,
                    first: first, last: v ? _hwMs_(v[5]) : 0, opens: v ? Number(v[6]) || 0 : 0, ends: ends,
                    state: !first ? 'not started' : (now < ends ? 'reading' : 'finished'), blocked: v ? String(v[8] || '') : '' });
    }
    studs.forEach(function (s) { if (keys.indexOf(_modelKey_(s.cls)) >= 0) add(_cleanEmail_(s.email), s); });
    w.emails.forEach(function (e) { add(e, byEmail[e]); });
    Object.keys(rows).forEach(function (e) { add(e, byEmail[e]); });
    pupils.sort(function (a, b) { return a.cls < b.cls ? -1 : a.cls > b.cls ? 1 : (a.name < b.name ? -1 : a.name > b.name ? 1 : 0); });
    var classes = w.classes.map(function (c) {
      var mine = pupils.filter(function (p) { return _modelKey_(p.cls) === _modelKey_(c); });
      var F = forCls(c);
      return { cls: c, h: F.hours, until: F.closes, onRoster: Object.keys(roster).some(function (x) { return _modelKey_(x) === _modelKey_(c); }), n: mine.length,
               started: mine.filter(function (p) { return p.first; }).length, reading: mine.filter(function (p) { return p.state === 'reading'; }).length,
               finished: mine.filter(function (p) { return p.state === 'finished'; }).length };
    });
    return { page: page, title: MODEL_PAGES[page], url: _modelAddress_(page), file: !!_modelFileId_(r[2]), hours: hours, closes: closes,
             never: never, classes: classes, emails: w.emails, pupils: pupils };
  });
  return { now: now, pages: pages, roster: Object.keys(roster).sort().map(function (c) { return { cls: c, n: roster[c] }; }),
           importMenu: '🧪 Biology Labs ▸ 🎓 Import students from Classroom…', closeDays: MODEL_CLOSE_DAYS };
}
/* the teacher page's first view, with the 📘 section (uiData('teachers') and every model action answer with it) */
function _teacherViewData_() {
  var d = _teacherPageGroups_();
  try { d.models = _modelTeacherData_(); } catch (e) { d.models = { error: String(e && e.message || e).slice(0, 160) }; }
  return d;
}
/* a teacher's button: open or close a page for a class (or one email), or another full spell of hours from now for a class
   or one pupil. Any teacher on the list may (the same people as Set homework). Opening, or more time, keeps the page open
   for everyone at least MODEL_CLOSE_DAYS from now (unless Closes for everyone says never). */
function modelTeacherAction(a) {
  var who = _hwCaller_();
  if (!who) return { ok: false, why: 'Not allowed.' };
  a = a || {};
  var page = String(a.page || ''), op = String(a.op || ''), cls = String(a.cls || '').trim(), em = _cleanEmail_(a.email || '');
  if (!Object.prototype.hasOwnProperty.call(MODEL_PAGES, page)) return { ok: false, why: 'No such page.' };
  if (['open', 'set', 'close', 'more'].indexOf(op) < 0) return { ok: false, why: 'Unknown action.' };
  if (!cls && !em) return { ok: false, why: 'Choose a class.' };
  /* hours and days as the teacher typed them; left out, the page's Hours per pupil and MODEL_CLOSE_DAYS */
  var given = function (x) { return x !== undefined && x !== null && String(x).trim() !== ''; };
  var hIn = given(a.hours) ? Math.round(Number(a.hours)) : NaN, dIn = given(a.days) ? Math.round(Number(a.days)) : MODEL_CLOSE_DAYS;
  if (given(a.hours) && !(hIn >= 1 && hIn <= MODEL_MAX_HOURS)) return { ok: false, why: 'The hours each pupil gets must be a whole number from 1 to ' + MODEL_MAX_HOURS + '.' };
  if (given(a.days) && !(dIn >= 1 && dIn <= MODEL_MAX_DAYS)) return { ok: false, why: 'The days to start must be a whole number from 1 to ' + MODEL_MAX_DAYS + '.' };
  var lock = LockService.getScriptLock(), note = '';
  try { lock.waitLock(20000); } catch (e) { return { ok: false, why: 'Busy: press it again in a few seconds.' }; }
  try {
    var S = _modelSettings_(page), w = _modelWhoParse_(S.v[3]), cfg = _modelCfg_(S.v[7]), now = Date.now(), name = cls || em, key = _modelKey_(cls);
    _modelNotes_(S.sh, MODEL_HEAD);                       /* a tab made before gets today's headings and notes */
    var pageHours = Number(S.v[4]) > 0 ? Number(S.v[4]) : MODEL_HOURS;
    if (!(hIn >= 1)) hIn = (op === 'set' && cfg[key] && Number(cfg[key].h) > 0) ? Number(cfg[key].h) : pageHours;
    var never = /never/i.test(String(S.v[5] || '')), closes = never ? 0 : _hwMs_(S.v[5]);
    var isOpen = !!cls && w.classes.some(function (c) { return _modelKey_(c) === key; });
    /* Closes for everyone is kept at or after every class's own date (unless it says never) */
    var keepOpen = function (until) { if (!never && (!closes || closes < until)) { closes = until; S.sh.getRange(S.row, 6).setValue(new Date(until)); } };
    var when = function (ms) { try { return Utilities.formatDate(new Date(ms), _tz_(), 'EEE d MMM, HH:mm'); } catch (e) { return new Date(ms).toISOString().slice(0, 16).replace('T', ' '); } };
    if (op === 'open' || op === 'set') {
      if (op === 'set' && cls && !isOpen) return { ok: false, why: cls + ' is not open: open it first.' };
      if (cls) {
        if (!isOpen) w.classes.push(cls);
        cfg[key] = { cls: cls, h: hIn, until: now + dIn * 864e5 };
        keepOpen(cfg[key].until);
        note = (op === 'open' ? 'Open for ' + cls + '. Its pupils see a card on the Biology Hub; each' : cls + ' changed: each pupil') + ' has ' + hIn + ' hours from when they press Start, and can start until ' + when(cfg[key].until) + ' (' + dIn + ' day' + (dIn === 1 ? '' : 's') + ').';
      } else {
        if (w.emails.indexOf(em) < 0) w.emails.push(em);
        keepOpen(now + MODEL_CLOSE_DAYS * 864e5);
        note = 'Open for ' + em + ': ' + pageHours + ' hours from Start.';
      }
      S.sh.getRange(S.row, 4).setValue(_modelWhoText_(w));
    } else if (op === 'close') {
      w.classes = w.classes.filter(function (c) { return _modelKey_(c) !== key; });
      if (cls) delete cfg[key];
      if (em) w.emails = w.emails.filter(function (e) { return e !== em; });
      S.sh.getRange(S.row, 4).setValue(_modelWhoText_(w));
      note = 'Closed for ' + name + '. The card has gone from their hub, and the page no longer opens for them.';
    } else {
      var V = _modelTab_(T_MODEL_VISITS, MODEL_VISIT_HEAD), last = V.getLastRow(), n = 0, clsOf = {}, hours = pageHours;
      _studentDirectory_().students.forEach(function (s) { if (s.email) clsOf[_cleanEmail_(s.email)] = s.cls; });
      if (cls) hours = (cfg[key] && Number(cfg[key].h) > 0) ? Number(cfg[key].h) : pageHours;
      if (last >= 2) V.getRange(2, 1, last - 1, MODEL_VISIT_HEAD.length).getValues().forEach(function (v, i) {
        if (String(v[0]).trim() !== page) return;
        var e = _cleanEmail_(v[1]), c = clsOf[e] || v[3];
        if (em ? e !== em : _modelKey_(c) !== key) return;
        var h = em ? _modelFor_(S.v, w.classes.some(function (x) { return _modelKey_(x) === _modelKey_(c); }) ? c : '').hours : hours;
        if (em) hours = h;
        var first = _hwMs_(v[4]), extra = Number(v[7]) || 0;
        if (!first || first + (h + extra) * 3600e3 >= now + h * 3600e3) return;   /* not started, or a full spell already */
        V.getRange(i + 2, 8).setValue(Math.ceil((now - first) / 36e3) / 100);      /* their hours now end h hours from now */
        n++;
      });
      /* the time must fit before the class's own date: it moves on if needed */
      var ck = cls ? key : (em && clsOf[em] ? _modelKey_(clsOf[em]) : '');
      if (ck && cfg[ck] && Number(cfg[ck].until) < now + hours * 3600e3) cfg[ck].until = now + hours * 3600e3 + 36e5;
      keepOpen(ck && cfg[ck] ? Number(cfg[ck].until) : now + hours * 3600e3 + 36e5);
      note = (n ? (n === 1 ? '1 pupil has ' : n + ' pupils have ') + hours + ' more hours, from now.'
                : 'Nobody needed more time: no pupil of ' + name + ' has started and run short of hours.') +
             (cls && !isOpen ? ' The page is closed for ' + cls + ': open it too, or they cannot use the time.' : '');
    }
    S.sh.getRange(S.row, 8).setValue(JSON.stringify(cfg));
  } finally { lock.releaseLock(); }
  _modelState_(true);
  return { ok: true, note: note, data: _teacherViewData_() };
}
