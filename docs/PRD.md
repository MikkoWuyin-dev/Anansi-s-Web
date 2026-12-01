# Anansi's Web v2 — Product Requirements

**Date:** 2026-11-29
**Owner:** Michael
**Replaces:** the v1 PRD, kept unchanged at `docs/v1/PRD.md`. Where the two disagree, this document wins; spec 0014 records each override and its approval.

## 1. What it is

A daily articulation challenge for a small group of friends. Each day the app hands a member one topic from their own niche. They research it, record a video explaining it in their own words, post it, and paste the link back. The goal is better speaking, built one day at a time.

North star, kept from v1: *make curiosity irresistible, then get out of the way.* Time spent in the app is not a goal; time spent researching and recording is.

## 2. Who it is for

Invite-only during the challenge: four members (Michael, Peace, Gabriel, Gift), each with a niche the owner chose. Their audience is people aged 16 to 40, which shapes the topics, not the app.

## 3. The challenge

- 90 days, Lagos calendar dates: Tuesday 2026-12-01 to Sunday 2027-02-28 (owner, 2026-11-30 evening).
- A day is completed by pasting the link to the posted video.
- No rest days. Missing a date resets the current streak; the longest streak stays.
- The app runs the challenge from its first day: nothing is dealt by hand or backfilled (owner, 2026-11-30). There were no trial days (everyone wanted to start at once); cards from building and testing the app were deleted on the start day. A member whose invite arrives late starts on the day they join.

## 4. Decks

- Each member has a private deck of 92 or more hand-checked topics (90 days plus spares for the last day's options).
- Each topic belongs to exactly one member, so no two members ever get the same topic.
- A topic is used only once its card is completed. Shown-but-unpicked topics, and picked-but-abandoned ones, return to the deck; the member is told so in one short line.
- The decks were written and approved in the Topic Decks document before the build. AI-proposed topics ship only after human review.

## 5. The daily card

1. The member asks for today's topic. One card is dealt and stored, so a refresh shows the same card.
2. They may re-roll twice. All revealed cards stay visible.
3. Each card shows its title. The angle (what to explain) stays behind a "hint" tap.
4. They pick one, and can switch to another revealed card until step 5.
5. They paste the posted video's link. The day is completed and the pick locks.
6. Until 12:00 noon the next day they can still post the link or correct it (06:00 until 2026-12-01: the members needed the morning; spec 0015).

Between midnight and noon, yesterday's card, while it is not done, and today's new card can both be shown.

## 6. Progress

- Current streak and longest streak, shown together, worked out from completions every time.
- No XP, leaderboards, badges or compulsion notifications. Reminders are a morning message in the group's WhatsApp, outside the app.

## 7. Look and feel

- A simple glass interface on the Dawnform kit, with Anansi yellow kept for the one primary action on each screen.
- Light or dark follows the phone's setting, with a manual switch to override it.
- The start of the day greets the member by first name as the screen's headline ("Hey there, Peace!", one of seven openings, a different one each day), with the day's question beneath and the deal button next (owner, 2026-11-30). No extra tap and no separate welcome screen; once the day has cards, no greeting.
- It can be installed as an app from the browser (an icon and a name on the home screen). No offline mode: every action needs the database.
- Phone first. Reduced motion is fully functional.

## 8. Accounts and privacy

- Sign-in with Google only. Email sign-in is turned off.
- One lock on the door: the database's invite list. Google's Testing mode was found on 2026-11-30 not to keep out a Gmail that is not a test user.
- The app stores each member's email, display name, cards and links, and nothing else. No analytics.

## 9. Non-goals for v2

- Open sign-up, more than the invited members, monetisation.
- AI-written topics at run time, speech analysis, video upload or checking that a link is real.
- Rest days (the rules are parked in the design doc if the group asks after week 2).
- The v1 public topic page, the 3D world, serendipity across niches.

## 10. After the challenge

In February 2027 the owner rebuilds the core in Flask as a CS50 final project. The database rules in spec 0014 are written so they can be rebuilt by hand.
