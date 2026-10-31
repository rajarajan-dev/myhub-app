# MyHub Product and Design Reference

Use this file as the durable product and visual design reference when building or updating the app. Keep new screens consistent with the existing MyHub mockups and this system.

## Product summary

MyHub is an all-in-one personal productivity app for organizing tasks, notes, and useful links in one place.

- **Todos:** Create, edit, delete, organize, and track tasks with due dates, priorities, and completion status.
- **Notes:** Create and manage notes, edit their content, pin important notes, and quickly find saved information.
- **Links:** Save URLs with titles and descriptions, mark favorites, and open them later.

For the planned SQLite persistence, data export/import, and Google Drive backup architecture, follow [DATA_AND_BACKUP.md](./DATA_AND_BACKUP.md) before implementing data features.

The broader mockup reference includes onboarding, a dashboard, lists and detail screens for all three features, add/edit forms, Google Drive sync, data management, and app settings.

## Visual reference assets

The source artwork is checked into the repository under `assets/`. Use these files as the visual references and image assets when implementing onboarding and related screens:

| Asset | Path | Intended reference/use |
| --- | --- | --- |
| MyHub logo | `assets/onboarding/01_app_logo.png` | Splash, welcome, and brand treatments |
| Todos illustration | `assets/onboarding/02_todos_illustration.png` | Todos onboarding feature page |
| Notes illustration | `assets/onboarding/03_notes_illustration.png` | Notes onboarding feature page |
| Links illustration | `assets/onboarding/04_links_illustration.png` | Links onboarding feature page |
| Google Drive sync illustration | `assets/onboarding/05_google_drive_sync_illustration.png` | Sync onboarding or empty state |
| Full UI mockup sheet | `assets/design-reference/myhub-productivity-app-ui-mockups.png` | Composite reference for layout, styling, navigation, and screen behavior |

The full mockup sheet is a design reference only; implement its screens with native app components instead of displaying the composite image as an app screen. Prefer the individual logo and illustrations for in-app artwork.

## Visual direction

- Mobile-first, minimal, modern, and clean.
- Use blue as the consistent app and navigation color. Use amber to identify Notes and green to identify Links. Todos use blue.
- Keep surfaces white on a very light slate background, with subtle borders and shadows.
- Use consistent spacing and rounded corners; common radii are 8, 12, and 16 px.
- Primary buttons and input fields should be 48 px high.
- Support iOS and Android only. Use platform-safe React Native components and verify both mobile platforms where applicable.

## UI component library

Use the installed **React Native Paper** package as the first choice for UI components when building new screens or editing existing UI. Before implementing a component, refer to the installed package's API and use Paper components where suitable for controls and common interface elements. Keep Paper components aligned with the shared MyHub theme in `src/theme/paper.ts`. NativeWind can be used alongside Paper for screen layout and styling; preserve the typography, colors, spacing, and appearance defined in this reference.

## Code organization

Keep app-wide static data, storage keys, palette, and shared layout/typography constants in `src/constants/app.ts`. Put screen- or feature-specific copy and data in a dedicated module under `src/constants/` (for example, `src/constants/dashboard.ts`). Screens should import these values and keep transient state and event handlers close to the UI that uses them. Keep the React Native Paper theme implementation in `src/theme/paper.ts` and source shared palette and typography values from the constants module.

Use Jest with the `jest-expo` preset for unit tests. Keep tests outside `src/app/` in feature `__tests__/` folders. Extract business and navigation decisions into small testable logic modules; use React Native Testing Library when asserting component behavior.

## Typography

Use **Inter** consistently on iOS and Android. Inter is loaded in the root Expo Router layout using `@expo-google-fonts/inter` and `expo-font`.

| Usage | Weight | Size |
| --- | ---: | ---: |
| Screen title | Bold 700 | 24 px |
| Section heading | Semibold 600 | 18 px |
| Card title | Semibold 600 | 16 px |
| Body text | Regular 400 | 14 px |
| Secondary text | Regular 400 | 12 px |
| Button text | Semibold 600 | 15 px |
| Navigation | Medium 500 | 12 px |

## Color palette

### Brand

| Token | Hex | Use |
| --- | --- | --- |
| `primary` | `#2563EB` | Buttons, active tabs, links, information |
| `primary-dark` | `#1D4ED8` | Pressed buttons and emphasis |
| `primary-light` | `#EFF6FF` | Selected backgrounds |

### Feature colors

| Token | Hex | Feature |
| --- | --- | --- |
| `feature-todos` | `#2563EB` | Todos |
| `feature-notes` | `#F59E0B` | Notes |
| `feature-links` | `#10B981` | Links |

### Neutrals

| Token | Hex | Use |
| --- | --- | --- |
| `background` | `#F8FAFC` | App background |
| `surface` | `#FFFFFF` | Cards and input surfaces |
| `text-primary` | `#0F172A` | Main text |
| `text-secondary` | `#64748B` | Supporting text |
| `text-placeholder` | `#94A3B8` | Placeholder text |
| `border` | `#E2E8F0` | Borders and dividers |
| `disabled` | `#CBD5E1` | Disabled controls |

### Status colors

| Token | Hex | Use |
| --- | --- | --- |
| `status-success` | `#16A34A` | Success and completed |
| `status-warning` | `#F59E0B` | Warning and medium priority |
| `status-highPriority` | `#EF4444` | High priority |
| `status-info` | `#2563EB` | Information |
| `status-overdue` | `#DC2626` | Overdue tasks |

## NativeWind tokens

Theme values are centralized in `tailwind.config.js`. Prefer these semantic tokens over repeating raw hex values in components. Examples:

```tsx
<View className="bg-background">
  <View className="rounded-2xl border border-border bg-surface">
    <Text className="font-sans-bold text-screenTitle text-text-primary">
      MyHub
    </Text>
    <Text className="font-sans text-body text-text-secondary">
      Your daily workspace
    </Text>
    <View className="h-12 rounded-xl bg-primary">
      <Text className="font-sans-semibold text-button text-white">
        Get started
      </Text>
    </View>
  </View>
</View>
```

Available font family classes: `font-sans` (Inter 400), `font-sans-medium` (500), `font-sans-semibold` (600), and `font-sans-bold` (700).

Available type size classes: `text-screenTitle`, `text-sectionHeading`, `text-cardTitle`, `text-body`, `text-secondary`, `text-button`, and `text-nav`.

Use feature colors as `bg-feature-todos`, `bg-feature-notes`, and `bg-feature-links`. Use status colors as `text-status-success`, `text-status-warning`, `text-status-highPriority`, `text-status-info`, and `text-status-overdue` (or the matching `bg-` utilities).

Do not give each feature a separate overall screen theme. Preserve the shared blue MyHub brand and apply feature colors to identifiers, icons, badges, and other small accents.
