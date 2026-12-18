let resultsChart;
function roomCodeMake() {
  const roomCode = Math.floor(Math.random() * 9000) + 1000;
  document.getElementById('roomCode').value = roomCode;
}

async function swipeSubmit() {
  const memberName = document.getElementById('memberName').value;
  const roomCode = document.getElementById('roomCode').value;
  const mood = document.querySelector('input[name="mood"]:checked').value;
  const runtime = document.getElementById('runtime').value;

  const serviceBoxes = document.querySelectorAll('input[name="services"]:checked');
  const services = [];
  serviceBoxes.forEach((box) => {
    services.push(box.value);
  });

  if (services.length == 0) {
    alert('Pick at least one streaming service');
    return;
  }

  await fetch(`/rooms`, {
    method: 'POST',
    body: JSON.stringify({
      roomCode: `${roomCode}`,
      name: `${memberName}`,
    }),
    headers: {
      'content-type': 'application/json',
    },
  }).then((result) => result.json());

  await movieLoad(mood, runtime, services.join('|'));
}

async function movieLoad(genre, runtime, services) {
  const movieResults = await fetch(
    `/movies?genre=${genre}&runtime=${runtime}&services=${services}`,
  ).then((result) => result.json());

  const movieSlides = document.getElementById('movieSlides');

  movieResults.forEach((movie) => {
    const slide = document.createElement('div');
    slide.setAttribute('class', 'swiper-slide');
    slide.setAttribute('id', movie.id);
    const poster = document.createElement('img');
    poster.setAttribute('src', `https://image.tmdb.org/t/p/w500${movie.poster_path}`);

    const title = document.createElement('h3');
    title.innerHTML = movie.title;
    const details = document.createElement('p');
    details.innerHTML = `${movie.release_date} | Rating: ${movie.vote_average}`;

    slide.appendChild(poster);
    slide.appendChild(title);
    slide.appendChild(details);
    movieSlides.appendChild(slide);
  });

  new Swiper('.swiper', {
    pagination: {
      el: '.swiper-pagination',
    },
    navigation: {
      nextEl: '.swiper-button-next',
      prevEl: '.swiper-button-prev',
    },
  });
}


async function voteSend(vote) {
  const activeSlide = document.querySelector('.swiper-slide-active');

  await fetch(`/vote`, {
    method: 'POST',
    body: JSON.stringify({
      roomCode: `${document.getElementById('roomCode').value}`,
      name: `${document.getElementById('memberName').value}`,
      movieId: `${activeSlide.getAttribute('id')}`,
      movieTitle: `${activeSlide.querySelector('h3').innerHTML}`,
      vote: `${vote}`,
    }),
    headers: {
      'content-type': 'application/json',
    },
  }).then((result) => result.json());

  document.querySelector('.swiper').swiper.slideNext();
}

async function resultsLoad() {
  const roomCode = document.getElementById('roomCode').value;

  const voteResults = await fetch(`/results?room=${roomCode}`).then((result) =>
    result.json(),
  );
  console.log(`Vote Results`, voteResults);

  const chartTitles = [];
  const chartVotes = [];

  voteResults.forEach((row) => {
    if (row.vote == true) {
      if (chartTitles.includes(row.movie_title)) {
        const spot = chartTitles.indexOf(row.movie_title);
        chartVotes[spot] = chartVotes[spot] + 1;
      } else {
        chartTitles.push(row.movie_title);
        chartVotes.push(1);
      }
    }
  });

  let winner = '';
  let topVotes = 0;
  for (let i = 0; i < chartVotes.length; i++) {
    if (chartVotes[i] > topVotes) {
      topVotes = chartVotes[i];
      winner = chartTitles[i];
    }
  }

  document.getElementById('winner').innerHTML = `Winner: ${winner}`;

  if (resultsChart) {
    resultsChart.destroy();
  }

  resultsChart = new Chart(document.getElementById('resultsChart'), {
    type: 'bar',
    data: {
      labels: chartTitles,
      datasets: [
        {
          label: 'Yes Votes',
          data: chartVotes,
          backgroundColor: '#2b4bd9',
        },
      ],
    },
  });
}