# Rize: Daily Skill Missions

Rize turns a broad goal into a short, guided practice session: work through a
mission, use learning resources, record an attempt and check your understanding.
It is an independent iPhone beta by Aayush Soni in Brampton, Ontario, Canada.
Learning effectiveness and retention have not been independently measured.

- [Try the public TestFlight beta](https://testflight.apple.com/join/gwYy6GNr)
- [Installation and first-session guide](https://rise-daily-skill-missions.vercel.app/start)
- [Free seven-day study challenge](https://rise-daily-skill-missions.vercel.app/challenge)
- [Worked examples](https://rise-daily-skill-missions.vercel.app/examples)
- [52 free practice prompts and graphics](https://rise-daily-skill-missions.vercel.app/practice-library)
- [Press information](https://rise-daily-skill-missions.vercel.app/press)

The public website resources can be used without creating an account. TestFlight
availability and public App Store release are separate; an App Store launch is
not announced here. Contact: [rise.app13@gmail.com](mailto:rise.app13@gmail.com).

## Development

The app uses Expo SDK 57, React Native and TypeScript. Read the
[SDK 57 documentation](https://docs.expo.dev/versions/v57.0.0/) before changing
native integrations. Server setup is in [backend/README.md](backend/README.md).

```sh
npm ci
npm start
```

Use [.env.example](.env.example) for documented public client configuration.
Server credentials belong only in the backend environment; never put secrets in
`EXPO_PUBLIC_` variables. A development build is needed for full native behaviour.

```sh
npm run check
npm run test:logic
python -m unittest discover -s marketing -p test_site.py
```

Release scripts default to preflight checks. See [app-store](app-store) for
release notes and [marketing/README.txt](marketing/README.txt) for website and
campaign workflows. The campaign manifest records prepared materials separately
from actual external distribution. No guaranteed downloads, paid placements or
fabricated learner results are part of the campaign.
