# MyHub

MyHub is an Expo and React Native app for iOS and Android. See [Agent.md](./Agent.md) for the product brief, design system, and checked-in visual references.

See [DATA_AND_BACKUP.md](./DATA_AND_BACKUP.md) for the implementation plan for SQLite persistence, import/export, and Google Drive backup.

## Get started

Install dependencies with Yarn:

```bash
yarn install
```

Start the Expo development server:

```bash
npx expo start
```

Open MyHub in an iOS simulator or Android emulator/device using Expo Go or a development build. See the Expo guides for [iOS simulators](https://docs.expo.dev/workflow/ios-simulator/), [Android emulators](https://docs.expo.dev/workflow/android-studio-emulator/), [development builds](https://docs.expo.dev/develop/development-builds/introduction/), and [Expo Go](https://expo.dev/go).

Routes are in `src/app/` and use Expo Router.

## Project commands

```bash
npx expo lint
npx tsc --noEmit
npx expo-doctor
```

## Expo resources

- [Expo documentation](https://docs.expo.dev/)
- [Expo Router](https://docs.expo.dev/router/introduction/)
- [EAS Build](https://docs.expo.dev/build/introduction/)
