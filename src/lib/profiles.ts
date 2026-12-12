// Manager profiles and matchup write-ups for Fight Night.
// Written from the 2026 league chat and the season's results. Keyed by Sleeper user id.
// Keep it fun and in the spirit of league trash talk: football only, nothing private, nothing cruel.

export type Profile = {
  nickname?: string; // ring name shown on the fight card
  tagline?: string; // one line under the name
  bio?: string; // a few sentences: how they play, how they talk in chat
  traits?: string[]; // short chips
  quote?: string; // something they said in chat (short)
};

export const PROFILES: Record<string, Profile> = {
  // Jayrobbb · Comeback Kids
  "1110068276564017152": {
    nickname: "The Filibuster",
    tagline: "Most messages in the league. By a lot.",
    bio: "Over 1,100 messages this season, roughly one every time anyone in the league scores a point. Lobbied for no defenses, bigger QB scoring and a pitch clock before the draft even happened. The league's resident edgelord: a good third of his messages can't be printed on this website, including a 20-name Halloween party guest list that got him called a gooner by his own rival. Wrote a full-length AI love story about Dak and CeeDee, then wrote a rap about how much he hates people who use AI. Traded away Burrow and Ja'Marr, watched them drop 60 the next week, and announced he was quitting fantasy. He did not quit fantasy. He did promise to eat it on Instagram Live if he missed the playoffs.",
    traits: ["Chat MVP", "⚠️ Parental advisory", "Settings lawyer", "Eagles homer", "Quits fantasy weekly"],
    quote: "I'm quitting fantasy, mfs all have career games against my team 😭💔",
  },
  // Donovanco1130 · I'm Sorry Ms. Jaxon
  "1128844381647126528": {
    nickname: "Big Don",
    tagline: "Will remind you he won Game of the Week. Twice.",
    bio: "Second-loudest voice in the chat and the only one who can go toe to toe with Jaylen. Started 5-0 and talked like it, defended kickers, defenses and one-yard touchdowns with his whole chest, and once said GG ten minutes into a game because Lamar got hurt (the commissioner called it sorry, and he was right). Diehard Vikings fan who suffered through every Wentz snap in real time. Fires emojis like artillery, and once pasted a 32-question middle-school chain message into the league chat with zero explanation.",
    traits: ["Vikings diehard", "Back-to-back GOTW", "Emoji artillery", "⚠️ Explicit lyrics", "Never backs down"],
    quote: "Not everything needs to be changed, young Padawan",
  },
  // ybrayyy
  "1110066103268642816": {
    nickname: "The Gibbs Guy",
    tagline: "Lives and dies by Jahmyr Gibbs.",
    bio: "Rode Jahmyr Gibbs all season and talks about him like family, right up until Gibbs has a bad game. Then it's \"gibbs you f***ing suck, that's why ur girl cheated on you,\" followed about an hour later by \"mr gibbs i'm sorry for everything i have said.\" Spent most of the year in what he calls QB purgatory. Has called Mark's comeback every week since September, and the commissioner himself named him a title contender in November.",
    traits: ["Gibbs loyalist", "Toxic relationship with Gibbs", "QB purgatory", "Commish-certified contender"],
    quote: "mr gibbs i'm sorry for everything i have said",
  },
  // chasedoll5
  "1110062935742881792": {
    nickname: "The Quiet Assassin",
    tagline: "Says the least. Wins the most.",
    bio: "Barely 140 messages all year, and somehow at the top of the standings. Vikings fan who posted a 4 a.m. tribute to Justin Jefferson's season, kept the faith in Kyle Pitts longer than anyone, and has been telling the league since November to bench Gibbs against Minnesota. When he does talk, it's usually right.",
    traits: ["Jefferson's #1 fan", "Kyle Pitts believer", "Lets the record talk"],
    quote: "In Kyle Pitts we trust",
  },
  // maxwelljh9 · Let a Naber Know
  "748363738486435840": {
    nickname: "The Heckler",
    tagline: "Commissioner's least favorite reply guy.",
    bio: "Specializes in one-line heckles, mostly aimed at the commissioner (\"do your job,\" \"stick to GOTW polls pal\"), and started the rumor that the commish spent the league dues on a cruise. Told Don to spell correctly if he's going to talk trash. Single-handedly got a $1 minimum waiver bid added for next season. Rode a long winning streak into the playoff picture and will tell you the schedule had nothing to do with it.",
    traits: ["Commish heckler", "$1 FAAB rule namesake", "Hot streak"],
    quote: "Right before I put 178 on your head",
  },
  // relaxxtrob · Last Chance U
  "1122019337172361216": {
    nickname: "The Commish",
    tagline: "Runs the league. Barely ran into the playoffs.",
    bio: "Rewrote the roster settings right up until draft night, runs the Game of the Week poll with an iron fist, and personally sends Ryley lineup reminders, signed \"Best, Trajan.\" Firm believer that Tee Higgins is a top-two receiver. Once asked Jaylen, with a hashtag, whether he ever shuts up. Clawed into the last playoff spot in the final weeks while the chat accused him of corruption.",
    traits: ["The Commish", "Tee Higgins truther", "GOTW poll dictator", "Settings tinkerer"],
    quote: "Don't question Game of the Week ever again or I'll take points from you",
  },
  // Nelson7765
  "1158122855423422464": {
    nickname: "Whole Team On The Block",
    tagline: "Always taking offers.",
    bio: "Has put his entire roster on the trade block more times than anyone can count, and will defend Bijan to the very end. Got into a full screenshot war with Jaylen over who backed out of a Burrow trade (\"Mf lying out his ass\"), and called the commissioner a name we can't print before saying \"my fault.\" Fought him for the last playoff spot down to the final week anyway.",
    traits: ["Always on the block", "Bijan defender", "Screenshot warrior", "⚠️ Parental advisory"],
    quote: "Whole team on the block, can't go on like this",
  },
  // markwalkerr · ahhhh almost almost
  "1012900645189402624": {
    nickname: "Almost Almost",
    tagline: "The comeback is always one week away.",
    bio: "Injuries gutted his roster early and the league never let him forget it, but he kept announcing the turnaround anyway. CMC and friends had something to prove.",
    traits: ["Injury luck", "Eternal comeback", "DeVonta Smith truther"],
    quote: "don't let me get hot now",
  },
  // Spangss · $50 For Charity
  "1249547793186430976": {
    nickname: "Charity Case",
    tagline: "Commish is on break 😭",
    bio: "Started the \"commish is on break\" bit that the whole league ran with. Traded for Keenan Allen and dropped him before he ever played a snap.",
    traits: ["League hype man", "Trade-and-drop specialist"],
    quote: "Trade meant nothing to me 😭",
  },
  // Ryley12
  "661780967983226880": {
    nickname: "The Ghost",
    tagline: "14 messages. Zero regrets.",
    bio: "A man of few words and many lineup reminders from the commissioner. Called his own matchup the battle of the bums, and meant it.",
    traits: ["Man of few words", "Commish's favorite DM"],
    quote: "luck of the draw pal",
  },
};

