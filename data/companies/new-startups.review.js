// Every candidate for the Startups page (startups.html) that was checked and left out,
// and the open leads, so nobody has to re-research a startup that was already ruled out.
// NEW-STARTUPS.md explains the method; scripts/new-startups.mjs reports on the list.
// The national counts the list is measured against are in data/national.js.

const NEW_STARTUP_REVIEW = {
  // The day the last full review pass finished (every entry and rejection checked).
  reviewed: "2026-10-05",
  reasons: {
    "before-window": "First registered before the three-year window opened.",
    "not-german": "Not entered in a German commercial register.",
    "out-of-scope": "Outside the map's seven domains, or not a technology product.",
    unverified: "No website could be tied to the register entry through the company's own imprint.",
    "not-new": "A renamed, re-registered or carved-out older business.",
    duplicate: "Already on the map under another name or entity.",
    inactive: "Deleted, in liquidation or insolvent."
  },
  // Every candidate checked and left out. The validator refuses a new entry whose
  // register number appears here, so a ruled-out startup cannot slip back in by
  // accident; move it out of this list deliberately if the reason no longer holds
  // (an "unverified" one whose website turns up, say).
  rejected: [
    {
      name: "TYTAN Technologies",
      reason: "before-window",
      legalName: "TYTAN Technologies GmbH",
      register: "Amtsgericht München HRB 287624",
      registered: "2023-09-26",
      checked: "2026-10-05",
      source: "https://www.northdata.de/TYTAN+Technologies+GmbH,+M%C3%BCnchen/Amtsgericht+M%C3%BCnchen+HRB+287624",
      note: "Registered nine days before the window opened."
    },
    {
      name: "Manex AI",
      reason: "before-window",
      legalName: "Manex AI GmbH",
      register: "Amtsgericht München HRB 287573",
      registered: "2023-09-22",
      checked: "2026-10-05",
      source: "https://www.northdata.de/Manex+AI+GmbH,+M%C3%BCnchen/Amtsgericht+M%C3%BCnchen+HRB+287573"
    },
    {
      name: "Interloom",
      reason: "before-window",
      legalName: "Interloom Technologies GmbH",
      register: "Amtsgericht München HRB 287622",
      registered: "2023-09-26",
      checked: "2026-10-05",
      source: "https://www.northdata.de/Interloom+Technologies+GmbH,+M%C3%BCnchen/Amtsgericht+M%C3%BCnchen+HRB+287622"
    },
    {
      name: "Alpine Eagle",
      reason: "before-window",
      legalName: "Alpine Eagle GmbH",
      register: "Amtsgericht München HRB 286074",
      registered: "2023-07-17",
      checked: "2026-10-05",
      source: "https://www.northdata.de/Alpine+Eagle+GmbH,+M%C3%BCnchen/Amtsgericht+M%C3%BCnchen+HRB+286074",
      note: "Stays on the map as a regular startup."
    },
    {
      name: "Proxima Fusion",
      reason: "before-window",
      legalName: "Proxima Fusion GmbH",
      register: "Amtsgericht München HRB 283423",
      registered: "2023-03-23",
      checked: "2026-10-05",
      source: "https://www.northdata.de/Proxima+Fusion+GmbH,+M%C3%BCnchen/Amtsgericht+M%C3%BCnchen+HRB+283423"
    },
    {
      name: "Olivaw",
      reason: "before-window",
      legalName: "Olivaw GmbH",
      register: "Amtsgericht München HRB 283129",
      registered: "2023-03-14",
      checked: "2026-10-05",
      source: "https://www.northdata.de/Olivaw+GmbH,+M%C3%BCnchen/Amtsgericht+M%C3%BCnchen+HRB+283129"
    },
    {
      name: "Langdock",
      reason: "before-window",
      legalName: "Langdock GmbH",
      register: "Amtsgericht Charlottenburg (Berlin) HRB 254499 B",
      registered: "2023-07-11",
      checked: "2026-10-05",
      source: "https://www.northdata.de/Langdock+GmbH,+Berlin/Amtsgericht+Charlottenburg+(Berlin)+HRB+254499+B"
    },
    {
      name: "Synthflow",
      reason: "before-window",
      legalName: "AgentFlow AI GmbH",
      register: "Amtsgericht Charlottenburg (Berlin) HRB 255004 B",
      registered: "2023-07-26",
      checked: "2026-10-05",
      source: "https://www.northdata.de/AgentFlow+AI+GmbH,+Berlin/Amtsgericht+Charlottenburg+(Berlin)+HRB+255004+B",
      note: "Legal entity AgentFlow AI GmbH."
    },
    {
      name: "Telekinesis",
      reason: "before-window",
      legalName: "Telekinesis GmbH",
      register: "Amtsgericht Darmstadt HRB 105059",
      registered: "2023-06-06",
      checked: "2026-10-05",
      source: "https://www.northdata.de/Telekinesis+GmbH,+Darmstadt/Amtsgericht+Darmstadt+HRB+105059"
    },
    {
      name: "red cable robots",
      reason: "before-window",
      legalName: "red cable robots GmbH",
      register: "Amtsgericht Kleve HRB 20816",
      registered: "2023-07-03",
      checked: "2026-10-05",
      source: "https://www.northdata.de/red+cable+robots+GmbH,+Duisburg/Amtsgericht+Kleve+HRB+20816"
    },
    {
      name: "ISPTech",
      reason: "before-window",
      legalName: "InSpacePropulsion Technologies GmbH",
      register: "Amtsgericht Stuttgart HRB 790914",
      registered: "2023-08-29",
      checked: "2026-10-05",
      source: "https://www.northdata.de/InSpacePropulsion+Technologies+GmbH,+Ludwigsburg/Amtsgericht+Stuttgart+HRB+790914",
      note: "Legal entity InSpacePropulsion Technologies GmbH."
    },
    {
      name: "Mana Robotics",
      reason: "before-window",
      legalName: "Mana Robotics GmbH",
      register: "Amtsgericht Dresden HRB 44022",
      registered: "2023-05-10",
      checked: "2026-10-05",
      source: "https://www.northdata.de/Mana+Robotics+GmbH,+Dresden/Amtsgericht+Dresden+HRB+44022"
    },
    {
      name: "GEMESYS",
      reason: "before-window",
      legalName: "GEMESYS GmbH",
      register: "Amtsgericht Bochum HRB 20697",
      registered: "2023-04-06",
      checked: "2026-10-05",
      source: "https://www.northdata.de/GEMESYS+GmbH,+Bochum/Amtsgericht+Bochum+HRB+20697"
    },
    {
      name: "bitteiler",
      reason: "before-window",
      legalName: "bitteiler GmbH",
      register: "Amtsgericht Dresden HRB 43792",
      registered: "2023-02-28",
      checked: "2026-10-05",
      source: "https://www.northdata.de/bitteiler+GmbH,+Dresden/Amtsgericht+Dresden+HRB+43792"
    },
    {
      name: "deeplify",
      reason: "before-window",
      legalName: "deeplify GmbH",
      register: "Amtsgericht Düsseldorf HRB 113755",
      movedFrom: "Amtsgericht Bochum HRB 20614",
      registered: "2023-02-27",
      checked: "2026-10-05",
      source: "https://www.northdata.de/deeplify+GmbH,+D%C3%BCsseldorf/Amtsgericht+D%C3%BCsseldorf+HRB+113755"
    },
    {
      name: "N Robotics",
      reason: "before-window",
      legalName: "N Robotics GmbH",
      register: "Amtsgericht Charlottenburg (Berlin) HRB 232374 B",
      registered: "2021-08-10",
      checked: "2026-10-05",
      source: "https://www.northdata.de/N+Robotics+GmbH,+Berlin/Amtsgericht+Charlottenburg+(Berlin)+HRB+232374+B"
    },
    {
      name: "sequire technology",
      reason: "before-window",
      legalName: "sequire technology GmbH",
      register: "Amtsgericht Saarbrücken HRB 107636",
      registered: "2021-07-27",
      checked: "2026-10-05",
      source: "https://www.northdata.de/sequire+technology+GmbH,+Saarbr%C3%BCcken/Amtsgericht+Saarbr%C3%BCcken+HRB+107636"
    },
    {
      name: "nerou",
      reason: "before-window",
      legalName: "nerou GmbH",
      register: "Amtsgericht Köln HRB 105571",
      registered: "2021-04-12",
      checked: "2026-10-05",
      source: "https://www.northdata.de/nerou+GmbH,+K%C3%B6ln/Amtsgericht+K%C3%B6ln+HRB+105571"
    },
    {
      name: "NanoStruct",
      reason: "before-window",
      legalName: "NanoStruct GmbH",
      register: "Amtsgericht Würzburg HRB 15520",
      registered: "2021-02-16",
      checked: "2026-10-05",
      source: "https://www.northdata.de/NanoStruct+GmbH,+W%C3%BCrzburg/Amtsgericht+W%C3%BCrzburg+HRB+15520"
    },
    {
      name: "Framework Robotics",
      reason: "before-window",
      legalName: "Framework Robotics GmbH",
      register: "Amtsgericht Rostock HRB 15088",
      registered: "2020-10-29",
      checked: "2026-10-05",
      source: "https://www.northdata.de/Framework+Robotics+GmbH,+Rostock/Amtsgericht+Rostock+HRB+15088"
    },
    {
      name: "encentive",
      reason: "before-window",
      legalName: "encentive GmbH",
      register: "Amtsgericht Kiel HRB 22238 KI",
      registered: "2020-10-05",
      checked: "2026-10-05",
      source: "https://www.northdata.de/encentive+GmbH,+Neum%C3%BCnster/Amtsgericht+Kiel+HRB+22238+KI"
    },
    {
      name: "Agvolution",
      reason: "before-window",
      legalName: "Agvolution GmbH",
      register: "Amtsgericht Göttingen HRB 206002",
      registered: "2020-05-27",
      checked: "2026-10-05",
      source: "https://www.northdata.de/Agvolution+GmbH,+G%C3%B6ttingen/Amtsgericht+G%C3%B6ttingen+HRB+206002"
    },
    {
      name: "stackOcean",
      reason: "before-window",
      legalName: "stackOcean GmbH",
      register: "Amtsgericht Kiel HRB 21270 KI",
      registered: "2019-12-06",
      checked: "2026-10-05",
      source: "https://www.northdata.de/stackOcean+GmbH,+Kiel/Amtsgericht+Kiel+HRB+21270+KI",
      note: "Also deleted from the register on 2026-07-15."
    },
    {
      name: "akeno",
      reason: "before-window",
      legalName: "akeno GmbH",
      register: "Amtsgericht Hamburg HRB 155727",
      registered: "2017-06-30",
      checked: "2026-10-05",
      source: "https://www.northdata.de/akeno+GmbH,+Hamburg/Amtsgericht+Hamburg+HRB+155727",
      note: "An older company renamed, not a new founding."
    },
    {
      name: "DAIKI",
      reason: "not-german",
      legalName: "DAIKI GmbH",
      registered: "2023-06-06",
      checked: "2026-10-05",
      source: "https://www.northdata.de/DAIKI+GmbH,+Wien",
      note: "Registered in the Austrian Firmenbuch (Vienna)."
    },
    {
      name: "Twogee Biotech",
      reason: "out-of-scope",
      legalName: "Twogee Biotech GmbH",
      register: "Amtsgericht München HRB 305097",
      registered: "2025-07-24",
      checked: "2026-10-05",
      source: "https://www.northdata.de/Twogee+Biotech+GmbH,+Planegg/Amtsgericht+M%C3%BCnchen+HRB+305097",
      note: "Biotech, outside the map's seven domains."
    },
    {
      name: "SynthesEyes",
      reason: "out-of-scope",
      legalName: "SynthesEyes GmbH",
      register: "Amtsgericht München HRB 294071",
      registered: "2024-06-26",
      checked: "2026-10-05",
      source: "https://www.northdata.de/SynthesEyes+GmbH,+M%C3%BCnchen/Amtsgericht+M%C3%BCnchen+HRB+294071",
      note: "Surgical training simulators (medtech), outside the map's domains."
    },
    {
      name: "DeepEn",
      reason: "out-of-scope",
      legalName: "DeepEn GmbH",
      register: "Amtsgericht Jena HRB 521680",
      registered: "2024-02-14",
      checked: "2026-10-05",
      source: "https://www.northdata.de/DeepEn+GmbH,+Jena/Amtsgericht+Jena+HRB+521680",
      note: "Holographic endoscopes for neuroscience (medtech), outside the map's domains."
    },
    {
      name: "Project Q",
      reason: "unverified",
      legalName: "Project Q GmbH",
      register: "Amtsgericht München HRB 293687",
      registered: "2024-06-07",
      checked: "2026-10-05",
      source: "https://www.northdata.de/Project+Q+GmbH,+M%C3%BCnchen/Amtsgericht+M%C3%BCnchen+HRB+293687",
      note: "project-q.eu serves no working HTTPS and its HTTP page names a different address; no website could be tied to the register entry."
    },
    {
      name: "SE3 Labs",
      reason: "unverified",
      legalName: "SE3 Labs GmbH",
      register: "Amtsgericht München HRB 289526",
      registered: "2023-12-18",
      checked: "2026-10-05",
      source: "https://www.northdata.de/SE3+Labs+GmbH,+M%C3%BCnchen/Amtsgericht+M%C3%BCnchen+HRB+289526",
      note: "se3labs.com is a parked domain; no website could be tied to the register entry."
    },
    {
      name: "VREY",
      reason: "unverified",
      legalName: "RE Joule GmbH",
      register: "Amtsgericht Charlottenburg (Berlin) HRB 267874 B",
      registered: "2024-09-24",
      checked: "2026-10-05",
      source: "https://www.northdata.de/RE+Joule+GmbH,+Berlin/Amtsgericht+Charlottenburg+(Berlin)+HRB+267874+B",
      note: "Legal entity RE Joule GmbH; vrey.de has an invalid TLS certificate and no readable imprint."
    },
    {
      name: "The Robot Learning Company",
      reason: "unverified",
      legalName: "The Robot Learning Company GmbH",
      register: "Amtsgericht München HRB 301278",
      registered: "2025-04-02",
      checked: "2026-10-05",
      source: "https://www.northdata.de/The+Robot+Learning+Company+GmbH,+M%C3%BCnchen/Amtsgericht+M%C3%BCnchen+HRB+301278",
      note: "robot-learning.co shows no imprint, so the site cannot be tied to the register entry."
    },
    {
      name: "2Sync",
      reason: "unverified",
      legalName: "2Sync GmbH",
      register: "Amtsgericht Potsdam HRB 39154",
      registered: "2024-02-23",
      checked: "2026-10-05",
      source: "https://www.northdata.de/2Sync+GmbH,+Potsdam/Amtsgericht+Potsdam+HRB+39154",
      note: "2sync.com belongs to someone else, and a vendor listing dates the business to 2018."
    },
    {
      name: "Nomadic Drones",
      reason: "unverified",
      legalName: "Yellow-TS UG",
      register: "Amtsgericht Frankfurt am Main HRB 123329",
      registered: "2021-06-11",
      checked: "2026-10-05",
      source: "https://www.northdata.de/Yellow-TS+UG,+Frankfurt+a.+Main/Amtsgericht+Frankfurt+am+Main+HRB+123329",
      note: "The imprint on nomadic-drones.com names Yellow-TS UG, registered 2021."
    },
    {
      name: "revel8",
      reason: "before-window",
      legalName: "revel8 GmbH",
      register: "Amtsgericht München HRB 287782",
      registered: "2023-10-05",
      checked: "2026-11-07",
      source: "https://www.online-handelsregister.de/handelsregisterauszug/by/Muenchen/HRB/287782",
      note: "A month before the window opened; the register page still names it CS Company Shield GmbH."
    },
    {
      name: "DeepSynergy.AI",
      reason: "before-window",
      legalName: "DeepSynergy.AI GmbH",
      register: "Amtsgericht Traunstein HRB 31965",
      registered: "2023-05-26",
      checked: "2026-11-07",
      source: "https://www.online-handelsregister.de/handelsregisterauszug/by/Traunstein/HRB/31965"
    },
    {
      name: "Inline Process Solutions",
      reason: "before-window",
      legalName: "Inline Process Solutions GmbH",
      register: "Amtsgericht Kaiserslautern HRB 33787",
      registered: "2023-10-10",
      checked: "2026-11-07",
      source: "https://www.online-handelsregister.de/handelsregisterauszug/rp/Kaiserslautern/HRB/33787"
    },
    {
      name: "Marble Imaging",
      reason: "before-window",
      legalName: "Marble Imaging GmbH",
      register: "Amtsgericht Bremen HRB 41893 HB",
      checked: "2026-11-07",
      source: "https://www.online-handelsregister.de/handelsregisterauszug/hb/Bremen/HRB/41893HB",
      note: "Says it was founded in August 2023, and its first shareholder list is dated 18 September 2023. The register page's April 2024 date is later than that, so it cannot be the first entry."
    },
    {
      name: "Astrait",
      reason: "before-window",
      legalName: "ASTRAIT UG (haftungsbeschränkt)",
      register: "Amtsgericht Bremen HRB 36985 HB",
      checked: "2026-11-07",
      source: "https://www.starthaus-bremen.de/en/page/media-centre/success-stories/astrait-esa",
      note: "Started in 2021 as Levity Space; the register page's date field says June 2021."
    },
    {
      name: "goodBytz",
      reason: "before-window",
      legalName: "GoodBytz GmbH",
      register: "Amtsgericht Hamburg HRB 171538",
      registered: "2021-10-19",
      checked: "2026-11-07",
      source: "https://www.online-handelsregister.de/handelsregisterauszug/hh/Hamburg/HRB/171538"
    },
    {
      name: "Procuros",
      reason: "before-window",
      legalName: "Procuros GmbH",
      register: "Amtsgericht Hamburg HRB 169672",
      registered: "2021-06-28",
      checked: "2026-11-07",
      source: "https://www.online-handelsregister.de/handelsregisterauszug/hh/Hamburg/HRB/169672"
    },
    {
      name: "hansetherm",
      reason: "not-new",
      legalName: "hansetherm GmbH",
      register: "Amtsgericht Hamburg HRB 174065",
      checked: "2026-11-07",
      source: "https://www.online-handelsregister.de/handelsregisterauszug/hh/Hamburg/HRB/174065",
      note: "Its register entry dates from March 2022, under the name KLT Health Services GmbH."
    },
    {
      name: "Rabot Energy",
      reason: "not-new",
      legalName: "RABOT Energy DE GmbH",
      register: "Amtsgericht Hamburg HRB 194021",
      checked: "2026-11-07",
      source: "https://www.htgf.de/en/portfolio/htgffamily/rabot-energy/",
      note: "Founded in 2021 as Rabot Charge; this entity came out of a conversion in 2025."
    },
    {
      name: "Digid",
      reason: "before-window",
      legalName: "digid GmbH",
      register: "Amtsgericht Mainz HRB 50564",
      checked: "2026-11-07",
      source: "https://www.online-handelsregister.de/handelsregisterauszug/rp/Mainz/HRB/50564",
      note: "Moved from Frankfurt, where it was entered in March 2021 under another name."
    },
    {
      name: "TENTA VISION",
      reason: "before-window",
      checked: "2026-11-07",
      source: "https://www.hochschule-trier.de/hochschule/aktuelles/news-und-pressemitteilungen/news-detail/erfolgreiche-wissenschaftliche-ausgruendung-an-der-hochschule-trier",
      note: "Founded in autumn 2022."
    },
    {
      name: "Bareways",
      reason: "before-window",
      legalName: "Bareways GmbH",
      register: "Amtsgericht Lübeck HRB 19028 HL",
      registered: "2019-06-28",
      checked: "2026-11-07",
      source: "https://www.online-handelsregister.de/handelsregisterauszug/sh/Luebeck/HRB/19028HL"
    },
    {
      name: "HEIONTEC",
      reason: "before-window",
      legalName: "HEIONIT GmbH",
      register: "Amtsgericht Lübeck HRB 23116 HL",
      checked: "2026-11-07",
      source: "https://www.online-handelsregister.de/handelsregisterauszug/sh/Luebeck/HRB/23116HL",
      note: "The register page's date field says November 2022."
    },
    {
      name: "Flucto",
      reason: "before-window",
      legalName: "Flucto GmbH",
      register: "Amtsgericht Bremen HRB 36239 HB",
      registered: "2020-11-24",
      checked: "2026-11-07",
      source: "https://www.online-handelsregister.de/handelsregisterauszug/hb/Bremen/HRB/36239HB"
    },
    {
      name: "thermal DRONES",
      reason: "before-window",
      legalName: "thermal DRONES GmbH",
      register: "Amtsgericht Stralsund HRB 21335",
      registered: "2020-08-31",
      checked: "2026-11-07",
      source: "https://www.online-handelsregister.de/handelsregisterauszug/mv/Stralsund/HRB/21335"
    },
    {
      name: "Warmwind",
      reason: "before-window",
      legalName: "Warmwind AG",
      register: "Amtsgericht Jena HRB 519308",
      checked: "2026-11-07",
      source: "https://www.online-handelsregister.de/handelsregisterauszug/th/Jena/HRB/519308",
      note: "The register page's date field says March 2022; it was renamed from eva AG in 2025."
    },
    {
      name: "Quantum Optics Jena",
      reason: "before-window",
      checked: "2026-11-07",
      source: "https://www.iof.fraunhofer.de/en/pressrelease/2021/quantum-optics-jena.html",
      note: "Spun out of Fraunhofer IOF in 2020."
    },
    {
      name: "Voodin Blade Technology",
      reason: "before-window",
      checked: "2026-11-07",
      source: "https://electrek.co/2024/05/03/german-startup-pioneering-recyclable-wooden-wind-turbine-blades/",
      note: "Founded in 2021."
    },
    {
      name: "Lumeox",
      reason: "out-of-scope",
      legalName: "Lumeox GmbH",
      register: "Amtsgericht Lübeck HRB 24934 HL",
      registered: "2024-05-06",
      checked: "2026-11-07",
      source: "https://lumeox.health/en/about/",
      note: "Blood analysis for emergency medicine: medtech."
    },
    {
      name: "Regascold",
      reason: "before-window",
      legalName: "REGASCOLD GmbH",
      register: "Amtsgericht Aachen HRB 28057",
      checked: "2026-12-17",
      source: "https://www.online-handelsregister.de/handelsregisterauszug/nw/Aachen/HRB/28057/REGASCOLD-GmbH",
      note: "The register page shows a shareholder list filed on 2020-04-01."
    },
    {
      name: "assemblean",
      reason: "before-window",
      legalName: "assemblean GmbH",
      register: "Amtsgericht Paderborn HRB 15181",
      checked: "2026-12-17",
      source: "https://www.online-handelsregister.de/handelsregisterauszug/nw/Paderborn/HRB/15181/assemblean-GmbH",
      note: "The register page shows a shareholder list filed on 2021-05-21."
    },
    {
      name: "Omnivore Recycling",
      reason: "before-window",
      legalName: "Omnivore Recycling GmbH",
      register: "Amtsgericht Aachen HRB 25668",
      movedFrom: "Amtsgericht Dortmund HRB 33297",
      checked: "2026-12-17",
      source: "https://www.online-handelsregister.de/handelsregisterauszug/nw/Aachen/HRB/25668/Hermetia-Tech-GmbH",
      note: "Formerly Hermetia Tech GmbH. The register page shows a shareholder list filed on 2022-03-30."
    },
    {
      name: "Vehicle SoundLab",
      reason: "before-window",
      legalName: "Vehicle SoundLab UG (haftungsbeschränkt)",
      register: "Amtsgericht Dortmund HRB 35437",
      registered: "2023-09-06",
      checked: "2026-12-17",
      source: "https://www.online-handelsregister.de/handelsregisterauszug/nw/Dortmund/HRB/35437/Vehicle-SoundLab-UG-haftungsbeschraenkt"
    },
    {
      name: "SNAP DISCOVERY",
      reason: "before-window",
      legalName: "SNAP DISCOVERY AG",
      register: "Amtsgericht Bochum HRB 20791",
      registered: "2023-05-17",
      checked: "2026-12-17",
      source: "https://www.online-handelsregister.de/handelsregisterauszug/nw/Bochum/HRB/20791/SNAP-DISCOVERY-AG"
    },
    {
      name: "vGreens",
      reason: "before-window",
      legalName: "vGreens Holding GmbH",
      register: "Amtsgericht Essen HRB 35546",
      checked: "2026-12-17",
      source: "https://www.online-handelsregister.de/handelsregisterauszug/nw/Essen/HRB/35546/vGreens-Holding-GmbH",
      note: "The register page shows a shareholder list filed on 2022-05-20."
    },
    {
      name: "OMMM",
      reason: "before-window",
      legalName: "OMMM Operations Management Solutions GmbH",
      register: "Amtsgericht Köln HRB 113526",
      checked: "2026-12-17",
      source: "https://www.online-handelsregister.de/handelsregisterauszug/nw/Koeln/HRB/113526/OMMM-Operations-Management-Solutions-GmbH",
      note: "The register page shows a shareholder list filed on 2019-07-01."
    },
    {
      name: "Tomorrow Things",
      reason: "before-window",
      legalName: "Tomorrow Things GmbH",
      register: "Amtsgericht Bonn HRB 27798",
      registered: "2023-02-06",
      checked: "2026-12-17",
      source: "https://www.online-handelsregister.de/handelsregisterauszug/nw/Bonn/HRB/27798/Tomorrow-Things-GmbH"
    },
    {
      name: "AgPrime",
      reason: "before-window",
      legalName: "AgPrime GmbH",
      register: "Amtsgericht Aachen HRB 24711",
      checked: "2026-12-17",
      source: "https://www.online-handelsregister.de/handelsregisterauszug/nw/Aachen/HRB/24711/AgPrime-GmbH",
      note: "The register page shows a shareholder list filed on 2021-04-12."
    },
    {
      name: "BHFM Technologies",
      reason: "before-window",
      legalName: "BHFM Technologies GmbH",
      register: "Amtsgericht Krefeld HRB 20686",
      checked: "2026-12-17",
      source: "https://www.online-handelsregister.de/handelsregisterauszug/nw/Krefeld/HRB/20686/BHFM-Technologies-GmbH",
      note: "The register page shows a shareholder list filed on 2021-07-12."
    },
    {
      name: "ZELOCON",
      reason: "before-window",
      legalName: "ZELOCON GmbH",
      register: "Amtsgericht Iserlohn HRB 10598",
      registered: "2023-05-04",
      checked: "2026-12-17",
      source: "https://www.online-handelsregister.de/handelsregisterauszug/nw/Iserlohn/HRB/10598/ZELOCON-GmbH"
    },
    {
      name: "ECEON",
      reason: "before-window",
      legalName: "ECEON GmbH",
      register: "Amtsgericht Köln HRB 112255",
      registered: "2022-10-07",
      checked: "2026-12-17",
      source: "https://www.online-handelsregister.de/handelsregisterauszug/nw/Koeln/HRB/112255/ECEON-GmbH"
    },
    {
      name: "production.AI",
      reason: "before-window",
      legalName: "production.AI GmbH",
      register: "Amtsgericht Aachen HRB 27178",
      checked: "2026-12-17",
      source: "https://www.online-handelsregister.de/handelsregisterauszug/nw/Aachen/HRB/27178/productionAI-GmbH",
      note: "The register page shows a shareholder list filed on 2023-11-17."
    },
    {
      name: "RIZM",
      reason: "before-window",
      legalName: "Kerith GmbH",
      register: "Amtsgericht Münster HRB 20800",
      registered: "2023-02-02",
      checked: "2026-12-17",
      source: "https://www.online-handelsregister.de/handelsregisterauszug/nw/Muenster/HRB/20800/Kerith-GmbH"
    },
    {
      name: "bluepic",
      reason: "before-window",
      legalName: "FellowBlue GmbH",
      register: "Amtsgericht Köln HRB 116136",
      registered: "2023-09-11",
      checked: "2026-12-17",
      source: "https://www.online-handelsregister.de/handelsregisterauszug/nw/Koeln/HRB/116136/FellowBlue-GmbH"
    },
    {
      name: "kiresult",
      reason: "before-window",
      legalName: "kiresult GmbH",
      register: "Amtsgericht Bonn HRB 30321",
      movedFrom: "Amtsgericht Köln HRB 102203",
      checked: "2026-12-17",
      source: "https://www.online-handelsregister.de/handelsregisterauszug/nw/Bonn/HRB/30321/kiresult-GmbH",
      note: "Moved from Cologne in January 2026. The register page shows a shareholder list filed on 2020-07-03."
    },
    {
      name: "NXT Spectra",
      reason: "before-window",
      legalName: "ChemInnovation GmbH",
      register: "Amtsgericht Köln HRB 125148",
      movedFrom: "Amtsgericht Münster HRB 21259",
      checked: "2026-12-17",
      source: "https://www.online-handelsregister.de/handelsregisterauszug/nw/Koeln/HRB/125148/ChemInnovation-GmbH",
      note: "Moved from Münster in October 2025. The register page shows a shareholder list filed on 2023-09-20."
    },
    {
      name: "colloc.AI",
      reason: "before-window",
      legalName: "colloc.AI GmbH",
      register: "Amtsgericht Coesfeld HRB 19880",
      registered: "2021-08-06",
      checked: "2026-12-17",
      source: "https://www.online-handelsregister.de/handelsregisterauszug/nw/Coesfeld/HRB/19880/collocAl-UG-haftungsbeschraenkt"
    },
    {
      name: "addsensors",
      reason: "before-window",
      legalName: "addsensors GmbH",
      register: "Amtsgericht Bad Oeynhausen HRB 18665",
      checked: "2026-12-17",
      source: "https://addsensors.com/",
      note: "The company says its business began in 2020 inside innoME GmbH and became a company of its own in 2023."
    },
    {
      name: "DEFENDERBOX",
      reason: "out-of-scope",
      legalName: "SMB Cybersecurity GmbH",
      register: "Amtsgericht Siegen HRB 13782",
      registered: "2024-02-29",
      checked: "2026-12-17",
      source: "https://www.online-handelsregister.de/handelsregisterauszug/nw/Siegen/HRB/13782/SMB-Cybersecurity-GmbH",
      note: "Resells another company's security-testing platform."
    },
    {
      name: "Tavon",
      reason: "out-of-scope",
      legalName: "Tavon GmbH",
      register: "Amtsgericht Bonn HRB 31034",
      registered: "2026-09-24",
      checked: "2026-12-17",
      source: "https://www.online-handelsregister.de/handelsregisterauszug/nw/Bonn/HRB/31034/Tavon-GmbH",
      note: "A consultancy."
    },
    {
      name: "justReporting",
      reason: "out-of-scope",
      legalName: "justReporting GmbH Wirtschaftsprüfungsgesellschaft",
      register: "Amtsgericht Düsseldorf HRB 108002",
      registered: "2025-02-11",
      checked: "2026-12-17",
      source: "https://www.online-handelsregister.de/handelsregisterauszug/nw/Duesseldorf/HRB/108002/justReporting-GmbH-Wirtschaftspruefungsgesellschaft",
      note: "An auditing firm."
    },
    {
      name: "Finokapi",
      reason: "out-of-scope",
      legalName: "Finokapi GmbH",
      register: "Amtsgericht Düsseldorf HRB 108921",
      registered: "2025-05-12",
      checked: "2026-12-17",
      source: "https://www.online-handelsregister.de/handelsregisterauszug/nw/Duesseldorf/HRB/108921/Finokapi-GmbH",
      note: "Fintech."
    },
    {
      name: "CareNode",
      reason: "out-of-scope",
      legalName: "CareNode GmbH",
      register: "Amtsgericht Wuppertal HRB 36038",
      registered: "2025-09-08",
      checked: "2026-12-17",
      source: "https://www.online-handelsregister.de/handelsregisterauszug/nw/Wuppertal/HRB/36038/CareNode-GmbH",
      note: "Health care software."
    },
    {
      name: "PREVERY",
      reason: "out-of-scope",
      legalName: "PREVERY UG (haftungsbeschränkt)",
      register: "Amtsgericht Köln HRB 124775",
      registered: "2025-09-17",
      checked: "2026-12-17",
      source: "https://www.online-handelsregister.de/handelsregisterauszug/nw/Koeln/HRB/124775/PREVERY-UG-haftungsbeschraenkt",
      note: "A health app."
    }
  ],
  // Named in a source as a young German tech startup, but not yet checked. The next
  // review pass starts here. scripts/find-startups.mjs adds to the end of this list, with
  // whatever it could find: `source` is the article, `imprint` and `register` what the
  // company's own imprint says, `registered` and `registerPage` the first entry where a
  // public mirror settled it (all unconfirmed until the five-step check), `note` its guess
  // at the sector and what is still open. It expects this array to stay the last thing in the file.
  leads: [
    {
      name: "Telerion Robotics",
      city: "Bonn",
      state: "nrw",
      note: "sector guess: robotics; robots that a person controls from afar, from the University of Bonn's NimbRo team; no register entry read yet",
      website: "https://www.telerion.com",
      source: "https://accelerator.high-tech.nrw/batch-8/telerion-robotics/",
      found: "2026-12-17",
      imprint: "https://www.telerion.com/impressum/"
    },
    {
      name: "Treffplan",
      city: "Zülpich",
      note: "sector guess: software; owners' meetings for property managers; imprint and register page read, an independent source is still missing",
      website: "https://treffplan.de/",
      source: "https://treffplan.de/impressum/index.html",
      found: "2026-12-17",
      legalName: "Treffplan GmbH",
      register: "Amtsgericht Bonn HRB 30459",
      registered: "2026-03-10",
      registerPage: "https://www.online-handelsregister.de/handelsregisterauszug/nw/Bonn/HRB/30459/Treffplan-GmbH",
      imprint: "https://treffplan.de/impressum/index.html"
    },
    {
      name: "Direct Matter",
      city: "Gelsenkirchen",
      state: "nrw",
      note: "sector guess: industrial; electrode assemblies for fuel cells and electrolysers, formerly Hydrogenea; the website is drawn by JavaScript, so no register number yet",
      website: "https://directmatter.de/",
      source: "https://accelerator.high-tech.nrw/batch-4/direct-matter-gmbh/",
      found: "2026-12-17"
    },
    {
      name: "Perolink",
      city: "Cologne",
      note: "sector guess: industrial; it took over Solaveni, which was founded in 2021, so check that the business is new and independent",
      website: "https://perolink.com/",
      source: "https://webshop.perolink.com/pages/impressum",
      found: "2026-12-17",
      legalName: "Perolink GmbH",
      register: "Amtsgericht Köln HRB 124836",
      registered: "2025-09-23",
      registerPage: "https://www.online-handelsregister.de/handelsregisterauszug/nw/Koeln/HRB/124836/PeroLink-GmbH",
      imprint: "https://webshop.perolink.com/pages/impressum"
    },
    {
      name: "Gridty",
      city: "Cologne",
      note: "sector guess: software; energy analyses and concepts, so check that a product comes first; the first-entry date needs confirming (shareholder list filed 2024-07-16)",
      website: "https://www.gridty.com/",
      source: "https://www.gridty.com/imprint-and-co",
      found: "2026-12-17",
      legalName: "Gridty GmbH",
      register: "Amtsgericht Köln HRB 117513",
      registerPage: "https://www.online-handelsregister.de/handelsregisterauszug/nw/Koeln/HRB/117513/Gridty-GmbH",
      imprint: "https://www.gridty.com/imprint-and-co"
    },
    {
      name: "CodePlan",
      city: "Aachen",
      note: "sector guess: software; it delivers planning results as a service, so check that a product comes first",
      source: "https://www.online-handelsregister.de/handelsregisterauszug/nw/Aachen/HRB/28935/CodePlan-GmbH",
      found: "2026-12-17",
      legalName: "CodePlan GmbH",
      register: "Amtsgericht Aachen HRB 28935",
      registered: "2025-07-24",
      registerPage: "https://www.online-handelsregister.de/handelsregisterauszug/nw/Aachen/HRB/28935/CodePlan-GmbH"
    },
    {
      name: "BrycLabs",
      city: "Paderborn",
      note: "sector guess: ai_ml; insurance claims, close to fintech, so check the scope",
      website: "https://bryclabs.de/",
      source: "https://bryclabs.de/impressum",
      found: "2026-12-17",
      legalName: "BrycLabs GmbH",
      register: "Amtsgericht Paderborn HRB 18507",
      registered: "2026-05-13",
      registerPage: "https://www.online-handelsregister.de/handelsregisterauszug/nw/Paderborn/HRB/18507/BrycLabs-GmbH",
      imprint: "https://bryclabs.de/impressum"
    },
    {
      name: "QubiCast",
      city: "Geilenkirchen",
      note: "sector guess: software; network technology for stage lighting; the Digital Hub Bonn only links to it, so an independent source is still missing",
      website: "https://qubicast.com/",
      source: "https://www.digitalhub.de/en/startups/unsere-startups",
      found: "2026-12-17",
      legalName: "QubiCast GmbH",
      register: "Amtsgericht Aachen HRB 27630",
      registered: "2024-04-22",
      registerPage: "https://www.online-handelsregister.de/handelsregisterauszug/nw/Aachen/HRB/27630/QubiCast-GmbH",
      imprint: "https://qubicast.com/imprint"
    },
    {
      name: "TERNAfil",
      city: "Aachen",
      state: "nrw",
      note: "sector guess: industrial; metal-ceramic fibres, an RWTH Aachen spin-off; its imprint says the register entry is still pending",
      website: "http://www.ternafil.de/",
      source: "https://accelerator.high-tech.nrw/batch-8/ternafil/",
      found: "2026-12-17",
      imprint: "https://www.ternafil.de/imprint.html"
    },
    {
      name: "RayVen",
      city: "Bochum",
      state: "nrw",
      note: "sector guess: industrial; ultrafast lasers, from Ruhr University Bochum; no register entry read yet",
      source: "https://accelerator.high-tech.nrw/batch-4/rayven/",
      found: "2026-12-17"
    },
    {
      name: "FloodWaive",
      city: "Aachen",
      state: "nrw",
      note: "sector guess: ai_ml; AI flood forecasts; no register entry read yet",
      website: "https://www.floodwaive.de/",
      source: "https://accelerator.high-tech.nrw/batch-3/floodwaive/",
      found: "2026-12-17"
    },
    {
      name: "mechIC",
      state: "nrw",
      note: "sector guess: industrial; micromechanical sensor circuits on silicon; no register entry read yet",
      website: "http://www.mechic.de/",
      source: "https://accelerator.high-tech.nrw/batch-4/mechic/",
      found: "2026-12-17"
    },
    {
      name: "PicoShape",
      state: "nrw",
      note: "sector guess: industrial; 3D printing of microstructures; no register entry read yet",
      website: "https://picoshape.com/",
      source: "https://accelerator.high-tech.nrw/batch-7/picoshape/",
      found: "2026-12-17"
    },
    {
      name: "Factor2 Energy",
      state: "nrw",
      note: "sector guess: industrial; geothermal power with CO2 as the working fluid; no register entry read yet",
      website: "https://www.factor2-energy.com/",
      source: "https://accelerator.high-tech.nrw/batch-7/factor2-energy/",
      found: "2026-12-17"
    },
    {
      name: "Willowprint",
      city: "Aachen",
      state: "nrw",
      note: "sector guess: industrial; wood-based paste for 3D printing; no register entry read yet",
      source: "https://accelerator.high-tech.nrw/batch-6/willowprint/",
      found: "2026-12-17"
    },
    {
      name: "PartikelART Solution",
      city: "Dortmund",
      state: "nrw",
      note: "sector guess: industrial; measures particle contamination in production; no register entry read yet",
      website: "https://partikel-art.de/",
      source: "https://accelerator.high-tech.nrw/batch-8/partikelart-solution-gmbh/",
      found: "2026-12-17"
    },
    {
      name: "HussarX",
      city: "Düsseldorf",
      state: "nrw",
      note: "sector guess: defense; detects armed attackers and dazzles them with light; imprint not readable yet",
      website: "https://hussarx.com/",
      source: "https://accelerator.high-tech.nrw/batch-6/hussarx/",
      found: "2026-12-17"
    },
    {
      name: "aerotill",
      city: "Aachen",
      state: "nrw",
      note: "sector guess: agriculture; air lubrication that lowers the pull a soil-tilling tool needs; no register entry read yet",
      website: "https://aerotill.com/",
      source: "https://accelerator.high-tech.nrw/batch-9/aerotill/",
      found: "2026-12-17",
      imprint: "https://aerotill.com/impressum/"
    },
    {
      name: "CerBaTec",
      city: "Jülich",
      state: "nrw",
      note: "sector guess: industrial; ceramic sodium batteries for high temperatures, a spin-off of Forschungszentrum Jülich; no register entry read yet",
      website: "https://www.cerbatec.de/",
      source: "https://accelerator.high-tech.nrw/batch-7/cerbatec/",
      found: "2026-12-17",
      imprint: "https://www.cerbatec.de/impressum/"
    },
    {
      name: "Elarix Labs",
      city: "Cologne",
      state: "nrw",
      note: "sector guess: ai_ml; AI for finding new materials, a DLR spin-off; no register entry read yet",
      website: "https://elarixlabs.com/",
      source: "https://accelerator.high-tech.nrw/batch-7/elarix-labs/",
      found: "2026-12-17",
      imprint: "https://elarixlabs.com/impressum"
    },
    {
      name: "MAIQ",
      city: "Cologne",
      note: "sector guess: software; operating system for law firms; imprint and register page read, an independent source is still missing",
      website: "https://maiq.ai/",
      source: "https://maiq.ai/de/imprint",
      found: "2026-12-17",
      legalName: "MAIQ GmbH",
      register: "Amtsgericht Köln HRB 127251",
      registered: "2026-03-23",
      registerPage: "https://www.online-handelsregister.de/handelsregisterauszug/nw/Koeln/HRB/127251/MAIQ-GmbH",
      imprint: "https://maiq.ai/de/imprint"
    },
    {
      name: "echory",
      city: "Düsseldorf",
      note: "sector guess: software; live assistance in sales calls; imprint and register page read, an independent source is still missing",
      website: "https://www.echoryflow.com/",
      source: "https://www.echoryflow.com/impressum.html",
      found: "2026-12-17",
      legalName: "Echory GmbH",
      register: "Amtsgericht Düsseldorf HRB 111878",
      registered: "2026-02-12",
      registerPage: "https://www.online-handelsregister.de/handelsregisterauszug/nw/Duesseldorf/HRB/111878/Echory-GmbH",
      imprint: "https://www.echoryflow.com/impressum.html"
    },
    {
      name: "TenderOS",
      city: "Düsseldorf",
      note: "sector guess: software; tenders and supplier comparison for purchasing teams; imprint and register page read, an independent source is still missing",
      website: "https://tenderos.de/",
      source: "https://tenderos.de/impressum",
      found: "2026-12-17",
      legalName: "TenderOS UG (haftungsbeschränkt)",
      register: "Amtsgericht Düsseldorf HRB 111823",
      registered: "2026-02-09",
      registerPage: "https://www.online-handelsregister.de/handelsregisterauszug/nw/Duesseldorf/HRB/111823/TenderOS-UG-haftungsbeschraenkt",
      imprint: "https://tenderos.de/impressum"
    },
    {
      name: "Phronora",
      city: "Münster",
      note: "sector guess: software; turns interviews with experienced staff into a knowledge base; imprint and register page read, an independent source is still missing",
      website: "https://www.phronora.de/",
      source: "https://www.phronora.de/impressum",
      found: "2026-12-17",
      legalName: "Phronora UG (haftungsbeschränkt)",
      register: "Amtsgericht Münster HRB 23691",
      registered: "2026-07-10",
      registerPage: "https://www.online-handelsregister.de/handelsregisterauszug/nw/Muenster/HRB/23691/Phronora-UG-haftungsbeschraenkt",
      imprint: "https://www.phronora.de/impressum"
    },
    {
      name: "comuneo",
      city: "Münster",
      note: "sector guess: software; budget and project steering for municipalities; imprint and register page read, an independent source is still missing",
      website: "https://www.comuneo.org/",
      source: "https://www.comuneo.org/impressum",
      found: "2026-12-17",
      legalName: "comuneo UG (haftungsbeschränkt)",
      register: "Amtsgericht Münster HRB 22552",
      registered: "2025-05-05",
      registerPage: "https://www.online-handelsregister.de/handelsregisterauszug/nw/Muenster/HRB/22552/comuneo-UG-haftungsbeschraenkt",
      imprint: "https://www.comuneo.org/impressum"
    },
    {
      name: "PEQY",
      city: "Münster",
      note: "sector guess: software; AI code review for Microsoft Business Central; the first-entry date needs confirming (shareholder list filed 2024-03-15)",
      website: "https://peqy.ai/",
      source: "https://peqy.ai/legal",
      found: "2026-12-17",
      legalName: "qodev GmbH",
      register: "Amtsgericht Münster HRB 21663",
      registerPage: "https://www.online-handelsregister.de/handelsregisterauszug/nw/Muenster/HRB/21663/qodev-GmbH",
      imprint: "https://peqy.ai/legal"
    },
    {
      name: "Crateflow",
      city: "Worms",
      note: "sector guess: software; AI stock and demand planning for manufacturers and wholesalers; from the appliedAI landscape, so an independent source is still missing",
      website: "https://crateflow.ai/",
      source: "https://www.appliedai-institute.de/ressourcen/ai-startups-deutschland/",
      found: "2026-12-17",
      legalName: "Crateflow GmbH",
      register: "Amtsgericht Mainz HRB 53207",
      registered: "2024-10-16",
      registerPage: "https://www.online-handelsregister.de/handelsregisterauszug/rp/Mainz/HRB/53207/Crateflow-GmbH",
      imprint: "https://crateflow.ai/impressum"
    },
    {
      name: "Conlio",
      city: "Berlin",
      note: "sector guess: software; AI freight auditing for shippers, carriers and forwarders, close to fintech, so check the scope; from the appliedAI landscape",
      website: "https://conlio.com/",
      source: "https://www.appliedai-institute.de/ressourcen/ai-startups-deutschland/",
      found: "2026-12-17",
      legalName: "Conlio Technologies GmbH",
      register: "Amtsgericht Charlottenburg (Berlin) HRB 264425 B",
      registered: "2024-06-04",
      registerPage: "https://www.online-handelsregister.de/handelsregisterauszug/be/Berlin-Charlottenburg/HRB/264425/Conlio-Technologies-GmbH",
      imprint: "https://www.conlio.com/imprint"
    },
    {
      name: "Kinnovia",
      city: "Munich",
      note: "sector guess: automotive; software for edge devices and vehicles; it also sells engineering, so check that the product comes first; from the appliedAI landscape",
      website: "https://kinnovia.com/",
      source: "https://www.appliedai-institute.de/ressourcen/ai-startups-deutschland/",
      found: "2026-12-17",
      legalName: "KINNOVIA GmbH",
      register: "Amtsgericht Ingolstadt HRB 11807",
      registered: "2024-06-03",
      registerPage: "https://www.online-handelsregister.de/handelsregisterauszug/by/Ingolstadt/HRB/11807/KINNOVIA-GmbH",
      imprint: "https://kinnovia.com/contact"
    },
    {
      name: "nexwise",
      city: "Munich",
      note: "sector guess: ai_ml; AI agents for complex industrial products, a spin-off of TUM; the register page has no date, but the number lies between two Munich entries inside the window; from the appliedAI landscape",
      website: "https://nexwise.ai/",
      source: "https://www.appliedai-institute.de/ressourcen/ai-startups-deutschland/",
      found: "2026-12-17",
      legalName: "nexwise GmbH",
      register: "Amtsgericht München HRB 297978",
      registerPage: "https://www.online-handelsregister.de/handelsregisterauszug/by/Muenchen/HRB/297978/nexwise-GmbH",
      imprint: "https://www.nexwise.ai/impressum"
    },
    {
      name: "Project-S",
      city: "Munich",
      note: "space safety and orbital intelligence; says it is Project-S Space and Beyond Technologies GmbH, founded in 2024, but its imprint could not be read and no register page turned up",
      source: "https://www.munich-startup.de/en/news/millions-in-funding-for-project-s"
    },
    {
      name: "disait",
      city: "Bottrop",
      note: "collaborative robot for clay plastering; register entry read, but no company website found yet, so no imprint to tie it to",
      source: "https://www.umweltwirtschaft.nrw.de/nachrichten/details/26-zukunftstechnologien-aus-nordrhein-westfalen-erhalten-rueckenwind-136-millionen-euro-foerderung-fuer-gruene-start-ups-durch-land-nordrhein-westfalen-und-eu",
      legalName: "disait - Design in Science and in Technology GmbH",
      register: "Amtsgericht Gelsenkirchen HRB 19987",
      registered: "2026-07-17",
      registerPage: "https://www.online-handelsregister.de/handelsregisterauszug/nw/Gelsenkirchen/HRB/19987"
    },
    {
      name: "Reware Labs",
      city: "Saarbrücken",
      note: "AI software security (CISPA); the imprint gives no register number yet",
      website: "https://rewarelabs.com",
      source: "https://cispa.de/cispa-startups",
      imprint: "https://rewarelabs.com/imprint/"
    },
    {
      name: "CyberTide",
      city: "Saarbrücken",
      note: "self-hosted data-security platform (CISPA); website and imprint not found yet",
      source: "https://cispa.de/en/interview-cybertide"
    },
    {
      name: "elementarhy",
      city: "Hamburg",
      note: "sector guess: industrial; hydrogen technology, a spin-off of the Leibniz Institute for Plasma Research in Greifswald; the register page only has a date field (2024-09-02), with nothing to confirm it",
      website: "https://elementarhy.com",
      source: "https://startupcity.hamburg/news-events/stories/elementarhy-makes-green-hydrogen-cheaper",
      found: "2026-11-07",
      legalName: "elementarhy GmbH",
      register: "Amtsgericht Hamburg HRB 188418",
      registerPage: "https://www.online-handelsregister.de/handelsregisterauszug/hh/Hamburg/HRB/188418",
      imprint: "https://elementarhy.com/imprint/"
    },
    {
      name: "Hofer Photonics",
      city: "Hamburg",
      note: "sector guess: industrial; laser technology for real-time material analysis; the register page only has a date field (2024-07-29), with nothing to confirm it",
      website: "https://hofer-photonics.com",
      source: "https://startupcity.hamburg/startups-ecosystem/hofer-photonics-gmbh",
      found: "2026-11-07",
      legalName: "Hofer Photonics GmbH",
      register: "Amtsgericht Hamburg HRB 187917",
      registerPage: "https://www.online-handelsregister.de/handelsregisterauszug/hh/Hamburg/HRB/187917",
      imprint: "https://www.hofer-photonics.com/imprint.html"
    },
    {
      name: "fiberior",
      city: "Neustadt an der Weinstraße",
      note: "sector guess: industrial; fibre-reinforced thermoplastic parts; moved from Kaiserslautern in 2025, so the first entry is at another court, and no register page turned up",
      website: "https://fiberior.de",
      source: "https://isb.rlp.de/home/detailansicht/isb-beteiligt-sich-an-der-fiberior-gmbh.html",
      found: "2026-11-07",
      legalName: "fiberior GmbH",
      register: "Amtsgericht Ludwigshafen am Rhein HRB 70563",
      imprint: "https://fiberior.de/imprint"
    },
    {
      name: "Uniform Robotics",
      city: "Hamburg",
      note: "sector guess: robotics; machine-safety compliance for industrial robots and humanoids; its site blocks automated reads and no register entry turned up",
      website: "https://www.uniform-studio.eu/de",
      source: "https://startupcity.hamburg/startups-ecosystem/uniform-robotics-gmbh",
      found: "2026-11-07"
    },
    {
      name: "Batteriepasswerk",
      city: "Hamburg",
      note: "sector guess: industrial; listed under Energy, established 2026; the imprint gives no register number yet",
      website: "https://www.batteriepasswerk.com",
      source: "https://startupcity.hamburg/startups-ecosystem/batteriepasswerk",
      found: "2026-11-07"
    },
    {
      name: "Termalio",
      city: "Hamburg",
      note: "sector guess: industrial; listed under Energy, established 2026; the imprint gives no register number yet",
      website: "https://termalio.de",
      source: "https://startupcity.hamburg/startups-ecosystem/termalio",
      found: "2026-11-07"
    },
    {
      name: "Anori Tech",
      city: "Hamburg",
      note: "sector guess: industrial; from Hamburg Startups",
      website: "https://anoritech.com/",
      source: "https://www.hamburg-startups.net/anori-tech-sichert-sich-855-000-euro-in-pre-seed-runde/",
      found: "2026-12-09",
      legalName: "Anori Tech GmbH",
      register: "Amtsgericht Hamburg HRB 195802",
      registered: "2025-11-28",
      registerPage: "https://www.online-handelsregister.de/handelsregisterauszug/hh/Hamburg/HRB/195802/Anori-Tech-UG-haftungsbeschraenkt",
      imprint: "https://anoritech.com/impressum.html"
    },
    {
      name: "Neuryn Robotics",
      city: "Madrid",
      note: "sector guess: robotics; from Robotics & Automation News; the imprint could not be read (probably drawn by JavaScript)",
      website: "https://neurynrobotics.com/",
      source: "https://roboticsandautomationnews.com/2026/11/25/neuryn-robotics-develops-ai-powered-robots-to-automate-fashion-returns/107641/",
      found: "2026-12-09"
    },
    {
      name: "Vertical Oceans",
      note: "sector guess: agriculture; from AgFunderNews; the imprint could not be read (probably drawn by JavaScript)",
      website: "https://shop.verticaloceans.blue/",
      source: "https://agfundernews.com/vertical-oceans-plans-28m-high-tech-shrimp-farm-in-ireland-as-physical-ai-gains-traction",
      found: "2026-12-09"
    },
    {
      name: "Pudu Robotics",
      note: "sector guess: robotics; from Robotics & Automation News; the imprint could not be read (probably drawn by JavaScript)",
      website: "https://www.pudurobotics.com/en",
      source: "https://roboticsandautomationnews.com/2026/11/18/pudu-robotics-rides-the-tidal-wave-of-chinas-ai-revolution/107193/",
      found: "2026-12-09"
    },
    {
      name: "scaile",
      city: "Hamburg",
      note: "sector guess: ai_ml; from Hamburg Startups",
      website: "https://scaile.tech/de",
      source: "https://www.hamburg-startups.net/premium-gruppe-von-axel-springer-beteiligt-sich-an-scaile/",
      found: "2026-12-09",
      legalName: "SCAILE TECHNOLOGIES GmbH",
      register: "Amtsgericht Hamburg HRB 191310",
      registered: "2025-03-18",
      registerPage: "https://www.online-handelsregister.de/handelsregisterauszug/hh/Hamburg/HRB/191310/SCAILE-TECHNOLOGIES-GmbH",
      imprint: "https://scaile.tech/de/legal/imprint"
    },
    {
      name: "Qynara",
      note: "sector guess: ai_ml; from Hamburg Startups; the site could not be read (HTTP 403)",
      website: "https://qynara.de/",
      source: "https://www.hamburg-startups.net/das-startup-qynara-steht-fuer-den-innovationsstandort-altona/",
      found: "2026-12-09"
    }
  ]
};
