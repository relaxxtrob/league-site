# Clip Farmers League site

A league hub for our Sleeper league: a **playoff bracket challenge** (the home page), **end-of-year awards voting**, standings, season stats and weekly matchups. Scores come live from Sleeper's free API. The only things the site stores itself are PINs, bracket picks, award votes and two on/off switches.

Built with Next.js, hosted free on Vercel, with a free Supabase database.

## Pages

| Page | What's there |
|---|---|
| `/` Playoffs | Live bracket with scores, your bracket picks, who's in / leaderboard, Toilet Bowl |
| `/managers` | A profile for every manager, written from the league chat |
| `/standings` | Record, points for and against, streak, playoff line |
| `/stats` | Power rankings, weekly score heatmap, luck index, highs and lows, blowouts, bench points, head-to-head grid |
| `/matchups` | The current week's games only |
| `/awards` | Voting for the 7 funny awards, results, and stat awards |
| `/rules` | Bracket scoring, lock time, tiebreaker, voting rules |
| `/admin` | Commissioner only: make PINs, open picks early, clear picks, open/close/reveal voting |

## Go-live steps (all in the browser, about 20 minutes)

### 1. Merge the code
On GitHub, open the pull request and press **Merge pull request**, then **Confirm merge**.

### 2. Make the database (Supabase)
1. Go to **supabase.com**, press **Start your project**, and sign in with GitHub.
2. Press **New project**. Name it `league-site`, press **Generate a password** (you won't need it again), pick an East US region, and press **Create new project**. Wait a minute while it sets up.
3. In the left menu open **SQL Editor**, then **New query**.
4. In GitHub, open the file `supabase/schema.sql`, copy everything, paste it into the Supabase editor, and press **Run**. You should see "Success".
5. Open **Project Settings** (gear icon), then **API Keys** / **Data API**. Copy two things into a note:
   - the **Project URL** (looks like `https://abcd1234.supabase.co`)
   - the **secret** key (called `service_role` or `sb_secret_...`). Keep this one private.

### 3. Put the site online (Vercel)
1. Go to **vercel.com** and sign up with GitHub (the free Hobby plan).
2. Press **Add New… → Project**, find `league-site`, and press **Import**. If it's not listed, press **Adjust GitHub App permissions** and allow the repo.
3. Before pressing Deploy, open **Environment Variables** and add these four:

| Name | Value |
|---|---|
| `SUPABASE_URL` | the Project URL from step 2 |
| `SUPABASE_SERVICE_ROLE_KEY` | the secret key from step 2 |
| `SESSION_SECRET` | any long random text, at least 32 characters (mash the keyboard) |
| `ADMIN_PASSWORD` | a password only you know, for `/admin` |

4. Press **Deploy**. In about a minute you get a link like `league-site.vercel.app`. Every change merged on GitHub goes live by itself.

### 4. Set up the league
1. Open `your-link/admin` and enter your admin password.
2. Press **Make PINs for everyone who doesn't have one**. Copy the list right away (PINs are shown once), and DM each manager their PIN.
3. Optional test: press **Open picks now**, log in as yourself and try a bracket, then press **Clear** next to your picks and **Wait for the scheduled time**.
4. Share the link in the league chat.

## Key dates (change in `src/lib/config.ts`)

- Picks open **Tue Dec 15, 6:00 AM ET**, once Monday night sets the seeds. The admin page can open them early.
- Picks lock **Thu Dec 17, 8:15 PM ET**. The server rejects any pick after that.
- Awards voting is opened, closed and revealed by hand from `/admin`.

## Security notes

- Each manager logs in with their Sleeper name plus a 4-digit PIN. PINs are stored only as salted scrypt hashes. Five wrong tries locks that name for 15 minutes.
- Logins are signed, httpOnly cookies.
- The database tables have Row Level Security on with no public policies, so only the site's server (with the secret key) can read or write them.
- Bracket picks are checked on the server against the real bracket, and other people's picks stay hidden until lock. Self-votes are rejected on the server.

## Running it on your own computer (optional)

```bash
npm install
node scripts/make-fixtures.mjs   # writes sample data (real names, made-up scores)
SLEEPER_MOCK=1 npm run dev        # http://localhost:3000, admin password "admin"
```

Without Supabase keys, local runs save to `.local-db/db.json`. Leave out `SLEEPER_MOCK=1` to use live Sleeper data.
