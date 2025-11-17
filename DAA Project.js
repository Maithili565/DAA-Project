import express from "express";
import axios from "axios";
import cors from "cors";

const app = express();
app.use(cors());
app.use(express.json());

const API_KEY = "YOUR_OPENTRIPMAP_API_KEY";

async function fetchSpots(city) {
  try {
    const geo = await axios.get(
      `https://api.opentripmap.com/0.1/en/places/geoname?name=${encodeURIComponent(city)}&apikey=${API_KEY}`
    );
    const { lat, lon } = geo.data;
    if (!lat || !lon) return [];

    const spots = await axios.get(
      `https://api.opentripmap.com/0.1/en/places/radius?radius=10000&lon=${lon}&lat=${lat}&rate=3&format=json&apikey=${API_KEY}`
    );

    return spots.data.slice(0, 10).map(p => ({
      name: p.name || "Unknown",
      cost: Math.floor(Math.random() * 1500) + 500,
      time: Math.floor(Math.random() * 5) + 1,
      fun: Math.floor(Math.random() * 5) + 6,
      lat: p.point.lat,
      lng: p.point.lon
    }));
  } catch {
    return [];
  }
}

function distance(a, b) {
  const R = 6371;
  const dLat = (b.lat - a.lat) * Math.PI / 180;
  const dLng = (b.lng - a.lng) * Math.PI / 180;
  const lat1 = a.lat * Math.PI / 180;
  const lat2 = b.lat * Math.PI / 180;
  const x = Math.sin(dLat / 2) ** 2 + Math.sin(dLng / 2) ** 2 * Math.cos(lat1) * Math.cos(lat2);
  return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

function tsp(spots) {
  if (spots.length <= 1) return { route: spots, dist: 0 };
  let route = [spots[0]], current = spots[0], unvisited = spots.slice(1), total = 0;
  while (unvisited.length) {
    let nearest = unvisited.reduce((a, b) =>
      distance(current, a) < distance(current, b) ? a : b
    );
    total += distance(current, nearest);
    route.push(nearest);
    current = nearest;
    unvisited = unvisited.filter(s => s !== nearest);
  }
  total += distance(current, route[0]);
  route.push(route[0]);
  return { route, dist: total };
}

function planTrip(spots, budget, time) {
  let b = budget, t = time;
  const sorted = [...spots].sort((a, b) => (b.fun / b.cost) - (a.fun / a.cost));
  const chosen = [];
  for (let s of sorted) if (s.cost <= b && s.time <= t) {
    chosen.push(s);
    b -= s.cost; t -= s.time;
  }
  const { route, dist } = tsp(chosen);
  return {
    spots: spots,
    selected: chosen,
    route: route,
    totalCost: chosen.reduce((x, y) => x + y.cost, 0),
    totalTime: chosen.reduce((x, y) => x + y.time, 0),
    totalFun: chosen.reduce((x, y) => x + y.fun, 0),
    minDist: dist
  };
}

app.post("/api/plan", async (req, res) => {
  const { city, budget, days } = req.body;
  if (!city || !budget || !days)
    return res.status(400).json({ error: "city, budget, days required" });

  const spots = await fetchSpots(city);
  if (!spots.length)
    return res.status(404).json({ error: "No tourist spots found" });

  const result = planTrip(spots, +budget, days * 8);
  res.json(result);
});

app.listen(5000, () => console.log("✅ Trip Planner running → http://localhost:5000"));
```

package.json
```json
{
  "name": "trip-planner-backend",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "start": "node server.js"
  },
  "dependencies": {
    "express": "^4.18.2",
    "cors": "^2.8.5",
    "axios": "^1.6.0"
  }
}