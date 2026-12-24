/* FLAVIUS NAVIGATOR LIVE — configurare servicii.
   Pentru producție, înlocuiește endpoint-urile demo cu servicii proprii/licențiate.
*/
window.FLAVIUS_MAP_CONFIG = {
  tileUrl: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  geocodingUrl: 'https://nominatim.openstreetmap.org/search',
  routingUrl: 'https://router.project-osrm.org/route/v1/driving',
  // Pentru o implementare comercială, setează endpoint-urile tale.
  // Păstrează atribuirea OpenStreetMap și respectă licențele furnizorilor.
  maxSearchResults: 5
};