# Peakst8 brand kit

Sources: marketing site https://peakst8.club (captured into `brands/peakst8/`) and the app https://mobile.peakst8.club.
This is the kit's **default brand**: every `/reference-video` run uses it unless someone names another site.

## What Peakst8 is
A community fitness club and app for **everyday athletes** in India (Bengaluru, Mumbai and more). Members get a weekly plan from a coach,
daily goals, activity sync (Strava, Ultrahuman) or manual activity uploads, city **experiences** and festivals (e.g. Peakst8 × PUMA),
challenges, a leaderboard, a crew, and a **medal wall** for their races. Each member has a performance team (head coach, nutritionist) they can chat with.
Backed by Rainmatter.

## Logo
- **Wordmark** `assets/logo-6e709c47.svg`: "peakst8" with the stylised **8**. It's white-only, so use it on dark backgrounds.
  For light backgrounds, copy it and swap `fill="white"` (or `#fff`) for `#0A0A0A`.
- **Mark**: the standalone stylised **8** (the app icon, used on the app's welcome and login screens, grey `#9CA3B3` on blue).
  If no separate SVG is captured, crop the "8" from the wordmark SVG (it's the last glyph).

## Two looks: pick per video
| | **Spotlight** (marketing site) | **App** (in-product) |
|---|---|---|
| Use for | launches, festivals, hype, brand films | features, how-it-works, member stories |
| Background | near-black `#0A0A0A` / `#111111`, dark silk-cloth motion (`assets/videos/storefront-hero-bg.mp4`, 10 s loop) | blue gradient `#305CA7` (bottom) → `#10151B` (top) |
| Text | white `#FFFFFF`, secondary `#CECECE` | `#E8EDFF`, muted `#9CA3B3` |
| Accent | **red `#C23636`** (CTA buttons: "Join Now", "Join the spotlight") | **blue button** `#2654A2` → `#173567` |
| Secondary button | outlined white, 1px | frosted grey glass |
| Cards | — | dark glass `#171717` at ~80% with 1px `#FFFFFF` 12% border, 16–20px radius |

## Fonts (all free Google Fonts, safe to publish)
- **Outfit**: everything. Headlines at **900 weight, tight tracking (−4% / −0.04em), line-height 1.0**, e.g. "Because effort / deserves a spotlight"
  with the first line in a fading silver gradient. Body at 300 weight. App UI at 600–700.
- **Bricolage Grotesque** and **Sora** are loaded on the site as secondary fonts. Use them sparingly, for numbers or stats if needed.
- Local files are in `assets/fonts/`, but loading from Google Fonts by name is simpler and fully licensed.

## Voice
Warm, encouraging and collective. "We", not "you should". Short, rhythmic lines in pairs. Celebrates effort over results and everyday people
over pros. Never preachy or shamey.

## Real lines to use (from the site and app)
1. "Because effort deserves a spotlight." (hero)
2. "Step outside. Stay together."
3. "The outdoors is about to get an upgrade."
4. "Chase your peak, everyday." (app tagline)
5. "Stronger together." (crew)
6. "Shared experiences, across cities." (discover)
7. "We turned your races into something you can keep." (medal wall reveal)
8. "Your coach sees training data, nothing else." (privacy, Strava connect)

## CTAs
Primary **"Join Now"** / **"Join the spotlight"** (red). Event-led: **"Register for festival"**. In-app: **"Get Started"**.
End cards: wordmark + "peakst8.club".

## Imagery
- The site hero video (dark silk) is the only captured footage. It works as a background, never as the subject.
- Real community photos exist in the app (group runs, outdoor workouts, festival crowds). If a video needs people, ask the marketer for
  approved photos or event footage and put them in `brands/peakst8/assets/photos/`. Never use stock models or AI faces as "members".
- App screens: recreate them as clean HTML mock screens in the App look above (welcome, Home with the week countdown and "Today's goals",
  Discover, Progress, medal wall). Use fake but plausible member names, never real ones.
