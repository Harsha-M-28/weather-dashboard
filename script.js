// ============================================
// STEP 1: Grab DOM elements once
// ============================================
const searchForm    = document.getElementById('searchForm');
const cityInput      = document.getElementById('cityInput');
const loader         = document.getElementById('loader');
const errorBox       = document.getElementById('errorBox');
const errorText      = document.getElementById('errorText');
const weatherCard    = document.getElementById('weatherCard');

const cityName       = document.getElementById('cityName');
const conditionText  = document.getElementById('conditionText');
const weatherIcon    = document.getElementById('weatherIcon');
const tempValue      = document.getElementById('tempValue');
const humidityValue  = document.getElementById('humidityValue');
const windValue      = document.getElementById('windValue');

// ============================================
// STEP 2: Weather code dictionary
// Open-Meteo returns a NUMBER for weather condition (WMO code).
// We map it to readable text + an emoji icon.
// ============================================
const weatherCodeMap = {
  0:  { text: 'Clear sky',        icon: '☀️' },
  1:  { text: 'Mainly clear',     icon: '🌤️' },
  2:  { text: 'Partly cloudy',    icon: '⛅' },
  3:  { text: 'Overcast',         icon: '☁️' },
  45: { text: 'Fog',              icon: '🌫️' },
  48: { text: 'Fog',              icon: '🌫️' },
  51: { text: 'Light drizzle',    icon: '🌦️' },
  61: { text: 'Light rain',       icon: '🌧️' },
  63: { text: 'Moderate rain',    icon: '🌧️' },
  65: { text: 'Heavy rain',       icon: '🌧️' },
  71: { text: 'Light snow',       icon: '🌨️' },
  80: { text: 'Rain showers',     icon: '🌦️' },
  95: { text: 'Thunderstorm',     icon: '⛈️' }
};

// Fallback for any code not listed above
function getWeatherInfo(code) {
  return weatherCodeMap[code] || { text: 'Unknown', icon: '🌡️' };
}

// ============================================
// STEP 3: Helper functions to show/hide UI states
// ============================================
function showLoader() {
  loader.classList.remove('hidden');
  errorBox.classList.add('hidden');
  weatherCard.classList.add('hidden');
}

function showError(message) {
  loader.classList.add('hidden');
  weatherCard.classList.add('hidden');
  errorBox.classList.remove('hidden');
  errorText.textContent = message;
}

function showWeather() {
  loader.classList.add('hidden');
  errorBox.classList.add('hidden');
  weatherCard.classList.remove('hidden');
}

// ============================================
// STEP 4: Convert city name -> latitude/longitude
// (Geocoding API call)
// ============================================
async function getCoordinates(city) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`;

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error('Could not reach the location service. Try again.');
  }

  const data = await response.json();

  // If the API found no matching city, "results" will be missing
  if (!data.results || data.results.length === 0) {
    throw new Error(`City "${city}" not found. Check the spelling.`);
  }

  const place = data.results[0];
  return {
    latitude: place.latitude,
    longitude: place.longitude,
    displayName: `${place.name}, ${place.country}`
  };
}

// ============================================
// STEP 5: Fetch actual weather using coordinates
// ============================================
async function getWeather(latitude, longitude) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&timezone=auto`;

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error('Weather service is unavailable right now.');
  }

  const data = await response.json();
  return data.current;
}

// ============================================
// STEP 6: Update the DOM with weather data
// ============================================
function renderWeather(place, current) {
  const info = getWeatherInfo(current.weather_code);

  cityName.textContent = place.displayName;
  conditionText.textContent = info.text;

  // We're using an emoji as the icon (no external icon files needed)
  weatherIcon.replaceWith(createEmojiIcon(info.icon));

  tempValue.textContent = Math.round(current.temperature_2m);
  humidityValue.textContent = `${current.relative_humidity_2m}%`;
  windValue.textContent = `${current.wind_speed_10m} km/h`;

  showWeather();
}

// Small helper: turns an emoji into a big styled <span> that
// replaces the <img> tag (keeps things simple, no image URLs needed)
function createEmojiIcon(emoji) {
  const span = document.createElement('span');
  span.id = 'weatherIcon';
  span.className = 'weather-icon';
  span.style.fontSize = '52px';
  span.style.display = 'inline-block';
  span.textContent = emoji;
  return span;
}

// ============================================
// STEP 7: The main flow — runs when user searches
// ============================================
async function handleSearch(city) {
  showLoader();

  try {
    const place = await getCoordinates(city);       // Step A
    const current = await getWeather(place.latitude, place.longitude); // Step B
    renderWeather(place, current);                   // Step C, D, E
  } catch (error) {
    // Any failure in the steps above lands here
    showError(error.message || 'Something went wrong. Please try again.');
  }
}

// ============================================
// STEP 8: Form submit handler
// ============================================
searchForm.addEventListener('submit', function (e) {
  e.preventDefault();

  const city = cityInput.value.trim();

  if (city === '') {
    showError('Please enter a city name.');
    return;
  }

  handleSearch(city);
});

// ============================================
// STEP 9: Load a default city on page load (nice UX touch)
// ============================================
handleSearch('Chennai');