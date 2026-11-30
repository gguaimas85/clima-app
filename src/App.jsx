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
  const [tick, setTick] = useState(0);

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

  async function handleSearch(e) {
    e.preventDefault();

    if (!query.trim()) return;

    try {
      setResults(await searchCities(query.trim()));
    } catch (err) {
      setError(err.message);
    }
  }

  function pickCity(c) {
    setCity(c);
    setResults([]);
    setQuery('');
  }

  const symbol = units === 'celsius' ? '°C' : '°F';
  const [icon, label] = weather ? describeCode(weather.current.weather_code) : ['', ''];

  return (
    <main className='app'>
      <UpdateBanner />
      <form className='search' onSubmit={handleSearch}>
        <input value={query} onChange={(e) => setQuery(e.target.value)}
          placeholder='Buscar ciudad...' />
        <button type='submit'>Buscar</button>
      </form>
      {results.length > 0 && (
        <ul className='results'>
          {results.map((r) => (
            <li key={r.id}>
              <button onClick={() => pickCity(r)}>
                App del clima de escritorio (.exe) con React, Electron y pnpm
                Page 11 of 19
                {r.name}{r.admin1 ? `, ${r.admin1}` : ''} - {r.country}
              </button>
            </li>
          ))}
        </ul>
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
                <div className='day' key={day}>
                  <span>{name}</span>
                  <span className='icon-sm'>{dayIcon}</span>
                  <strong>{Math.round(weather.daily.temperature_2m_max[i])}
                    °</strong>
                  <span className='muted'>
                    {Math.round(weather.daily.temperature_2m_min[i])}°</span>
                  <small>💧 {weather.daily.precipitation_probability_max[i]
                    ?? 0}%</small>
                </div>
              );
            })}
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
