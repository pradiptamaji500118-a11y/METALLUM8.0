/* ==========================================================================
   METALLUM 8.0 (2027) — SEPARATE EVENT PAGE & REGISTRATION ENGINE
   Zero-Dependency ES6+ · Synced with Main Site Theme & Session
   ========================================================================== */
(() => {
  'use strict';

  const STORAGE_THEME_KEY = 'metallum8_theme';
  const STORAGE_USER_KEY = 'metallum8_user_session';
  const STORAGE_EVENTS_KEY = 'metallum8_registered_events';
  const STORAGE_SUBMISSIONS_KEY = 'metallum8_event_submissions';

  /* ------------------------------------------------------------------------
     EDITABLE MASTER DATA FOR ALL 10 METALLUM 8.0 EVENTS
     Update dates, prizes, poster paths, rules, or coordinator details here.
     ------------------------------------------------------------------------ */
  const EVENTS_DATA = {
    /* ==================== MAIN EVENTS (6) ==================== */
    metalloscape: {
      id: 'metalloscape',
      code: 'M-01',
      passPrefix: 'MSC',
      broadCategory: 'main',
      broadLabel: 'MAIN EVENT',
      subCategory: 'Poster Presentation',
      title: 'METALLOSCAPE',
      tagline: 'Visualize the future of alloys, green steel, and advanced materials.',
      description:
        'METALLOSCAPE is the signature team poster presentation competition of METALLUM 8.0. Showcase your research perspective, novel material concepts, or sustainable metallurgy breakthroughs across abstract screening and live on-campus jury defense.',
      poster: '../assets/events/metalloscape.jpg',
      icon: '🔬',
      date: '12 Feb 2027 (Tentative)',
      venue: 'Netaji Bhavan, IIEST Shibpur',
      mode: 'Offline (Abstract Online)',
      prize: 'Worth ₹7,000*',
      fee: 'Free · Open to All Colleges',
      minTeam: 1,
      maxTeam: 3,
      teamLabel: '1 – 3 Members',
      stages: [
        {
          title: 'Stage 1 — Abstract Submission (Online)',
          desc: 'Submit a structured abstract within 300 words focused on any domain of Metallurgy and Materials Engineering.'
        },
        {
          title: 'Stage 2 — Final Poster Presentation (Offline)',
          desc: 'Shortlisted teams submit their final poster layout and present it live before the faculty and industry jury at Netaji Bhavan.'
        }
      ],
      guidelines: [
        'Topics must strictly belong to Metallurgy, Materials Science, or Allied Engineering.',
        'Abstract length must not exceed 300 words.',
        'Authenticity and plagiarism checks will be strictly enforced at both stages.',
        'Carry your printed poster (dimensions notified upon shortlisting) and valid college ID cards.'
      ],
      judging: [
        'Originality, technical depth, and scientific validity of the theme.',
        'Visual clarity, layout hierarchy, and data representation on the poster.',
        'Confidence, delivery, and Q&A defense in front of the jury panel.'
      ],
      deadlines: [
        { label: 'Abstract Submission', value: 'Feb 2027 (TBA)' },
        { label: 'Final Poster Submission', value: '10 Jan 2027 (TBA)' },
        { label: 'Final On-Campus Round', value: '12 Feb 2027 (Sample)' },
        { label: 'Certificates', value: 'Merit & Participation E-Certificates' }
      ],
      extraFields: [
        {
          id: 'topic_title',
          label: 'Proposed Poster Topic / Theme (Editable Later)',
          type: 'text',
          required: true
        },
        {
          id: 'abstract_link',
          label: 'Abstract PDF / Google Drive Link (Optional Now)',
          type: 'url',
          required: false
        }
      ],
      coordinators: [
        { name: '[Coordinator Name 1]', role: 'METALLOSCAPE Lead', phone: '+91 00000 00000', email: 'metalloscape@metallum.in' },
        { name: '[Coordinator Name 2]', role: 'Event Management Wing', phone: '+91 00000 00000', email: 'ssm.iiests@gmail.com' }
      ]
    },

    nirman: {
      id: 'nirman',
      code: 'M-02',
      passPrefix: 'NRM',
      broadCategory: 'main',
      broadLabel: 'MAIN EVENT',
      subCategory: 'Design & Prototyping',
      title: 'NIRMAN',
      tagline: 'Engineer, fabricate, and stress-test real physical builds under pressure.',
      description:
        'NIRMAN challenges budding engineers to bridge material selection with hands-on construction. Conceptualize an efficient design, build your prototype using specified materials on campus, and watch it compete in live load and performance trials.',
      poster: '../assets/events/nirman.jpg',
      icon: '🛠️',
      date: '12 – 13 Feb 2027 (Tentative)',
      venue: 'Dept. of Metallurgy & Materials Engg., IIESTS',
      mode: 'Offline Build Challenge',
      prize: 'Exciting Cash Prizes*',
      fee: 'Free · Open to All Streams',
      minTeam: 2,
      maxTeam: 4,
      teamLabel: '2 – 4 Members',
      stages: [
        {
          title: 'Stage 1 — Problem Brief & Blueprint Check',
          desc: 'Teams receive the official build specifications, submit their conceptual sketch, and plan material allocation.'
        },
        {
          title: 'Stage 2 — On-Site Fabrication & Live Testing',
          desc: 'Construct your model within the allotted build window, followed by live mechanical testing and jury evaluation.'
        }
      ],
      guidelines: [
        'All core build materials will be provided at the venue as specified in the problem statement.',
        'Pre-assembled external components are prohibited unless explicitly permitted.',
        'Teams must adhere strictly to safety protocols during fabrication and testing.',
        'Judges’ and coordinators’ scores during load/performance testing are final.'
      ],
      judging: [
        'Performance-to-weight efficiency during the live testing phase.',
        'Engineering soundness of structural layout and material utilization.',
        'Craftsmanship, innovation, and adherence to geometric constraints.'
      ],
      deadlines: [
        { label: 'Registration Closes', value: '10 Feb 2027 (TBA)' },
        { label: 'Problem Statement Release', value: 'On-Spot / Pre-Fest Brief' },
        { label: 'Build & Testing Day', value: '12 – 13 Feb 2027 (Sample)' },
        { label: 'Certificates', value: 'Winners & Participation Certificates' }
      ],
      extraFields: [
        {
          id: 'domain_interest',
          label: 'Preferred Focus (Structural / Materials / Prototype)',
          type: 'text',
          required: false
        }
      ],
      coordinators: [
        { name: '[Coordinator Name 1]', role: 'NIRMAN Lead', phone: '+91 00000 00000', email: 'nirman@metallum.in' },
        { name: '[Coordinator Name 2]', role: 'Event Management Wing', phone: '+91 00000 00000', email: 'ssm.iiests@gmail.com' }
      ]
    },

    'ak-seal-quiz': {
      id: 'ak-seal-quiz',
      code: 'M-03',
      passPrefix: 'AKS',
      broadCategory: 'main',
      broadLabel: 'MAIN EVENT',
      subCategory: 'Flagship Alumni Quiz',
      title: 'Dr. A. K. Seal Memorial Quiz',
      tagline: 'Honoring a legendary metallurgist through sharp intellect and lightning recall.',
      description:
        'Instituted in loving memory of Prof. Dr. A. K. Seal and powered by distinguished IIEST Shibpur alumni, this marquee quiz welcomes sharp minds from all disciplines to battle across general awareness, science, industry, and engineering lore.',
      poster: '../assets/events/ak-seal-quiz.jpg',
      icon: '⚡',
      date: '12 Feb 2027 (Tentative)',
      venue: 'Alumni Seminar Hall, IIEST Shibpur',
      mode: 'Offline Quiz',
      prize: 'Worth ₹7,000*',
      fee: 'Free · Open to All Departments',
      minTeam: 1,
      maxTeam: 3,
      teamLabel: '1 – 3 Members',
      stages: [
        {
          title: 'Stage 1 — Written Qualifier Round',
          desc: 'All registered teams tackle a thought-provoking preliminary quiz spanning general awareness, science, and logic.'
        },
        {
          title: 'Stage 2 — On-Stage Grand Finals',
          desc: 'Top qualifying teams advance to the live stage finals featuring rapid-fire, audio-visual, and buzzer rounds.'
        }
      ],
      guidelines: [
        'Open to students across all engineering, science, and undergraduate/postgraduate streams.',
        'Cross-department teams are permitted.',
        'Mobile phones, smartwatches, or any unfair means during any stage lead to immediate disqualification.',
        'The Quizmaster’s ruling on answers and points is final.'
      ],
      judging: [
        'Stage 1 top-scoring teams qualify for Stage 2 (tie-breaker star questions apply).',
        'Stage 2 cumulative score across pounce, bounce, and buzzer rounds decides the winners.'
      ],
      deadlines: [
        { label: 'Online Registration', value: 'Open until 10 Feb 2027' },
        { label: 'On-Spot Reporting', value: '30 mins before Prelims' },
        { label: 'Event Date', value: '12 Feb 2027 (Sample)' },
        { label: 'Powered By', value: 'Distinguished Metallurgy Alumni' }
      ],
      extraFields: [
        {
          id: 'quiz_experience',
          label: 'Quiz Club / Previous Quiz Experience (Optional)',
          type: 'text',
          required: false
        }
      ],
      coordinators: [
        { name: '[Coordinator Name 1]', role: 'Quiz Coordinator', phone: '+91 00000 00000', email: 'quiz@metallum.in' },
        { name: '[Coordinator Name 2]', role: 'Alumni Relations Wing', phone: '+91 00000 00000', email: 'ssm.iiests@gmail.com' }
      ]
    },

    metapolish: {
      id: 'metapolish',
      code: 'M-04',
      passPrefix: 'MPL',
      broadCategory: 'main',
      broadLabel: 'MAIN EVENT',
      subCategory: 'Metallography Lab Craft',
      title: 'METAPOLISH',
      tagline: 'Grind, polish, etch, and decode real microstructures under the microscope.',
      description:
        'METAPOLISH celebrates the hands-on art and science of physical metallurgy. Clear the metallography screening quiz to step into IIEST Shibpur’s Physical Metallurgy Lab, prepare mirror-finish metal specimens, and accurately diagnose their phases and grain boundaries.',
      poster: '../assets/events/metapolish.jpg',
      icon: '🧪',
      date: '12 Feb 2027 (Tentative)',
      venue: '4th Year Classroom & Physical Metallurgy Lab',
      mode: 'Offline Lab Challenge',
      prize: 'Worth ₹7,000*',
      fee: 'Free · All Lab Consumables Provided',
      minTeam: 1,
      maxTeam: 1,
      teamLabel: 'Individual (Solo)',
      stages: [
        {
          title: 'Stage 1 — General Metallographic Quiz',
          desc: 'Timed written quiz testing metallography fundamentals, etchants, heat treatments, and phase diagrams.'
        },
        {
          title: 'Stage 2 — Hands-On Sample Prep & Microscopy',
          desc: 'The top 10 scorers prepare assigned metal specimens (grinding, polishing, etching) and identify the microstructures under optical microscopes.'
        }
      ],
      guidelines: [
        'Individual participation only—complete the Stage 1 quiz sheet within the stipulated time limit.',
        'Top 10 highest-scoring participants advance to the laboratory round.',
        'All specimens, emery papers, polishing media, and etchants are supplied by the department lab.',
        'Wear closed-toe shoes and follow all laboratory safety instructions while handling etchants.'
      ],
      judging: [
        'Surface finish quality (scratch-free mirror polish without over-etching or artifacts).',
        'Accuracy in identifying phases, grain morphology, and approximate composition/treatment.',
        'Time management and lab safety discipline.'
      ],
      deadlines: [
        { label: 'Registration Closes', value: '10 Feb 2027 (TBA)' },
        { label: 'Stage 1 & Stage 2', value: '12 Feb 2027 (Sample)' },
        { label: 'Lab Selection', value: 'Top 10 from Stage 1' },
        { label: 'Certificates', value: 'Merit & Participation Certificates' }
      ],
      extraFields: [
        {
          id: 'lab_experience',
          label: 'Familiarity with Optical Microscopy / Etching (Beginner / Intermediate)',
          type: 'text',
          required: false
        }
      ],
      coordinators: [
        { name: '[Coordinator Name 1]', role: 'METAPOLISH Lab Lead', phone: '+91 00000 00000', email: 'metapolish@metallum.in' },
        { name: '[Coordinator Name 2]', role: 'Event Management Wing', phone: '+91 00000 00000', email: 'ssm.iiests@gmail.com' }
      ]
    },

    'met-tricks': {
      id: 'met-tricks',
      code: 'M-05',
      passPrefix: 'MTR',
      broadCategory: 'main',
      broadLabel: 'MAIN EVENT',
      subCategory: 'Industrial Case Study',
      title: 'MET-TRICKS',
      tagline: 'Dissect real industrial bottlenecks and pitch plant-ready metallurgical solutions.',
      description:
        'As modern metallurgy evolves toward green steel, energy efficiency, and advanced alloys, complex industrial problems arise every day. MET-TRICKS invites teams to critically analyze live industrial case statements and defend scalable solutions before an industry and faculty jury.',
      poster: '../assets/events/met-tricks.jpg',
      icon: '🏭',
      date: '12 Feb 2027 (Tentative)',
      venue: 'Alumni Seminar Hall, IIEST Shibpur',
      mode: 'Offline Finals (Online Abstract)',
      prize: 'Worth ₹12,000*',
      fee: 'Free · Highest Main Event Prize Pool',
      minTeam: 1,
      maxTeam: 3,
      teamLabel: '1 – 3 Members',
      stages: [
        {
          title: 'Stage 1 — Case Abstract Submission (Online)',
          desc: 'Choose one of the officially released industrial problem statements and submit a structured technical abstract.'
        },
        {
          title: 'Stage 2 — Offline Deck Defense',
          desc: 'Shortlisted teams submit their final presentation slides and defend technical feasibility and cost impact live at Alumni Seminar Hall.'
        }
      ],
      guidelines: [
        'Abstract must strictly address one of the officially released MET-TRICKS problem statements.',
        'Plagiarism and uncredited copying are strictly penalized with disqualification.',
        'Finalist teams must submit their PPT/PDF deck prior to the presentation deadline.'
      ],
      judging: [
        'Root-cause engineering analysis and metallurgical soundness.',
        'Industrial scalability, sustainability impact, and economic viability.',
        'Clarity of presentation deck and handling of technical jury cross-questions.'
      ],
      deadlines: [
        { label: 'Problem Statements Out', value: 'End Jan 2027 (TBA)' },
        { label: 'Abstract Deadline', value: '05 Feb 2027 (TBA)' },
        { label: 'Final Deck Submission', value: '10 Jan 2027 (TBA)' },
        { label: 'Offline Presentation', value: '12 Feb 2027 (Sample)' }
      ],
      extraFields: [
        {
          id: 'case_track',
          label: 'Preferred Case Domain (Steelmaking / Sustainability / Process)',
          type: 'text',
          required: false
        }
      ],
      coordinators: [
        { name: '[Coordinator Name 1]', role: 'MET-TRICKS Lead', phone: '+91 00000 00000', email: 'mettricks@metallum.in' },
        { name: '[Coordinator Name 2]', role: 'Industry Outreach Wing', phone: '+91 00000 00000', email: 'ssm.iiests@gmail.com' }
      ]
    },

    prorecruit: {
      id: 'prorecruit',
      code: 'M-06',
      passPrefix: 'PRR',
      broadCategory: 'main',
      broadLabel: 'MAIN EVENT',
      subCategory: 'Mock Placement Drive',
      title: 'PRORECRUIT',
      tagline: 'Simulate the complete placement gauntlet—Aptitude, GD, and Panel Interview.',
      description:
        'PRORECRUIT recreates a full corporate recruitment drive across three elimination rounds: Online Assessment, Group Discussion, and a One-on-One HR & Technical Interview. Gain real-world interview confidence, personalized feedback, and compete for top prizes.',
      poster: '../assets/events/prorecruit.jpg',
      icon: '💼',
      date: '01 & 03 Feb 2027 (Tentative)',
      venue: 'Stage 1: 4th Yr Classroom · Stages 2 & 3: S&T Building',
      mode: 'Offline Mock Drive',
      prize: 'Worth ₹7,000*',
      fee: 'Free · Resume Feedback Included',
      minTeam: 1,
      maxTeam: 1,
      teamLabel: 'Individual (Solo)',
      stages: [
        {
          title: 'Stage 1 — Online Aptitude & Technical Assessment',
          desc: 'Evaluates quantitative aptitude, logical reasoning, and core engineering fundamentals.'
        },
        {
          title: 'Stage 2 — Group Discussion (GD)',
          desc: 'Shortlisted candidates are placed into moderated groups to debate contemporary industry and socio-economic topics.'
        },
        {
          title: 'Stage 3 — One-on-One Panel Interview',
          desc: 'Finalists face a realistic Technical + HR interview panel evaluating resume depth, problem-solving, and clarity.'
        }
      ],
      guidelines: [
        'Individual participation only—designed as a real-life placement simulation.',
        'Participants are expected to dress in appropriate formal interview attire.',
        'Carry at least 2 printed copies of your updated resume for Stages 2 and 3.'
      ],
      judging: [
        'Analytical accuracy and time management in Stage 1.',
        'Structured arguments, active listening, and leadership without aggression in GD.',
        'Technical clarity, resume ownership, and composure in the final interview.'
      ],
      deadlines: [
        { label: 'Registration Closes', value: '10 Jan 2027 (TBA)' },
        { label: 'Stage 1 Assessment', value: '12 Feb 2027 (Sample)' },
        { label: 'Stages 2 & 3 (GD + PI)', value: '14 Feb 2027 (Sample)' },
        { label: 'Dress Code', value: 'Formals + Printed Resume' }
      ],
      extraFields: [
        {
          id: 'target_role',
          label: 'Preferred Track (Core Engineering / Analytics / Consulting)',
          type: 'text',
          required: true
        },
        {
          id: 'resume_link',
          label: 'Resume Google Drive / PDF Link (Optional Now)',
          type: 'url',
          required: false
        }
      ],
      coordinators: [
        { name: '[Coordinator Name 1]', role: 'PRORECRUIT Lead', phone: '+91 00000 00000', email: 'prorecruit@metallum.in' },
        { name: '[Coordinator Name 2]', role: 'Event Management Wing', phone: '+91 00000 00000', email: 'ssm.iiests@gmail.com' }
      ]
    },

    /* ==================== PRE-EVENTS (4) ==================== */
    chess: {
      id: 'chess',
      code: 'P-01',
      passPrefix: 'CHS',
      broadCategory: 'pre',
      broadLabel: 'PRE-EVENT',
      subCategory: 'Online Chess Tournament',
      title: 'Chess',
      tagline: 'Strategy meets raw nerve across the 64 squares.',
      description:
        'Kick off the METALLUM 8.0 season in our signature two-stage online Chess Championship. Climb the intense 60-minute Arena qualifier to earn your place in the Top-8 Rapid Knockout where only the sharpest mind survives.',
      poster: '../assets/events/chess.jpg',
      icon: '♟️',
      date: 'Late Jan 2027 (Pre-Fest)',
      venue: 'Online (Lichess.org / Chess.com)',
      mode: 'Online Tournament',
      prize: 'Worth ₹3,500*',
      fee: 'Free · Open to All',
      minTeam: 1,
      maxTeam: 1,
      teamLabel: 'Individual (Solo)',
      stages: [
        {
          title: 'Round 1 — 60-Minute Arena Qualifier (5+2)',
          desc: 'Play as many blitz games as possible in 60 minutes. Win = 2 pts, Draw = 1 pt, Loss = 0 pts.'
        },
        {
          title: 'Round 2 — Top-8 Knockout Bracket (10+5)',
          desc: 'The top 8 Arena finishers face off in rapid elimination matches until the last player standing claims the title.'
        }
      ],
      guidelines: [
        'Ensure a stable internet connection—disconnections count as clock run-out.',
        'Any form of chess engine assistance, external help, or account sharing is strictly prohibited.',
        'Fair-play review will be conducted before prizes are disbursed.'
      ],
      judging: [
        'Round 1 Arena leaderboard standings determine the Top-8 qualifiers.',
        'Round 2 head-to-head knockout results decide 1st, 2nd, and 3rd place.'
      ],
      deadlines: [
        { label: 'Registration Closes', value: 'Jan 2027 (TBA)' },
        { label: 'Round 1 Arena', value: 'Pre-Fest Day 1 (TBA)' },
        { label: 'Round 2 Knockout', value: 'Pre-Fest Day 2 (TBA)' },
        { label: 'Platform Link', value: 'Shared via WhatsApp / Email' }
      ],
      extraFields: [
        {
          id: 'chess_handle',
          label: 'Lichess / Chess.com Username',
          type: 'text',
          required: true
        },
        {
          id: 'chess_rating',
          label: 'Current Rapid / Blitz Rating (Optional)',
          type: 'text',
          required: false
        }
      ],
      coordinators: [
        { name: '[Coordinator Name 1]', role: 'Chess Pre-Event Lead', phone: '+91 00000 00000', email: 'chess@metallum.in' },
        { name: '[Coordinator Name 2]', role: 'Pre-Events Coordinator', phone: '+91 00000 00000', email: 'ssm.iiests@gmail.com' }
      ]
    },

    bgmi: {
      id: 'bgmi',
      code: 'P-02',
      passPrefix: 'BGM',
      broadCategory: 'pre',
      broadLabel: 'PRE-EVENT',
      subCategory: 'Mobile Esports · Squad',
      title: 'BGMI',
      tagline: 'Drop in, rotate smart, and dominate across 3 maps and 6 high-octane matches.',
      description:
        'The BGMI Tournament at METALLUM 8.0 brings top college squads into competitive custom rooms. Outlast rivals across multi-map lobbies where every finish and placement point pushes your squad toward championship glory.',
      poster: '../assets/events/bgmi.jpg',
      icon: '🎯',
      date: 'Late Jan 2027 (Pre-Fest)',
      venue: 'Online Custom Rooms',
      mode: 'Online Mobile Esports',
      prize: 'Worth ₹5,000*',
      fee: 'Refer Official Notice · Squad Entry',
      minTeam: 4,
      maxTeam: 4,
      teamLabel: '4 Players (Full Squad)',
      stages: [
        {
          title: 'Main Lobby Series — 3 Maps, 6 Matches',
          desc: 'Registered squads battle across Erangel, Miramar, and Sanhok over 6 custom matches with official placement + finish scoring.'
        }
      ],
      guidelines: [
        'Mobile phones only—emulators, tablets (if restricted), triggers, GFX tools, or hacks result in immediate squad disqualification.',
        'Players are responsible for their own device battery and stable internet connection.',
        'Room ID and password will be shared exclusively with registered squad captains 15 minutes before match start.',
        'All squad members must submit accurate In-Game Names (IGN) and BGMI Character IDs.'
      ],
      judging: [
        'Cumulative tournament leaderboard points calculated from match placement points + finish points.',
        'Tie-breakers: Total Chicken Dinners, followed by total finishes, then best single-match placement.'
      ],
      deadlines: [
        { label: 'Squad Registration', value: 'Jan 2027 (TBA)' },
        { label: 'Match Days', value: '2-Day Pre-Fest Series (TBA)' },
        { label: 'Room Check-In', value: '15 mins prior to lobby start' },
        { label: 'Prize Pool', value: 'Worth ₹5,000*' }
      ],
      extraFields: [
        {
          id: 'captain_ign',
          label: 'Squad Captain In-Game Name (IGN)',
          type: 'text',
          required: true
        },
        {
          id: 'captain_uid',
          label: 'Squad Captain BGMI Character ID',
          type: 'text',
          required: true
        }
      ],
      memberExtraLabel: 'Player IGN & BGMI Character ID',
      coordinators: [
        { name: '[Coordinator Name 1]', role: 'BGMI Esports Lead', phone: '+91 00000 00000', email: 'esports@metallum.in' },
        { name: '[Coordinator Name 2]', role: 'Room Moderator', phone: '+91 00000 00000', email: 'ssm.iiests@gmail.com' }
      ]
    },

    valorant: {
      id: 'valorant',
      code: 'P-03',
      passPrefix: 'VAL',
      broadCategory: 'pre',
      broadLabel: 'PRE-EVENT',
      subCategory: 'PC Esports · 5v5 Tactical',
      title: 'VALORANT',
      tagline: 'Lock agents, sync utility, and clutch your way through the 5v5 bracket.',
      description:
        'METALLUM 8.0’s VALORANT Championship pits 5-player rosters against each other on the Mumbai server in high-stakes competitive brackets—culminating in a Best-of-3 Grand Final.',
      poster: '../assets/events/valorant.jpg',
      icon: '🎮',
      date: 'Late Jan 2027 (Pre-Fest)',
      venue: 'Online (Riot Mumbai Server)',
      mode: 'Online PC Esports',
      prize: 'Exciting Cash Prizes*',
      fee: 'Refer Official Notice · 5v5 Roster',
      minTeam: 5,
      maxTeam: 6,
      teamLabel: '5 Main Players (+1 Optional Sub)',
      stages: [
        {
          title: 'Stage 1 — Knockout Qualifiers (Best of 1)',
          desc: 'Single-elimination bracket using standard competitive map veto in Tournament Mode.'
        },
        {
          title: 'Stage 2 — Semifinals & Grand Final (Best of 3)',
          desc: 'Top rosters battle across a full Best-of-3 map series with overtime rules enabled.'
        }
      ],
      guidelines: [
        'Each roster must register 5 primary players (and up to 1 optional substitute) with exact Riot IDs (Name#TAG).',
        'All matches are hosted on the Riot Mumbai server with Cheats OFF and Tournament Mode ON.',
        'Teams must check in on Discord/Lobby 15 minutes before scheduled match time; walkover applies after 10 minutes delay.',
        'Smurfing, third-party software, bug exploits, or abusive chat lead to instant disqualification.'
      ],
      judging: [
        'Official Riot match scoreboards verified by tournament admins.',
        'Standard competitive 13-round win condition (Win-by-2 overtime).'
      ],
      deadlines: [
        { label: 'Roster Lock', value: 'Jan 2027 (TBA)' },
        { label: 'Bracket Release', value: '24 hrs before Round 1' },
        { label: 'Finals Stream / Lobby', value: 'Pre-Fest Finale (TBA)' },
        { label: 'Server', value: 'Mumbai (Asia-Pacific)' }
      ],
      extraFields: [
        {
          id: 'captain_riot_id',
          label: 'Captain Riot ID (e.g. PlayerName#IND1)',
          type: 'text',
          required: true
        },
        {
          id: 'captain_discord',
          label: 'Captain Discord Username (For Lobby Comms)',
          type: 'text',
          required: true
        }
      ],
      memberExtraLabel: 'Player Riot ID (Name#TAG)',
      coordinators: [
        { name: '[Coordinator Name 1]', role: 'VALORANT Esports Lead', phone: '+91 00000 00000', email: 'esports@metallum.in' },
        { name: '[Coordinator Name 2]', role: 'Bracket Admin', phone: '+91 00000 00000', email: 'ssm.iiests@gmail.com' }
      ]
    },

    'm-code': {
      id: 'm-code',
      code: 'P-04',
      passPrefix: 'MCD',
      broadCategory: 'pre',
      broadLabel: 'PRE-EVENT',
      subCategory: 'Metallum × CodeIIEST Hackathon',
      title: 'M-Code',
      tagline: 'Ship a working Web, Mobile, or AI/ML product and pitch it live to the jury.',
      description:
        'Presented by Metallum in collaboration with CodeIIEST, M-Code is an exhilarating online build hackathon. Form a squad, tackle real-world engineering and software tracks using any stack, push clean code to GitHub, deploy a live prototype, and defend it in the finals.',
      poster: '../assets/events/m-code.jpg',
      icon: '💻',
      date: 'Late Jan – 12 Feb 2027 (Tentative)',
      venue: 'Online Platform & Google Meet Finals',
      mode: 'Online Hackathon',
      prize: 'Worth ₹7,000*',
      fee: 'Free · Open to All Colleges',
      minTeam: 1,
      maxTeam: 3,
      teamLabel: '1 – 3 Members',
      stages: [
        {
          title: 'Stage 1 — Qualifier Build Submission (Elimination)',
          desc: 'Submit your full working prototype with a well-maintained GitHub repository, live deployed app URL, and zipped codebase before the cutoff.'
        },
        {
          title: 'Stage 2 — Live Jury Pitch (Google Meet)',
          desc: 'Shortlisted teams present their product architecture, live demo, and PPT/PDF deck before the Judges Panel.'
        }
      ],
      guidelines: [
        'Teams can build Web Apps, Mobile Apps, Hardware-coupled tools, or AI/ML solutions using any tech stack.',
        'All code must be original and developed strictly during the hackathon window; pre-existing projects are disqualified.',
        'Open-source libraries and APIs are permitted if properly credited and compliant with their licenses.'
      ],
      judging: [
        'Innovation, real-world problem relevance, and completeness of the working prototype.',
        'Code cleanliness, Git commit hygiene, and live deployment reliability.',
        'UI/UX polish and clarity of the live pitch demonstration.'
      ],
      deadlines: [
        { label: 'Hackathon Kickoff', value: 'Late Jan 2027 (TBA)' },
        { label: 'Qualifier Submission', value: '10 Feb 2027 · 12 Noon (TBA)' },
        { label: 'Final Jury Pitch', value: '12 Feb 2027 (Sample)' },
        { label: 'Collaborator', value: 'CodeIIEST × SSM' }
      ],
      extraFields: [
        {
          id: 'github_url',
          label: 'Team Leader GitHub Profile URL',
          type: 'url',
          required: true
        },
        {
          id: 'tech_stack',
          label: 'Primary Tech Stack (e.g. React, Python, PyTorch, Flutter)',
          type: 'text',
          required: false
        }
      ],
      coordinators: [
        { name: '[Coordinator Name 1]', role: 'M-Code Lead (SSM)', phone: '+91 00000 00000', email: 'mcode@metallum.in' },
        { name: '[Coordinator Name 2]', role: 'CodeIIEST Coordinator', phone: '+91 00000 00000', email: 'ssm.iiests@gmail.com' }
      ]
    }
  };

  /* ------------------------------------------------------------------------
     SAFE STORAGE & UTILITY HELPERS
     ------------------------------------------------------------------------ */
  const safeStore = {
    get(store, key) {
      try { return store.getItem(key); } catch { return null; }
    },
    set(store, key, val) {
      try { store.setItem(key, val); } catch { /* ignore */ }
    }
  };

  const prefersReducedMotion = () =>
    Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  const supportsHoverPointer = () =>
    Boolean(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches);

  const getSessionUser = () => {
    const raw =
      safeStore.get(window.localStorage, STORAGE_USER_KEY) ||
      safeStore.get(window.sessionStorage, STORAGE_USER_KEY);
    if (!raw) return null;
    try { return JSON.parse(raw); } catch { return null; }
  };

  const recordRegisteredEvent = (eventTitle, submissionObj) => {
    /* Sync event name into main site's registered events list */
    try {
      const existing = JSON.parse(safeStore.get(window.localStorage, STORAGE_EVENTS_KEY) || '[]');
      const list = Array.isArray(existing) ? existing : [];
      if (!list.includes(eventTitle)) {
        list.push(eventTitle);
        safeStore.set(window.localStorage, STORAGE_EVENTS_KEY, JSON.stringify(list));
      }
    } catch { /* ignore */ }

    /* Save full submission payload locally (ready to POST to backend API later) */
    try {
      const prevSubs = JSON.parse(safeStore.get(window.localStorage, STORAGE_SUBMISSIONS_KEY) || '[]');
      const subs = Array.isArray(prevSubs) ? prevSubs : [];
      subs.push(submissionObj);
      safeStore.set(window.localStorage, STORAGE_SUBMISSIONS_KEY, JSON.stringify(subs));
    } catch { /* ignore */ }
  };

  /* ------------------------------------------------------------------------
     TOAST NOTIFICATIONS
     ------------------------------------------------------------------------ */
  let toastContainer = null;

  function showToast(message, type = 'info') {
    if (!toastContainer) {
      toastContainer = document.createElement('div');
      toastContainer.className = 'toast-stack';
      toastContainer.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastContainer);
    }

    const icons = { success: '✓', error: '!', info: '✦' };
    const toast = document.createElement('div');
    toast.className = `glass-toast toast-${type}`;

    const iconEl = document.createElement('span');
    iconEl.className = 'toast-icon';
    iconEl.textContent = icons[type] || icons.info;

    const msgEl = document.createElement('span');
    msgEl.className = 'toast-msg';
    msgEl.textContent = message;

    toast.append(iconEl, msgEl);
    toastContainer.appendChild(toast);

    while (toastContainer.children.length > 3) {
      toastContainer.firstElementChild.remove();
    }

    requestAnimationFrame(() => toast.classList.add('is-visible'));

    const dismiss = () => {
      toast.classList.remove('is-visible');
      setTimeout(() => toast.remove(), 380);
    };

    const timer = setTimeout(dismiss, 4200);
    toast.addEventListener('click', () => {
      clearTimeout(timer);
      dismiss();
    });
  }

  /* ------------------------------------------------------------------------
     THEME WAVE, NAVBAR, SCROLL BAR & DESKTOP TILT
     ------------------------------------------------------------------------ */
  function initThemeAndNav() {
    const themeSwitch = document.getElementById('theme-switch');
    const themeLabel = document.querySelector('.theme-orb-toggle');
    const navToggle = document.getElementById('nav-toggle');
    const navDock = document.querySelector('.nav-dock');
    const progressBar = document.querySelector('.scroll-progress');

    const updateWaveOrigin = () => {
      if (!themeLabel) return;
      const rect = themeLabel.getBoundingClientRect();
      if (!rect.width && !rect.height) return;
      document.documentElement.style.setProperty('--wave-x', `${Math.round(rect.left + rect.width / 2)}px`);
      document.documentElement.style.setProperty('--wave-y', `${Math.round(rect.top + rect.height / 2)}px`);
    };

    if (themeSwitch) {
      const saved = safeStore.get(window.localStorage, STORAGE_THEME_KEY);
      if (saved === 'light') themeSwitch.checked = true;
      else if (saved === 'dark') themeSwitch.checked = false;

      updateWaveOrigin();
      window.addEventListener('resize', updateWaveOrigin, { passive: true });
      themeSwitch.addEventListener('change', () => {
        updateWaveOrigin();
        safeStore.set(window.localStorage, STORAGE_THEME_KEY, themeSwitch.checked ? 'light' : 'dark');
      });
    }

    const closeDrawer = () => {
      if (navToggle && navToggle.checked) navToggle.checked = false;
    };

    document.querySelectorAll('[data-close-drawer="true"], .drawer-link').forEach((el) => {
      el.addEventListener('click', closeDrawer);
    });

    document.addEventListener('click', (event) => {
      if (navToggle && navToggle.checked && navDock && event.target !== navToggle && !navDock.contains(event.target)) {
        closeDrawer();
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeDrawer();
    });

    /* Smooth internal anchor scrolling */
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener('click', (event) => {
        const hash = anchor.getAttribute('href');
        if (!hash || hash === '#') return;
        const target = document.querySelector(hash);
        if (!target) return;
        event.preventDefault();
        closeDrawer();
        const navCapsule = document.querySelector('.nav-capsule');
        const offset = navCapsule ? navCapsule.getBoundingClientRect().height + 24 : 96;
        window.scrollTo({
          top: Math.max(0, target.getBoundingClientRect().top + window.scrollY - offset),
          behavior: prefersReducedMotion() ? 'auto' : 'smooth'
        });
      });
    });

    /* Scroll progress fallback & navbar elevation */
    const supportsScrollTimeline =
      typeof CSS !== 'undefined' && CSS.supports && CSS.supports('animation-timeline', 'scroll()');

    window.addEventListener(
      'scroll',
      () => {
        const scrollTop = window.scrollY || 0;
        if (navDock) navDock.classList.toggle('is-scrolled', scrollTop > 20);
        if (progressBar && !supportsScrollTimeline) {
          const max = document.documentElement.scrollHeight - window.innerHeight;
          progressBar.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollTop / max) : 0})`;
        }
      },
      { passive: true }
    );

    /* Sync top-bar Login pill with active user session */
    const user = getSessionUser();
    const navLoginSpan = document.querySelector('#event-nav-login span');
    if (user && user.name && navLoginSpan) {
      navLoginSpan.textContent = user.name.trim().split(/\s+/)[0].slice(0, 10);
    }

    /* Desktop subtle 3D tilt on poster */
    if (supportsHoverPointer() && !prefersReducedMotion()) {
      document.querySelectorAll('[data-tilt="true"]').forEach((card) => {
        card.addEventListener('pointermove', (e) => {
          const r = card.getBoundingClientRect();
          const px = (e.clientX - r.left) / r.width;
          const py = (e.clientY - r.top) / r.height;
          card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
          card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
          card.style.transform = `perspective(950px) rotateX(${((0.5 - py) * 7).toFixed(2)}deg) rotateY(${((px - 0.5) * 7).toFixed(2)}deg)`;
        });
        card.addEventListener('pointerleave', () => {
          card.style.transform = '';
          card.style.removeProperty('--mx');
          card.style.removeProperty('--my');
        });
      });
    }
  }

  /* ------------------------------------------------------------------------
     BUILD TOP EVENT SWITCHER & DYNAMIC PAGE RENDERER
     ------------------------------------------------------------------------ */
  const EVENT_ORDER = Object.keys(EVENTS_DATA);
  let activeEvent = EVENTS_DATA.metalloscape;
  let switcherGlider = null;
  let switchToken = 0;
  let isGliding = false;
  let glideResetTimer = null;

  function positionGlider(chip, animate = true) {
    const dock = document.querySelector('.event-switcher-dock');
    if (!dock || !switcherGlider || !chip) return;

    const dockRect = dock.getBoundingClientRect();
    const chipRect = chip.getBoundingClientRect();
    const pillsWrap = chip.closest('.switcher-pills');

    if (!chipRect.width || !chipRect.height) return;

    /* On mobile horizontal scroll, hide glider softly if active pill is scrolled out of view */
    if (pillsWrap) {
      const wrapRect = pillsWrap.getBoundingClientRect();
      const clippedOut =
        chipRect.right < wrapRect.left + 8 || chipRect.left > wrapRect.right - 8;
      if (clippedOut) {
        switcherGlider.classList.remove('is-ready');
        return;
      }
    }

    const x = chipRect.left - dockRect.left;
    const y = chipRect.top - dockRect.top;

    if (!animate || prefersReducedMotion()) {
      switcherGlider.classList.add('is-instant');
    } else {
      switcherGlider.classList.remove('is-instant');
      isGliding = true;
      clearTimeout(glideResetTimer);
      glideResetTimer = setTimeout(() => {
        isGliding = false;
      }, 580);
    }

    switcherGlider.style.width = `${chipRect.width}px`;
    switcherGlider.style.height = `${chipRect.height}px`;
    switcherGlider.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    switcherGlider.classList.add('is-ready');

    if (!animate || prefersReducedMotion()) {
      void switcherGlider.offsetWidth;
      switcherGlider.classList.remove('is-instant');
    }
  }

  function syncActiveChip(eventId, animateGlider = true) {
    let activeChip = null;
    document.querySelectorAll('.ev-switch-chip').forEach((chip) => {
      const isCurrent = chip.getAttribute('data-switch-event') === eventId;
      chip.classList.toggle('is-active', isCurrent);
      if (isCurrent) activeChip = chip;
    });

    if (activeChip) {
      activeChip.scrollIntoView({
        behavior: animateGlider && !prefersReducedMotion() ? 'smooth' : 'auto',
        block: 'nearest',
        inline: 'center'
      });
      positionGlider(activeChip, animateGlider);
    }
  }

  function switchEventSmoothly(targetEventId, updateUrl = true) {
    const resolvedId = EVENTS_DATA[targetEventId] ? targetEventId : 'metalloscape';
    if (resolvedId === activeEvent.id) return;

    const mainEl = document.getElementById('event-main');
    const prevIdx = EVENT_ORDER.indexOf(activeEvent.id);
    const nextIdx = EVENT_ORDER.indexOf(resolvedId);
    const direction = nextIdx >= prevIdx ? 1 : -1;

    /* Immediately glide the glowing top-bar pill from A to B */
    syncActiveChip(resolvedId, true);

    if (!mainEl || prefersReducedMotion()) {
      renderEvent(resolvedId, updateUrl, false);
      return;
    }

    const token = ++switchToken;
    mainEl.style.setProperty('--switch-dir', String(direction));
    mainEl.classList.remove('is-switching-prep', 'is-switching-in');
    mainEl.classList.add('is-switching-out');

    setTimeout(() => {
      if (token !== switchToken) return;

      /* Swap DOM content while faded out */
      renderEvent(resolvedId, updateUrl, false);

      /* Prepare Event B just off-axis, force reflow, then spring in */
      mainEl.classList.remove('is-switching-out');
      mainEl.classList.add('is-switching-prep');
      void mainEl.offsetWidth;

      requestAnimationFrame(() => {
        if (token !== switchToken) return;
        mainEl.classList.remove('is-switching-prep');
        mainEl.classList.add('is-switching-in');

        setTimeout(() => {
          if (token !== switchToken) return;
          mainEl.classList.remove('is-switching-in');
        }, 660);
      });
    }, 210);
  }

  function buildEventSwitcher() {
    const dock = document.querySelector('.event-switcher-dock');
    const mainList = document.getElementById('switcher-main-list');
    const preList = document.getElementById('switcher-pre-list');
    if (!dock || !mainList || !preList) return;

    /* Inject the sliding glow indicator once */
    if (!dock.querySelector('.switcher-glider')) {
      switcherGlider = document.createElement('span');
      switcherGlider.className = 'switcher-glider';
      switcherGlider.setAttribute('aria-hidden', 'true');
      dock.prepend(switcherGlider);
      dock.classList.add('has-glider');
    } else {
      switcherGlider = dock.querySelector('.switcher-glider');
    }

    mainList.innerHTML = '';
    preList.innerHTML = '';

    Object.values(EVENTS_DATA).forEach((ev) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ev-switch-chip';
      btn.setAttribute('data-switch-event', ev.id);
      btn.textContent = ev.title;

      btn.addEventListener('click', () => {
        switchEventSmoothly(ev.id, true);
      });

      if (ev.broadCategory === 'main') mainList.appendChild(btn);
      else preList.appendChild(btn);
    });

    /* Keep glider glued to the active pill on resize, font load, and mobile scroll */
    const resyncGlider = () => {
      const currentChip = dock.querySelector('.ev-switch-chip.is-active');
      if (currentChip) positionGlider(currentChip, isGliding);
    };

    window.addEventListener('resize', () => {
      const currentChip = dock.querySelector('.ev-switch-chip.is-active');
      if (currentChip) positionGlider(currentChip, false);
    }, { passive: true });

    [mainList, preList].forEach((strip) => {
      strip.addEventListener('scroll', resyncGlider, { passive: true });
    });

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        const currentChip = dock.querySelector('.ev-switch-chip.is-active');
        if (currentChip) positionGlider(currentChip, false);
      });
    }
  }

  function renderUserBox() {
    const box = document.getElementById('reg-user-box');
    if (!box) return;
    const user = getSessionUser();
    box.innerHTML = '';

    if (user) {
      const chip = document.createElement('span');
      chip.className = 'live-chip';
      chip.style.alignSelf = 'flex-start';
      chip.textContent = `SIGNED IN · ${user.id}`;

      const name = document.createElement('strong');
      name.textContent = user.name;

      const note = document.createElement('p');
      note.textContent = 'Your profile details have been pre-filled below automatically.';

      box.append(chip, name, note);
    } else {
      const tag = document.createElement('span');
      tag.className = 'mono-tag';
      tag.style.color = 'var(--accent-1)';
      tag.textContent = 'GUEST REGISTRATION MODE';

      const note = document.createElement('p');
      note.innerHTML =
        'You can register directly right now, or <a href="../index.html#login" class="inline-accent-link">Sign in with your Metallum ID</a> to sync all events.';

      box.append(tag, note);
    }
  }

  function prefillFromSession() {
    const user = getSessionUser();
    if (!user) return;
    const leadName = document.getElementById('reg-lead-name');
    const leadEmail = document.getElementById('reg-lead-email');
    const leadPhone = document.getElementById('reg-lead-phone');
    const college = document.getElementById('reg-college');

    if (leadName && user.name && !leadName.value) leadName.value = user.name;
    if (leadEmail && user.email && !leadEmail.value) leadEmail.value = user.email;
    if (leadPhone && user.phone && !leadPhone.value) leadPhone.value = user.phone;
    if (college && user.college && !college.value) college.value = user.college;
  }

  /* Dynamic Teammates Row Builder */
  function createTeammateRow(indexNumber, ev, removable) {
    const row = document.createElement('div');
    row.className = 'teammate-row glass';
    row.setAttribute('data-member-row', 'true');

    const head = document.createElement('div');
    head.className = 'teammate-row-head';

    const title = document.createElement('span');
    title.className = 'mono-tag';
    title.style.color = 'var(--accent-2)';
    title.textContent = `MEMBER ${indexNumber}`;
    head.appendChild(title);

    if (removable) {
      const rmBtn = document.createElement('button');
      rmBtn.type = 'button';
      rmBtn.className = 'remove-member-btn';
      rmBtn.textContent = 'Remove';
      rmBtn.addEventListener('click', () => {
        row.remove();
        renumberTeammates();
      });
      head.appendChild(rmBtn);
    }

    const pair = document.createElement('div');
    pair.className = 'field-pair';

    const nameField = document.createElement('div');
    nameField.className = 'float-field';
    nameField.innerHTML = `
      <input type="text" name="member_name[]" placeholder=" " required />
      <label>Member Full Name</label>
    `;

    const extraField = document.createElement('div');
    extraField.className = 'float-field';
    const extraLabel = ev.memberExtraLabel || 'Email or Phone Number';
    extraField.innerHTML = `
      <input type="text" name="member_contact[]" placeholder=" " required />
      <label>${extraLabel}</label>
    `;

    pair.append(nameField, extraField);
    row.append(head, pair);
    return row;
  }

  function renumberTeammates() {
    const list = document.getElementById('teammates-list');
    const addBtn = document.getElementById('add-member-btn');
    if (!list) return;
    const rows = Array.from(list.querySelectorAll('[data-member-row]'));
    rows.forEach((row, idx) => {
      const tag = row.querySelector('.teammate-row-head .mono-tag');
      if (tag) tag.textContent = `MEMBER ${idx + 2}`;
    });

    const maxExtra = Math.max(0, activeEvent.maxTeam - 1);
    if (addBtn) {
      addBtn.disabled = rows.length >= maxExtra;
      addBtn.textContent =
        rows.length >= maxExtra ? `Max ${activeEvent.maxTeam} Reached` : '+ Add Member';
    }
  }

  function renderRegistrationFormForEvent(ev) {
    const form = document.getElementById('event-registration-form');
    const successPanel = document.getElementById('reg-success-panel');
    if (!form) return;

    form.hidden = false;
    if (successPanel) successPanel.hidden = true;
    form.reset();
    form.querySelectorAll('.is-invalid').forEach((el) => el.classList.remove('is-invalid'));
    form.querySelectorAll('.field-error').forEach((el) => el.remove());

    document.getElementById('reg-event-id').value = ev.id;
    document.getElementById('reg-heading-event').textContent = ev.title;
    document.getElementById('reg-summary-title').textContent = ev.title;
    document.getElementById('reg-team-rule-pill').textContent = ev.teamLabel;

    /* Populate Registration Summary Specs */
    const specsList = document.getElementById('reg-summary-specs');
    if (specsList) {
      specsList.innerHTML = `
        <li><span>Category</span><strong>${ev.broadLabel}</strong></li>
        <li><span>Team Size</span><strong>${ev.teamLabel}</strong></li>
        <li><span>Date</span><strong>${ev.date}</strong></li>
        <li><span>Venue</span><strong>${ev.venue}</strong></li>
        <li><span>Prize Pool</span><strong>${ev.prize}</strong></li>
      `;
    }

    /* Show or Hide Team Name & Teammates Builder */
    const isSolo = ev.maxTeam === 1;
    const teamNameWrap = document.getElementById('team-name-wrap');
    const teamNameInput = document.getElementById('reg-team-name');
    const leadNameLabel = document.getElementById('reg-lead-name-label');
    const teammatesSection = document.getElementById('teammates-section');
    const teammatesList = document.getElementById('teammates-list');
    const teammatesHint = document.getElementById('teammates-hint');

    if (teamNameWrap && teamNameInput) {
      teamNameWrap.hidden = isSolo;
      teamNameInput.required = !isSolo;
    }

    if (leadNameLabel) {
      leadNameLabel.textContent = isSolo ? 'Participant Full Name' : 'Team Leader / Captain Name';
    }

    if (teammatesSection && teammatesList) {
      teammatesList.innerHTML = '';
      if (isSolo) {
        teammatesSection.hidden = true;
      } else {
        teammatesSection.hidden = false;
        const requiredExtra = Math.max(0, ev.minTeam - 1);
        const maxExtra = Math.max(0, ev.maxTeam - 1);

        if (teammatesHint) {
          teammatesHint.textContent =
            requiredExtra > 0
              ? `Requires at least ${ev.minTeam} members total (up to ${ev.maxTeam}). Leader is Member 1.`
              : `Optional teammates: you may compete solo or add up to ${maxExtra} teammates.`;
        }

        for (let i = 0; i < requiredExtra; i += 1) {
          teammatesList.appendChild(createTeammateRow(i + 2, ev, false));
        }
        renumberTeammates();
      }
    }

    /* Render Event-Specific Extra Fields */
    const extraContainer = document.getElementById('event-specific-fields');
    if (extraContainer) {
      extraContainer.innerHTML = '';
      if (Array.isArray(ev.extraFields) && ev.extraFields.length) {
        ev.extraFields.forEach((f) => {
          const wrap = document.createElement('div');
          wrap.className = 'float-field';

          const inp = document.createElement('input');
          inp.type = f.type || 'text';
          inp.id = `extra-${f.id}`;
          inp.name = f.id;
          inp.placeholder = ' ';
          if (f.required) inp.required = true;

          const lbl = document.createElement('label');
          lbl.setAttribute('for', inp.id);
          lbl.textContent = f.label;

          wrap.append(inp, lbl);
          extraContainer.appendChild(wrap);
        });
      }
    }

    renderUserBox();
    prefillFromSession();
  }

  function renderEvent(eventId, updateUrl = false, syncChip = true) {
    const ev = EVENTS_DATA[eventId] || EVENTS_DATA.metalloscape;
    activeEvent = ev;

    document.title = `${ev.title} | METALLUM 8.0 · IIEST Shibpur`;

    if (updateUrl && window.history && window.history.pushState) {
      const nextUrl = `${window.location.pathname}?event=${encodeURIComponent(ev.id)}`;
      window.history.pushState({ eventId: ev.id }, '', nextUrl);
    }

    if (syncChip) {
      syncActiveChip(ev.id, false);
    }

    /* Poster image with clean fallback */
    const posterImg = document.getElementById('ev-poster-img');
    if (posterImg) {
      posterImg.classList.remove('img-broken');
      posterImg.onerror = () => posterImg.classList.add('img-broken');
      posterImg.onload = () => {
        if (posterImg.naturalWidth === 0) posterImg.classList.add('img-broken');
        else posterImg.classList.remove('img-broken');
      };
      posterImg.alt = `${ev.title} Official Poster`;
      posterImg.src = ev.poster;
    }

    document.getElementById('ev-fallback-icon').textContent = ev.icon;
    document.getElementById('ev-fallback-title').textContent = ev.title;
    document.getElementById('ev-fallback-path').textContent = ev.poster.replace('../', '');
    document.getElementById('ev-code-badge').textContent = ev.code;
    document.getElementById('ev-prize-banner').textContent = ev.prize;

    /* Hero Copy & Specs */
    document.getElementById('ev-broad-cat').textContent = ev.broadLabel;
    document.getElementById('ev-sub-cat').textContent = ev.subCategory;
    document.getElementById('ev-title').textContent = ev.title;
    document.getElementById('ev-tagline').textContent = ev.tagline;
    document.getElementById('ev-description').textContent = ev.description;

    document.getElementById('ev-date').textContent = ev.date;
    document.getElementById('ev-venue').textContent = ev.venue;
    document.getElementById('ev-team-size').textContent = ev.teamLabel;
    document.getElementById('ev-fee').textContent = ev.fee;

    /* Stages Timeline */
    const stagesEl = document.getElementById('ev-stages-list');
    if (stagesEl) {
      stagesEl.innerHTML = '';
      ev.stages.forEach((st, idx) => {
        const li = document.createElement('li');
        li.className = 'stage-item';
        li.innerHTML = `
          <span class="stage-num">${String(idx + 1).padStart(2, '0')}</span>
          <div class="stage-content">
            <strong></strong>
            <p></p>
          </div>
        `;
        li.querySelector('strong').textContent = st.title;
        li.querySelector('p').textContent = st.desc;
        stagesEl.appendChild(li);
      });
    }

    /* Guidelines */
    const guideEl = document.getElementById('ev-guidelines-list');
    if (guideEl) {
      guideEl.innerHTML = '';
      ev.guidelines.forEach((rule) => {
        const li = document.createElement('li');
        li.innerHTML = `<span class="rule-bullet" aria-hidden="true">✓</span><span></span>`;
        li.querySelector('span:last-child').textContent = rule;
        guideEl.appendChild(li);
      });
    }

    /* Judging Criteria */
    const judgeEl = document.getElementById('ev-judging-list');
    if (judgeEl) {
      judgeEl.innerHTML = '';
      ev.judging.forEach((item) => {
        const li = document.createElement('li');
        li.innerHTML = `<span class="rule-bullet" aria-hidden="true">★</span><span></span>`;
        li.querySelector('span:last-child').textContent = item;
        judgeEl.appendChild(li);
      });
    }

    /* Deadlines */
    const deadEl = document.getElementById('ev-deadlines-list');
    if (deadEl) {
      deadEl.innerHTML = '';
      ev.deadlines.forEach((d) => {
        const li = document.createElement('li');
        const lbl = document.createElement('span');
        lbl.textContent = d.label;
        const val = document.createElement('strong');
        val.textContent = d.value;
        li.append(lbl, val);
        deadEl.appendChild(li);
      });
    }

    /* Coordinators */
    const coordGrid = document.getElementById('ev-coordinators-grid');
    if (coordGrid) {
      coordGrid.innerHTML = '';
      ev.coordinators.forEach((c) => {
        const card = document.createElement('article');
        card.className = 'coord-card glass';
        const phoneHref = `tel:${c.phone.replace(/\s+/g, '')}`;
        card.innerHTML = `
          <span class="mono-tag card-badge">COORDINATOR</span>
          <h3></h3>
          <span class="coord-role"></span>
          <div class="coord-links">
            <a class="coord-phone"></a>
            <a class="coord-email"></a>
          </div>
        `;
        card.querySelector('h3').textContent = c.name;
        card.querySelector('.coord-role').textContent = c.role;
        const pLink = card.querySelector('.coord-phone');
        pLink.href = phoneHref;
        pLink.textContent = `📞 ${c.phone}`;
        const eLink = card.querySelector('.coord-email');
        eLink.href = `mailto:${c.email}`;
        eLink.textContent = `✉ ${c.email}`;
        coordGrid.appendChild(card);
      });
    }

    renderRegistrationFormForEvent(ev);
  }

  /* ------------------------------------------------------------------------
     REGISTRATION FORM INTERACTIONS & VALIDATION
     ------------------------------------------------------------------------ */
  function generateEventPassId(prefix) {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 5; i += 1) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    return `MT8-${prefix}-${code}`;
  }

  async function syncLiveSessionOnEventPage() {
    const db = window.METALLUM_DB;
    if (!db?.isConfigured) return;

    const { data } = await db.client.auth.getSession();
    const authUser = data?.session?.user;
    const navLoginSpan = document.querySelector('#event-nav-login span');

    if (authUser) {
      const profile = await db.fetchProfile(authUser);
      if (profile && navLoginSpan) {
        navLoginSpan.textContent = profile.name.trim().split(/\s+/)[0].slice(0, 10);
      }
      renderUserBox();
      prefillFromSession();
    } else {
      db.clearCachedSession();
      if (navLoginSpan) navLoginSpan.textContent = 'Login';
      renderUserBox();
    }
  }

  /* ------------------------------------------------------------------------
     REGISTRATION FORM INTERACTIONS, VALIDATION & LIVE SUPABASE INSERT
     ------------------------------------------------------------------------ */
  function initRegistrationHandlers() {
    const db = window.METALLUM_DB;
    const form = document.getElementById('event-registration-form');
    const addMemberBtn = document.getElementById('add-member-btn');
    const teammatesList = document.getElementById('teammates-list');
    const regAnotherBtn = document.getElementById('reg-another-btn');
    const shareBtn = document.getElementById('ev-share-btn');
    const rulebookBtn = document.getElementById('ev-rulebook-btn');

    if (addMemberBtn && teammatesList) {
      addMemberBtn.addEventListener('click', () => {
        const currentCount = teammatesList.querySelectorAll('[data-member-row]').length;
        const maxExtra = Math.max(0, activeEvent.maxTeam - 1);
        if (currentCount >= maxExtra) return;

        teammatesList.appendChild(createTeammateRow(currentCount + 2, activeEvent, true));
        renumberTeammates();
      });
    }

    if (regAnotherBtn) {
      regAnotherBtn.addEventListener('click', () => {
        renderRegistrationFormForEvent(activeEvent);
      });
    }

    if (shareBtn) {
      shareBtn.addEventListener('click', async () => {
        const shareUrl = window.location.href;
        if (navigator.share) {
          try {
            await navigator.share({
              title: `${activeEvent.title} — METALLUM 8.0 (IIEST Shibpur)`,
              text: activeEvent.tagline,
              url: shareUrl
            });
            return;
          } catch { /* fallback to copy */ }
        }
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(shareUrl);
            showToast(`Copied link for ${activeEvent.title}!`, 'success');
            return;
          }
        } catch { /* ignore */ }
        showToast('Share URL ready in your browser address bar.', 'info');
      });
    }

    if (rulebookBtn) {
      rulebookBtn.addEventListener('click', () => {
        showToast(`${activeEvent.title} official PDF rulebook will be linked once 2027 dates lock.`, 'info');
      });
    }

    if (!form) return;

    const setErr = (input, message) => {
      const field = input.closest('.float-field');
      if (!field) return;
      field.classList.add('is-invalid');
      let errEl = field.querySelector('.field-error');
      if (!errEl) {
        errEl = document.createElement('span');
        errEl.className = 'field-error';
        field.appendChild(errEl);
      }
      errEl.textContent = message;
    };

    const clearErr = (input) => {
      const field = input.closest('.float-field');
      if (!field) return;
      field.classList.remove('is-invalid');
      const errEl = field.querySelector('.field-error');
      if (errEl) errEl.textContent = '';
    };

    form.addEventListener('input', (e) => {
      if (e.target instanceof HTMLElement) clearErr(e.target);
    });
    form.addEventListener('change', (e) => {
      if (e.target instanceof HTMLElement) clearErr(e.target);
    });

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      let valid = true;

      const teamName = document.getElementById('reg-team-name');
      const leadName = document.getElementById('reg-lead-name');
      const leadEmail = document.getElementById('reg-lead-email');
      const leadPhone = document.getElementById('reg-lead-phone');
      const college = document.getElementById('reg-college');
      const dept = document.getElementById('reg-dept');
      const year = document.getElementById('reg-year');
      const agree = document.getElementById('reg-agree-rules');

      if (activeEvent.maxTeam > 1 && teamName && teamName.value.trim().length < 2) {
        setErr(teamName, 'Enter your team or squad name');
        valid = false;
      }

      if (!leadName || leadName.value.trim().length < 2) {
        setErr(leadName, 'Enter your full name');
        valid = false;
      }

      if (!leadEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(leadEmail.value.trim())) {
        setErr(leadEmail, 'Enter a valid email address');
        valid = false;
      }

      const phoneDigits = leadPhone ? leadPhone.value.replace(/\D/g, '') : '';
      if (phoneDigits.length < 10 || phoneDigits.length > 13) {
        setErr(leadPhone, 'Enter a valid 10-digit WhatsApp/mobile number');
        valid = false;
      }

      if (!college || college.value.trim().length < 2) {
        setErr(college, 'Enter your college or institution name');
        valid = false;
      }

      if (!dept || dept.value.trim().length < 2) {
        setErr(dept, 'Enter your department or branch');
        valid = false;
      }

      if (!year || !year.value) {
        setErr(year, 'Select your year of study');
        valid = false;
      }

      /* Validate Event-Specific Required Fields */
      form.querySelectorAll('#event-specific-fields input[required]').forEach((inp) => {
        if (!inp.value.trim()) {
          setErr(inp, 'This event field is required');
          valid = false;
        }
      });

      /* Validate Added Teammates */
      form.querySelectorAll('#teammates-list input[required]').forEach((inp) => {
        if (!inp.value.trim()) {
          setErr(inp, 'Required teammate detail');
          valid = false;
        }
      });

      if (agree && !agree.checked) {
        showToast('Please agree to the METALLUM 8.0 event guidelines before submitting.', 'error');
        valid = false;
      }

      if (!valid) {
        if (!prefersReducedMotion()) {
          form.classList.remove('shake-error');
          void form.offsetWidth;
          form.classList.add('shake-error');
        }
        showToast('Please complete all highlighted registration fields.', 'error');
        return;
      }

      if (!db?.isConfigured) {
        showToast('Paste your Supabase URL & Publishable Key in supabase-config.js first.', 'error');
        return;
      }

      const submitBtn = document.getElementById('reg-submit-btn');
      const btnText = submitBtn?.querySelector('span');
      const prevLabel = btnText ? btnText.textContent : 'Confirm Event Registration';

      if (submitBtn) submitBtn.disabled = true;
      if (btnText) btnText.textContent = 'Submitting to METALLUM DB...';

      try {
        const { data: sessionData } = await db.client.auth.getSession();
        const authUser = sessionData?.session?.user || null;

        const passId = generateEventPassId(activeEvent.passPrefix);
        const memberRows = Array.from(form.querySelectorAll('#teammates-list [data-member-row]'));
        const members = memberRows.map((row) => ({
          name: row.querySelector('input[name="member_name[]"]')?.value.trim() || '',
          contact: row.querySelector('input[name="member_contact[]"]')?.value.trim() || ''
        }));

        /* Collect all dynamic event-specific inputs (BGMI ID, Riot ID, GitHub, Topic, etc.) */
        const extraFields = {};
        form.querySelectorAll('#event-specific-fields input').forEach((inp) => {
          const val = inp.value.trim();
          if (inp.name && val) {
            extraFields[inp.name] = val;
          }
        });

        const dbRow = {
          pass_id: passId,
          user_id: authUser ? authUser.id : null,
          event_id: activeEvent.id,
          event_title: activeEvent.title,
          team_name: activeEvent.maxTeam > 1 ? teamName.value.trim() : '',
          leader_name: leadName.value.trim(),
          leader_email: leadEmail.value.trim().toLowerCase(),
          leader_phone: leadPhone.value.trim(),
          college: college.value.trim(),
          department: dept.value.trim(),
          academic_year: year.value,
          members,
          extra_fields: extraFields,
          need_accommodation: Boolean(document.getElementById('reg-need-stay')?.checked),
          status: 'confirmed'
        };

        /* Insert into Postgres (omitting .select() so guest registrations pass anti-scraping RLS) */
        const { error } = await db.client.from('event_registrations').insert(dbRow);

        if (error) {
          if (error.code === '23505') {
            setErr(leadEmail, 'This email is already registered for this event');
            throw new Error(`This email is already registered for ${activeEvent.title}.`);
          }
          throw new Error(error.message || 'Registration could not be saved.');
        }

        /* Sync local cache & live user activity if signed in */
        recordRegisteredEvent(activeEvent.title, { ...dbRow, submittedAt: new Date().toISOString() });
        if (authUser) {
          await db.fetchUserActivity(authUser);
        }

        /* Show Liquid-Glass Confirmation Pass */
        form.hidden = true;
        const successPanel = document.getElementById('reg-success-panel');
        if (successPanel) {
          document.getElementById('success-event-name').textContent = activeEvent.title;
          document.getElementById('success-pass-id').textContent = passId;
          document.getElementById('success-message').textContent =
            activeEvent.maxTeam > 1
              ? `Team "${dbRow.team_name}" is officially registered for ${activeEvent.title}!`
              : `${dbRow.leader_name}, your solo slot for ${activeEvent.title} is locked in!`;
          document.getElementById('success-meta').textContent =
            `Saved for ${dbRow.leader_email} · ${dbRow.college} (${1 + members.length} participant${members.length ? 's' : ''}). Keep your Pass ID safe for check-in.`;
          successPanel.hidden = false;
          successPanel.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }

        showToast(`Registered for ${activeEvent.title} (${passId})!`, 'success');
      } catch (err) {
        if (!prefersReducedMotion()) {
          form.classList.remove('shake-error');
          void form.offsetWidth;
          form.classList.add('shake-error');
        }
        showToast(err.message || 'Could not complete registration. Please try again.', 'error');
      } finally {
        if (submitBtn) submitBtn.disabled = false;
        if (btnText) btnText.textContent = prevLabel;
      }
    });
  }

  /* ------------------------------------------------------------------------
     BOOTSTRAP EVENT PAGE FROM URL QUERY (?event=...&action=register)
     ------------------------------------------------------------------------ */
  const boot = () => {
    initThemeAndNav();
    buildEventSwitcher();
    initRegistrationHandlers();

    const params = new URLSearchParams(window.location.search);
    const requestedEvent = (params.get('event') || 'metalloscape').toLowerCase();
    const action = params.get('action');

    renderEvent(requestedEvent, false);
    syncLiveSessionOnEventPage();

    /* Handle browser Back/Forward across switched events */
    window.addEventListener('popstate', () => {
      const nextParams = new URLSearchParams(window.location.search);
      switchEventSmoothly((nextParams.get('event') || 'metalloscape').toLowerCase(), false);
    });

    /* Auto-scroll smoothly to registration form when arriving via "Register" button */
    if (action === 'register' || window.location.hash === '#register-section') {
      setTimeout(() => {
        const regSection = document.getElementById('register-section');
        if (!regSection) return;
        const navCapsule = document.querySelector('.nav-capsule');
        const offset = navCapsule ? navCapsule.getBoundingClientRect().height + 24 : 96;
        window.scrollTo({
          top: Math.max(0, regSection.getBoundingClientRect().top + window.scrollY - offset),
          behavior: prefersReducedMotion() ? 'auto' : 'smooth'
        });
      }, 180);
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
