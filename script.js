        let tempChart, precipChart, windChart, hourlyChart;
        let currentCity = 'London';

        const weatherIcons = {
            0: '☀️', 1: '🌤️', 2: '⛅', 3: '☁️',
            45: '🌫️', 48: '🌫️', 51: '🌦️', 53: '🌦️',
            55: '🌧️', 61: '🌧️', 63: '🌧️', 65: '⛈️',
            71: '🌨️', 73: '🌨️', 75: '❄️', 77: '🌨️',
            80: '🌦️', 81: '⛈️', 82: '⛈️', 85: '🌨️',
            86: '❄️', 95: '⛈️', 96: '⛈️', 99: '⛈️'
        };

        const weatherDescriptions = {
            0: 'Clear sky', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast',
            45: 'Foggy', 48: 'Depositing rime fog', 51: 'Light drizzle',
            53: 'Moderate drizzle', 55: 'Dense drizzle', 61: 'Slight rain',
            63: 'Moderate rain', 65: 'Heavy rain', 71: 'Slight snow',
            73: 'Moderate snow', 75: 'Heavy snow', 77: 'Snow grains',
            80: 'Slight rain showers', 81: 'Moderate rain showers',
            82: 'Violent rain showers', 85: 'Slight snow showers',
            86: 'Heavy snow showers', 95: 'Thunderstorm',
            96: 'Thunderstorm with hail', 99: 'Thunderstorm with heavy hail'
        };

        async function getCoordinates(cityName) {
            const response = await fetch(
                `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityName)}&count=1&language=en&format=json`
            );
            const data = await response.json();
            
            if (!data.results || data.results.length === 0) {
                throw new Error('City not found');
            }
            
            return {
                lat: data.results[0].latitude,
                lon: data.results[0].longitude,
                name: data.results[0].name,
                country: data.results[0].country
            };
        }

        async function loadWeatherData(cityName) {
            try {
                showLoading();
                hideError();
                
                const coords = await getCoordinates(cityName);
                
                const response = await fetch(
                    `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,surface_pressure,wind_speed_10m&hourly=temperature_2m,precipitation_probability,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max,uv_index_max&timezone=auto`
                );
                
                const data = await response.json();
                
                updateCurrentWeather(coords, data);
                updateCharts(data);
                hideLoading();
                
            } catch (error) {
                console.error('Error loading weather:', error);
                hideLoading();
                showError('⚠️ Failed to load weather data. Please check the city name and try again.');
            }
        }

        function updateCurrentWeather(coords, data) {
            const current = data.current;
            
            document.getElementById('cityName').textContent = `${coords.name}, ${coords.country}`;
            document.getElementById('weatherIcon').textContent = weatherIcons[current.weather_code] || '🌤️';
            document.getElementById('currentTemp').textContent = `${Math.round(current.temperature_2m)}°`;
            document.getElementById('weatherDesc').textContent = weatherDescriptions[current.weather_code] || 'Unknown';
            
            document.getElementById('feelsLike').textContent = `${Math.round(current.apparent_temperature)}°C`;
            document.getElementById('humidity').textContent = `${current.relative_humidity_2m}%`;
            document.getElementById('windSpeed').textContent = `${Math.round(current.wind_speed_10m)} km/h`;
            document.getElementById('pressure').textContent = `${Math.round(current.surface_pressure)} hPa`;
            document.getElementById('visibility').textContent = current.precipitation === 0 ? 'Excellent' : 'Good';
            document.getElementById('uvIndex').textContent = data.daily.uv_index_max[0] || '--';
        }

        function updateCharts(data) {
            if (tempChart) tempChart.destroy();
            if (precipChart) precipChart.destroy();
            if (windChart) windChart.destroy();
            if (hourlyChart) hourlyChart.destroy();

            const chartOptions = {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        labels: { color: 'rgba(255, 255, 255, 0.9)', font: { size: 13, family: 'Poppins' } }
                    }
                },
                scales: {
                    x: { 
                        ticks: { color: 'rgba(255, 255, 255, 0.7)', font: { family: 'Poppins' } },
                        grid: { color: 'rgba(255, 255, 255, 0.1)' }
                    },
                    y: { 
                        ticks: { color: 'rgba(255, 255, 255, 0.7)', font: { family: 'Poppins' } },
                        grid: { color: 'rgba(255, 255, 255, 0.1)' }
                    }
                }
            };

            // Temperature Chart
            const tempCtx = document.getElementById('tempChart').getContext('2d');
            tempChart = new Chart(tempCtx, {
                type: 'line',
                data: {
                    labels: data.daily.time.map(d => new Date(d).toLocaleDateString('en', { weekday: 'short', month: 'short', day: 'numeric' })),
                    datasets: [
                        {
                            label: 'Max Temperature',
                            data: data.daily.temperature_2m_max,
                            borderColor: '#ff6b6b',
                            backgroundColor: 'rgba(255, 107, 107, 0.2)',
                            borderWidth: 3,
                            fill: true,
                            tension: 0.4,
                            pointRadius: 5,
                            pointHoverRadius: 7
                        },
                        {
                            label: 'Min Temperature',
                            data: data.daily.temperature_2m_min,
                            borderColor: '#4ecdc4',
                            backgroundColor: 'rgba(78, 205, 196, 0.2)',
                            borderWidth: 3,
                            fill: true,
                            tension: 0.4,
                            pointRadius: 5,
                            pointHoverRadius: 7
                        }
                    ]
                },
                options: {
                    ...chartOptions,
                    scales: {
                        ...chartOptions.scales,
                        y: {
                            ...chartOptions.scales.y,
                            ticks: {
                                ...chartOptions.scales.y.ticks,
                                callback: value => value + '°C'
                            }
                        }
                    }
                }
            });

            // Precipitation Chart
            const precipCtx = document.getElementById('precipChart').getContext('2d');
            precipChart = new Chart(precipCtx, {
                type: 'bar',
                data: {
                    labels: data.daily.time.map(d => new Date(d).toLocaleDateString('en', { weekday: 'short' })),
                    datasets: [{
                        label: 'Precipitation (mm)',
                        data: data.daily.precipitation_sum,
                        backgroundColor: 'rgba(102, 126, 234, 0.8)',
                        borderColor: '#667eea',
                        borderWidth: 2,
                        borderRadius: 8
                    }]
                },
                options: {
                    ...chartOptions,
                    plugins: { legend: { display: false } },
                    scales: {
                        ...chartOptions.scales,
                        y: {
                            ...chartOptions.scales.y,
                            ticks: {
                                ...chartOptions.scales.y.ticks,
                                callback: value => value + ' mm'
                            }
                        }
                    }
                }
            });

            // Wind Speed Chart
            const windCtx = document.getElementById('windChart').getContext('2d');
            windChart = new Chart(windCtx, {
                type: 'line',
                data: {
                    labels: data.daily.time.map(d => new Date(d).toLocaleDateString('en', { weekday: 'short' })),
                    datasets: [{
                        label: 'Max Wind Speed',
                        data: data.daily.wind_speed_10m_max,
                        borderColor: '#51cf66',
                        backgroundColor: 'rgba(81, 207, 102, 0.2)',
                        borderWidth: 3,
                        fill: true,
                        tension: 0.4,
                        pointRadius: 5,
                        pointHoverRadius: 7
                    }]
                },
                options: {
                    ...chartOptions,
                    scales: {
                        ...chartOptions.scales,
                        y: {
                            ...chartOptions.scales.y,
                            ticks: {
                                ...chartOptions.scales.y.ticks,
                                callback: value => value + ' km/h'
                            }
                        }
                    }
                }
            });

            // Hourly Temperature Chart
            const hourlyCtx = document.getElementById('hourlyChart').getContext('2d');
            const next24Hours = data.hourly.temperature_2m.slice(0, 24);
            const hourlyTimes = data.hourly.time.slice(0, 24);
            
            hourlyChart = new Chart(hourlyCtx, {
                type: 'line',
                data: {
                    labels: hourlyTimes.map(t => new Date(t).toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' })),
                    datasets: [{
                        label: 'Temperature',
                        data: next24Hours,
                        borderColor: '#ffd93d',
                        backgroundColor: 'rgba(255, 217, 61, 0.2)',
                        borderWidth: 3,
                        fill: true,
                        tension: 0.4,
                        pointRadius: 4,
                        pointHoverRadius: 6
                    }]
                },
                options: {
                    ...chartOptions,
                    scales: {
                        ...chartOptions.scales,
                        y: {
                            ...chartOptions.scales.y,
                            ticks: {
                                ...chartOptions.scales.y.ticks,
                                callback: value => value + '°C'
                            }
                        },
                        x: {
                            ...chartOptions.scales.x,
                            ticks: {
                                ...chartOptions.scales.x.ticks,
                                maxTicksLimit: 12
                            }
                        }
                    }
                }
            });
        }

        function showLoading() {
            document.getElementById('loading').style.display = 'block';
            document.getElementById('dashboard').style.display = 'none';
        }

        function hideLoading() {
            document.getElementById('loading').style.display = 'none';
            document.getElementById('dashboard').style.display = 'block';
        }

        function showError(message) {
            const errorDiv = document.getElementById('error');
            errorDiv.innerHTML = `<div class="error-message">${message}</div>`;
            errorDiv.style.display = 'block';
        }

        function hideError() {
            document.getElementById('error').style.display = 'none';
        }

        function searchWeather() {
            const city = document.getElementById('cityInput').value.trim();
            if (city) {
                loadWeatherData(city);
            }
        }

        function loadCity(cityName) {
            document.getElementById('cityInput').value = cityName;
            loadWeatherData(cityName);
        }

        function toggleTheme() {
            const body = document.body;
            const button = document.getElementById('themeToggle');
            if (body.classList.contains('light-theme')) {
                body.classList.remove('light-theme');
                button.textContent = '☀️ Light Mode';
                localStorage.setItem('theme', 'dark');
            } else {
                body.classList.add('light-theme');
                button.textContent = '🌙 Dark Mode';
                localStorage.setItem('theme', 'light');
            }
        }

        document.getElementById('cityInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                searchWeather();
            }
        });

        // Load theme
        const savedTheme = localStorage.getItem('theme');
        if (savedTheme === 'light') {
            document.body.classList.add('light-theme');
            document.getElementById('themeToggle').textContent = '🌙 Dark Mode';
        }

        // Initialize
        loadWeatherData('London');