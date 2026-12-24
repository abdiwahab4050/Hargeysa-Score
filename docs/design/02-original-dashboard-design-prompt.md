# Google AI Studio Prompt — Ramadan Cup League Management System (RCLMS)

## Role and objective

Act as a senior UI/UX designer and frontend prototyping specialist. Use the attached **League Management System (RCLMS) project specification** as the source of truth.

Design a polished, modern, responsive interface for the **Ramadan Cup League Management System**. The design deliverable must cover these **three separate experiences**:

1. **Super Administrator Dashboard**
2. **League Manager Dashboard**
3. **Public League Website** (the public-facing experience for coaches and visitors)

These are three interfaces for different audiences, not three interchangeable admin dashboards. Do not create a coach dashboard: coaches do not have accounts or private access. Coaches use the same public website as everyone else.

Focus first on visual design, information architecture, navigation, reusable components, responsive layouts, and realistic interaction states. Do not attempt to build the entire backend or database in this design task.

---

## 1. Product context

**Product name:** Ramadan Cup League Management System (RCLMS)

The platform manages football competitions across different district stadiums. It centralizes team registration, coach records, fixtures, match scheduling, results, standings, disciplinary records, stadium information, reports, and public announcements.

The interface should feel like a real, professional football competition platform—not a generic academic CRUD template.

### Core business rules — must be followed

- Register teams and record each team's **total number of players**.
- Do **not** create individual player registration, player profiles, player accounts, or player registration forms.
- Player names are entered manually only when recording goal scorers or disciplinary incidents.
- Coaches have records managed by League Managers, but **no coach login and no coach dashboard**.
- Coaches and the public see the same public league information.
- Only Super Administrators and League Managers can sign in.
- A stadium must never be assigned two overlapping matches.
- A team must never be scheduled for two matches at the same time.
- Fixture changes must be reflected on the public website.
- Confirmed match results update league standings.

---

## 2. Visual direction and design system

Create a consistent visual identity across all three experiences.

### Look and feel

- Professional football / sports administration aesthetic.
- Primary palette: deep green, white, and dark navy.
- Use green for primary actions and positive match states; navy for structure and strong contrast.
- Use neutral light backgrounds, subtle borders, restrained shadows, and clear spacing.
- Use consistent typography with strong hierarchy and excellent readability.
- Use Font Awesome-style icons or a consistent modern icon set.
- Use team logos and stadium/football imagery only where they improve the interface.
- Avoid excessive gradients, oversized decorative graphics, clutter, and generic template styling.

### Layout and responsiveness

- Desktop-first dashboard layouts that adapt cleanly to tablets and mobile phones.
- Admin experiences should use a responsive sidebar, top header, page title, breadcrumbs where useful, and a clear content area.
- On smaller screens, collapse the sidebar into a mobile navigation pattern and make data tables usable through responsive layouts.
- Use consistent cards, tables, forms, filters, status chips, dialogs, dropdowns, empty states, loading states, and confirmation states.
- Make important actions easy to find without overcrowding the screen.
- Provide accessible contrast, visible focus states, clear labels, and sensible keyboard navigation.

---

# 3. Experience One — Super Administrator Dashboard

## Audience and purpose

The Super Administrator has platform-wide authority and needs a high-level view of all competitions, districts, stadiums, users, and system activity.

## Main navigation

Design a sidebar with clear navigation for:

- Overview
- League Managers
- Stadiums
- Stadium Administrators / Stadium Accounts
- Competitions
- Districts
- Assignments
- System Reports
- Activity Logs
- User & Role Management
- System Settings

Include a profile/account menu and notification area in the top header.

## Dashboard overview

Show useful summary cards such as:

- Total competitions
- Total districts
- Total registered teams across the platform
- Total stadiums
- Total League Managers
- Total scheduled matches
- Completed matches
- Upcoming matches

Include overview sections for:

- Competition activity across districts
- Recent system activity / audit events
- Recently registered teams
- Stadium and competition summaries
- System-wide reports or trends

Use charts only where they make comparisons or trends easier to understand.

## Key management screens

Create polished screen concepts for:

### League Manager management
- List and search League Managers.
- Add a League Manager.
- Edit manager details.
- Assign managers to competitions and districts.
- Activate, suspend, or deactivate accounts.
- Show each manager's assigned responsibilities.

### Stadium management
- Register and edit stadiums.
- Assign a stadium administrator and create the stadium account.
- Display stadium name, district, location/details, status, and assigned administrator.
- Show relevant stadium usage information when available.

