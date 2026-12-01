/* ============================================================
   Biology Hub — the register
   ------------------------------------------------------------
   THE ONLY SHARED REGISTER: the shelves, the year groups, what is open.

   It is SHARED BY BOTH EDITIONS — the NLCS one (repo biology-hub) and the
   open one every other school can use (repo igcse-biology-hub). Anything
   that belongs to one school alone goes in js/local.js instead, which is
   the only file the two editions do not share. After editing this file,
   run `node tools/sync-edition.mjs` to carry it across.
   A shelf goes live: give it a url and set status to "live".
   A lab opens: add it to `open`, and correct its shelf door's `detail`. The lab's size
   comes from labs-shared/labs.json (the lab's own build writes it), never from here.

   doors    the doors, in the order they stand
     id       unique key — also the image name in assets/doors/
     kind     "shelf" (the school's own doors, and their kinds, are in js/local.js)
     eyebrow  the small line above the title
     title    what the door says; <em> marks the word that takes the accent
     blurb    one or two sentences, revealed when the door opens
     topics   0610 topic chips, { no, t }
     status   "live" | "build" | "planned" | "local"
     url      where the door leads, or null
     detail   a short fact shown beside the status
     note     what the toast says when a closed door is pressed
     accent   the colour that lights the door
     tone     "dark" (default) | "light" — veil and type colour
     focus    object-position for the image, e.g. "50% 40%"
     alt      what the image shows, for readers who cannot see it
   years    which topics each year group meets — the split the student dashboard uses
     id       "y9" | "y10" | "y11" — the number is the year group, which gives the exam year
     label    the tab's words
     steps    the topics, in order: { no, t, shelf } — shelf is the door the topic lights
   open     everything that is live, for students who know where they are going
     title, kind ("hub" | "lab" | "sim" | "practical" | "revision"), shelf (the door it lights), url
     sub      one line under the title. Never write a lab's size here: js/hub.js adds
              "12 stations, 115 questions" from the lab register (js/data/labs.js), found by url
     ib       a note shown in the IB layer · ibOnly  listed only when the IB layer is on
     ks3Only  listed only when the Key Stage 3 layer is on (15 Oct 2026: Daniel's KS3 practicals, "next to the IB extension")
   credits  where each door's image came from — printed in the colophon
   ============================================================ */
