import React from "react";
import Head from "expo-router/head";
import EntryScreen from "../components/entry-screen";

export default function WebHomeScreen() {
  return (
    <>
      <Head>
        <title>Rize: Daily Skill Missions for iPhone | App Store</title>
        <meta
          name="description"
          content="Get Rize (formerly RISE) on the App Store. Practise a skill in 5, 10 or 20 minutes with guided missions and quizzes. Free for iPhone. Account required."
        />
        <meta name="apple-itunes-app" content="app-id=6817547191" />
        <meta property="og:title" content="Rize — Daily Skill Missions" />
        <meta property="og:description" content="Choose a skill and try a guided daily mission. Download Rize free on the App Store for iPhone. Account required." />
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