### Competition management
- Create and edit competitions.
- Assign competitions to districts and League Managers.
- Show competition status and participating teams.
- Provide a clear competition detail view.

### Reports and activity logs
- Filter system-wide reports by competition, district, date, and status.
- Show audit activity with actor, action, affected record, and timestamp.
- Provide clear export actions where appropriate.

---

# 4. Experience Two — League Manager Dashboard

## Audience and purpose

The League Manager runs the day-to-day activities of assigned competitions. The dashboard should prioritize operational tasks and quick access to competition management.

## Main navigation

Design a responsive sidebar with:

- Overview
- Teams
- Coaches
- Fixtures & Scheduling
- Matches & Results
- Disciplinary Records
- League Standings
- Stadiums
- Announcements
- Reports

The interface should make the currently assigned competition clear. If a manager can access more than one competition, provide a competition selector.

## Dashboard overview

Show summary cards for:

- Total registered teams
- Total registered players (sum of team totals)
- Total participating coaches
- Total scheduled matches
- Completed matches
- Upcoming matches
- Postponed matches
- Total yellow cards
- Total red cards

Include:

- Upcoming matches
- Recent match results
- Recent team registrations awaiting review
- Recent announcements
- League statistics
- Match statistics charts
- Quick actions such as Register Team, Create Fixture, Record Result, and Publish Announcement

Dashboard figures and lists should be presented as data-driven interface elements, not decorative mock content.

## Key management screens

### Team registration and management
Create a team list with search, district filters, status filters, and a clear Add Team action.

Team form fields:
- Team name
- Team logo (optional)
- District
- Head coach full name
- Head coach phone number
- Assistant coach name (optional)
- Total number of registered players
- Registration date
- Team status

Team statuses:
- Pending
- Approved
- Rejected

Provide team detail, edit, approve, and reject states. Make the total player count visible. Do not add individual player fields or player registration.

### Coach management
- List coaches and their assigned teams.
- Add or edit coach details.
- Fields: full name, phone number, optional email, assigned team.
- Clearly communicate that coach records are administrative records only; there are no coach accounts.

### Fixture management and scheduling
Provide both calendar and table views.

Support:
- Manual fixture creation
- Automatic fixture generation
- Round-robin league
- Knockout competition
- Group stage followed by knockout
- Competition round
- Home team and away team
- Match date and kickoff time
- Stadium assignment
- Reschedule, postpone, or cancel actions

Show match statuses:
- Scheduled
- Upcoming
- Live
- Completed
- Postponed
- Cancelled

Important scheduling UX:
- Show clear validation feedback when a team has another match at the same time.
- Show clear validation feedback when a stadium has an overlapping match.
- Prevent saving a conflicting fixture.
- Provide a helpful way to choose another time or stadium.
- Do not represent a conflict as a successful booking.

### Match management and results
Show match details including teams, stadium, date, kickoff, competition round, optional referee, and status.

Provide a result-entry interface with:
- Home team score
- Away team score
- Goal scorer names entered manually
- Goal-scoring minutes
- Match notes
- Final result confirmation

Make it clear that individual player profiles are not required. After a result is confirmed, show that standings are recalculated.

### Disciplinary records
Create a searchable and filterable table for:
- Player name (manually entered)
- Optional jersey number
- Team
- Match
- Card type
- Minute received
- Optional reason
- Date

Card types:
- Yellow card
- Red card

Include total yellow and red card summary cards, filters by team and player name, and a suspension-rules configuration area.

### League standings
Create a professional league table with:

| Position | Team | P | W | D | L | GF | GA | GD | Pts |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|

Use the following scoring rules:
- Win = 3 points
- Draw = 1 point
- Loss = 0 points

Ranking order:
1. Total points
2. Goal difference
3. Goals scored

Include team logos where appropriate and clear visual treatment for positions.

### Announcements
Create an announcement list and editor for:
- Competition opening announcements
- Registration deadlines
- League regulations
- Matchday announcements
- Important league decisions
- Emergency information

All announcements are public. Include draft/published states if useful, plus preview and publish confirmation.

### Reports
Provide report screens and filters for:
- Team registrations
- Total players per team
- Coach information
- Fixtures
- Match results
- League standings
- Top scorers
- Yellow cards
- Red cards
- Stadium utilization
- Competition statistics

Show export actions for PDF and Excel.

---

# 5. Experience Three — Public League Website

## Audience and purpose

This is a public, no-login website for supporters, coaches, teams, and visitors. It must present competition information clearly and attractively. Coaches use this exact same website; do not create private coach features.

## Public navigation

Design a public header/navigation with:

