// Manager profiles and matchup write-ups for Fight Night.
// Written from the 2026 league chat (through Dec 29) and the season's results. Keyed by Sleeper user id.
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
    bio: "Over 1,100 messages this season, roughly one every time anyone in the league scores a point. Lobbied for no defenses, bigger QB scoring and a pitch clock before the draft even happened. The league's resident edgelord: a good third of his messages can't be printed on this website, including a 20-name Halloween party guest list that got him called a gooner by his own rival. Wrote a full-length AI love story about Dak and CeeDee, then wrote a rap about how much he hates people who use AI. Traded away Burrow and Ja'Marr, watched them drop 60 the next week, and announced he was quitting fantasy. He did not quit fantasy. He did promise to eat it on Instagram Live if he missed the playoffs. He made the playoffs. He now says he had them locked up for two weeks, and the commissioner now calls him \"The Filibuster\" in the chat, which is the highest honor this website can give. Then all six brackets picked against him in round one, including his own, and all six were right. Lost to ybrayyy by 53, lost the 5th place game to Don by 5, and spent the rest of the playoffs calling Max lucky and rooting for anyone playing against him. Max suggested he name his first kid \"6-8.\"",
    traits: ["Chat MVP", "⚠️ Parental advisory", "Settings lawyer", "Eagles homer", "Picked against himself"],
    quote: "I'm quitting fantasy, mfs all have career games against my team 😭💔",
  },
  // Donovanco1130 · Perfect Timing
  "1128844381647126528": {
    nickname: "Big Don",
    tagline: "Lost by 0.12. Stands by starting Shedeur.",
    bio: "Second-loudest voice in the chat and the only one who can go toe to toe with Jaylen. Started 5-0 and talked like it, defended kickers, defenses and one-yard touchdowns with his whole chest, and once said GG ten minutes into a game because Lamar got hurt (the commissioner called it sorry, and he was right). Diehard Vikings fan who suffered through every Wentz snap in real time. Fires emojis like artillery, and once pasted a 32-question middle-school chain message into the league chat with zero explanation. Renamed his team \"Perfect Timing\" for the playoffs, nicknamed Shedeur Sanders \"The Chosen One,\" started him, and lost to Trajan by 0.12 points. In one weekend he went from \"my season prolly over\" to \"we're so back\" to \"just dropped to my knees.\" He stands by starting Sanders and blames JJ McCarthy. Beat Jaylen for 5th place and says that was the plan all along. Also read this website and confirmed, with three crying-laughing emojis, that he does defend one-yard touchdowns with his whole chest.",
    traits: ["Vikings diehard", "Back-to-back GOTW", "Emoji artillery", "The Chosen One believer", "5th place (as planned)"],
    quote: "5th place💯🔥 was my plan all along",
  },
  // ybrayyy
  "1110066103268642816": {
    nickname: "The Gibbs Guy",
    tagline: "Lives and dies by Jahmyr Gibbs.",
    bio: "Rode Jahmyr Gibbs all season and talks about him like family, right up until Gibbs has a bad game. Then it's \"gibbs you f***ing suck, that's why ur girl cheated on you,\" followed about an hour later by \"mr gibbs i'm sorry for everything i have said.\" Spent most of the year in what he calls QB purgatory. Has called Mark's comeback every week since September, and the commissioner himself named him a title contender in November. Finished with the most points in the league and still no bye, because, in his words, everyone has their best week against him. Before Week 15 he posted a full open letter to his starters, begging Tyler Bass to please make his kicks and warning the roster that if they sell, \"I will remember.\" They answered with 182 in round one, and life was good again. Then he said he couldn't wait to get his get-back on Max, admitted a few days later that he was \"bouta get fried,\" and needed one more miracle from Gibbs on Monday night. Gibbs scored 25. It took 30. Lost by 4.12, three weeks after losing to Max by 3.23. He will remember.",
    traits: ["Gibbs loyalist", "Most points in the league", "Open letter author", "Two losses to Max, 7.35 points combined"],
    quote: "every time i've loss i've dropped 140 or more",
  },
  // chasedoll5
  "1110062935742881792": {
    nickname: "The Quiet Assassin",
    tagline: "Says the least. Won the most, until the semis.",
    bio: "Barely 140 messages all year, and somehow at the top of the standings. Vikings fan who posted a 4 a.m. tribute to Justin Jefferson's season, kept the faith in Kyle Pitts longer than anyone, and has been telling the league since November to bench Gibbs against Minnesota. When he does talk, it's usually right. Finished 11-3 with a bye, and ybrayyy has a stat ready for anyone who will listen: the fewest points scored against him in the whole league. He will happily tell you Tee Higgins is the best red zone threat in football, then show you the double-team rates. Dedicated the playoffs to Bucky Irving, and even ran a poll on donating the prize money to him (it lost, 4 to 2). Before the semifinal he finally gave a speech: \"This team was never the best. This team is what I call adversity. We bite kneecaps and take wins.\" Then the team put up 93.69, its lowest score of the season. Took it well, and says next year he'll check on his players' mental states first.",
    traits: ["Jefferson's #1 fan", "This run was for Bucky", "11-3, top seed", "Easiest schedule (allegedly)"],
    quote: "We bite kneecaps and take wins. Hoorahhhhh!",
  },
  // maxwelljh9 · Let a Naber Know
  "748363738486435840": {
    nickname: "The Heckler",
    tagline: "Commissioner's least favorite reply guy.",
    bio: "Specializes in one-line heckles, mostly aimed at the commissioner (\"do your job,\" \"stick to GOTW polls pal\"), and started the rumor that the commish spent the league dues on a cruise. Told Don to spell correctly if he's going to talk trash. Single-handedly got a $1 minimum waiver bid added for next season. Rode a long winning streak to 11-3 and a first-round bye, and will tell you the schedule had nothing to do with it. Saw the launch of this website and asked how long ChatGPT took to build it. Saw Jaylen complaining about losing to him and answered with \"Sucks to suck.\" Twice. On his bye week he predicted 150 and told Jaylen to enjoy the view from the sidelines, then scored 151.58. Has since moved on to \"Fifth place 😂😂💪\" and \"flex some wins.\" Hasn't lost since Week 5: nine straight to end the season, then a 4.12-point escape against ybrayyy in the semifinal. Now plays the commissioner, his favorite target, for the title.",
    traits: ["Commish heckler", "$1 FAAB rule namesake", "Hasn't lost since Week 5", "Called his 150"],
    quote: "Cope all year buddy",
  },
  // relaxxtrob · Last Chance U
  "1122019337172361216": {
    nickname: "The Commish",
    tagline: "Runs the league. One win from running off with it.",
    bio: "Rewrote the roster settings right up until draft night, runs the Game of the Week poll with an iron fist, and personally sends Ryley lineup reminders, signed \"Best, Trajan.\" Firm believer that Tee Higgins is a top-two receiver. Once asked Jaylen, with a hashtag, whether he ever shuts up. Clawed into the playoffs at 6-8 while the chat accused him of corruption, and Jaylen insists it only happened because of \"a crazy trade.\" Don calls it the most boom-or-bust team ever; Trajan says it's the most consistent team in the league and pointed to this website as proof. Turned down Nelson's generous offer to co-manage his team in the strongest terms available. Picked up Bryce Young and cut him just so Don couldn't have him, beat Don by 0.12, celebrated in all caps, then apologized for being a \"grown ass man excited over fantasy football.\" Gave a full locker room speech before the semifinal (\"We've had our last chance four weeks in a row. Go take another one\"), then beat the top seed by 57 with 34 points from Samaje Perine, a $5 waiver pickup. Started 3-8. Now playing for the championship, and also winning the bracket challenge he runs.",
    traits: ["The Commish", "Tee Higgins truther", "GOTW poll dictator", "6-8 finalist", "Locker room speaker"],
    quote: "Don't question Game of the Week ever again or I'll take points from you",
  },
  // Nelson7765
  "1158122855423422464": {
    nickname: "Whole Team On The Block",
    tagline: "Your Toilet Bowl champion. Still taking offers.",
    bio: "Has put his entire roster on the trade block more times than anyone can count, and will defend Bijan to the very end. Got into a full screenshot war with Jaylen over who backed out of a Burrow trade (\"Mf lying out his ass\"), and called the commissioner a name we can't print before saying \"my fault.\" Fought him for the last playoff spot down to the final week anyway, after starting 4-1 and then going 1-8. Missing the playoffs has not slowed him down: he offered to co-manage the commissioner's team (\"I've got experience in these moments, trust\"), asked what the last-place punishment is, and wanted to know if there's anything for the Toilet Bowl winner. Then he won the Toilet Bowl, 105 to 84 over Spangss, and went straight back to the chat to ask for his prize. This sentence is the prize. Also read his profile and would like it on the record that he is NOT a \"parental advisory.\"",
    traits: ["Toilet Bowl champion", "Always on the block", "Bijan defender", "Screenshot warrior", "Not a parental advisory (his words)"],
    quote: "Let's go i won the toilet bowl what's my prize🔥🔥😁",
  },
  // markwalkerr · ahhhh almost almost
  "1012900645189402624": {
    nickname: "Almost Almost",
    tagline: "The comeback is always one week away.",
    bio: "Injuries gutted his roster early and the league never let him forget it, but he kept announcing the turnaround anyway. CMC and friends had something to prove. Skipped the bracket challenge, went quiet for the playoffs, and ended his season by beating Ryley in the Toilet Bowl's third place game. The comeback is technically underway.",
    traits: ["Injury luck", "Eternal comeback", "1-game win streak", "DeVonta Smith truther"],
    quote: "don't let me get hot now",
  },
  // Spangss · $50 For Charity
  "1249547793186430976": {
    nickname: "Charity Case",
    tagline: "Commish is on break 😭",
    bio: "Started the \"commish is on break\" bit that the whole league ran with. Traded for Keenan Allen and dropped him before he ever played a snap. Beat Mark to reach the Toilet Bowl final, then scored 84 in it, the lowest score in the league that week. Didn't fill out a bracket, so the charity continues.",
    traits: ["League hype man", "Trade-and-drop specialist", "Toilet Bowl runner-up"],
    quote: "Trade meant nothing to me 😭",
  },
  // Ryley12
  "661780967983226880": {
    nickname: "The Ghost",
    tagline: "14 messages. Zero regrets.",
    bio: "A man of few words and many lineup reminders from the commissioner. Called his own matchup the battle of the bums, and meant it. No bracket, no messages since the playoffs started, and two Toilet Bowl losses. The Ghost has completed the haunting.",
    traits: ["Man of few words", "Commish's favorite DM"],
    quote: "luck of the draw pal",
  },
};