// Optional hand-written preview for a specific matchup, keyed by the two roster ids
// in ascending order, e.g. "3-7". Falls back to an auto-written preview from stats.
export const MATCHUP_STORIES: Record<string, { headline: string; body: string }> = {
  // Donovanco1130 (roster 3) vs Jayrobbb (roster 4)
  "3-4": {
    headline: "The rivalry: Big Don vs. The Filibuster",
    body: "If you have opened the league chat even once, you already know. These two have sent more than 2,100 messages between them this season, and a good share were aimed at each other. It started before the draft, when Don called Jaylen \"young Padawan\" for wanting passing touchdowns worth more. It boiled over in October with a full \"your team is horrible\" / \"not respectable\" exchange. Since then Jaylen has insisted Don's team was a mirage and Don has kept pointing at the number next to his name. No more screenshots. Winner moves on. Loser has to read the chat.",
  },
  // relaxxtrob (roster 1) vs ybrayyy (roster 7)
  "1-7": {
    headline: "The Commish vs. the Gibbs Guy",
    body: "Back in November the commissioner named his title contenders: Don, Jaylen and ybrayyy. Now he has to beat one of them. Trob crawled into the last playoff spot at the wire, with the chat crying corruption after he begged Ryley to set a lineup. ybrayyy spent the year in QB purgatory with Jahmyr Gibbs carrying the whole operation, and even said he felt bad the commish might miss the playoffs. He may regret being nice. Gibbs' health is the whole ballgame here.",
  },
};

export const storyKey = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);

// Hand-written notes for memorable regular-season games, keyed "week:lowRosterId-highRosterId".
// Shown on the Best Games page when that game makes the list.
export const GAME_NOTES: Record<string, string> = {
  "3:3-7": "This was the Game of the Week, and it lived up to it. Don called it \"Game of the year\" in real time, ybrayyy agreed (\"peak game\"), and when it ended Don was 3-0 and ybrayyy announced that Jalen Hurts was \"getting a dm currently.\"",
  "1:1-2": "Opening week, and Max dropped 178 on the commissioner. Weeks later, when Trob asked when he got that Eagles jersey, Max had the line ready: \"Right before I put 178 on your head.\"",
  "12:5-9": "Mark's team is literally named \"ahhhh almost almost,\" and he lost the closest game of the season by 1.34 points. You can't write it better than that.",
  "5:7-8": "The Ghost showed up. Ryley, the league's quietest manager, dropped 167 and handed ybrayyy one of the tougher losses of his season.",
};
export const gameKey = (week: number, a: number, b: number) => `${week}:${storyKey(a, b)}`;
