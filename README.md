# Vocabulary

🚧 **Under Active Development**

Vocabulary (**wordflow** in the interface) is a web application for learning English words and expressions, with a browser extension that collects them while you read.

You build your own vocabulary from the words you meet in articles, documentation and everyday reading, rather than working through a fixed list. Each word gets a card with a painted picture of its meaning, a translation, a definition, examples and links to dictionaries. You mark each word as you learn it, and spaced repetition brings it back just before you would forget it.

<p align="center">
  <img src="docs/images/grid.png" alt="The vocabulary as cards with pictures" width="900" />
</p>


## Contents

- [Your Vocabulary](#your-vocabulary)
- [The Word Window](#the-word-window)
- [Spaced Repetition](#spaced-repetition)
- [Browser Extension](#browser-extension)
- [Progress](#progress)
- [Settings and Languages](#settings-and-languages)
- [Technologies](#technologies)
- [Getting Started](#getting-started)
- [Repository Structure](#repository-structure)
- [Planned Features](#planned-features)
- [Project Status](#project-status)
- [Motivation](#motivation)


## Your Vocabulary

Every word is a card with its picture, CEFR level, translation and learning status: **New**, **Don't know**, **Learning** or **Know**. The same words can be shown as cards, as a compact list, or as a board with a column for each status: drag a card to another column to change its status.

<p align="center">
  <img src="docs/images/list.png" alt="The vocabulary as a list" width="900" />
</p>

- Search by word or translation, and filters by level (A1–C2) and translation language.
- Sidebar categories: all words, in progress, learned, favorites, and a folder for words set aside (archived and hidden).
- Favorites, archive, and hiding a word you never want to see again.
- Your own words alongside a common catalog maintained by administrators.
- On a phone, the sidebar becomes a bottom tab bar.

<p align="center">
  <img src="docs/images/phone-grid.png" alt="The vocabulary on a phone" width="260" />
</p>


## The Word Window

A word opens in a large window with its picture. Answer right there ("Don't know", "Learning", "Know"), listen to the pronunciation, or open the explanation. On a phone, swipe sideways to the next word and down to close.

<table align="center">
  <tr>
    <th align="center" width="50%">Picture</th>
    <th align="center" width="50%">Explanation</th>
  </tr>
  <tr>
    <td align="center" valign="top"><img src="docs/images/word-picture.png" alt="The word window with the picture" width="440" /></td>
    <td align="center" valign="top"><img src="docs/images/word-explanation.png" alt="The word window with the explanation" width="440" /></td>
  </tr>
</table>

To add a word, type only the word: the site checks in Wiktionary that it exists and is not a proper name, and the neural network writes the rest of the card.

The explanation holds a detailed definition of 2–4 sentences, written the first time you open it and saved with the word, its translation, examples with translations, and links to dictionaries.

A word can have translations into several languages. When it has none in the language you chose, the window says so, and one click adds it: the word, the definition and every example are translated at once.

<table align="center">
  <tr>
    <th align="center" width="50%">No Polish translation yet</th>
    <th align="center" width="50%">Polish translation added</th>
  </tr>
  <tr>
    <td align="center" valign="top"><img src="docs/images/word-missing-translation.png" alt="A word without a translation into the chosen language" width="440" /></td>
    <td align="center" valign="top"><img src="docs/images/word-added-translation.png" alt="The same word with the translation added" width="440" /></td>
  </tr>
</table>


## Spaced Repetition

Every word you mark comes back for review on a schedule of 1, 2, 4, 7, 15, 30 and 60 days. The review looks different from the word window on purpose: you see the picture and the word, recall the meaning, and only then open the answer.

<table align="center">
  <tr>
    <th align="center">Recall</th>
    <th align="center">Answer</th>
  </tr>
  <tr>
    <td align="center" valign="top"><img src="docs/images/phone-review.png" alt="Review: the word and its picture" width="260" /></td>
    <td align="center" valign="top"><img src="docs/images/phone-review-answer.png" alt="Review: the answer opened" width="260" /></td>
  </tr>
</table>

- Two answers, **Remember** and **Forgot**, each showing when the word will come back.
- The marks under the picture show how far the word has climbed; "Remember" lights the next one, "Forgot" starts again.
- A forgotten word appears once more at the end of the session, and the session ends with a summary.
- Pointing at the word shows its card beside the picture, as a hint.
- Keyboard: `Space` opens the answer, `1` or `←` is "Forgot", `2` or `→` is "Remember".
- Exercises beside the review: a quiz, spelling and listening.


## Browser Extension

A Chrome extension collects words while you read, without leaving the page.

<p align="center">
  <img src="docs/images/extension-selection.png" alt="The button next to a selected text" width="620" />
</p>

Select text, and a button next to it offers a translation. A single word opens a ready card: the level, the part of speech, the translation, a definition, examples and dictionaries. One click adds it to your vocabulary. The sentence around the word is used to pick the right meaning and to find phrasal verbs.

<table align="center">
  <tr>
    <th align="center" width="60%">Text translation</th>
    <th align="center" width="40%">Word card</th>
  </tr>
  <tr>
    <td align="center" valign="top"><img src="docs/images/extension-text.png" alt="The translation of a selected paragraph" width="480" /></td>
    <td align="center" valign="top"><img src="docs/images/extension-word.png" alt="The card of a selected word" width="300" /></td>
  </tr>
</table>

- A text is translated whole, or shown bilingually, the original and the translation paragraph by paragraph; a word in the original opens its card.
- The target language can be changed in the window.
- `Alt+Shift+S` selects an area of the screen; text in images is recognized with OCR.
- PDF files open in the extension's own viewer (pdf.js), where words and paragraphs are translated and saved words are underlined as on any page. It can be switched off in the options, and "Open in Chrome" returns to the usual viewer. Files from the computer need "Allow access to file URLs" at `chrome://extensions`.
- Definitions and examples come from free dictionaries (Free Dictionary API, Wiktionary, Tatoeba). Pronunciation that they do not have comes from Datamuse. Levels come from the CEFR-J and Octanove vocabulary profiles.
- Works with Chrome's built-in on-device AI (Gemini Nano and the built-in translator), or with your own AI key.
- The extension follows the interface language chosen on the site.

<table align="center">
  <tr>
    <th align="center" width="50%">Polish interface, Ukrainian translation</th>
    <th align="center" width="50%">Polish interface, Polish translation</th>
  </tr>
  <tr>
    <td align="center" valign="top"><img src="docs/images/extension-text-pl.png" alt="The extension in Polish translating into Ukrainian" width="440" /></td>
    <td align="center" valign="top"><img src="docs/images/extension-text-to-polish.png" alt="The extension translating into Polish" width="440" /></td>
  </tr>
</table>


## Progress

<table>
  <tr>
    <td valign="top" width="300"><img src="docs/images/profile.png" alt="The profile with statistics and the activity calendar" width="280" /></td>
    <td valign="top">
      <p>The profile menu shows how you are doing:</p>
      <ul>
        <li>level and experience points;</li>
        <li>words learned, in progress and favorite;</li>
        <li>the streak of days in a row;</li>
        <li>an activity calendar, coloured by how much you did each day.</li>
      </ul>
    </td>
  </tr>
</table>


## Settings and Languages

<table align="center">
  <tr>
    <th align="center" width="50%">Profile</th>
    <th align="center" width="50%">Themes</th>
  </tr>
  <tr>
    <td align="center" valign="top"><img src="docs/images/settings-profile.png" alt="Profile settings" width="440" /></td>
    <td align="center" valign="top"><img src="docs/images/settings-themes.png" alt="Theme settings" width="440" /></td>
  </tr>
</table>

- **Profile**: name, picture and what other people see.
- **Appearance**: the interface language and the theme: Graphite, Light, Midnight, Coffee, or following the system.
- **Subscription**: the current plan.
- **Neural network**: your own Anthropic, OpenAI or Gemini key for filling in words and drawing pictures. It stays in your browser; the server never stores it.
- **Extension**: whether it is installed and its keyboard shortcuts.

<p align="center">
  <img src="docs/images/settings-extension.png" alt="Extension settings" width="620" />
</p>

The interface is available in 9 languages: English, Ukrainian, Russian, German, Spanish, French, Italian, Polish and Portuguese.

<table align="center">
  <tr>
    <td align="center" valign="top"><img src="docs/images/language-en.png" alt="The interface in English" width="440" /></td>
    <td align="center" valign="top"><img src="docs/images/language-pl.png" alt="The interface in Polish" width="440" /></td>
  </tr>
</table>

### Pictures and AI

- Every word gets a painted scene that shows its meaning. It is drawn with your OpenAI or Gemini key, or otherwise by the server (Cloudflare Workers AI FLUX.1 [schnell] or Pollinations), cut to one size and stored on the server.
- Without a key, translations come from MyMemory, and definitions and scene descriptions from a free text model.
- The prompts for pictures and definitions live in one folder (`Prompts/`), shared by the site and the backend.

### Accounts and Support

- Registration and sign-in with JWT access tokens and rotating refresh tokens.
- Email confirmation with a six-digit code from ASP.NET Identity, sent at registration. The app does not open until the code is entered; on the same screen a new code can be requested and a mistyped address changed.
- Password change with the current password, in the settings.
- Password reset by an emailed code, from the sign-in page or from the settings. Wrong codes lock the account for a while, and a new password signs out every other device.
- Email change: the current password, then a code sent to the new address; the old address is told of the change.
- User and Admin roles. Administrators edit the common catalog, answer support tickets, see and correct the words of every user, and manage users: search, roles, plans, ending all sessions.
- Letters come in the language of the interface.
- Bug reports and ideas are support tickets: a small chat with administrators, with attached cards and pictures.


## Technologies

### Frontend

- **React 19** and **TypeScript**
- **Vite**
- **CSS Modules**
- **Motion** for animations, respecting the system's reduced-motion setting
- **Lucide** icons
- **Anthropic, OpenAI and Gemini APIs**, with the user's own key

### Backend

- **C# / ASP.NET Core (.NET 11)**: a modular monolith with Vocabulary and User modules and minimal-API endpoints
- **Entity Framework Core** with **PostgreSQL**, a database schema for each module
- **ASP.NET Core Identity** and **JWT**
- **MediatR** and **FluentValidation**
- **SignalR** for live notifications
- **Ardalis.Specification**
- **API versions** in the address (`/api/v1`, Asp.Versioning) and `ETag` caching of reads
- **Swagger** in development
- **Cloudflare Workers AI** and **Pollinations** for pictures and texts made on the server

### Browser Extension

- **Chrome Extension Manifest V3**
- **React** and **TypeScript**
- **Tesseract.js** for text recognition
- **Chrome built-in AI**: an on-device model and translator


## Getting Started

### Docker

Everything at once: the database, the backend, and the site behind a Caddy proxy. Only Docker is needed.

1. Copy `.env.example` to `.env` and fill in `DATABASE_PASSWORD` and `JWT_KEY`.
2. Run `docker compose up -d --build` and open http://localhost.

The same command updates a running copy: new migrations are applied before the backend starts. The database (with the pictures of words) and the logs are kept in volumes, which `docker compose down -v` deletes.

On a server, point a domain to it, open ports 80 and 443 and set `SITE_URL=https://your.domain`: Caddy gets the certificate itself. To make a registered user an administrator, run this with their email and sign in again:

```bash
docker compose exec -T database psql -U vocabulary <<'SQL'
INSERT INTO "User"."AspNetUserRoles" ("UserId", "RoleId")
SELECT u."Id", r."Id" FROM "User"."AspNetUsers" u, "User"."AspNetRoles" r
WHERE u."Email" = 'you@example.com' AND r."Name" = 'Admin';
SQL
```

### Render

The site also runs on free services: `render.yaml` describes one container with the site and the backend on [Render](https://render.com), the database is on [Neon](https://neon.com) and letters go through [Brevo](https://www.brevo.com), because free Render blocks the usual mail ports. In Render choose New, then Blueprint, select the repository and fill in the asked values:

| Value | Where it comes from |
|---|---|
| `ConnectionStrings__Default` | Neon, Connect: the .NET string, with connection pooling off |
| `Smtp__UserName`, `Smtp__Password` | Brevo, SMTP & API: the login and the SMTP key |
| `Smtp__From` | `Vocabulary <address>` with a sender verified in Brevo |
| `Cloudflare__AccountId`, `Cloudflare__ApiToken` | Optional, Workers AI |

A free service sleeps after 15 minutes without visitors, and the next visit waits for it to start.

The sections below are for development without Docker.

### Requirements

- .NET 11 SDK (and the `dotnet-ef` tool to add migrations)
- PostgreSQL
- Node.js

### Backend

`appsettings.json` and `appsettings.Development.json` are not in the repository. Create them in `Backend/Backend.API` with these keys:

| Key | Required | Meaning |
|---|---|---|
| `ConnectionStrings:Default` | yes | PostgreSQL connection string |
| `Jwt:Issuer`, `Jwt:Audience` | yes | Token issuer and audience |
| `Jwt:Key` | yes | Signing key, at least 32 bytes |
| `Cors:AllowedOrigins` | yes | Allowed origins, a non-empty array |
| `SeedUser:Enabled`, `SeedUser:Email`, `SeedUser:UserName`, `SeedUser:Password` | yes | A demo user; keep `Enabled` false in production |
| `Dictionaries:WiktionaryUrl` | yes | Checks that a new word exists; the address with its parameters is in the `Dockerfile` |
| `Dictionaries:FreeDictionaryUrl` | yes | `https://api.dictionaryapi.dev/api/v2/entries/en/` (with the last slash), used when Wiktionary does not answer |
| `Jwt:AccessTokenMinutes`, `Jwt:RefreshTokenDays` | no | Token lifetimes, 15 minutes and 30 days by default |
| `Google:ClientId`, `Google:ClientSecret`, `Google:SignInUrl`, `Google:TokenUrl`, `Google:ProfileUrl` | no | Sign-in with Google (an OAuth client of the type "Web application" whose redirect URI is the address of the site with a slash at the end, `http://localhost:5173/`); the three addresses are in the `Dockerfile`; without them there is no button |
| `Cloudflare:AccountId`, `Cloudflare:ApiToken` | no | Workers AI for pictures; without them Pollinations draws |
| `Smtp:Host`, `Smtp:From`, `Smtp:Port`, `Smtp:UserName`, `Smtp:Password`, `Smtp:EnableSsl` | no | Mail server for confirmation codes (port 587 with STARTTLS by default); without it the codes are written to the console |
| `Logs:Path` | no | Folder of the log files, `logs` by default; a file a day, the last 14 are kept |

Apply the migrations of both modules:

```bash
dotnet run --project Backend/Backend.API -- migrate
```

Then start the API (http://localhost:5282, Swagger at `/swagger` in development):

```bash
dotnet run --project Backend/Backend.API
```

### Frontend

```bash
cd Frontend
npm install
npm run dev
```

The site calls the API at `/api/v1` through the Vite proxy at `/api`. To point it to another address, set `API_PROXY_TARGET` in `Frontend/.env.local`.

### Browser Extension

```bash
cd Extension
npm install
npm run build
```

Then open `chrome://extensions`, turn on developer mode and load the `Extension/dist` folder. Chrome 138 or later is required.

The same folder works in Edge (`edge://extensions`) and Opera (`opera://extensions`). Opera keeps extensions off search pages until "Allow access to search page results" is turned on for the extension.

The addresses of the site and the backend are built into the extension. `npm run build` makes the local version in `Extension/dist`, for `http://localhost:5173` and `http://localhost:5000`. `npm run release` takes the addresses of the published site from `Extension/.env.release` and afterwards builds the local version again. Both can be installed in one browser, but keep only one of them turned on.

To share the extension without a store, run `npm run release`. It builds the folder `Extension/release/vocabulary-extension-<version>` and a `.zip` of it, each with the extension and `INSTALL.html`, the installation steps in Ukrainian, Russian and English. The folder is not in git: attach the `.zip` to a [GitHub release](https://github.com/Oleksandr-Domanskyi/Vocabulary-web/releases). Then put its address in `EXTENSION_DOWNLOAD` of `Frontend/src/api/extension.ts`: the steps for new users on the site link to it.

### Tests

```bash
dotnet test Backend/Tests/Vocabulary.Tests
dotnet test Backend/Tests/User.Tests
npm test    # in Frontend or Extension
```

The backend tests use xUnit and NSubstitute, the site and the extension use Vitest. None of them needs a database or the network.


## Repository Structure

```
Backend/
  Backend.API/            the host: startup, middleware, endpoint mapping
  Modules/
    VocabularyModule/     words, translations, pictures, texts
    UserModule/           accounts, roles, plans, support tickets
  Shared/Backend.Shared/  database setup, errors, validation
  Tests/                  unit tests of the modules
Frontend/                 the site (React, Vite)
Extension/                the Chrome extension
Prompts/                  prompts shared by the site and the backend
docs/images/              screenshots for this README
```


## Planned Features

- **Plans.** Payments, so that users can change their plan themselves.
- **Profile pictures.** Uploading a picture to the server.


## Project Status

🚧 **The project is under active development.**

The site, the backend and the browser extension work together: words, learning marks, repetition steps, accounts, pictures and support tickets are stored on the server. Marks made offline are sent when the connection returns.

Payments are not built yet.


## Motivation

Vocabulary started as a personal project to make learning English vocabulary easier without depending on paid flashcard applications.

Instead of studying only predefined word lists, you learn words and expressions as you meet them while reading articles, documentation and other online content.

The application is built for personal use first, and may become a public learning platform in the future.
