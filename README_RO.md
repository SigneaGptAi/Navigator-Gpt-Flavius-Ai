# FLAVIUS NAVIGATOR LIVE v2.0

PWA web pentru hărți online, căutare adrese/străzi, rutare auto, GPS în timp real și instrucțiuni vocale experimentale în limba română.

## Funcții
- Hartă mondială OpenStreetMap și căutare de localități/adrese.
- Calcul rută auto, distanță, durată estimată și pași de traseu.
- GPS actualizat în timp real când apeși „Pornește navigarea”.
- Ghidare vocală în română prin funcția de sinteză vocală a browserului.
- Instalare ca aplicație PWA pe Android/desktop, dacă browserul permite.

## Publicare gratuită de test
1. Creează un repository public GitHub numit `flavius-navigator-live`.
2. Încarcă toate fișierele proiectului în rădăcina repository-ului.
3. GitHub → Settings → Pages → Deploy from a branch → `main` → `/(root)` → Save.
4. Deschide URL-ul GitHub Pages pe Android Chrome. Permite accesul la locație. Din meniul ⋮ poți alege „Instalează aplicația” / „Adaugă la ecranul de pornire”.

## Limite importante
- „Live” aici înseamnă poziția GPS actualizată și harta online. Nu există trafic live, camere, accidente, radare, închideri de drumuri sau avertizări în timp real.
- Ghidarea vocală este experimentală, depinde de browser, limba vocală instalată și permisiunile dispozitivului. Păstrează aplicația deschisă și ecranul activ; nu te baza pe ea pentru condus fără testare.
- Rutarea OSRM publică este un serviciu demonstrativ; nu oferă garanții comerciale, recalculare automată a rutei sau SLA.
- Nominatim public are limite stricte; aplicația nu folosește autocomplete și trimite căutarea doar la apăsarea butonului.
- Tile-urile OpenStreetMap publice au politică de utilizare și nu sunt infrastructură gratuită garantată pentru trafic comercial mare.
- Pentru lansare comercială reală trebuie contractat sau găzduit separat un furnizor de hărți, geocodare și rutare; pentru trafic live este necesar un furnizor de date de trafic cu licență și API.
- Nu utiliza telefonul în timp ce conduci. Configurează ruta înainte de plecare și respectă indicatoarele și legislația rutieră.

## Tehnologii
Leaflet, OpenStreetMap, Nominatim, OSRM, Geolocation API, Web Speech API.
