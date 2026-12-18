import React from "react";
import Head from "expo-router/head";
import EntryScreen from "../components/entry-screen";

export default function WebHomeScreen() {
  return (
    <>
      <Head>
        <title>Rize (formerly RISE) — Daily Skill Missions for iPhone</title>
        <meta
          name="description"
          content="Rize, formerly RISE, turns a skill goal into guided daily practice. Free iPhone beta with examples, missions and quizzes. TestFlight and a Rize account required. Ages 13+."
        />
        <meta property="og:title" content="Rize — Daily Skill Missions" />
        <meta property="og:description" content="Choose a goal. Practise one task. Keep what you learnt. Free iPhone beta; TestFlight and a Rize account required." />
        <meta property="og:url" content="https://rise-daily-skill-missions.vercel.app/" />
        <meta property="og:type" content="website" />
        <meta property="og:locale" content="en_CA" />
        <meta property="og:image" content="https://rise-daily-skill-missions.vercel.app/press-assets/rize-icon.png" />
        <meta name="twitter:card" content="summary" />
        <link rel="canonical" href="https://rise-daily-skill-missions.vercel.app/" />
      </Head>
      <EntryScreen />
    </>
  );
}