- Home
- Teams
- Fixtures
- Results
- Standings
- Statistics
- Stadiums
- Announcements

Include the Ramadan Cup identity/logo area and a responsive mobile navigation.

## Homepage

Create a visually engaging homepage with:

1. Ramadan Cup logo and competition name.
2. Competition hero section with relevant football imagery.
3. Participating teams.
4. Upcoming matches.
5. Recent match results.
6. Current league standings.
7. Top scorers.
8. Yellow and red card statistics.
9. Stadium information.
10. Latest announcements.

Use strong but restrained sports styling. Prioritize readable match cards, team logos, dates, kickoff times, stadium names, and match statuses.

## Public detail pages

Design these pages:

### Teams
- Team name and logo
- District
- Head coach details where intended for public display
- Total registered players
- Team information

### Fixtures
- Upcoming fixtures
- Date and kickoff time
- Home and away teams
- Stadium
- Competition round
- Status
- Filters by date, team, district, or round where appropriate

### Results
- Recent and historical results
- Final scores
- Match details
- Goal scorers and minutes when recorded

### Standings
- Full league table using P, W, D, L, GF, GA, GD, and Pts
- Team positions and points

### Statistics
- Top scorers
- Team performance
- Yellow card statistics
- Red card statistics

### Stadiums
- Stadium name
- District/location information
- Relevant venue details

### Announcements
- Public notices with category, publication date, and full announcement view.
- Make fixture changes and postponements easy to notice.

## Automatic public updates

Design clear UI states for the following behavior:
- Newly created fixtures appear on the public website.
- Rescheduled, postponed, or cancelled fixtures display their latest status.
- A fixture-change announcement is published when a fixture is changed.
- Confirmed match results appear in public results and standings.

Do not design private coach messages or a coach-only notification center.

---

# 6. Shared components and interaction states

Create a reusable design system across the three experiences, including:

- Sidebar and public navigation
- Top bars and profile menus
- Summary/stat cards
- Search fields and filter bars
- Data tables with pagination
- Forms with validation
- Confirmation dialogs
- Status badges
- Match cards
- Team identity components
- Calendar and fixture list
- Charts
- Announcement cards
- Empty, loading, success, and error states
- Responsive mobile navigation

Use realistic sample content only to demonstrate the design. Keep sample data clearly illustrative and do not imply that it is live system data.

---

# 7. Technical context

The project specification identifies:
- Frontend: Next.js
- Programming language: JavaScript
- Backend and database: Supabase
- Icons: Font Awesome
- Charts: Chart.js
- Dynamic operations: AJAX

For this task, prioritize the UI/UX design and a frontend prototype. Keep components and layouts suitable for later integration with Supabase. Do not invent backend behavior beyond the workflows and rules described in the project specification.

The source document contains some legacy PHP folder-structure and development references that differ from its stated Next.js technology stack. For this design task, follow the explicitly stated **Next.js + JavaScript + Supabase** stack and do not reproduce the legacy PHP structure.

---

# 8. Expected design deliverables

Produce the following, keeping the three experiences visually consistent but functionally distinct:

1. **Super Administrator Dashboard** — overview plus key screens for managers, stadiums, competitions, reports, and activity.
2. **League Manager Dashboard** — overview plus key screens for teams, coaches, fixtures, results, disciplinary records, standings, announcements, and reports.
3. **Public League Website** — homepage plus teams, fixtures, results, standings, statistics, stadiums, and announcements pages.

For each experience:
- Show a complete desktop layout.
- Show how the layout adapts to mobile.
- Use consistent typography, spacing, colors, buttons, tables, and status treatments.
- Include realistic navigation and page hierarchy.
- Make primary actions and important information immediately understandable.

## Non-negotiable acceptance checklist

Before presenting the design, verify that:

- [ ] There are exactly three experiences: Super Administrator, League Manager, and Public Website.
- [ ] There is no Coach Dashboard and no coach login.
- [ ] Coaches and public visitors use the same public website.
- [ ] Teams store a total player count only.
- [ ] There are no individual player registration forms, profiles, or accounts.
- [ ] Goal scorers and disciplinary player names can be entered manually.
- [ ] Fixture screens communicate team and stadium scheduling conflicts.
- [ ] Public fixtures reflect schedule changes.
- [ ] Confirmed results feed into league standings.
- [ ] The green, white, and dark navy visual identity is consistent.
- [ ] All three experiences are responsive and accessible.

Use the attached RCLMS project specification as the primary reference whenever a design decision is unclear. Do not omit, contradict, or silently change its business rules.
