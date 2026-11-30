// WHERE WE'VE PLACED PERMANENT HIRES: the markers on the Direct hire page's Canada map.
// From the direct hire team's "Perm Placement By Location" list (September 2018 to November 2026),
// counted by community (the counts are kept here; the map shows places only, all one size, and no
// company names or numbers).
//
// Each row: [community, province, longitude, latitude, placements]
// To add a placement: add 1 to its community's count, or add a row for a new community
// (longitude and latitude from any map; west and south are negative longitudes, as below).
//
// Cleaned from the list (Nov 30, 2026): misspellings fixed (Lower Sackville, St. John's, Woodbridge,
// Fredericton, Edmundston, St. Andrews, Borden-Carleton, Bay Bulls); St. John, NB read as Saint John;
// Dartmouth rows marked NB or PE read as Dartmouth, NS; Bay Bulls marked NS read as NL; Aurora marked
// NS read as Aurora, ON; "Sackville, NS" as Lower Sackville; "Conception Bay" as Conception Bay South;
// "Halifax (Dorval)" as both places; "Houston (Montreal)" as Montreal. Left out: West Chester, IL (USA),
// "Grand Praire, NL" (unclear where) and one row with no place.

export const placements = [
  // Nova Scotia
  ['Halifax', 'NS', -63.5752, 44.6488, 51],
  ['Dartmouth', 'NS', -63.5772, 44.6713, 38],
  ['Bedford', 'NS', -63.656, 44.732, 16],
  ['Lower Sackville', 'NS', -63.678, 44.776, 8],
  ['Wolfville', 'NS', -64.364, 45.091, 3],
  ['Goodwood', 'NS', -63.719, 44.606, 2],
  ['Windsor', 'NS', -64.135, 44.99, 2],
  ['Goffs', 'NS', -63.511, 44.881, 2],
  ['Amherst', 'NS', -64.21, 45.83, 2],
  ['Debert', 'NS', -63.45, 45.43, 2],
  ['East Mountain', 'NS', -63.19, 45.35, 2],
  ['Beechville', 'NS', -63.695, 44.629, 1],
  ['Truro', 'NS', -63.28, 45.365, 1],
  ['Tantallon', 'NS', -63.873, 44.695, 1],
  ['Westville', 'NS', -62.71, 45.556, 1],
  // New Brunswick
  ['Moncton', 'NB', -64.7782, 46.0878, 21],
  ['Dieppe', 'NB', -64.724, 46.098, 8],
  ['Saint John', 'NB', -66.0633, 45.2733, 7],
  ['Fredericton', 'NB', -66.6431, 45.9636, 5],
  ['Saint-Léonard', 'NB', -67.925, 47.164, 1],
  ['Edmundston', 'NB', -68.325, 47.373, 1],
  ['St. Andrews', 'NB', -67.053, 45.073, 1],
  ['Woodstock', 'NB', -67.601, 46.152, 1],
  // Prince Edward Island
  ['Charlottetown', 'PE', -63.1311, 46.2382, 9],
  ['Summerside', 'PE', -63.79, 46.395, 3],
  ['Crapaud', 'PE', -63.49, 46.235, 1],
  ['Slemon Park', 'PE', -63.83, 46.43, 1],
  ['Cardigan', 'PE', -62.62, 46.233, 1],
  ['Borden-Carleton', 'PE', -63.695, 46.25, 1],
  ['Kensington', 'PE', -63.64, 46.433, 1],
  // Newfoundland and Labrador
  ["St. John's", 'NL', -52.7126, 47.5615, 8],
  ['Wabush', 'NL', -66.87, 52.91, 6],
  ['Bay Roberts', 'NL', -53.264, 47.599, 4],
  ['Bay Bulls', 'NL', -52.81, 47.316, 4],
  ['Paradise', 'NL', -52.87, 47.533, 3],
  ['Conception Bay South', 'NL', -52.999, 47.5, 1],
  ['Corner Brook', 'NL', -57.95, 48.95, 1],
  ['Mount Pearl', 'NL', -52.806, 47.519, 1],
  ['Placentia', 'NL', -53.962, 47.241, 1],
  // Quebec
  ['Montreal', 'QC', -73.5674, 45.5019, 1],
  ['Dorval', 'QC', -73.75, 45.45, 1],
  // Ontario
  ['Toronto', 'ON', -79.3832, 43.6532, 6],
  ['Lively', 'ON', -81.147, 46.437, 3],
  ['Woodbridge', 'ON', -79.6, 43.783, 3],
  ['Oakville', 'ON', -79.6877, 43.4675, 1],
  ['Arthur', 'ON', -80.533, 43.833, 1],
  ['Brampton', 'ON', -79.7624, 43.7315, 1],
  ['Aurora', 'ON', -79.45, 44.006, 1],
  // The West
  ['Winnipeg', 'MB', -97.1384, 49.8951, 1],
  ['Calgary', 'AB', -114.0719, 51.0447, 1],
  ['Lethbridge', 'AB', -112.8418, 49.6935, 1],
  ['Kamloops', 'BC', -120.3273, 50.6745, 1],
  ['Victoria', 'BC', -123.3656, 48.4284, 1],
].map(([city, province, lon, lat, count]) => ({ city, province, lon, lat, count }));
