const GEO_URL = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";

export async function searchCities(query) {
  const url = `${GEO_URL}?name=${encodeURIComponent(query)}&count=5&language=es`;
  const res = await fetch(url);

  if (!res.ok) throw new Error("No se pudo buscar la ciudad");

  const data = await res.json();

  return data.results ?? [];
}

export async function getWeather(lat, lon, units = "celsius") {

  const params = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    current:
      "temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day",
    daily:
      "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
    hourly:
      "temperature_2m,apparent_temperature,relative_humidity_2m,precipitation_probability,weather_code,wind_speed_10m",
    timezone: "auto",
    forecast_days: 5,
    temperature_unit: units,
  });

  const res = await fetch(`${FORECAST_URL}?${params}`);

  console.log(res);

  if (!res.ok) throw new Error("No se pudo obtener el clima");

  return res.json();
}

// Códigos WMO que devuelve la API -> [emoji, descripción]
export function describeCode(code) {
  if (code === 0) return ["☀️", "Despejado"];
  if (code <= 2) return ["⛅", "Parcialmente nublado"];
  if (code === 3) return ["☁️", "Nublado"];
  if (code <= 48) return ["🌫️", "Niebla"];
  if (code <= 57) return ["🌦️", "Llovizna"];
  if (code <= 67) return ["🌧️", "Lluvia"];
  if (code <= 77) return ["❄️", "Nieve"];
  if (code <= 82) return ["🌧️", "Chubascos"];
  if (code <= 86) return ["🌨️", "Chubascos de nieve"];
  return ["⛈️", "Tormenta"];
}
