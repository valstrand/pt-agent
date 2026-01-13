# PT Agent - Trenings SaaS v1

En trenings SaaS som støtter manuell logging av økter og import fra Strava via OAuth.

## Funksjonalitet

- ✅ Brukerautentisering med Supabase Auth
- ✅ Profiloppsett (onboarding)
- ✅ Manuell logging av treningsøkter
- ✅ Strava OAuth integrasjon
- ✅ Automatisk synkronisering av Strava aktiviteter (alle sport types)
- ✅ Versjonerbar datamodell klar for v2 (planmotor, skade triage, etc.)
- ✅ Event logging for alle viktige handlinger
- ✅ Row Level Security (RLS) for dataisolasjon

## Teknologi

- **Frontend**: Next.js 14 (App Router), TypeScript, Tailwind CSS
- **Backend**: Next.js Server Actions og Route Handlers
- **Database**: Supabase (PostgreSQL)
- **Auth**: Supabase Auth
- **Validering**: Zod
- **Testing**: Jest

## Oppsett

### 1. Klon repositoriet

```bash
git clone <repo-url>
cd pt-agent
```

### 2. Installer avhengigheter

```bash
npm install
```

### 3. Opprett Supabase prosjekt

1. Gå til [supabase.com](https://supabase.com) og opprett et nytt prosjekt
2. Noter ned:
   - Project URL (SUPABASE_URL)
   - Anon key (SUPABASE_ANON_KEY)
   - Service role key (SUPABASE_SERVICE_ROLE_KEY)

### 4. Kjør database migreringer

I Supabase Dashboard, gå til SQL Editor og kjør migrasjonsfilene i rekkefølge:

1. `apps/web/db/migrations/001_initial_schema.sql`
2. `apps/web/db/migrations/002_rls_policies.sql`

Eller bruk Supabase CLI hvis du har det installert:

```bash
supabase db push
```

### 5. Opprett Strava App

1. Gå til [Strava Developers](https://www.strava.com/settings/api)
2. Klikk "Create App"
3. Fyll ut:
   - **Application Name**: PT Agent (eller ditt valg)
   - **Category**: Training
   - **Website**: `http://localhost:3000` (for lokal utvikling)
   - **Authorization Callback Domain**: `localhost` (for lokal utvikling)
4. Noter ned:
   - Client ID
   - Client Secret

### 6. Konfigurer miljøvariabler

Opprett en `.env.local` fil i rotmappen:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_URL=your_supabase_url
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# Strava
NEXT_PUBLIC_STRAVA_CLIENT_ID=your_strava_client_id
STRAVA_CLIENT_ID=your_strava_client_id
STRAVA_CLIENT_SECRET=your_strava_client_secret
NEXT_PUBLIC_STRAVA_REDIRECT_URI=http://localhost:3000/api/strava/callback

# App
APP_BASE_URL=http://localhost:3000

# Encryption (generer en sikker nøkkel)
ENCRYPTION_KEY=your_32_character_encryption_key_here
```

**Viktig**: Generer en sikker `ENCRYPTION_KEY` for å kryptere Strava refresh tokens. Den bør være minst 32 tegn lang. Du kan generere en med:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 7. Start utviklingsserveren

```bash
npm run dev
```

Åpne [http://localhost:3000](http://localhost:3000) i nettleseren.

## Testing

Kjør tester:

```bash
npm test
```

## Seed data (lokal utvikling)

For å fylle databasen med eksempeldata:

```bash
USER_EMAIL=your-email@example.com npm run db:seed
```

Dette oppretter eksempel workouts for den angitte brukeren.

## Prosjektstruktur

```
apps/
  web/
    app/                    # Next.js App Router sider
      auth/                 # Autentiseringsside
      onboarding/           # Profiloppsett
      dashboard/            # Hoveddashboard
      workouts/             # Workout sider
      api/                  # API routes (Strava callback)
    components/             # React komponenter
    lib/                    # Delte biblioteker
      supabase/             # Supabase klienter
      crypto.ts             # Kryptering utilities
      events.ts             # Event logging
      validations.ts        # Zod schemas
      __tests__/            # Unit tests
    server/                 # Server actions
      actions/              # Server actions
    db/                     # Database
      migrations/           # SQL migreringer
    scripts/                # Scripts (seed, etc.)
    types/                  # TypeScript typer
```

## Datamodell

### Tabeller

- **profiles**: Brukerprofiler
- **integrations**: Integrasjoner (Strava)
- **workouts**: Treningsøkter
- **workout_sets**: Sett for styrketrening (klar for v1, men ikke brukt ennå)
- **events**: Event log for alle viktige handlinger

### Row Level Security (RLS)

Alle tabeller har RLS aktivert. Brukere kan kun se og endre sine egne data.

## Strava Integrasjon

### OAuth Flow

1. Bruker klikker "Koble til Strava" på dashboard
2. Omdirigeres til Strava for autorisering med scope `activity:read_all`
3. Strava sender brukeren tilbake til `/api/strava/callback` med en `code`
4. Serveren bytter `code` mot access token og refresh token (med redirect_uri)
5. Refresh token krypteres og lagres i databasen
6. Integration opprettes/oppdateres

### Synkronisering

1. Bruker klikker "Synkroniser Strava"
2. Serveren henter gyldig access token (refresher hvis nødvendig)
3. Henter aktiviteter siden siste synkronisering (maks 10 sider = 2000 aktiviteter per sync)
4. Mapper Strava sport types til våre sport types:
   - Run, TrailRun, VirtualRun, Treadmill → `run`
   - WeightTraining, Crossfit, Workout → `strength`
   - Alle andre → `other`
5. Oppretter workouts for alle aktiviteter (ikke bare løp)
6. Deduplikasjon basert på `strava_activity_id` (ignorerer duplikater)
7. Oppdaterer `last_sync_at` timestamp

### Rate Limiting

Strava har følgende rate limits:
- 600 requests per 15 minutter
- 30,000 requests per dag

Systemet håndterer rate limits ved å:
- Logge `strava_rate_limited` events
- Vise feilmelding til brukeren
- Begrense antall sider per sync (maks 10 sider = 2000 aktiviteter)

## Events

Systemet logger følgende events:

- `workout_created`: Når en workout opprettes
- `integration_connected`: Når en integrasjon kobles til
- `strava_synced`: Når Strava synkronisering fullføres
- `strava_rate_limited`: Når Strava rate limit nås
- `strava_sync_error`: Ved feil under synkronisering

## Utvikling

### Nye features

Systemet er designet for å enkelt legge til:

- **Planmotor (v2)**: Bruk `workouts` tabellen og `events` for å bygge treningsplaner
- **Skade triage agent (v2)**: Bruk `pain_score` og `pain_area` fra workouts
- **Varsler**: Bruk `events` tabellen for å trigge notifikasjoner
- **Flere integrasjoner**: Legg til nye providers i `integrations` tabellen

### Database endringer

Alle database endringer skal gjøres via migreringer i `apps/web/db/migrations/`.

## Produksjon

For produksjon:

1. Oppdater miljøvariabler med produksjonsverdier
2. Oppdater Strava app callback URL til produksjonsdomene
3. Bygg applikasjonen: `npm run build`
4. Start serveren: `npm start`

## Lisens

Privat prosjekt.