import { useEffect, useState } from "react";
import { Card } from "../components/Card.jsx";

const SPACE_FACTS = [
  "A day on Venus is longer than its year — 243 Earth days to rotate, but only 225 to orbit the Sun.",
  "Neutron stars are so dense that a teaspoon would weigh about 6 billion tons.",
  "The ISS travels at 28,000 km/h — fast enough to circle Earth every 90 minutes.",
  "There are more stars in the universe than grains of sand on all of Earth's beaches.",
  "The Voyager 1 probe is over 24 billion km from Earth and still sending data.",
  "Saturn's density is low enough that it would float in a bathtub large enough to hold it.",
  "The Milky Way and Andromeda galaxies will collide in about 4.5 billion years.",
  "A photon from the Sun's core takes about 100,000 years to reach the surface, then 8 minutes to reach Earth.",
  "The observable universe is about 93 billion light-years in diameter.",
  "Olympus Mons on Mars is nearly 3 times the height of Mount Everest.",
  "Space is completely silent — there's no atmosphere for sound waves to travel through.",
  "The Great Red Spot on Jupiter is a storm that has been raging for over 350 years.",
  "One million Earths could fit inside the Sun.",
  "Astronauts grow up to 5 cm taller in space due to spinal decompression.",
  "The footprints on the Moon will last for 100 million years — there's no wind to erase them.",
  "Light from some stars you see tonight left before dinosaurs walked the Earth.",
  "There are rogue planets drifting through space not orbiting any star.",
  "The Sun loses about 4 million tonnes of mass every second through fusion.",
  "GPS satellites must account for both special and general relativity to stay accurate.",
  "The Andromeda galaxy is approaching us at about 110 km per second.",
];

export function SpaceFactCard() {
  const [idx,setIdx]=useState(Math.floor(Math.random()*SPACE_FACTS.length));
  useEffect(()=>{const iv=setInterval(()=>setIdx(Math.floor(Math.random()*SPACE_FACTS.length)),15000);return()=>clearInterval(iv);},[]);
  return (<Card title="Space Fact"><div className="space-fact">"{SPACE_FACTS[idx]}"</div><div className="space-fact-src">ROTATES EVERY 15 SECONDS</div></Card>);
}
