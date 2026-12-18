const express = require('express');
const bodyParser = require('body-parser');
const supabaseClient = require('@supabase/supabase-js');
const { isValidStateAbbreviation } = require('usa-state-validator');
const dotenv = require('dotenv');

const app = express();
const port = 3000;
dotenv.config();

app.use(bodyParser.json());
app.use(express.static(__dirname + '/public'));

// Initialize Supabase Client
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;
const supabase = supabaseClient.createClient(supabaseUrl, supabaseKey);

app.get('/', (req, res) => {
  res.sendFile('public/Customers.html', { root: __dirname });
});

app.get('/customers', async (req, res) => {
  console.log('Attempting to get all Customers');

  const { data, error } = await supabase.from('customer').select();

  if (error) {
    console.log(`Error: ${JSON.stringify(error)}`);
    res.statusCode = 500;
    res.json({
      message: 'An error occurred when attempting to retrieve your data',
    });
  } else {
    console.log(`Recieved Data: ${JSON.stringify(data)}`);
    res.json(data);
  }
});

app.post('/customer', async (req, res) => {
  console.log('Attempting to add Customer');
  console.log(`Request: ${JSON.stringify(req.body)}`);

  const firstName = req.body.firstName;
  const lastName = req.body.lastName;
  const state = req.body.state;

  if (!isValidStateAbbreviation(state)) {
    console.log(`State: ${state} is Invalid`);
    res.statusCode = 400;
    res.json({
      message: `${state} is not a valid 2 Letter Abbreviation for a state`,
    });
    return;
  }

  const { data, error } = await supabase
    .from('customer')
    .insert([
      {
        customer_first_name: firstName,
        customer_last_name: lastName,
        customer_state: state,
      },
    ])
    .select();

  if (error) {
    console.log(`Error: ${JSON.stringify(error)}`);
    res.statusCode = 500;
    res.json({
      message: 'An error occurred when attempting to save your data',
    });
  } else {
    console.log(`Saved Data: ${JSON.stringify(data)}`);
    res.json(data);
  }
});

app.post('/rooms', async (req, res) => {
  console.log('Attempting to create or join a Room');
  console.log(`Request: ${JSON.stringify(req.body)}`);

  const roomCode = String(req.body.roomCode || '').trim();
  const name = String(req.body.name || '').trim();

  if (!roomCode || !name) {
    console.log('Room code or name is missing');
    res.statusCode = 400;
    res.json({
      message: 'A room code and your name are required',
    });
    return;
  }

  const { data, error } = await supabase
    .from('rooms')
    .upsert([{ room_code: roomCode, created_by: name }], {
      onConflict: 'room_code',
      ignoreDuplicates: true,
    })
    .select();

  if (error) {
    console.log(`Error: ${JSON.stringify(error)}`);
    res.statusCode = 500;
    res.json({
      message: 'An error occurred when attempting to save your room',
    });
  } else {
    console.log(`Saved Data: ${JSON.stringify(data)}`);
    res.json({ roomCode: roomCode, name: name, created: data.length > 0 });
  }
});

app.get('/movies', async (req, res) => {
  console.log('Attempting to get Movies from TMDB');
  console.log(`Query: ${JSON.stringify(req.query)}`);

  const genre = String(req.query.genre || '');
  const runtime = String(req.query.runtime || '');
  const services = String(req.query.services || '');

  if (!/^[0-9]+$/.test(genre) || !/^[0-9]+$/.test(runtime) || !/^[0-9|]+$/.test(services)) {
    console.log('Genre, runtime or services are missing or invalid');
    res.statusCode = 400;
    res.json({
      message: 'Please choose a mood, a runtime and at least one streaming service',
    });
    return;
  }

  const url = new URL('https://api.themoviedb.org/3/discover/movie');
  url.searchParams.set('api_key', process.env.TMDB_API_KEY);
  url.searchParams.set('with_genres', genre);
  url.searchParams.set('with_runtime.lte', runtime);
  url.searchParams.set('with_watch_providers', services);
  url.searchParams.set('watch_region', 'US');
  url.searchParams.set('with_watch_monetization_types', 'flatrate');
  url.searchParams.set('sort_by', 'popularity.desc');
  url.searchParams.set('include_adult', 'false');

  try {
    const response = await fetch(url);
    const data = await response.json();

    if (!response.ok) {
      console.log(`TMDB Error: ${JSON.stringify(data)}`);
      res.statusCode = 502;
      res.json({
        message: 'An error occurred when attempting to get movies from TMDB',
      });
      return;
    }

    const movies = data.results.slice(0, 20);
    console.log(`Received ${movies.length} movies from TMDB`);
    res.json(movies);
  } catch (error) {
    console.log(`Error: ${error.message}`);
    res.statusCode = 500;
    res.json({
      message: 'An error occurred when attempting to get movies',
    });
  }
});

app.post('/vote', async (req, res) => {
  console.log('Attempting to save a Vote');
  console.log(`Request: ${JSON.stringify(req.body)}`);

  const roomCode = String(req.body.roomCode || '').trim();
  const name = String(req.body.name || '').trim();
  const movieId = Number(req.body.movieId);
  const movieTitle = String(req.body.movieTitle || '').trim();
  const vote = String(req.body.vote) === 'true';

  if (!roomCode || !name || !Number.isInteger(movieId)) {
    console.log('Room code, name or movie id is missing');
    res.statusCode = 400;
    res.json({
      message: 'A vote needs a room code, your name and a movie',
    });
    return;
  }

  const { data, error } = await supabase
    .from('votes')
    .insert([
      {
        room_code: roomCode,
        name: name,
        movie_id: movieId,
        movie_title: movieTitle,
        vote: vote,
      },
    ])
    .select();

  if (error) {
    console.log(`Error: ${JSON.stringify(error)}`);
    res.statusCode = 500;
    res.json({
      message: 'An error occurred when attempting to save your vote',
    });
  } else {
    console.log(`Saved Data: ${JSON.stringify(data)}`);
    res.json(data);
  }
});

app.get('/results', async (req, res) => {
  console.log('Attempting to get Results');

  const roomCode = String(req.query.room || '').trim();

  if (!roomCode) {
    res.statusCode = 400;
    res.json({
      message: 'A room code is required',
    });
    return;
  }

  const { data, error } = await supabase
    .from('votes')
    .select('name, movie_id, movie_title, vote, created_at')
    .eq('room_code', roomCode);

  if (error) {
    console.log(`Error: ${JSON.stringify(error)}`);
    res.statusCode = 500;
    res.json({
      message: 'An error occurred when attempting to retrieve the results',
    });
  } else {
    console.log(`Received Data: ${JSON.stringify(data)}`);
    res.json(data);
  }
});

app.listen(port, () => {
  console.log(`App is available on port: ${port}`);
});
