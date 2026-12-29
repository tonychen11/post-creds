var bearerToken = config.BEARER_TOKEN;
var afterCreditsId = 179430;
var posterBaseUrl = 'https://image.tmdb.org/t/p/';

const options = {
  method: 'GET',
  headers: {
    accept: 'application/json',
    Authorization: bearerToken
  }
};

// Used to ignore autocomplete responses that come back out of order
let latestSuggestionRequest = 0;

async function searchMovie() {
	// Get movie title from search bar
	const movieSearchInput = document.getElementById('movieSearch');
	const movieTitle = movieSearchInput.value.trim();

	if (movieTitle.length == 0){
		return;
	}

	const movieDetailsContainer = document.getElementById('movieDetails');
	clearSuggestions(document.getElementById('autocompleteResults'));
	latestSuggestionRequest++;
	showStatus(movieDetailsContainer, 'Checking the credits...');

	try {
		const movieIdInfo = await fetchMovieId(movieTitle);

		if (movieIdInfo.results.length == 0) {
			showStatus(movieDetailsContainer, `No movie found for "${movieTitle}".`);
			return;
		}

		await showVerdict(movieIdInfo.results[0]);
	}
	catch (error)
	{
		console.error(error);
		showStatus(movieDetailsContainer, 'Something went wrong, please try again.');
	}
}

// Look up the post credits keyword for a movie and display the answer in the #movieDetails div
async function showVerdict(movie) {
	const movieDetailsContainer = document.getElementById('movieDetails');
	showStatus(movieDetailsContainer, 'Checking the credits...');

	try {
		const postCredsInfo = await fetchMoviePostCreds(movie.id);
		const postCreds = postCredsInfo.keywords.some(keyword => keyword.id === afterCreditsId);

		const verdict = document.createElement('div');
		verdict.className = 'verdict ' + (postCreds ? 'yes' : 'no');

		if (movie.poster_path) {
			const poster = document.createElement('img');
			poster.src = posterBaseUrl + 'w342' + movie.poster_path;
			poster.alt = '';
			verdict.appendChild(poster);
		}

		const body = document.createElement('div');

		const answer = document.createElement('p');
		answer.className = 'verdict-answer';
		answer.textContent = postCreds ? 'Yes' : 'No';

		const title = document.createElement('p');
		title.className = 'verdict-title';
		title.textContent = movie.original_title;
		const year = releaseYear(movie);
		if (year) {
			const yearSpan = document.createElement('span');
			yearSpan.textContent = ` (${year})`;
			title.appendChild(yearSpan);
		}

		const text = document.createElement('p');
		text.className = 'verdict-text';
		text.textContent = postCreds
			? 'There is a post credits scene, stick around!'
			: 'No post credits scene, feel free to leave!';

		body.append(answer, title, text);
		verdict.appendChild(body);

		clearSuggestions(movieDetailsContainer);
		movieDetailsContainer.appendChild(verdict);
	}
	catch (error)
	{
		console.error(error);
		showStatus(movieDetailsContainer, 'Something went wrong, please try again.');
	}
}

function showStatus(container, message) {
	clearSuggestions(container);
	const status = document.createElement('p');
	status.className = 'status';
	status.textContent = message;
	container.appendChild(status);
}

function releaseYear(movie) {
	return movie.release_date ? movie.release_date.substring(0, 4) : '';
}

// Fetching movie id from an TMDB API
function fetchMovieId(title) {
	return fetch(`https://api.themoviedb.org/3/search/movie?query=${encodeURIComponent(title)}&page=1`, options)
	  .then(response => {
		  if (!response.ok) {
			  throw new Error('TMDB search failed: ' + response.status);
		  }
		  return response.json();
	  });
}


// Search whether movie has post credits from TMDB API
function fetchMoviePostCreds(movieId) {
	return fetch(`https://api.themoviedb.org/3/movie/${movieId}/keywords`, options)
	  .then(response => {
		  if (!response.ok) {
			  throw new Error('TMDB keywords failed: ' + response.status);
		  }
		  return response.json();
	  });
}

// Event listener for the Enter key press
document.addEventListener('DOMContentLoaded', function () {
    const movieSearchInput = document.getElementById('movieSearch');
	const autocompleteResults = document.getElementById('autocompleteResults');
	const movieDetailsContainer = document.getElementById('movieDetails');

	//entering a movie title
	movieSearchInput.addEventListener('input', function () {
		clearSuggestions(movieDetailsContainer);
		searchAndDisplay(movieSearchInput, autocompleteResults)
	});

	//clicking a dropdown option
	movieSearchInput.addEventListener('click', function () {
		searchAndDisplay(movieSearchInput, autocompleteResults)
	});

	//allow enter to submit
	movieSearchInput.addEventListener('keydown', function (event) {
		if (event.key === 'Enter') {
			searchMovie();
		}
    });

	//handle clicking outside of search bar and autocomplete results
	document.addEventListener('click', function (event) {
        if (!movieSearchInput.contains(event.target) && !autocompleteResults.contains(event.target)) {
            clearSuggestions(autocompleteResults);
        }
    });

});


function searchAndDisplay (movieSearchInput, autocompleteResults) {
	const searchQuery = movieSearchInput.value.trim();
	const requestNumber = ++latestSuggestionRequest;

	if (searchQuery.length === 0) {
		autocompleteResults.innerHTML = '';
		return;
	}

	fetchMovieId(searchQuery)
		.then(results => {
			if (requestNumber === latestSuggestionRequest) {
				displayAutocompleteResults(results, movieSearchInput, autocompleteResults);
			}
		})
		.catch(error => {
			console.error(error);
		});
}

function displayAutocompleteResults(results, movieSearchInput, autocompleteResults) {
    clearSuggestions(autocompleteResults);

	results.results.forEach(result => {
		const suggestion = document.createElement('div');
		suggestion.classList.add('autocomplete-suggestion');

		let thumb;
		if (result.poster_path) {
			thumb = document.createElement('img');
			thumb.src = posterBaseUrl + 'w92' + result.poster_path;
			thumb.alt = '';
			thumb.loading = 'lazy';
		}
		else {
			thumb = document.createElement('span');
			thumb.className = 'no-thumb';
		}

		const title = document.createElement('span');
		title.textContent = result.original_title;

		const year = document.createElement('span');
		year.className = 'suggestion-year';
		year.textContent = releaseYear(result);

		suggestion.append(thumb, title, year);

		//picking a suggestion shows the answer for that exact movie
		suggestion.addEventListener('click', function () {
			movieSearchInput.value = result.original_title;
			clearSuggestions(autocompleteResults);
			latestSuggestionRequest++;
			showVerdict(result);
		});

		autocompleteResults.appendChild(suggestion);
	});
}


function clearSuggestions(autocompleteResults) {
    autocompleteResults.innerHTML = '';
}
