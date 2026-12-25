// Equirectangular projection onto an 800x400 viewBox.
export const toX = lon => ((lon + 180) / 360) * 800;
export const toY = lat => ((90 - lat) / 180) * 400;

// Splits the trail where the ISS crosses the 180° line, so no line is drawn
// across the whole map.
export const trailSegments = points => points.reduce((segments, p, i) => {
  if (i === 0 || Math.abs(p.lon - points[i - 1].lon) > 180) segments.push([]);
  segments[segments.length - 1].push(p);
  return segments;
}, []);
