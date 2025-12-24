// Configuration
const API_KEY = '5ef308d5ad40b7c7ede9666ef52594fa';
const CURRENT_WEATHER_URL = 'https://api.openweathermap.org/data/2.5/weather';
const FORECAST_URL = 'https://api.openweathermap.org/data/2.5/forecast';

// DOM Elements
const cityInput = document.getElementById('city-input');
const searchBtn = document.getElementById('search-btn');
const errorMessageEl = document.getElementById('error-message');
const loadingEl = document.getElementById('loading');
const cityNameEl = document.getElementById('city-name');
const countryNameEl = document.getElementById('country-name');
const currentDateEl = document.getElementById('current-date');
const weatherIconEl = document.getElementById('weather-icon-img');
const temperatureEl = document.getElementById('temperature');
const weatherConditionEl = document.getElementById('weather-condition');
const feelsLikeEl = document.getElementById('feels-like');
const humidityEl = document.getElementById('humidity');
const windSpeedEl = document.getElementById('wind-speed');
const pressureEl = document.getElementById('pressure');
const forecastCardsEl = document.getElementById('forecast-cards');
const cityChips = document.querySelectorAll('.city-chip');

// Show/hide loading and error states
function showLoading() {
    loadingEl.classList.remove('hidden');
    errorMessageEl.classList.add('hidden');
}
function hideLoading() {
    loadingEl.classList.add('hidden');
}
function showError(message) {
    errorMessageEl.textContent = `Error: ${message}. Please check the city name and try again.`;
    errorMessageEl.classList.remove('hidden');
    hideLoading();
}

// Fetch current weather data
async function fetchCurrentWeather(city) {
    // The API call uses the 'q' parameter for city name and 'units=metric' for Celsius[citation:1]
    const url = `${CURRENT_WEATHER_URL}?q=${encodeURIComponent(city)},IN&units=metric&appid=${API_KEY}`;
    const response = await fetch(url);
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'City not found');
    }
    return await response.json();
}

// Fetch 5-day forecast data (3-hour intervals, we'll extract daily data)
async function fetchForecast(city) {
    const url = `${FORECAST_URL}?q=${encodeURIComponent(city)},IN&units=metric&appid=${API_KEY}`;
    const response = await fetch(url);
    if (!response.ok) throw new Error('Failed to fetch forecast');
    return await response.json();
}

// Update the UI with current weather data[citation:7]
function updateCurrentWeatherUI(data) {
    cityNameEl.textContent = data.name;
    countryNameEl.textContent = data.sys.country;
    
    const now = new Date();
    currentDateEl.textContent = now.toLocaleDateString('en-IN', { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    });
    
    // Weather icon from OpenWeatherMap[citation:1]
    weatherIconEl.src = `https://openweathermap.org/img/wn/${data.weather[0].icon}@2x.png`;
    weatherIconEl.alt = data.weather[0].description;
    
    temperatureEl.textContent = `${Math.round(data.main.temp)}`;
    weatherConditionEl.textContent = data.weather[0].description;
    feelsLikeEl.textContent = `${Math.round(data.main.feels_like)}°C`;
    humidityEl.textContent = `${data.main.humidity}%`;
    // Convert m/s to km/h for India
    windSpeedEl.textContent = `${(data.wind.speed * 3.6).toFixed(1)} km/h`;
    pressureEl.textContent = `${data.main.pressure} hPa`;
}

// Update the UI with forecast data
function updateForecastUI(forecastData) {
    forecastCardsEl.innerHTML = '';
    const dailyForecasts = [];
    const seenDays = new Set();

    // Get one forecast per day (around midday)
    forecastData.list.forEach(item => {
        const date = new Date(item.dt * 1000);
        const day = date.toDateString();
        if (!seenDays.has(day) && date.getHours() >= 12) {
            seenDays.add(day);
            dailyForecasts.push(item);
            if (dailyForecasts.length >= 5) return;
        }
    });

    // Create a card for each of the next 5 days
    dailyForecasts.forEach(dayData => {
        const card = document.createElement('div');
        card.className = 'forecast-card';
        const date = new Date(dayData.dt * 1000);
        const dayName = date.toLocaleDateString('en-IN', { weekday: 'short' });
        
        card.innerHTML = `
            <p class="forecast-day">${dayName}</p>
            <img class="forecast-icon" src="https://openweathermap.org/img/wn/${dayData.weather[0].icon}.png" alt="${dayData.weather[0].description}">
            <p class="forecast-temp">${Math.round(dayData.main.temp)}°C</p>
            <p class="forecast-condition">${dayData.weather[0].main}</p>
        `;
        forecastCardsEl.appendChild(card);
    });
}

// Main function to search for weather
async function searchWeather() {
    const city = cityInput.value.trim();
    if (!city) {
        showError('Please enter a city name');
        return;
    }
    showLoading();
    try {
        const currentData = await fetchCurrentWeather(city);
        updateCurrentWeatherUI(currentData);
        const forecastData = await fetchForecast(city);
        updateForecastUI(forecastData);
        hideLoading();
    } catch (error) {
        console.error('Fetch error:', error);
        showError(error.message);
    }
}

// Set up event listeners
searchBtn.addEventListener('click', searchWeather);
cityInput.addEventListener('keypress', (event) => {
    if (event.key === 'Enter') {
        searchWeather();
    }
});

// Quick city buttons
cityChips.forEach(chip => {
    chip.addEventListener('click', () => {
        cityInput.value = chip.dataset.city;
        searchWeather();
    });
});
// Add this function to get user's location
function getUserLocation() {
    if (!navigator.geolocation) {
        showError("Geolocation is not supported by your browser.");
        return;
    }
    showLoading();
    navigator.geolocation.getCurrentPosition(
        async (position) => {
            const { latitude, longitude } = position.coords;
            try {
                // Use the API's call by coordinates
                const url = `${CURRENT_WEATHER_URL}?lat=${latitude}&lon=${longitude}&units=metric&appid=${API_KEY}`;
                const response = await fetch(url);
                const data = await response.json();
                updateCurrentWeatherUI(data);
                // Also fetch forecast for coordinates
                const forecastUrl = `${FORECAST_URL}?lat=${latitude}&lon=${longitude}&units=metric&appid=${API_KEY}`;
                const forecastResponse = await fetch(forecastUrl);
                const forecastData = await forecastResponse.json();
                updateForecastUI(forecastData);
                hideLoading();
            } catch (error) {
                showError("Could not fetch weather for your location.");
            }
        },
        (error) => {
            hideLoading();
            // If user denies, fall back to default city
            console.log("Location permission denied, using default.");
            cityInput.value = 'Delhi';
            searchWeather();
        }
    );
}

// Add a "Use My Location" button to your HTML and call this function on click.
// You can also call getUserLocation() on app load for automatic detection.

// Initialize with a major Indian city
window.addEventListener('DOMContentLoaded', () => {
    cityInput.value = 'Delhi';
    searchWeather();
});