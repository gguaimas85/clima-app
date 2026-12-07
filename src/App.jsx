import { useEffect, useState } from 'react';
import { searchCities, getWeather, describeCode } from './weather.js';
import UpdateBanner from './UpdateBanner.jsx';
import './App.css';

const DEFAULT_CITY = {
  name: 'Buenos Aires', country: 'Argentina', latitude: -34.6, longitude: -58.38
};

function loadSaved(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [city, setCity] = useState(() => loadSaved('city', DEFAULT_CITY));
  const [units, setUnits] = useState(() => loadSaved('units', 'celsius'));
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [tick, setTick] = useState(0);
  const [selectedDay, setSelectedDay] = useState(0);

  useEffect(() => { localStorage.setItem('city', JSON.stringify(city)); }, [city]);
  useEffect(() => { localStorage.setItem('units', JSON.stringify(units)); }, [units]);

  // Refresco automático cada 15 minutos
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 15 * 60 * 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');

    getWeather(city.latitude, city.longitude, units)
      .then((data) => { if (!cancelled) setWeather(data); })
      .catch((e) => { if (!cancelled) setError(e.message); })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };

  }, [city, units, tick]);

  useEffect(() => {
    const searchQuery = query.trim();

    if (!searchQuery) {
      setResults([]);
      setSearchLoading(false);
      setSearchError('');
      return;
    }

    let cancelled = false;
    setResults([]);
    setSearchLoading(true);
    setSearchError('');

    const timeoutId = setTimeout(async () => {
      try {
        const cities = await searchCities(searchQuery);
        if (!cancelled) setResults(cities);
      } catch (err) {
        if (!cancelled) setSearchError(err.message);
      } finally {
        if (!cancelled) setSearchLoading(false);
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timeoutId);
    };
  }, [query]);

  function pickCity(c) {
    setCity(c);
    setSelectedDay(0);
    setResults([]);
    setQuery('');
  }

  const symbol = units === 'celsius' ? '°C' : '°F';
  const [icon, label] = weather ? describeCode(weather.current.weather_code) : ['', ''];
  const selectedDayTime = weather?.daily.time[selectedDay] ?? '';
  const currentTime = weather?.current.time ?? '';
  const currentDayTime = currentTime.slice(0, 10);
  const currentHourTime = currentTime.slice(0, 13);
  const hourlyForecast = weather?.hourly
    ? weather.hourly.time
      .map((time, i) => ({
        time,
        temperature: weather.hourly.temperature_2m[i],
        apparentTemperature: weather.hourly.apparent_temperature[i],
        humidity: weather.hourly.relative_humidity_2m[i],
        precipitation: weather.hourly.precipitation_probability[i],
        weatherCode: weather.hourly.weather_code[i],
        wind: weather.hourly.wind_speed_10m[i],
      }))
      .filter((hour) => {
        if (!hour.time.startsWith(selectedDayTime)) return false;
        if (selectedDayTime === currentDayTime) {
          return hour.time.slice(0, 13) >= currentHourTime;
        }
        return true;
      })
    : [];
  const selectedDayName = selectedDayTime
    ? new Date(`${selectedDayTime}T12:00:00`).toLocaleDateString('es-AR', {
      weekday: 'long',
      day: 'numeric',
      month: 'short',
    })
    : '';

  return (
    <main className='app'>
      <UpdateBanner />
      <div className='search' role='search'>
        <input type='search' value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder='Buscar ciudad...' />
      </div>
      {searchLoading && <p className='muted' role='status'>Buscando...</p>}
      {searchError && <p className='error'>{searchError}</p>}
      {results.length > 0 && (
        <ul className='results' aria-label='Resultados de búsqueda'>
          {results.map((r) => (
            <li key={r.id}>
              <button onClick={() => pickCity(r)}>
                {r.name}{r.admin1 ? `, ${r.admin1}` : ''} - {r.country}
              </button>
            </li>
          ))}
        </ul>
      )}
      {!searchLoading && !searchError && query.trim() &&
        results.length === 0 && (
          <p className='muted' role='status'>No se encontraron ciudades.</p>
        )}
      {error && <p className='error'>{error}</p>}
      {loading && !weather && <p className='muted'>Cargando...</p>}
      {weather && (
        <>
          <section className='current'>
            <h1>{city.name}</h1>
            <p className='muted'>{city.country}</p>
            <div className='icon'>{icon}</div>
            <div className='temp'>
              {Math.round(weather.current.temperature_2m)}{symbol}</div>
            <p>{label}</p>
            <div className='details'>
              <span>Sensación
                {Math.round(weather.current.apparent_temperature)}{symbol}</span>
              <span>Humedad {weather.current.relative_humidity_2m}%</span>
              <span>Viento {Math.round(weather.current.wind_speed_10m)}
                km/h</span>
            </div>
            
          </section>
          <section className='forecast'>
            {weather.daily.time.map((day, i) => {
              const [dayIcon] = describeCode(weather.daily.weather_code[i]);
              const name = new Date(day +
                'T12:00:00').toLocaleDateString('es-AR', { weekday: 'short' });
              return (
                <button
                  className={`day ${selectedDay === i ? 'day-selected' : ''}`}
                  key={day}
                  type='button'
                  aria-pressed={selectedDay === i}
                  onClick={() => setSelectedDay(i)}
                >
                  <span>{name}</span>
                  <span className='icon-sm'>{dayIcon}</span>
                  <strong>{Math.round(weather.daily.temperature_2m_max[i])}
                    °</strong>
                  <span className='muted'>
                    {Math.round(weather.daily.temperature_2m_min[i])}°</span>
                  <small>💧 {weather.daily.precipitation_probability_max[i]
                    ?? 0}%</small>
                </button>
              );
            })}
          </section>
          <section className='hourly' aria-label={`Detalle horario del ${selectedDayName}`}>
            <h2>Pronóstico por hora</h2>
            <p className='muted hourly-date'>{selectedDayName}</p>
            <div className='hourly-list'>
              {hourlyForecast.map((hour) => {
                const [hourIcon, hourLabel] = describeCode(hour.weatherCode);
                const hourName = new Date(hour.time).toLocaleTimeString('es-AR', {
                  hour: '2-digit',
                  minute: '2-digit',
                  hour12: false,
                });
                return (
                  <article className='hour' key={hour.time}>
                    <strong>{hourName}</strong>
                    <span className='icon-sm' title={hourLabel} aria-label={hourLabel}>
                      {hourIcon}
                    </span>
                    <strong>{Math.round(hour.temperature)}{symbol}</strong>
                    <span className='muted'>Sensación {Math.round(hour.apparentTemperature)}{symbol}</span>
                    <span>💧 {hour.precipitation ?? 0}%</span>
                    <span>💨 {Math.round(hour.wind)} km/h</span>
                    <span className='muted'>Humedad {hour.humidity}%</span>
                  </article>
                );
              })}
            </div>
          </section>
        </>
      )}
      <button className='units' onClick={() => setUnits((u) => (u ===
        'celsius' ? 'fahrenheit' : 'celsius'))}>
        Cambiar a {units === 'celsius' ? '°F' : '°C'}
      </button>
    </main>
  );
}
