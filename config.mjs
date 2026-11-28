// Your profile, in one place. Edit this file — never edit README.md or assets by hand.
export const config = {
  // GitHub username used to pull data from the public API.
  username: "ornobhossen",

  // Display details.
  name: "Ornob Hossen",
  role: "Frontend or full-stack engineer",
  tagline: "Building useful things and sharing the work in public.",
  location: "the public internet",
  quote: "A ship in harbor is safe, but that is not what ships are built for.",
  status: "ONLINE", // tiny status light on the studio wall

  // Where to find you. Leave empty strings to hide a link.
  links: {
    github: "https://github.com/ornobhossen",
    website: "",
    email: "",
    x: "",
  },

  // Optional live sky in the window. Leave lat/lon null to use local day/night.
  // Open-Meteo is free and needs no API key.
  weather: {
    lat: null,          // e.g. 23.8103
    lon: null,          // e.g. 90.4125
    city: "",           // shown in the caption
  },

  // How many project cards to draw (two per row).
  projectCount: 4,

  // Palette override for the pixel scene. Remove keys to use the built-in dusk palette.
  colors: {
    // wall: "#1f1b35",
    // accent: "#8ef5c2",
    // amber: "#ffcf70",
    // pink: "#ff8fb1",
  },

  // Force specific repos first, by exact name.
  featuredRepos: [], // e.g. ["SewaSync", "KiraSync"]
};
