# WiseRealm

Turn your question sets and vocabulary lists into live class games. Students sign in with their
school Google account (or play as a guest), design a pixel hero, join with a code, and play on
their iPads while the game runs on the projector. Playing earns coins to spend in the shop.

**Cost: $0.** Plain web files with no build step, hosted free on GitHub Pages, using Supabase's free tier.

## The games

| Game | How it works |
|---|---|
| **Boss Raid** | The class teams up. Correct answers attack the boss; fast answers hit harder. Beat the boss before the questions run out. |
| **Four Corners Dash** | Each answer is a corner of the map. Students tap a corner and their hero runs there (they can switch until time's up). Wrong corners turn to lava. 3 hearts each; knocked-out heroes become ghosts who revive after 2 correct answers in a row. **🐺 Lone Wolf bonus** (on by default): a right answer alone in a corner gets +100, or +40 with only a few others, but only if the student picked in the first half of the time and never switched. **Secret corners** (optional): heroes wait in the middle until time's up, so nobody can follow the crowd. |
| **Treasure Hunt** | A correct answer earns a dig. Diggers pick a spot on the island from their iPads to find gold, gems, chests… or a trap. Luck keeps it close. |
| **Mr. C’s Maze** | (Optional **⚡ Edison Mode**: purple maze with lightning bolts to zap the Mr. C’s.) (Optional **🧊 3D view**: each iPad shows a first-person view inside the maze. ▲ walks, ▼ backs up, ↶ ↷ turn, with a map of the halls you have seen and an arrow pointing to the 🏆 exit. Each iPad walks its own hero and tells the projector which tile it's on, at most a few times a second; the projector checks the move is possible and sends one update a second with Mr. C, the gems and the other heroes.) Students steer their heroes with arrow buttons on their iPads. Locked gates need a correct answer (everyone unlocks their own). A wild Mr. C roams the maze: if he catches you, answer right to bonk him away or lose a heart. Escape for a big bonus. Everyone plays at their own pace; settings for maze size, time limit and number of Mr. C’s. |
| **Territory Battle** | Red team vs Blue team. Students walk with arrow buttons and paint the arena their color. Painting uses ink; when it runs out, a correct answer refills it. When two enemies bump into each other, both get the same question: the first right answer wins the duel, splashes paint and sends the other back to base. Most territory when time runs out wins. Each iPad shows the map with the student’s own hero marked YOU (one small update a second; can be turned off). Teams: random at the start, students pick on their iPads (teams must stay about even; press **🔓 Lock teams** to stop switching), or the teacher sorts them in the lobby. Settings: battlefield (country map with rivers, bridges and mountains; grass field; stone arena; or surprise me), time limit, arena size. |
| **Quiz Kart Rally** | Everyone races karts around a track. Pick a track in the lobby: 🌳 Green Meadow, ❄️ Snowy Peaks, 🌵 Desert Canyon, 🏰 Castle Night (with stars and lanterns), or 🎲 Surprise me. Each has its own shape, scenery and sky. Each iPad shows a 3D-style road view behind your kart. Hold ▲ to drive and ▼ to brake and back up, and steer with ◀ ▶ (or pick **Auto-drive** in the lobby for younger classes: the kart drives itself and ▼ still backs up). Stay on the road: after a moment on the grass the kart spins out and you must answer a question, then it's put back on the road (or pick **Only slows you down** in the lobby), and an arrow points back to the road. Driving the wrong way shows a warning. Crossing the start line stops you at a **quiz gate**: a right answer gives a turbo boost, a wrong one a 3-second wait. Drive through **?** boxes to get a ⚡ Turbo or a 🍌 banana peel to drop behind you; anyone who slips on a peel must answer a question to drive on. Yellow boost pads speed you up. The projector shows the whole track from above with standings. Settings: laps (2–5), time limit (3–10 min), and **End the race** when time runs out or when half / 75% / 90% of the players have finished (then everyone else gets a 15-second final countdown). Each iPad reports its kart about once a second and the projector sends one combined update a second. |
| **Quiz Runner** | Everyone runs down a 3D road on their own iPad. The road is split into colored lanes, one per answer choice, and the question shows at the top. Steer into the right lane (◀ ▶, swipe, or keys 1–4) before you run through the gate: a right answer gives a speed boost (streaks make you faster), a wrong one makes you stumble and shows the right answer. Grab coins for bonus meters. The projector shows a race strip with everyone's distance and the leaders. Settings: time (2–5 min) and speed (calm / normal / fast). The questions are sent once at the start, each iPad reports its progress every few seconds, and the projector sends the standings every 2 seconds. |
| **Sky Glider** | Everyone flies a hang glider over fields and a river on their own iPad. Each question shows up as coloured rings in the sky, one per answer. Fly through the right ring (arrow buttons, arrow keys, or touch and drag on the picture): a right answer gives an updraft (+25 m, more for streaks), a wrong ring or missing them all makes you sink (−20 m). You also drift down slowly, and ⭐ stars give +5 m. The projector shows everyone in the sky by height. Settings: time (2–5 min) and ring speed (calm / normal / fast). Same light messaging as Quiz Runner. |
| **Treasure Sail** | Everyone sails their own boat across a 3D sea on their iPad (◀ ▶ steer, ⚓ slows down). Sail up to an island and answer its question to dig up the treasure: bigger islands further from the harbour hold more gold, and each island refills a minute after you loot it. A wrong answer sends a parrot to chase you off that island for 15 seconds. 🍾 Bottles in the water give +10. The wind matters: sailing across it is fastest and straight into it is slow, and it changes direction now and then. The projector shows the whole sea from above with every boat. Settings: time (3–10 min) and how often the wind changes. The questions are sent once; each iPad reports its boat about once a second and the projector sends one update every 1.5 seconds. |
| **Capture the Flag** | Red (left half) vs Blue (right half), on the same maps as Territory Battle. Walk onto the other team's ⚑ flag to grab it, then carry it back to your own half to score a capture (+200, and +30 for each teammate). The flag is heavy: carriers walk a bit slower. If you bump into an enemy **on their half**, you must answer a question: right = you slip away and are safe for 4 seconds; wrong = their ⛓ jail (and the flag goes home). In jail, answer 3 questions right to escape, or a free teammate can reach the jail for a **jailbreak** that frees everyone. Most captures wins. Teams, map on iPads, battlefield and size work like Territory Battle. |
| **Potion Garden** | Red vs Blue in an overgrown garden, on the same maps as Territory Battle. Walking into 🌿 weeds asks you a question. Right answer: you brew a bloom potion that bursts in a plus shape, clears the weeds and grows flowers in your team's colour (over the other team's flowers too). Rivals caught in the burst fall asleep for 3 seconds. Wrong answer: the weeds stay and you can try again after a short pause. Weeds slowly grow back, so the garden is never finished. Most flowers when time runs out wins. Settings: time, garden map and size, potion size (1 to 3 tiles), how fast weeds grow back, teams and map on iPads. |
| **Slide Quest** | Teach from your own Google Slides or Canva deck on the big screen (paste its link in the game settings; for Canva use Share → Public view link). Click through your slides as usual, and press **❓ Ask a question** when you're ready: the next question goes to every iPad. Right answers score 500, plus up to 500 for speed and a bonus for streaks. After each answer you're back on your slides. Works without slides too. |

## The pages

| Page | Who uses it |
|---|---|
| `teacher.html` | You. Make question sets, start any of the three games, and see students' coins (**Students & coins**). |
| `host.html` | Opens when you start a game. Put it on the projector. |
| `index.html` | Students join games here (wiserealm.org). |
| `shop.html` | Students design their hero and buy items with coins. |
| `me.html` | Students' profile: join a class, see their stats, progress chart and badges. |
| `house.html` | Students decorate their own pixel house with furniture (teachers too). |
| `village.html` | The class village: a house for everyone in the class. Tap a house to look inside. |

## Coins and the shop

- Signed-in students earn coins at the end of each game: **20 for playing, 10 per correct answer,
  +30/20/10 for the top 3, +25 if the class beats the boss** (max 300 per game).
- Coins are only awarded when **you are signed in on the projector** as a teacher. The lobby shows
  "Coins: on" or "Coins: off".
- The shop has hats, outfits, capes, face items and 19 pets (a hero can wear two pets at once) (50–500 coins). Students can try
  anything on before buying. Prices live in the database, so they can't be changed from a browser.
- On **Students & coins** you can give bonus coins (or take some away with a minus number).
- Guests can still play every game; they just don't earn coins.

## Houses and the class village

- Every signed-in student has **one house**. It shows up in the village of **every class** they're
  in. The village is built from the class list each time it opens, so houses appear and disappear
  as students join or leave the class. It's a medieval village drawn as one pixel-art map: your (the
  teacher's) castle on the hill, a river with a stone bridge, a cobblestone high street with a
  timber-framed cottage for each student, a pond, a well, and forest all around. Each class always
  gets the same scenery.
- **Walk around:** students walk their own hero through the village with the arrow pad (or arrow
  keys, or by tapping where to go). Walking up to a front door goes inside: they can walk around the
  room (furniture is solid) and leave through the door at the bottom. Tapping a house walks there and
  goes in. This all happens on the student's own iPad: it uses **no live messages**, and other
  students' heroes stand by their own doors.
- **🟢 Live village (class time):** open your class's village as the teacher and press **Start**
  (10–45 minutes, +10 min to extend, auto-stops). Everyone then sees each other walking around,
  in the village and inside houses. Your page is the hub: each iPad only reports when its hero
  starts, stops or turns, and your page sends everyone one combined update a second (none while
  nobody moves). Roughly 3,500 messages a minute with 30 students. Keep your page open while it's
  live; students' pages notice within 30 seconds that it started.
- **Only classmates in the same class** (and that class's teacher) can visit. They see the in-game
  name, hero and house. There are no messages or reactions.
- **Furniture:** a few free starter pieces, more in the **Store** (25–400 coins), wallpapers and
  floors, and 6 free house colors. Up to 4 of each piece, 40 things per house.
- **🐾 House pets:** on the **Pets** tab of My House, students pick up to 4 pets they own to live in
  their house. The pets wander around the room, in the editor and when classmates visit.
- **Milestone furniture** can't be bought, only earned by learning: join a class (Welcome Mat),
  play 1 / 10 / 25 games (Bronze / Silver / Gold Trophy), 100 right answers (Telescope), 10 practice
  sessions (Study Desk), a 5-day practice streak (Streak Torch), master 20 / 75 practice questions
  (Bookshelf of Wisdom / Giant Globe). Once earned, they stay unlocked.
- Teachers can decorate with any furniture (to show students what's possible), open each class's
  village from the class page (**🏘 Village**), and **🏠 Reset house** from a student's details.
- The database checks every save: only furniture the student owns or unlocked, inside the room.
- **Supabase usage:** houses don't use live messages at all. A house is about 1–3 KB in the
  database; opening a village of 30 houses downloads about 100 KB.
- The fenced plots ("Coming soon") are saved for future buildings like a library or arcade.

## Classes and progress

- On the teacher page, **📊 Classes & progress → Create class** (e.g. "Grade 8 · Period 2"). Each class
  gets a 6-letter code. Click **Show join code** to put it on the projector.
- Students join in one of three ways (no typing needed for the first two):
  1. **Invite link / QR:** click **Show join code** and share the link (e.g. in Google Classroom).
     Students open it, sign in, and are added automatically.
  2. **Play a game:** pick the class in the game lobby's **Class** menu. Everyone who signs in and
     joins that game is added straight away.
  3. Type the 6-letter code on **wiserealm.org/me.html** (their profile page).
- **Real names:** the class page shows each student's real name from their school Google account
  (only you see it), with their in-game name underneath. Students can still change their
  in-game name; you can rename it too.
- After every game (when you're signed in), each signed-in student's score, accuracy and missed
  questions are saved to the class.
- Open a class to see: every student's accuracy, a trend chart of their last 10 games, coins,
  game history with per-question results, and **What to reteach** (the questions the class gets
  wrong most). Tick questions there and click **Make a review set** to replay just those.
- **Export CSV** downloads the class summary for your gradebook.
- Students see their own stats, accuracy chart, recent games and achievement badges on **My profile**.
- Only signed-in students are tracked; guests can play but nothing is saved for them.

## Teacher account

- **Only teachers approved by the site admin can play with real students.** Anyone else (or a
  teacher who isn't signed in) gets **try-out mode** on the projector: every game works with test
  bots and "Open a test student" tabs in the same browser, but there's no join code, and students'
  devices can't join (their iPad checks with the database that the game was started by an approved
  teacher).
- **Approving teachers is admin-only.** Make yourself the admin once in Supabase's SQL editor (with
  your own email):
  `update public.teachers set is_admin = true where lower(email) = lower('you@example.com');`
  Then add colleagues under **Teachers (approve colleagues)** on the teacher page.

- Sign in at the top of the teacher page. Your **question sets are saved to your account**
  and appear on any computer where you sign in (the first time you sign in, sets already on
  that computer are uploaded). The badge shows "☁ Saved to your account".
- **Add colleagues:** Classes & progress → **Teachers** → type their email. Each teacher only
  sees their own classes, students' progress and question sets.

## Emotes

- Students can send emotes from their iPad **between questions only** (lobby, after each answer,
  results). They pop up above their hero on the projector.
- 3 are free for everyone (Hi!, GG, Nice one!); 10 more are in the shop (e.g. **67**, Sheesh, Bruh,
  Big Brain, +1000 Aura, Victory Dance).
- Limits: one emote every few seconds per student, a cap on how many show at once, and only
  emotes a student really owns. Turn them off any time with **Student emotes** in the lobby or the
  **😀 Emotes on/off** button during a game.

## Practice at home (single-player study games)

- Open a class → **Practice at home** → tick the question sets students can practice
  (sets must be saved to your account; duplicate a sample set to use it).
- Students go to **wiserealm.org/practice.html** (or **Practice** on their profile) and pick a set and a game:
  - **Training Grounds:** flashcards with ★★★ mastery; missed cards come back.
  - **Asteroid Blaster:** answers fall as asteroids; blast the right one.
  - **Memory Match:** flip cards to match words/questions with answers.
  - **Dungeon Crawl:** explore 3 floors; monsters are questions; final boss: Mr. C.
  - **Sky Hopper:** run and jump across floating islands; answer the question crate at each gap to build a bridge (a wrong answer costs one of 3 hearts).
  - **English skills** (each only shows up for sets it fits):
    - **Spelling Bee:** read the meaning, hear the word, type it (💡 shows a letter for fewer points).
    - **Listen Up:** the question is read aloud and hidden; pick the answer. Questions not in English are shown, and the answers are read aloud instead.
    - **Unscramble:** tap the words of a sentence answer (3+ words), or the letters of a word, into order.
    - **Fill the Gap:** for questions written with a blank, like `I ___ to school every day.` (answer: walk); type the missing word.
    - Reading aloud uses the device's own voice (speechSynthesis); nothing is recorded. There is no speaking practice, because browser speech recognition sends the student's voice to Apple or Google.
  - **Homework:** on a class's **📋 Homework** tab, give a goal on an assigned set (play N games, get N right answers, or master N% of the cards) with a due date. Students see a homework board with progress at the top of Practice; it's marked done automatically (late work shows ⏰), and the teacher sees ✓/✗ per student.
  - **Weekly League:** each class gets a leaderboard of right answers in Practice this week (top 10 plus your own place, game names only, last week's top 3). It starts fresh every Monday; nothing needs resetting. No chat.
  - **Kart ghosts:** the Kart Time Trial uses a track of the week. Your best run each week is saved (positions about once a second, speed-checked by the database), and you or a classmate can race it as a see-through ghost kart. The league card shows the 3 fastest times.
  - **Student-made sets:** students write 4–30 questions for their class on the Practice page. Nobody else sees a set until the teacher approves it on the class's **✏️ Student sets** tab (the teacher can fix questions first, or send it back with a note). The site's word filter checks the text when it's sent. Approving copies it into the teacher's sets as “… (by game name)”, assigns it to the class and gives the author 20 coins (js/studentsets.js).
  - **Daily Quest:** once a day, 10 questions mixed from all the student's assigned sets. Spaced review picks the cards: missed ones first, then ★ cards after a day, ★★ after 3 days, ★★★ after a week, then new cards. Finishing opens a chest (+10 coins, +40 every 7th day in a row), on top of the normal practice coins (js/quest.js, `claim_daily_quest`).
  - **The 3D class games, alone:** Quiz Runner (2 min), Sky Glider (2 min), Treasure Sail (3 min, a new sea each time) and a Kart Time Trial (3 laps against the clock on a random track). Same views as in class; nothing is sent while playing, and answers are saved at the end like the other practice games (js/solo/arcade3d.js).
- Weakest cards come up first. The database grades every answer, tracks each student's mastery per
  card, keeps a daily practice streak, and pays at most **50 practice coins per day** (nothing for
  impossibly fast answering).
- The **Practice at home** tab shows each student's sessions, minutes, mastery and streak.

### 🏆 Class Challenge (a shared class goal)

- Open a class → **🏆 Class Challenge** → name it, pick a set (or any set assigned to the class),
  a goal of right answers, how many days (1 to 30) and a boss → **Start challenge**.
- Every right answer a class member gets in Practice at home, on that set, while the challenge runs,
  wears down the boss's health bar. Sessions answered impossibly fast don't count.
- Students see the boss, the class total, their own share and the top 5 helpers on their Practice page
  and their profile. Only one challenge runs per class; starting a new one ends the old one.
- **📺 Show on big screen** puts the boss, the health bar and the top 10 helpers on the projector
  (Monday morning recap). **End challenge now** stops it early.
- Once the goal is reached, **🪙 Give each helper** gives every student who helped 1 to 100 coins, once.
- Saved in the database only (no live messages), so it works for homework across the week.

## Try it right now (Local Test Mode / Preview)

Without Supabase settings, games only connect tabs in the same browser, and accounts run in
**Preview mode** (a pretend account with 500 coins, saved on that device):

1. Open `teacher.html` and click a game on a sample set.
2. Click **+ Add 5 test bots** and/or **Open a test student**.
3. Click **Start game!**

## Going live with student iPads (one-time setup, about 15 minutes)

### 1. Create a free Supabase project (this relays messages between iPads and the projector)
1. Go to **supabase.com** and click **Start your project**. Sign in with GitHub.
2. Click **New project**. Name it `wiserealm`, make up a database password (save it somewhere), pick the region closest to you, and choose the **Free** plan.
3. When it finishes setting up, open **Project Settings → API Keys**. Find the **Legacy API keys** tab and copy the **`anon` `public`** key.
4. Open **Project Settings → Data API** (or the **Connect** button) and copy the **Project URL** (it looks like `https://abcdefgh.supabase.co`).
5. Paste both into `js/config.js`:
   ```js
   export const CONFIG = {
     SUPABASE_URL: 'https://abcdefgh.supabase.co',
     SUPABASE_ANON_KEY: 'eyJhbGciOi...',
   };
   ```
   The anon key is designed to be public in web pages, so it's safe to put here.
   (Never put the `service_role` / secret key here.)

No database tables are needed for Step 1. The game uses Supabase "Realtime" messaging only.

> Free Supabase projects pause after about a week of no use. The keep-awake ping below
> prevents that. If games ever stop connecting, log in to Supabase and click **Restore project**.

### Keep-awake ping (stops the free project from pausing)
A GitHub Action (`.github/workflows/keepalive.yml`) reads one row from a tiny table every 3 days.
One-time setup: in Supabase open **SQL Editor → New query**, paste this, and click **Run**:

```sql
create table if not exists public.keepalive (
  id int primary key,
  pinged_at timestamptz default now()
);
insert into public.keepalive (id) values (1) on conflict do nothing;
alter table public.keepalive enable row level security;
drop policy if exists "Anyone can read keepalive" on public.keepalive;
create policy "Anyone can read keepalive" on public.keepalive for select using (true);
```

Then on GitHub, open the repo's **Actions** tab → **Supabase keep-awake ping** → **Run workflow** to test it.
A green check means it works. If a ping ever fails, GitHub emails you.

### 2. Put the site online with GitHub Pages (free)
The code lives at https://github.com/seanagain/wiserealm.

1. In the repo on GitHub, go to **Settings → Pages**.
2. Under "Build and deployment", choose **Deploy from a branch**, then the `main` branch and `/ (root)` folder. Click **Save**.
3. After a minute or two your site is live:
   - Students go to **https://wiserealm.org** (or scan the QR code on the projector).
   - You go to **https://wiserealm.org/teacher.html**.

### Custom domain: wiserealm.org
The `CNAME` file in this repo tells GitHub Pages to serve the site at `wiserealm.org`.
At your domain registrar's DNS settings, add these records (delete any existing "parking" A/CNAME records for `@` and `www` first):

| Type | Host / Name | Value |
|---|---|---|
| A | @ | 185.199.108.153 |
| A | @ | 185.199.109.153 |
| A | @ | 185.199.110.153 |
| A | @ | 185.199.111.153 |
| AAAA | @ | 2606:50c0:8000::153 |
| AAAA | @ | 2606:50c0:8001::153 |
| AAAA | @ | 2606:50c0:8002::153 |
| AAAA | @ | 2606:50c0:8003::153 |
| CNAME | www | seanagain.github.io |

Then in the repo's **Settings → Pages**, make sure **Custom domain** shows `wiserealm.org`, wait for the
DNS check to pass, and tick **Enforce HTTPS**. DNS changes can take from a few minutes up to 24 hours.

Recommended: verify the domain in your GitHub account (**Settings → Pages → Add a domain**, under your
profile settings, not the repo) so no one else can ever point it at their own GitHub site.

Any change pushed to the `main` branch updates the live site automatically.

**Tip for iPads:** In Safari, tap Share → **Add to Home Screen** so WiseRealm opens like an app.

### 3. Student accounts with Google sign-in (one-time, about 20 minutes)

**a. Create the database tables.** In Supabase open **SQL Editor → New query**, paste the whole
file `supabase/schema.sql`, and click **Run**. (Safe to run again after updates.)

**b. Make yourself the teacher.** In the SQL Editor run (with your own email):

```sql
insert into public.teachers (email) values ('you@yourschool.org');
```

**c. Create a Google sign-in key** at **console.cloud.google.com** (any Google account works):
1. Create a project called `WiseRealm`.
2. **APIs & Services → OAuth consent screen**: choose **External**, app name `WiseRealm`, your email
   as support/contact email. Add the scopes `email`, `profile`, `openid` only. Then **Publish app**.
3. **APIs & Services → Credentials → Create credentials → OAuth client ID**, type **Web application**.
   - Authorized JavaScript origins: `https://wiserealm.org`
   - Authorized redirect URIs: `https://jcmaiiubsvtrfbamaaqh.supabase.co/auth/v1/callback`
4. Copy the **Client ID** and **Client secret**.

**d. Turn on Google in Supabase.** **Authentication → Sign In / Providers → Google**: switch it on,
paste the Client ID and Client secret, and save. Then **Authentication → URL Configuration**:
- Site URL: `https://wiserealm.org`
- Redirect URLs: add `https://wiserealm.org/**`

**e. Ask your school's IT admin to allow WiseRealm.** Google Workspace for Education blocks
students under 18 from signing in to outside apps unless an admin allows them. Give IT the
**Client ID** from step c and ask them to mark it as **Trusted** in the Admin console
(**Security → Access and data control → API controls → Manage third-party app access**).
Until then, students can still play as guests.

**What's stored about students:** their Google email, first name and last initial, their hero,
coins and items. Nothing else. No passwords are ever seen by WiseRealm.

## Running a class session

- **Switch games without a new code:** after a game, click **Back to lobby (switch game)**. Pick a
  different **Game** or **Question set** in the lobby; the room code and everyone who joined stay.
  **Play again** restarts the same game right away.
- **Auto-next** can be turned on/off during a game with the **⏩ Auto-next** button.
- **Lobby playground:** while waiting, students walk their heroes around a pixel classroom on the
  projector with the arrow pad on their iPad, and send emotes. Click a hero to remove them.
- **🎮 Choose a game:** the **Change** button in the lobby opens a grid of all the games with a
  picture of each. Each game shows two ratings: **📚 Learning** (how many questions every student
  answers) and **🎮 Gameplay** (how much running and excitement), with a one-line reason. Pick a
  high-Learning game for review, or a high-Gameplay game for fun practice. **🗳 Let students vote** puts the games (untick any you want to leave out) on
  every iPad for 20 seconds; the projector shows live bars, and the winner is picked automatically
  (a tie is a coin flip). Press **Start game!** when you're ready.
- **👥 Player list** (above the classroom): everyone in the game, signed in or guest, with a Remove
  button. **👁 Show real names** shows signed-in students' real names for 15 seconds (remember the
  class can see the projector).
- **🚫 Name filter** (teacher page, on by default): rude or sensitive names in English and Chinese
  are blocked. Guests are asked to pick another name; a signed-in student whose saved name is blocked
  plays as "Hero 1" (marked ⚠ in the player list) and can't save such a name on their profile.
  Add your own words (e.g. a nickname used to tease someone) on the teacher page. Students in your
  classes are checked with your words.
- **Lobby book 📖** (lobby setting, on by default): a book on a podium in the classroom. When a
  student walks their hero up to it, their iPad shows a preview of this game's questions (the same
  questions the game will ask, in a different order). Seeing the questions first helps memory.
  **Show answers in book** (off by default) also marks the right answers; when it's off, answers
  are never sent to the iPads at all.
- **Require sign-in** (lobby setting): guests are turned away with a **Sign in** button that brings
  them back into the game.
- **🔓 Room open / 🔒 Room locked** (above the playground): lock the room once everyone is in, so
  nobody else can join with the code. Students already in can still rejoin after a reload.
- Guests can tap **Sign in to earn coins** on their waiting screen; they come straight back into the game.

## Student privacy

WiseRealm is built so students' information stays between the student and their own teachers.
Families can read the plain-language version at **wiserealm.org/privacy.html** (top section, "For families").

- **What's stored** (signed-in students only): school email, real name from Google, in-game name,
  hero, coins, items, classes, game results and practice progress. Guests: nothing is saved.
- **Teachers only see their own students:** students in their classes or who played their games.
  A colleague you add can't see your students, and you can't see theirs.
- **Other students** only see heroes and in-game names. Real names and emails never appear on the
  projector or on other iPads.
- **No account IDs over the live game connection.** The game code is public, so iPads only send a
  random ticket; the projector looks it up in the database with your teacher login.
- **No outside services** beyond Supabase (database), Google (sign-in) and GitHub Pages (hosting).
  The Supabase library, the QR code library and the fonts are stored on the site itself.
- **Deleting data:** students can delete their own account (Profile → My privacy). You can delete a
  student's data from their page in your class (🗑 Delete data), for example when a family asks.
  If the student is only in your classes, the whole account is deleted; if another teacher also
  has them, only your records are removed. (You can also delete any account in Supabase:
  Authentication → Users → ⋯ → Delete user. Everything linked to it is removed too.)
- **Before using it with a class**, check your school or district's rules for classroom apps.
  Many districts ask teachers to get new websites approved, especially for students under 13.

## Boss Raid details

- **Boss health:** Easy / Normal / Hard / Epic (lobby). **Boss attacks back** (on by default): after each
  question the boss hits the team; more misses = bigger hit. **Team HP 0 = the boss wins.**
- **STREAK CRIT:** 3+ right answers in a row deal double damage.


- **Boss health** scales with the number of players and questions, so the class needs roughly
  65–70% correct to win.
- **Damage:** a correct answer deals 100 plus a speed bonus of up to 100. Three or more correct in
  a row gives +25%. Wrong or no answer deals 0.
- **Boss heals** 5% if fewer than 40% of the class gets a question right, so everyone has a reason
  to try.
- The projector only shows the **top 5**. Each student sees their own rank on their iPad.
- **Click a hero** in the lobby to remove them (for example, an inappropriate name).
- Keyboard: **Space / Enter** starts the game and goes to the next question.

## Question sets

- Sets are saved **in your browser** on the computer you use. Use **Download backup** on the
  teacher page to keep a copy or move sets to another computer. (Step 4 moves them to the cloud.)
- **Pasting from Google Sheets / Flippity:** select the cells, copy, paste.
  - Column 1 = question/word, column 2 = answer/definition, extra columns = wrong answers.
  - A header row (Front/Back, Question/Answer, Term/Definition, …) is detected and skipped.
  - With only two columns, wrong choices are borrowed from the other answers. This is great for vocab.
  - An answer of `True` / `False` becomes a True/False question.
- **Flip vocab cards** (in game settings) shows the definition and asks for the word.

## Files

```
index.html  teacher.html  host.html  shop.html
css/style.css          fonts/ (pixel fonts, open license)
js/config.js           ← your Supabase settings
js/supa.js             accounts, coins, shop (Supabase or Preview mode)
js/net.js              live game messaging
js/host.js             projector game engine (lobby, questions, scoring, coins)
js/modes/raid.js       Boss Raid
js/modes/corners.js    Four Corners Dash
js/modes/treasure.js   Treasure Hunt
js/modes/maze.js       Mr. C's Maze
js/mazepad.js          Mr. C's Maze 3D first-person view on the iPad
js/lobby.js            lobby classroom playground
js/terview.js          Territory Battle map drawing (shared by projector and iPads)
js/terpad.js           Territory Battle map on the student iPad
js/modes/ctf.js        Capture the Flag
js/modes/garden.js     Potion Garden
js/modes/slides.js     Slide Quest
js/modes/kart.js       Quiz Kart Rally (projector)
js/kartpad.js          Quiz Kart Rally 3D road view on the iPad
js/karttrack.js        Quiz Kart Rally race tracks (shapes, colours and scenery)
js/modes/runner.js     Quiz Runner (projector)
js/runnerpad.js        Quiz Runner 3D lane view on the iPad
js/modes/glider.js     Sky Glider (projector)
js/gliderpad.js        Sky Glider 3D sky view on the iPad
js/modes/sail.js       Treasure Sail (projector)
js/sailpad.js          Treasure Sail 3D sea view on the iPad
js/seaworld.js         Treasure Sail sea and islands (built from a seed)
js/play.js             student iPad screens
js/shop.js             the shop
js/me.js               student profile page
js/furniture.js        house furniture (pixel art), milestones, drawing rooms and houses
js/house.js            decorate my house (house.html)
js/village.js          the class village (village.html)
js/villagemap.js       lays out and paints the village map (forest, river, roads, houses)
js/village-art.js      medieval pixel art: cottages, the castle, trees, well...
js/classes.js          teacher classes & progress dashboard
js/charts.js           small progress charts
js/practice.js         practice hub (practice.html)
js/solo/skills.js      English skills: Spelling Bee, Listen Up, Unscramble, Fill the Gap
js/studentsets.js      students' own question sets (Practice page editor)
js/quest.js            Daily Quest (spaced-review picking and the quest path)
js/solo/arcade3d.js    the 3D class games (runner, glider, sail, kart time trial) for Practice at home
js/challenge.js        Class Challenge boss card and big-screen view
js/solo/*.js           the five single-player study games
js/nozoom.js           stops iPad Safari zooming in on fast taps (game pages)
js/items.js            shop items (pixel art + prices)
js/avatar.js           hero art     js/boss.js  boss art     js/sound.js  chiptune sounds
js/sets.js             question sets     js/teacher.js  teacher page
supabase/schema.sql    database tables and rules (incl. privacy limits)
vendor/                Supabase + QR code libraries, stored here instead of a CDN
privacy.html           privacy policy with a "For families" section
tools/gen-shop-sql.mjs copies item prices from js/items.js into schema.sql
```

**Changing a price or adding an item:** edit `js/items.js`, run `node tools/gen-shop-sql.mjs`,
then run `supabase/schema.sql` again in the Supabase SQL Editor.

## Roadmap
1. ✅ Question editor + Boss Raid
2. ✅ Four Corners Dash
3. ✅ Treasure Hunt
4. ✅ Google sign-in, coins and the item shop
5. Next ideas: question sets saved to your account, class rosters, more games and items

## License

WiseRealm's own code and artwork are © 2026 WiseRealm and licensed under the
**PolyForm Noncommercial License 1.0.0** (see `LICENSE.md`): teachers and schools may use and change
it for free for non-commercial purposes, but nobody may sell it or make money from it without
permission. Third-party files in `vendor/` (MIT) and `fonts/` (SIL Open Font License) keep their own
licenses. The rules for using the website are in `terms.html` (Terms of Use).
