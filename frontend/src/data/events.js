// Demo data for the EventSphere discovery UI (Stage 2).
// All events, organizers and contact details below are sample content.

const unsplash = (id, width) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${width}&q=80`;

const remote = (id) => ({
  image: unsplash(id, 900),
  imageLarge: unsplash(id, 1600),
});

const local = (path) => ({
  image: path,
  imageLarge: path,
});

export const HERO_IMAGE = {
  image: unsplash('1492684223066-81342ee5ff30', 1920),
};

export const ABOUT_IMAGE = unsplash('1531058020387-3be344556be6', 1200);

export const CATEGORIES = [
  {
    id: 'technology',
    name: 'Technology',
    blurb: 'Conferences, summits and product meetups.',
    ...remote('1518770660439-4636190af475'),
  },
  {
    id: 'hackathons',
    name: 'Hackathons',
    blurb: 'Coding marathons and student build sprints.',
    ...remote('1522071820081-009f0129c71c'),
  },
  {
    id: 'music',
    name: 'Music',
    blurb: 'Concerts, festivals and live sessions.',
    ...remote('1511379938547-c1f69419868d'),
  },
  {
    id: 'cultural',
    name: 'Cultural',
    blurb: 'Festivals, heritage and performing arts.',
    ...remote('1524492412937-b28074a5d7da'),
  },
  {
    id: 'sports',
    name: 'Sports',
    blurb: 'Tournaments, leagues and fitness events.',
    ...remote('1546519638-68e109498ffc'),
  },
  {
    id: 'workshops',
    name: 'Workshops',
    blurb: 'Hands-on learning with expert mentors.',
    ...remote('1561070791-2526d30994b5'),
  },
];

export const EVENTS = [
  {
    id: 'college-hackathon',
    title: 'CodeStorm 2026 — College Hackathon',
    category: 'hackathons',
    date: '2027-01-16T09:00:00',
    endDate: '2027-01-17T18:00:00',
    venue: 'Innovation Hub, Sunrise Institute of Technology',
    location: 'Pune, Maharashtra',
    shortDescription:
      'A 36-hour build sprint where student teams turn bold ideas into working prototypes.',
    description: [
      'CodeStorm is a 36-hour hackathon for college students. Teams of two to four pick a problem statement in health, education, climate or fintech and build a working prototype before the clock runs out.',
      'Mentors from product companies visit through the night to review progress. The final morning ends with live demos on the main stage, followed by prizes for the best prototype, best design and best first-time team.',
    ],
    organizer: {
      name: 'Sunrise Tech Club',
      role: 'Student tech community',
      bio: 'The official technology club of Sunrise Institute of Technology. The club runs weekly build sessions and has hosted student hackathons since 2019.',
      email: 'hello@sunrisetechclub.example.com',
    },
    ...remote('1504384308090-c894fdcc538d'),
  },
  {
    id: 'tech-conference',
    title: 'FutureStack 2027 — Tech Conference',
    category: 'technology',
    date: '2027-02-05T10:00:00',
    endDate: '2027-02-05T18:30:00',
    venue: 'Bengaluru International Convention Centre',
    location: 'Bengaluru, Karnataka',
    shortDescription:
      'A full day of talks and hands-on labs on AI tooling, cloud platforms and secure software delivery.',
    description: [
      'FutureStack brings together engineers, founders and product teams for a full day of talks on AI tooling, cloud platforms and secure software delivery.',
      'The programme has two tracks: a main stage with keynotes from industry leaders and a hands-on lab track where you can try new tools with the speakers. Lunch and evening networking are included.',
    ],
    organizer: {
      name: 'FutureStack Labs',
      role: 'Conference organizer',
      bio: 'FutureStack Labs curates technology conferences and meetups across India, with a focus on practical learning for working developers.',
      email: 'team@futurestack.example.com',
    },
    ...remote('1540575467063-178a50c2df87'),
  },
  {
    id: 'music-festival',
    title: 'Monsoon Beats Music Festival',
    category: 'music',
    date: '2027-02-20T16:00:00',
    endDate: '2027-02-20T23:00:00',
    venue: 'Vagator Beach Grounds',
    location: 'Goa',
    shortDescription:
      'Two stages of indie, electronic and folk-fusion acts by the beach, from sunset to late night.',
    description: [
      'Monsoon Beats returns to the Goa coast with two stages of indie, electronic and folk-fusion acts. Gates open in the late afternoon and the music runs until late night.',
      'Expect a food court with local stalls, a chill-out zone by the beach and a headline set at sunset. Bring a light jacket and a valid photo ID for entry.',
    ],
    organizer: {
      name: 'Soundwave Live',
      role: 'Music promoter',
      bio: 'Soundwave Live produces live music events across western India and works with independent artists and local venues.',
      email: 'hello@soundwavelive.example.com',
    },
    ...remote('1470229722913-7c0e2dbbafd3'),
  },
  {
    id: 'cultural-night',
    title: 'Rhythms of India — Cultural Night',
    category: 'cultural',
    date: '2027-01-30T18:00:00',
    endDate: '2027-01-30T22:00:00',
    venue: 'Kala Mandap Open Air Theatre',
    location: 'Jaipur, Rajasthan',
    shortDescription:
      'An open-air evening of classical dance, folk music and crafts under a canopy of lanterns.',
    description: [
      'Rhythms of India is an open-air evening of classical dance, folk music and crafts from across the country. More than twenty performers take the stage under a canopy of lanterns.',
      'The evening opens with a crafts bazaar at 6:00 PM, followed by dance ensembles at 7:00 PM and a closing folk-fusion concert at 9:00 PM. Seating is first come, first served.',
    ],
    organizer: {
      name: 'Kala Arts Foundation',
      role: 'Cultural trust',
      bio: 'Kala Arts Foundation supports folk and classical artists through festivals, workshops and school outreach programmes.',
      email: 'connect@kalaarts.example.com',
    },
    ...local('/images/events/cultural-night.jpg'),
  },
  {
    id: 'photography-workshop',
    title: 'Frame & Focus — Photography Workshop',
    category: 'workshops',
    date: '2027-01-23T09:30:00',
    endDate: '2027-01-23T16:00:00',
    venue: 'The Lightroom Studio, Bandra West',
    location: 'Mumbai, Maharashtra',
    shortDescription:
      'A hands-on day for beginners and hobby photographers to learn light, framing and simple edits.',
    description: [
      'A one-day, hands-on workshop for beginners and hobby photographers. Learn how to read light, frame better compositions and edit photos on your phone or laptop.',
      'Bring any camera you own, including a smartphone. The morning covers the basics on location around Bandra, and the afternoon is a guided edit and review session. Small groups keep the pace friendly.',
    ],
    organizer: {
      name: 'The Lightroom Collective',
      role: 'Creative studio',
      bio: 'The Lightroom Collective is a Mumbai-based photography studio that runs community photo walks and practical learning sessions.',
      email: 'studio@lightroomcollective.example.com',
    },
    ...remote('1452587925148-ce544e77e70d'),
  },
  {
    id: 'sports-tournament',
    title: 'City League — Inter-College Sports Tournament',
    category: 'sports',
    date: '2027-02-12T08:00:00',
    endDate: '2027-02-14T19:00:00',
    venue: 'Shiv Chhatrapati Sports Complex',
    location: 'Pune, Maharashtra',
    shortDescription:
      'Three days of basketball, football and track events with more than forty college teams.',
    description: [
      'City League brings colleges from across Pune together for three days of basketball, football and track events. More than forty teams compete for the season trophy.',
      'Entry is free for spectators. Matches start at 8:00 AM each day, with the finals on Sunday evening followed by the prize ceremony on the main ground.',
    ],
    organizer: {
      name: 'City League Sports Association',
      role: 'Sports association',
      bio: 'City League organises inter-college tournaments and sports camps to help young athletes compete and grow.',
      email: 'play@cityleague.example.com',
    },
    ...remote('1461896836934-ffe607ba8211'),
  },
  {
    id: 'startup-summit',
    title: 'LaunchPad — Startup Summit',
    category: 'technology',
    date: '2027-03-06T09:30:00',
    endDate: '2027-03-06T18:00:00',
    venue: 'HICC Novotel, Hitech City',
    location: 'Hyderabad, Telangana',
    shortDescription:
      'Founder stories, mentor tables and a pitch night for early-stage founders, students and investors.',
    description: [
      'LaunchPad is a full-day summit for early-stage founders, students and investors. Hear founder stories, meet mentors and join practical sessions on product, hiring and fundraising.',
      'The day includes startup showcases, one-on-one mentor tables and a pitch night where selected teams present to an investor panel. Tickets include lunch and access to all sessions.',
    ],
    organizer: {
      name: 'LaunchPad Network',
      role: 'Founder community',
      bio: 'LaunchPad Network connects early-stage founders with mentors, investors and peers through summits and monthly meetups.',
      email: 'team@launchpadnetwork.example.com',
    },
    ...remote('1556761175-b413da4baf72'),
  },
  {
    id: 'design-workshop',
    title: 'Design Lab — UI/UX Design Workshop',
    category: 'workshops',
    date: '2027-02-27T10:00:00',
    endDate: '2027-02-27T17:00:00',
    venue: 'WeWork Galaxy, Residency Road',
    location: 'Bengaluru, Karnataka',
    shortDescription:
      'A full day of user research, wireframing and prototyping for students and developers.',
    description: [
      'Design Lab is a full-day UI/UX workshop for students and developers who want to design products people enjoy using. Learn the process from user research to clickable prototypes.',
      'You will work in small teams on a real brief: interview users, sketch flows, build wireframes and test a prototype with classmates. Bring a laptop; design software is free to use.',
    ],
    organizer: {
      name: 'PixelCraft Studio',
      role: 'Design studio',
      bio: 'PixelCraft Studio is a product design studio that mentors new designers through practical workshops and internships.',
      email: 'hello@pixelcraft.example.com',
    },
    ...remote('1581291518633-83b4ebd1d83e'),
  },
];

export function getCategory(categoryId) {
  return CATEGORIES.find((category) => category.id === categoryId) || null;
}

export function getEvent(eventId) {
  return EVENTS.find((event) => event.id === eventId) || null;
}
