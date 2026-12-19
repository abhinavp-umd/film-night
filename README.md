# Film Night
 
## Description
 
Film Night is a web app that helps a group of friends or roommates pick a movie together. One person makes a room code and shares it with the group. Everyone picks a mood, how much time they have, and which streaming services they have. Film Night uses the TMDB API to show movies that fit, and everyone swipes Yes or Nope on each one. When everyone is done, the results page shows a bar chart of the votes, and the movie with the most Yes votes wins.
 
Picking a movie usually takes too long. Gracenote's 2025 State of Play report found that people in the U.S. spend about 12 minutes looking for something to watch, and it is even harder in a group because streaming apps only recommend movies for one person at a time.
 
## Target Browsers
 
Film Night is built for desktop browsers:
 
- Google Chrome
- Microsoft Edge
 
It also works on phones, but it was designed and tested mainly on desktop.


## Link to Developer Manual

[Developer Manual](#developer-manual)


# Developer Manual

This is for developers who are taking over Film Night.

## How to install

1. Install Node.js (version 22 or higher) from https://nodejs.org
2. Clone the repo and install the dependencies:
   ```
   git clone https://github.com/abhinavp-umd/film-night.git
   cd film-night
   npm install
   ```
3. Make a file called `.env` in the main folder with your keys:
   ```
   SUPABASE_URL=your_supabase_url
   SUPABASE_KEY=your_supabase_key
   TMDB_API_KEY=your_tmdb_key
   ```
   Don't push this file to GitHub. It's already in `.gitignore`.

4. In Supabase, make two tables:
   - `rooms`: `room_code`, `created_by`
   - `votes`: `room_code`, `name`, `movie_id`, `movie_title`, `vote`, `created_at`

## How to run

To run it on your computer:
```
npm start
```
Then go to http://localhost:3000

To run it on Vercel, import the repo into Vercel and add the same 3 keys under **Settings → Environment Variables**. Every push to `main` updates the live site: https://film-night-gray.vercel.app

## Tests

There are no automated tests. We tested it by hand:

1. Make a room, pick a mood, time and services, and click Start swiping. Movies should load.
2. Vote Yes and Nope on a few movies, then click See results. A winner and a bar chart should show up.
3. Open the site in a second browser with a different name and the same room code, and vote. The results should count both people's votes.

## API

| Endpoint | What it does |
| --- | --- |
| `POST /rooms` | Saves a room. Takes `roomCode` and `name`. |
| `GET /movies` | Gets movies from TMDB. Takes `genre`, `runtime` and `services` (ex: `/movies?genre=35&runtime=120&services=8\|15`). |
| `POST /vote` | Saves a vote. Takes `roomCode`, `name`, `movieId`, `movieTitle` and `vote` (true or false). |
| `GET /results` | Gets all the votes for a room (ex: `/results?room=4821`). |

## Known bugs

- `/rooms` only saves the first person who makes the room, not everyone who joins.
- If two movies tie, the winner is just whichever one was counted first.
- Voting after the last movie adds extra votes to that last movie.

## Future development

- Show who is in the room
- Stop people from voting on the same movie twice
- Add a tie-breaker
- Add ratings from IMDb and Rotten Tomatoes