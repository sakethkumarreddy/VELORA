
import "dotenv/config";
import mongoose from "mongoose";
import Content from "./models/Content.js";

const apiKey = process.env.TMDB_API_KEY;

if (!apiKey) {
  console.error("Missing TMDB_API_KEY in server/.env");
  process.exit(1);
}

const LANGUAGES = {
  hi: "Hindi",
  te: "Telugu",
  ta: "Tamil",
  ml: "Malayalam",
  kn: "Kannada",
  bn: "Bengali",
  mr: "Marathi",
  pa: "Punjabi",
  gu: "Gujarati",
  or: "Odia",
  as: "Assamese",
  ur: "Urdu",
  ks: "Kashmiri",
  sd: "Sindhi",
  ne: "Nepali",
  bho: "Bhojpuri",
  mai: "Maithili",
  sa: "Sanskrit",
};

const GENRES = {
  28: "Action",
  12: "Adventure",
  16: "Animation",
  35: "Comedy",
  80: "Crime",
  99: "Documentary",
  18: "Drama",
  10751: "Family",
  14: "Fantasy",
  36: "History",
  27: "Horror",
  10402: "Music",
  9648: "Mystery",
  10749: "Romance",
  878: "Sci-Fi",
  10770: "TV Movie",
  53: "Thriller",
  10752: "War",
  37: "Western",
};

const delay = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms));

const image = (path, size) =>
  path
    ? `https://image.tmdb.org/t/p/${size}${path}`
    : "";

async function tmdb(path, params = {}) {
  const url = new URL(
    `https://api.themoviedb.org/3${path}`
  );

  url.search = new URLSearchParams({
    api_key: apiKey,
    ...params,
  }).toString();

  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(30000),
      });

      if (response.ok) {
        return await response.json();
      }

      if (
        response.status === 429 ||
        response.status >= 500
      ) {
        console.log(`TMDB retry ${attempt}/5`);
        await delay(2000 * attempt);
        continue;
      }

      throw new Error(
        `TMDB API error: ${response.status} ${await response.text()}`
      );
    } catch (error) {
      if (error.message.startsWith("TMDB API error:")) {
        throw error;
      }

      console.log(
        `Connection error. Retry ${attempt}/5: ${error.message}`
      );

      if (attempt === 5) {
        throw error;
      }

      await delay(2000 * attempt);
    }
  }

  throw new Error("TMDB connection failed after retries.");
}

async function importIndianMovies() {
  await mongoose.connect(process.env.MONGO_URI);

  console.log("MongoDB connected.");
  
  let processed = 0;
  let imported = 0;

  try {
    for (const [code, language] of Object.entries(LANGUAGES)) {
      console.log(`Importing ${language} movies...`);

      const first = await tmdb("/discover/movie", {
        with_origin_country: "IN",
        with_original_language: code,
        include_adult: "false",
        sort_by: "popularity.desc",
        page: "1",
      });

      const totalPages = Math.min(
        first.total_pages || 0,
        500
      );

      for (let page = 1; page <= totalPages; page++) {
        const data =
          page === 1
            ? first
            : await tmdb("/discover/movie", {
                with_origin_country: "IN",
                with_original_language: code,
                include_adult: "false",
                sort_by: "popularity.desc",
                page: String(page),
              });

        const operations = (data.results || [])
          .filter((movie) => movie.id && movie.title)
          .map((movie) => {
            const releaseDate =
              movie.release_date &&
              !Number.isNaN(Date.parse(movie.release_date))
                ? new Date(movie.release_date)
                : undefined;

            const doc = {
              tmdbId: movie.id,
              type: "movie",
              title: movie.title,
              description: movie.overview || "",
              genres: (movie.genre_ids || [])
                .map((id) => GENRES[id])
                .filter(Boolean),
              releaseDate,
              language,
              originalLanguage: code,
              originCountry: "IN",
              ageRating: "PG-13",
              poster: image(movie.poster_path, "w500"),
              backdrop: image(movie.backdrop_path, "w1280"),
              avgRating: Number(movie.vote_average) || 0,
              ratingCount: Number(movie.vote_count) || 0,
              isPremium: false,
              isPublished: true,
              views: 0,
            };

            return {
              updateOne: {
                filter: { tmdbId: movie.id },
                update: {
                  $set: doc,
                  $setOnInsert: {
                    cast: [],
                    seasons: [],
                  },
                },
                upsert: true,
              },
            };
          });

        if (operations.length) {
          const result = await Content.bulkWrite(
            operations,
            { ordered: false }
          );

          imported +=
            (result.upsertedCount || 0) +
            (result.modifiedCount || 0);

          processed += operations.length;
        }

        if (page % 25 === 0 || page === totalPages) {
          console.log(
            `${language}: page ${page}/${totalPages}`
          );
        }

        await delay(250);
      }
    }

    console.log("Indian movie import complete.");
    console.log(`Processed: ${processed}`);
    console.log(`Inserted/updated: ${imported}`);
  } finally {
    await mongoose.disconnect();
    console.log("MongoDB disconnected.");
  }
}

importIndianMovies().catch((error) => {
  console.error("Import failed:", error);
  process.exitCode = 1;
});