window.HUB = {

  doors: [
    { id:'foundations', kind:'shelf', eyebrow:'01 · Foundations',
      title:'The science <em>everything</em> leans on',
      blurb:'Here you do not move across a body — you move down into one. Start with a whole organism and step inside: an organ, then a tissue, then a cell, then an organelle, and finally the molecules that do the work. Topics 2 to 5 sit at each step on the way down.',
      topics:[ {no:2,t:'Organisation of the organism'}, {no:3,t:'Movement into and out of cells'},
               {no:4,t:'Biological molecules'}, {no:5,t:'Enzymes'} ],
      status:'live', url:'https://nlcsbiology.com/foundations-hub/', detail:'The zoom is open · 4\u00a0labs\u00a0open · 1\u00a0sim\u00a0open',
      accent:'#E879F9', tone:'dark', focus:'50% 50%',
      alt:'HeLa cells under a multiphoton microscope: microtubules in magenta, DNA in cyan' },

    { id:'human-body', kind:'shelf', eyebrow:'02 · The human body',
      title:'Nine topics, <em>one body</em>',
      blurb:'Here you move through a body, reconstructed from a real MRI scan. Point at a system and its organs light up where they really sit; open the one you are studying and work through it with questions that mark themselves.',
      topics:[ {no:7,t:'Human nutrition'}, {no:9,t:'Transport in animals'}, {no:10,t:'Diseases and immunity'},
               {no:11,t:'Gas exchange'}, {no:12,t:'Respiration'}, {no:13,t:'Excretion'},
               {no:14,t:'Coordination and response'}, {no:15,t:'Drugs'}, {no:16,t:'Reproduction'} ],
      status:'live', url:'https://nlcsbiology.com/human-body-hub/', detail:'5 labs open · 4 being built',
      accent:'#FF5C5C', tone:'dark', focus:'50% 40%',
      alt:'The heart and lungs with their vessels, from Bourgery and Jacob\'s anatomy of the 1830s, shown in red' },

    { id:'plants', kind:'shelf', eyebrow:'03 · Plants',
      title:'Root, stem, <em>leaf</em>, flower',
      blurb:'Here you move through a plant the way you move through the body: root, stem, leaf, flower. How a plant makes its own food, moves water up from the ground, and grows the next generation. The leaf behind this door is rolled up to keep its water in.',
      topics:[ {no:6,t:'Plant nutrition'}, {no:8,t:'Transport in plants'}, {no:'14.5',t:'Tropic responses'},
               {no:'16.3',t:'Plant reproduction'}, {no:'18.2',t:'Adaptive features'} ],
      status:'live', url:'https://nlcsbiology.com/plants-hub/', detail:'The plant is open · 1 lab open',
      accent:'#1C7442', tone:'light', focus:'50% 50%',
      alt:'Cross-section of a rolled marram-grass leaf at 100 times magnification' },

    { id:'life-on-earth', kind:'shelf', eyebrow:'04 · Life on Earth',
      title:'From the first cell to <em>every kingdom</em>',
      blurb:'Here you find out where you come from. Climb the tree of life from the first cells — perhaps at a vent like this one — to every kingdom alive today; see how one molecule, DNA, links all of it; then what we can do with that knowledge, from breeding crops to editing genes.',
      topics:[ {no:1,t:'Characteristics and classification'}, {no:17,t:'Inheritance'}, {no:18,t:'Variation and selection'},
               {no:19,t:'Organisms and their environment'}, {no:20,t:'Human influences on ecosystems'}, {no:21,t:'Biotechnology'} ],
      status:'live', url:'https://nlcsbiology.com/life-on-earth-hub/', detail:'The tree is open · 3 labs open',
      accent:'#5EEAD4', tone:'dark', focus:'50% 58%',
      alt:'White smokers venting liquid carbon dioxide at NW Eifuku volcano, 1,600 metres down' }
  ],

  /* which topics each year group meets — the same split as the student dashboard */
  years: [
    { id:'y9',  label:'Year 9',  steps:[
      { no:'1',  t:'Characteristics and classification', shelf:'life-on-earth' },
      { no:'2',  t:'Organisation of the organism',   shelf:'foundations' },
      { no:'3',  t:'Movement into and out of cells', shelf:'foundations' },
      { no:'4',  t:'Biological molecules',  shelf:'foundations' },
      { no:'5',  t:'Enzymes',               shelf:'foundations' } ] },
    { id:'y10', label:'Year 10', steps:[
      { no:'7',  t:'Human nutrition',       shelf:'human-body' },
      { no:'9',  t:'Transport in animals',  shelf:'human-body' },
      { no:'10', t:'Diseases and immunity', shelf:'human-body' },
      { no:'11', t:'Gas exchange',          shelf:'human-body' },
      { no:'12', t:'Respiration',           shelf:'human-body' },
      { no:'13', t:'Excretion',             shelf:'human-body' },
      { no:'14', t:'Coordination and response', shelf:'human-body' },
      { no:'15', t:'Drugs',                 shelf:'human-body' },
      { no:'16', t:'Reproduction',          shelf:'human-body' } ] },
    { id:'y11', label:'Year 11', steps:[
      { no:'6',    t:'Plant nutrition',       shelf:'plants' },
      { no:'8',    t:'Transport in plants',   shelf:'plants' },
      { no:'14.5', t:'Tropic responses',      shelf:'plants' },
      { no:'16.3', t:'Plant reproduction',    shelf:'plants' },
      { no:'18.2', t:'Adaptive features',     shelf:'plants' },
      { no:'17',   t:'Inheritance',           shelf:'life-on-earth' },
      { no:'18',   t:'Variation and selection', shelf:'life-on-earth' },
      { no:'19',   t:'Organisms and their environment', shelf:'life-on-earth' },
      { no:'20',   t:'Human influences on ecosystems', shelf:'life-on-earth' },
      { no:'21',   t:'Biotechnology',         shelf:'life-on-earth' } ] }
  ],

  /* everything that is live — for students who know where they are going */
  open: [
    { title:'Foundations Hub',      kind:'hub',       shelf:'foundations',
      sub:'Topics 2–5 on one zoom, from a whole body down to the molecules of a cell — the map above',
      url:'https://nlcsbiology.com/foundations-hub/' },
    { title:'Human Body Hub',       kind:'hub',       shelf:'human-body',
      sub:'Nine topics on a body from MRI — the map above',
      url:'https://nlcsbiology.com/human-body-hub/' },
    { title:'Life on Earth Hub',    kind:'hub',       shelf:'life-on-earth',
      sub:'Topics 1 and 17–21 on a tree of life, from the first cells — the map above',
      url:'https://nlcsbiology.com/life-on-earth-hub/' },
    { title:'Plants Hub',           kind:'hub',       shelf:'plants',
      sub:'Topics 6, 8, 14.5, 16.3 and 18.2 on one plant, seed to fruit — the map above',
      url:'https://nlcsbiology.com/plants-hub/' },
    { title:'Classification Lab',   kind:'lab',       shelf:'life-on-earth',
      sub:'Topic 1 · Characteristics and classification',
      url:'https://nlcsbiology.com/classification-lab/' },
    { title:'Inheritance Lab',      kind:'lab',       shelf:'life-on-earth',
      sub:'Topic 17 · Inheritance',
      url:'https://nlcsbiology.com/inheritance-lab/' },
    { title:'Variation Lab',        kind:'lab',       shelf:'life-on-earth',
      sub:'Topic 18 · Variation and selection',
      url:'https://nlcsbiology.com/variation-lab/' },
    { title:'Cells Lab',            kind:'lab',       shelf:'foundations',
      sub:'Topic 2 · Organisation of the organism',
      url:'https://nlcsbiology.com/cells-lab/' },
    { title:'Membrane Lab',         kind:'lab',       shelf:'foundations',
      sub:'Topic 3 · Movement into and out of cells',
      url:'https://nlcsbiology.com/membrane-lab/' },
    { title:'Digestion Lab',        kind:'lab',       shelf:'human-body',
      sub:'Topic 7 · Human nutrition',
      url:'https://nlcsbiology.com/digestion-lab/' },
    { title:'Circulation Lab',      kind:'lab',       shelf:'human-body',
      sub:'Topic 9 · Transport in animals',
      url:'https://nlcsbiology.com/circulation-lab/' },
    { title:'Immunity Lab',         kind:'lab',       shelf:'human-body',
      sub:'Topic 10 · Diseases and immunity',
      url:'https://nlcsbiology.com/immunity-lab/' },
    { title:'Gas Exchange Lab',     kind:'lab',       shelf:'human-body',
      sub:'Topic 11 · Gas exchange in humans',
      url:'https://nlcsbiology.com/gas-exchange-lab/' },
    { title:'Respiration Lab',      kind:'lab',       shelf:'human-body',
      sub:'Topic 12 · Respiration',
      url:'https://nlcsbiology.com/respiration-lab/' },
    { title:'Plants Lab',           kind:'lab',       shelf:'plants',
      sub:'Topics 6, 8, 14.5, 16.3 and 18.2 · Plant nutrition to adaptive features',
      url:'https://nlcsbiology.com/plants-lab/' },
    { title:'Molecules Lab',        kind:'lab',       shelf:'foundations',
      sub:'Topic 4 · Biological molecules',
      url:'https://nlcsbiology.com/molecules-lab/' },
    { title:'Enzymes Lab',          kind:'lab',       shelf:'foundations',
      sub:'Topic 5 · Enzymes',
      url:'https://nlcsbiology.com/enzymes-lab/' },
    { title:'Protein & Enzyme Sim', kind:'sim',       shelf:'foundations',
      sub:'Topics 4 and 5 · build a protein, then watch heat and pH take it apart',
      url:'https://nlcsbiology.com/protein-enzyme-sim/', ib:'also IB B1.2' },
    { title:'IB Biology practical: microscopy skills (A2.2.2)', kind:'practical', shelf:'foundations',
      sub:'calibrate a graticule, measure cells, scale bars and the rules for a drawing',
      url:'https://nlcsbiology.com/A22-microscopy-skills-pract/', ibOnly:true },
    { title:'IB Biology practical: starch calibration curve (B1.1)', kind:'practical', shelf:'foundations',
      sub:'worksheet, workbook and a guide to R',
      url:'https://nlcsbiology.com/B11-starch-calibration-curve-pract/', ibOnly:true },
    { title:'IB Biology practical: rocky shore fieldwork (B4.1)', kind:'practical', shelf:'life-on-earth',
      sub:'B4.1.4, C4.1.15 · transects and quadrats on a virtual shore, chi-squared and correlation',
      url:'https://nlcsbiology.com/B41-rocky-shore-fieldwork-pract/', ibOnly:true },
    { title:'Y7 Chemistry practical: separating mixtures', kind:'practical', shelf:'foundations',
      sub:'filtration, evaporation, distillation, chromatography and more, run on a lab bench',
      url:'https://nlcsbiology.com/ks3-separating-mixtures-pract/', ks3Only:true },
    { title:'Y7 Chemistry revision: states of matter, atoms and mixtures', kind:'revision', shelf:'foundations',
      sub:'notes, pictures to explore and checks as you go, with Korean and Chinese for every key word',
      url:'https://nlcsbiology.com/ks3-y7-chemistry-revision/', ks3Only:true },
    { title:'Y7 Biology practical: cell structures and organelles', kind:'practical', shelf:'foundations',
      sub:'a 3D game inside a salivary gland cell: explore its organelles, make amylase and release it',
      url:'https://nlcsbiology.com/ks3-y7-cell-organelles/', ks3Only:true }
  ],

  credits: [
    { door:'Foundations',   text:'HeLa cells, NIGMS / NCMIR',                              licence:'CC BY-NC-SA 3.0',
      url:'https://nigms.nih.gov/image-gallery/3520' },
    { door:'Human body',    text:'heart and lungs, Bourgery & Jacob, 1830s',                      licence:'public domain, shown as a duotone',
      url:'https://commons.wikimedia.org/wiki/File:Bourgery_%26_Jacob.jpg' },
    { door:'Plants',        text:'marram-grass leaf, Berkshire Community College',        licence:'CC0',
      url:'https://commons.wikimedia.org/wiki/File:Ammophila_arenaria_leaf_cross_section.jpg' },
    { door:'Life on Earth', text:'Champagne vent, NW Eifuku — Submarine Ring of Fire 2014, NOAA/PMEL, NSF', licence:'public domain',
      url:'https://archive.oceanexplorer.noaa.gov/explorations/14fire/background/missionplan/media/eifuku_champagne_vent.html' },
    { door:'Sit a test',    text:'a stoma on a tomato leaf, Dartmouth Electron Microscope Facility', licence:'public domain, shown as a duotone',
      url:'https://commons.wikimedia.org/wiki/File:Tomato_leaf_stomate_1.jpg' }
  ]
};
