/*
 * Ydoctors founder story — all copy and figures for the "(02) founder" section.
 *
 * Every number in OPD_FACTS comes from a published study; keep the `source` with it.
 * Do not add figures here without a source (or, later, real Ydoctors data).
 */

export const YDOCTOR = {
  name: "Ydoctors",
  url: "https://ydoctors.com",
  domain: "ydoctors.com",
  role: "Founder",
  ideaDate: "August 2026",
  launchDate: "4 December 2026",
  tagline: "Find the right care, near you.",
  promise: "Simple, trusted healthcare discovery",
  summary:
    "Discover doctors, clinics and hospitals, compare care options and book appointments.",
  appStatus: "Mobile app launching soon",
  logoMark: "/ydoctors/ydoctors-mark.svg",
  logoWordmark: "/ydoctors/ydoctors-logo.svg",
};

/* Official Ydoctors imagery, copied from ydoctors.com into /public/ydoctors. */
export const BRAND_GALLERY = {
  hero: {
    src: "/ydoctors/home-hero-consultation.jpg",
    alt: "A doctor consults a patient across a desk, as shown on the Ydoctors home page",
    width: 1122,
    height: 1292,
  },
  cards: [
    {
      src: "/ydoctors/care-doctor-portrait.jpg",
      alt: "Doctor portrait from Ydoctors",
      title: "Verified doctors",
      text: "Clear provider details, specialties and consultation fees.",
    },
    {
      src: "/ydoctors/care-clinic-reception.jpg",
      alt: "Clinic reception desk from Ydoctors",
      title: "Clinics",
      text: "Free slots generated from each doctor's schedule.",
    },
    {
      src: "/ydoctors/care-hospital-exterior.jpg",
      alt: "Hospital exterior from Ydoctors",
      title: "Hospitals",
      text: "Found by nearby patients in search and on the map.",
    },
  ],
};

/* The cold-open: one real OPD visit, measured (JCDR 2023). */
export const HOOK = {
  waitMinutes: 50,
  consultMinutes: 9.5,
  waitingShare: 84,
};

export const SOURCES = {
  jcdr: {
    label: "Joshi et al., J Clin Diagn Res, 2023",
    detail: "300 patients, radiation oncology OPD, Dehradun",
    url: "https://doi.org/10.7860/JCDR/2023/63538.18384",
  },
  cureus: {
    label: "Langstieh et al., cited in Dev et al., Cureus, 2026",
    detail: "Neurology OPD, tertiary care hospital",
    url: "https://doi.org/10.7759/cureus.116596",
  },
  bmj: {
    label: "Irving et al., BMJ Open, 2017",
    detail: "Systematic review of 67 countries; four Indian studies",
    url: "https://doi.org/10.1136/bmjopen-2017-017902",
  },
};

export const OPD_FACTS = [
  {
    value: 50,
    suffix: " min",
    label: "average wait in an OPD before seeing the doctor",
    source: SOURCES.jcdr,
  },
  {
    value: 84,
    suffix: "%",
    label: "of the whole hospital visit is spent just waiting",
    source: SOURCES.jcdr,
  },
  {
    value: 111,
    prefix: "up to ",
    suffix: " min",
    label: "of waiting for about 5 minutes with a neurologist",
    source: SOURCES.cureus,
  },
  {
    value: 2,
    prefix: "~",
    suffix: " min",
    label: "average primary-care consultation in India (1.5–2.3 min across studies)",
    source: SOURCES.bmj,
  },
];

export const PAIN_POINTS = {
  patient: {
    title: "The patient",
    points: [
      "Arrives early with no idea when their turn will come",
      "Spends most of the visit in a crowded waiting room",
      "Loses half a working day for a few minutes of care",
    ],
  },
  doctor: {
    title: "The doctor",
    points: [
      "Hard to find online, so new patients go elsewhere",
      "Paper registers and phone calls to manage the queue",
      "Walk-in rushes and no-shows make every day unpredictable",
    ],
  },
};

export const JOURNEY = [
  {
    date: "August 2026",
    title: "The question",
    text: "Why does a five-minute consultation still cost a patient an hour? The idea for Ydoctors starts here.",
    state: "done",
  },
  {
    date: "Aug → Nov 2026",
    title: "Building it",
    text: "Patient search and booking, verified doctor and clinic profiles, and a staff portal where clinics approve every request.",
    state: "done",
  },
  {
    date: "4 December 2026",
    title: "Live",
    text: "Ydoctors goes live. Patients can find nearby doctors, compare fees and free slots, and book in three steps.",
    state: "done",
  },
  {
    date: "Coming soon",
    title: "The app",
    text: "A mobile app with live token tracking, so patients know exactly when to leave home.",
    state: "next",
  },
];

/* Patient / doctor value, phrased from what the live site actually offers. */
export const SOLUTION = {
  patient: [
    "Search doctors, clinics and specialties near you",
    "Compare fees and free time slots before you go",
    "Book in three steps and get reminders",
  ],
  doctor: [
    "Found by nearby patients searching online",
    "Bookable slots generated from your schedule",
    "You approve every booking from one staff portal",
  ],
};
