// Monthly reviews for mohave.wtf. Add one object per month to the top of the list.
// Each month renders as a slide deck in monthlies.html and as a tab under Statistics.
// Before writing a monthly review, read mohavetech-goals-v1.md and report only the goals that were hit.
var MONTHLIES = [
  {
    id: "2026-year",
    title: "2026 year in review",
    subtitle: "Annual portfolio review",
    published: "2026-12-31",
    slides: [
      { type: "title", kicker: "Mohave Technology Group", heading: "2026 in review",
        body: "Nine months from the first vibe coded app on April 5 to a portfolio of 309 apps, four stores, a YouTube channel and a handheld. Sourced from mohave.wtf, the commit history of every sudosilo repository and the store, YouTube and host scans." },
      { type: "stats", heading: "The year in four numbers", stats: [
          { value: "309", label: "apps on mohave.wtf on December 31" },
          { value: "319", label: "new repositories since April" },
          { value: "621", label: "real hours of hands-on coding across 636 work sessions" },
          { value: "3,757", label: "hands-on commits, bots and bulk pushes left out" } ] },
      { type: "stats", heading: "Output and money", stats: [
          { value: "345,096", label: "lines of code in the repositories created in 2026" },
          { value: "51", label: "store listings on Shopify, Etsy, itch.io and Gumroad" },
          { value: "$953", label: "spent: about $897 in subscriptions plus $55.91 in bills" },
          { value: "$1.45", label: "net per real hour of coding after $52 earned" } ] },
      { type: "bars", heading: "Real hours by month", note: "Hands-on coding. A work session is commits less than 45 minutes apart, plus 15 minutes of lead-in.", bars: [
          { label: "Apr", value: 7 }, { label: "May", value: 3 }, { label: "Jun", value: 4 }, { label: "Jul", value: 1 }, { label: "Aug", value: 22 },
          { label: "Sep", value: 30 }, { label: "Oct", value: 162 }, { label: "Nov", value: 218 }, { label: "Dec", value: 174 } ] },
      { type: "bars", heading: "New repositories by month", note: "Repositories created each month.", bars: [
          { label: "Apr", value: 8 }, { label: "May", value: 5 }, { label: "Jun", value: 5 }, { label: "Jul", value: 3 }, { label: "Aug", value: 6 },
          { label: "Sep", value: 26 }, { label: "Oct", value: 83 }, { label: "Nov", value: 84 }, { label: "Dec", value: 98 } ] },
      { type: "bars", heading: "Commits by month", note: "Hands-on commits across every repository.", bars: [
          { label: "Aug", value: 79 }, { label: "Sep", value: 152 }, { label: "Oct", value: 901 }, { label: "Nov", value: 1347 }, { label: "Dec", value: 1214 } ] },
      { type: "bars", heading: "Portfolio size", note: "Apps listed on mohave.wtf.", bars: [
          { label: "Oct 1", value: 71 }, { label: "Nov 1", value: 144 }, { label: "Dec 1", value: 188 }, { label: "Dec 31", value: 309 } ] },
      { type: "text", heading: "What got built",
        body: "Games make up a third of the portfolio, with 48 arcade and action games, 26 tycoon and builder games and 26 puzzle and party games. There are 33 everyday and creative tools, 31 simulators, 25 music apps and visualizers, 21 dev and agent tools and 15 pedals and instruments." },
      { type: "text", heading: "Milestones",
        body: "The year went from a single Vercel app to a self-running hub. Pages took over new apps once Vercel filled up. The first store listings went live in November, and the YouTube channel posted 46 videos. In December, the Dick Deck put 26 games on a tiny ESP32-C6 handheld." },
      { type: "text", heading: "The machine behind it",
        body: "The hub now keeps itself current. Scans run every few hours for Vercel, Pages, Railway, Cloudflare, the stores, YouTube and the C6 games. An auto-sort files new apps into categories, and a weekly check flags broken addresses. Control Troll and the phone agents keep the commits coming." },
      { type: "title", kicker: "Outlook", heading: "2027: from volume to revenue",
        body: "2026 proved the output: 621 hours, 319 repositories and 309 live apps for under a thousand dollars. 2027 is about turning the stores, the channel and the Dick Deck into income." }
    ]
  },
  {
    id: "2026-12",
    title: "December 2026",
    subtitle: "Monthly portfolio review",
    published: "2026-12-31",
    slides: [
      { type: "title", kicker: "Mohave Technology Group", heading: "December 2026 in review",
        body: "The biggest month for new builds yet, with the Dick Deck handheld and a YouTube channel that started posting daily. Sourced from mohave.wtf, the commit history of every sudosilo repository and the store, YouTube and host scans." },
      { type: "stats", heading: "The month in four numbers", stats: [
          { value: "309", label: "apps on mohave.wtf, up from 188 on December 1" },
          { value: "98", label: "new repositories, the most of any month" },
          { value: "90%", label: "of apps updated in December (272 of 302)" },
          { value: "1,214", label: "hands-on commits across all repositories" } ] },
      { type: "stats", heading: "Time and money", stats: [
          { value: "174", label: "real hours from 179 work sessions" },
          { value: "102,936", label: "lines of code in the repositories created in December, the most of any month" },
          { value: "$122", label: "spent on subscriptions, down from $206.91 in November" },
          { value: "$0.70", label: "per real hour of coding, down from $0.83" } ] },
      { type: "bars", heading: "Real hours", note: "Hands-on coding by month.", bars: [
          { label: "October", value: 162 }, { label: "November", value: 218 }, { label: "December", value: 174 } ] },
      { type: "bars", heading: "New repositories", note: "Repositories created each month.", bars: [
          { label: "October", value: 83 }, { label: "November", value: 84 }, { label: "December", value: 98 } ] },
      { type: "bars", heading: "Where the apps live", note: "As of December 31. GitHub Pages took over new apps once Vercel filled up.", bars: [
          { label: "Vercel", value: 185 }, { label: "GitHub Pages", value: 117 }, { label: "Railway and Cloudflare", value: 7 } ] },
      { type: "stack", heading: "Portfolio health by age", note: "Same colors as the index. As of December 31.", parts: [
          { label: "Under 7 days", value: 147, color: "#2e9d4f" }, { label: "7 to 30 days", value: 125, color: "#d6b400" },
          { label: "30 to 60 days", value: 10, color: "#e07b1a" }, { label: "60 to 90 days", value: 15, color: "#cc3333" },
          { label: "Over 90 days", value: 12, color: "#888888" } ] },
      { type: "text", heading: "Goals hit",
        body: "Three December goals were met. Spending stayed under the $180 cap at $122. 90 percent of apps were updated during the month. Net cost came in at $0.70 per real hour, beating the $0.75 target, and at $1.19 per thousand new lines against a $2.12 target." },
      { type: "text", heading: "On sale",
        body: "Store listings grew from 30 to 51: 15 on Shopify, 14 on Etsy, 13 on itch.io and 9 on Gumroad. Store buttons now sit beside the search bar on the hub." },
      { type: "text", heading: "YouTube",
        body: "19 videos went up in December, bringing the channel to 46 and about an hour of finished video. 34 apps now carry a play button that opens their video. A 2016 editor working by hand would have needed roughly 100 hours to make the same videos." },
      { type: "text", heading: "Hardware",
        body: "The Dick Deck became the company's main project: a $40 handheld on the Waveshare ESP32-C6 Touch LCD 1.47 with its own store site. 26 games run on it, and 18 apps on the hub carry the green C6 mark. The hub got a Hardware category." },
      { type: "text", heading: "The hub",
        body: "Games and Tools were split into subcategories, and names drop their date after a week. A running app total, a New this week strip, produced-video stats, automatic sorting of new apps and a weekly broken address check were all added." },
      { type: "text", heading: "January plan",
        body: "Bring the 12 gray and 15 red apps up to date or retire them. Reach 60 store listings. Record the Railway bills and any December income so the cost of code is complete, and turn the store listings into the first steady sales." },
      { type: "title", kicker: "Outlook", heading: "The handheld and the channel",
        body: "December added more apps than any month before it, at the lowest cost per hour yet. The Dick Deck and the daily videos give January something to sell." }
    ]
  },
  {
    id: "2026-11",
    title: "November 2026",
    subtitle: "Monthly portfolio review",
    published: "2026-12-01",
    slides: [
      {
        type: "title",
        kicker: "Mohave Technology Group",
        heading: "November 2026 in review",
        body: "The first month measured in real hours, real cost and store listings. Sourced from mohave.wtf, the commit history of every sudosilo repository, Field Twin and the store scans."
      },
      {
        type: "stats",
        heading: "The month in four numbers",
        stats: [
          { value: "188", label: "apps on the Vercel index, up from 144 on November 1" },
          { value: "73%", label: "of apps updated in November (138 of 188)" },
          { value: "84", label: "new repositories" },
          { value: "1,340", label: "hands-on commits across all repositories, bots and bulk pushes left out" }
        ]
      },
      {
        type: "stats",
        heading: "Time and money",
        stats: [
          { value: "216", label: "real hours from 182 work sessions, up from 162 hours in October" },
          { value: "76,303", label: "lines of code in the repositories created in November" },
          { value: "$206.91", label: "spent: $151 in subscriptions, a $26.91 Railway bill and the $29 Etsy setup" },
          { value: "$0.83", label: "net per real hour of coding after $27 earned from a Claude Team seat share and a donation" }
        ]
      },
      {
        type: "bars",
        heading: "October against November",
        note: "Real hours of hands-on coding. A work session is commits less than 45 minutes apart, plus 15 minutes of lead-in.",
        bars: [
          { label: "October", value: 162 },
          { label: "November", value: 216 }
        ]
      },
      {
        type: "bars",
        heading: "Commits",
        note: "Hands-on commits across every repository.",
        bars: [
          { label: "October", value: 902 },
          { label: "November", value: 1340 }
        ]
      },
      {
        type: "bars",
        heading: "Portfolio size",
        note: "Apps on the Vercel index of mohave.wtf.",
        bars: [
          { label: "Oct 1", value: 71 },
          { label: "Nov 1", value: 144 },
          { label: "Dec 1", value: 188 }
        ]
      },
      {
        type: "bars",
        heading: "When apps were last updated",
        note: "Apps whose most recent update fell in each week of November. The last week includes the footer push that redeployed every app.",
        bars: [
          { label: "Nov 1 to 7", value: 4 },
          { label: "Nov 8 to 14", value: 15 },
          { label: "Nov 15 to 21", value: 9 },
          { label: "Nov 22 to 30", value: 110 }
        ]
      },
      {
        type: "stack",
        heading: "Portfolio health by age",
        note: "Same colors as the index. As of December 1.",
        parts: [
          { label: "Under 7 days", value: 100, color: "#2e9d4f" },
          { label: "7 to 30 days", value: 38, color: "#d6b400" },
          { label: "30 to 60 days", value: 42, color: "#e07b1a" },
          { label: "60 to 90 days", value: 7, color: "#cc3333" },
          { label: "Over 90 days", value: 1, color: "#8a8a8a" }
        ],
        body: "100 apps are green. The 42 orange apps are mostly the access terminals, the music pages and the October game builds."
      },
      {
        type: "text",
        heading: "Hosting beyond Vercel",
        body: "188 apps on Vercel, 14 on GitHub Pages, 5 websites and 19 APIs on Railway, and 1 Worker on Cloudflare. Four apps moved off Vercel to GitHub Pages to free project slots and stay online as building blocks. Every host is scanned every three hours and each app shows its host as a button on its row.",
        list: ["bitfield-synth", "pipeline-builder", "termbeat", "welcome-to-the-madness"],
        listLabel: "Moved from Vercel to GitHub Pages"
      },
      {
        type: "text",
        heading: "On sale",
        body: "30 listings across four stores: 8 on Shopify, 8 on Gumroad, 7 on Etsy and 7 on itch.io. Seven games sit on all four. Raineurysm is on Gumroad only. The CrazyGames account was approved and MobbyHill is headed to Newgrounds.",
        list: ["EDMIA", "Gladhand Dockyard", "Mill-ionaire", "MobbyHill", "Packet Baron", "Sky Flow", "Tile-topia"],
        listLabel: "On every store"
      },
      {
        type: "text",
        heading: "Coding and the day job",
        body: "Field Twin tickets have been matched against coding sessions since November 15. 13.6 hours of coding fell while a work ticket was open and 102.1 hours fell outside them. The busiest coding hours are 9 to 11 in the morning and 2 in the afternoon."
      },
      {
        type: "text",
        heading: "Biggest new builds",
        body: "hubview, the exploded view car, took the most time of any new repository at 37 hours. rainbow-run and cliprig are the largest new code bases at about 4,400 lines each. Across the whole account there are now 223 repositories holding 223,863 distinct lines."
      },
      {
        type: "text",
        heading: "Added and retired",
        body: "60 apps were added to the index and 12 were retired. Four more moved to GitHub Pages rather than being retired.",
        list: ["cypher-wars", "hackercons", "infinite-centerpoint", "irrigation-station", "open-pipeline", "pancake-orange", "pancakes", "screensaver-musicfx", "swh-sumbler", "threat-atlas", "tower-builder", "tunnelfx"],
        listLabel: "Retired in November"
      },
      {
        type: "text",
        heading: "Infrastructure",
        body: "The app list now syncs itself every three hours from Vercel, GitHub Pages, Railway, Cloudflare and the stores, with no phone commands. Every app got the new footer through a batched redeploy that works around the daily deploy limit. The hub gained three looks with a dark mode, a sticky notes view, and a statistics drop-down on every app with lines of code, real hours and AI cost."
      },
      {
        type: "text",
        heading: "October plan against the result",
        body: "The plan was to retire the carryover first and refresh the yellow apps before they turned orange. 138 apps were updated, so most of the yellows were caught. pipeline-builder was kept and moved to GitHub Pages instead of retired. virality-trader is still untouched."
      },
      {
        type: "text",
        heading: "Carryover",
        body: "50 apps were not updated in November. Seven have not been touched since September or earlier.",
        list: ["cabin-viewer", "chromatogram", "dronesim-blue", "polygon-arcade", "skwiggle", "spirits-atlas", "virality-trader"],
        listLabel: "Not updated since September"
      },
      {
        type: "text",
        heading: "December plan",
        body: "Refresh the 50 orange, red and gray apps, starting with the seven September holdovers. Add MobbyHill's Newgrounds link and the first CrazyGames game once they go live. Put the seven earlier Railway bills on record so the cost of code covers every month."
      },
      {
        type: "title",
        kicker: "Outlook",
        heading: "From building to selling",
        body: "Output rose again, about a third more hours and half again as many commits as October, for $179.91 net. The work now is turning listings into sales."
      }
    ]
  },
  {
    id: "2026-10",
    title: "October 2026",
    subtitle: "Monthly portfolio review",
    published: "2026-11-05",
    slides: [
      {
        type: "title",
        kicker: "Mohave Technology Group",
        heading: "October 2026 in review",
        body: "The strongest month on record for the portfolio. Sourced from mohave.wtf and its repository history."
      },
      {
        type: "stats",
        heading: "The month in four numbers",
        stats: [
          { value: "145", label: "apps listed, up from 71 on October 1" },
          { value: "84%", label: "of apps updated or freshly deployed since October 1 (122 of 145)" },
          { value: "92", label: "apps added to the index" },
          { value: "76", label: "commits to the site repository in October" }
        ]
      },
      {
        type: "bars",
        heading: "Portfolio size",
        note: "Apps listed on mohave.wtf.",
        bars: [
          { label: "Oct 1", value: 71 },
          { label: "Nov 5", value: 145 }
        ]
      },
      {
        type: "bars",
        heading: "When apps were last updated",
        note: "Apps whose most recent update fell in each week of October. The last week carried the big push.",
        bars: [
          { label: "Oct 1 to 7", value: 12 },
          { label: "Oct 8 to 14", value: 15 },
          { label: "Oct 15 to 21", value: 13 },
          { label: "Oct 22 to 31", value: 57 }
        ]
      },
      {
        type: "stack",
        heading: "Portfolio health by age",
        note: "Same colors as the index. As of November 5.",
        parts: [
          { label: "Under 7 days", value: 39, color: "#2e9d4f" },
          { label: "7 to 30 days", value: 72, color: "#d6b400" },
          { label: "30 to 60 days", value: 29, color: "#e07b1a" },
          { label: "60 to 90 days", value: 1, color: "#cc3333" },
          { label: "Over 90 days", value: 4, color: "#8a8a8a" }
        ],
        body: "The 72 yellow apps were mostly updated October 10 to 26 and start turning orange around November 22."
      },
      {
        type: "text",
        heading: "Added and retired",
        body: "92 apps were added and 18 were retired. Two of the retirements were duplicates caught and removed the same day. Retiring apps that no longer earn their slot keeps the index honest.",
        list: ["androids", "birthday-calendar", "db-stumbler-blue", "envelope", "final-vector", "frontend", "graceland-diagram", "gridmark", "infinite-centerpoint", "invoice-green", "irrigation-station", "legends", "open-pipeline", "red-spoor", "screensaver-musicfx", "spectral-engin", "tower-builder", "tunnelfx"],
        listLabel: "Retired in October"
      },
      {
        type: "text",
        heading: "Infrastructure",
        body: "Backends were put to sleep when idle to cut standing cost. One backend moved to its own server in Frankfurt. Control Troll went live with agents that test every app each morning, attempt fixes, review new commits every three hours, and write changelogs and releases each night. A shared score backend went live for the games, and an agent test bed ran automated updates through the month."
      },
      {
        type: "text",
        heading: "Throughput versus plan",
        body: "The month was planned at one app per three-hour block. Actual output ran several apps a day across four phones, with new builds alongside. The rotation planned for the whole month was cleared by October 25. The plan undercounted capacity by a wide margin."
      },
      {
        type: "text",
        heading: "Carryover",
        body: "23 apps have not been touched since September or earlier. Most are older music and visual pages and the virality and snapshot group.",
        list: ["welcome-to-the-madness", "tile-spinner", "hackercons", "beesim-green", "cypher-wars", "dronesim-blue", "polygon-arcade", "skyflow-orange", "threat-atlas", "engine-companion", "pancakes", "cabin-viewer", "circuit-musicfx", "campus-ebutuoy", "bitfield-synth", "chromatogram", "skwiggle", "spirits-atlas", "pipeline-builder", "snapshot-engine", "swh-sumbler", "virality-snapshot", "virality-trader"],
        listLabel: "Not updated since September"
      },
      {
        type: "text",
        heading: "November plan",
        body: "Decide what to keep before updating it: retire or merge the carryover apps first, starting with pipeline-builder and the virality and snapshot group. Refresh the 72 yellow apps in the week of November 16, before they turn orange. Keep mohave.wtf as the record of every update and deploy."
      },
      {
        type: "title",
        kicker: "Outlook",
        heading: "Throughput is no longer the limit",
        body: "At October's pace the whole portfolio stays green to yellow with two focused update pushes a month. The work now is choosing what to keep."
      }
    ]
  }
];