// Optional hand-written preview for a specific matchup, keyed by the two roster ids
// in ascending order, e.g. "3-7". Falls back to an auto-written preview from stats.
export const MATCHUP_STORIES: Record<string, { headline: string; body: string }> = {
  // relaxxtrob (roster 1) vs Donovanco1130 (roster 3): first round
  "1-3": {
    headline: "Revenge tour: Big Don vs. The Commish",
    body: "Don has spent the whole week explaining that his one bad game of the season came against Trajan (Week 8, when he scored 79 and the commish put up 153), and that's what cost him a bye. Now he gets him again. Don called the commissioner's roster \"the most boom or bust team ever\"; Trajan answered that it is the most consistent team in the league and cited this very website. Jaylen says the commish only got in because of a crazy trade. Don renamed his team \"Perfect Timing\" for the occasion. Either he's right, or the 6-8 team that snuck in sends the 10-4 team home and the chat never hears the end of it.",
  },
  // Jayrobbb (roster 4) vs ybrayyy (roster 7): first round
  "4-7": {
    headline: "The Filibuster vs. the Gibbs Guy",
    body: "ybrayyy put it best himself: \"the filibuster\" vs \"the gibbs guy.\" He finished with the most points in the league, didn't get a bye, and blames it on everyone saving their best week for him. Jaylen joked about tanking for the 6 seed so he could get this exact matchup, then remembered he'd have to beat the highest-scoring team in the league to cash it in. ybrayyy has already written his starters a full open letter, begging Tyler Bass to make his kicks. Jaylen has written roughly 1,100 other messages. Gibbs vs. whatever Jaylen's lineup is this week. Loser has to read the chat.",
  },
  // relaxxtrob (roster 1) vs maxwelljh9 (roster 2): championship
  "1-2": {
    headline: "For the title: The Commish vs. The Heckler",
    body: "Of course it's these two. Max has spent the season telling the commissioner to \"do your job\" and spreading a rumor that the league dues paid for a cruise. Now he can take the trophy too. He has the receipts: 178 to 156 in Week 1, then 151 to 115 in Week 10. That's 2-0, and he hasn't lost to anybody since Week 5. The commish got here the hard way: 6-8, the last weeks of the season spent fighting Nelson for a playoff spot, a first-round win over Don by 0.12 points, then 151 to 94 over the top seed. That's five wins in a row against Max's ten. Trob has already congratulated Max on second place, which is bold for someone whose own bracket has Max winning this exact game. Max's message to his critics this week: \"Cope all year buddy.\" If Max wins, the league's loudest heckler was right all along. If Trob wins, a losing team is your champion, and the commissioner gets to write the announcement.",
  },
  // chasedoll5 (roster 5) vs ybrayyy (roster 7): 3rd place game
  "5-7": {
    headline: "Third place: The Quiet Assassin vs. the Gibbs Guy",
    body: "The top seed and the highest-scoring team in the league, playing for third. Nobody had that in September. Chase went 11-3, dedicated the run to Bucky Irving, then put up a season-low 93.69 in the semifinal. ybrayyy dropped 182 in round one and went out a week later by 4.12. They met once this year, in Week 8, and ybrayyy won 176 to 137. It also gives ybrayyy a last chance to settle his favorite argument: that Chase's record came from the softest schedule in the league.",
  },
  // Donovanco1130 (roster 3) vs Jayrobbb (roster 4): only possible in the championship
  "3-4": {
    headline: "The rivalry: Big Don vs. The Filibuster",
    body: "If you have opened the league chat even once, you already know. These two have sent more than 2,100 messages between them this season, and a good share were aimed at each other. It started before the draft, when Don called Jaylen \"young Padawan\" for wanting passing touchdowns worth more. It boiled over in October with a full \"your team is horrible\" / \"not respectable\" exchange, and it was still going in Week 15, when Jaylen said he'd been hoping to draw Don and Don asked if he wanted a third beating. They can only meet in the championship. No more screenshots. Winner gets the last word forever.",
  },
};

export const storyKey = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);

// Hand-written notes for memorable regular-season games, keyed "week:lowRosterId-highRosterId".
// Shown on the Best Games page when that game makes the list.
export const GAME_NOTES: Record<string, string> = {
  "3:3-7": "This was the Game of the Week, and it lived up to it. Don called it \"Game of the year\" in real time, ybrayyy agreed (\"peak game\"), and when it ended Don was 3-0 and ybrayyy announced that Jalen Hurts was \"getting a dm currently.\"",
  "1:1-2": "Opening week, and Max dropped 178 on the commissioner. Weeks later, when Trob asked when he got that Eagles jersey, Max had the line ready: \"Right before I put 178 on your head.\"",
  "12:5-9": "Mark's team is literally named \"ahhhh almost almost,\" and he lost the closest game of the season by 1.34 points. You can't write it better than that.",
  "5:7-8": "The Ghost showed up. Ryley, the league's quietest manager, dropped 167 and handed ybrayyy one of the toughest losses of the year.",
};
export const gameKey = (week: number, a: number, b: number) => `${week}:${storyKey(a, b)}`;
